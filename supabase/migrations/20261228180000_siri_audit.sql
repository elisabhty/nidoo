-- Siri, après l'audit d'Elisa du 28 décembre. Trois choses que le serveur faisait perdre, et deux qu'il ne disait pas :
--   · « deux laits » quand « Lait » est déjà dans la liste : la quantité change (avant : « déjà noté », et rien ne bougeait) ;
--   · un deuxième rendez-vous du même nom le même jour, à une autre heure, se note ;
--   · l'anniversaire de Mamie, noté à sa naissance, n'est pas noté deux fois ;
--   · les restos à tester et les envies se lisent (« quels restos on a notés ? »), avec les règles de lecture de l'appli.
-- Mêmes droits qu'avant (la clé widget de ce téléphone) ; aucune table ne change.

-- La quantité une fois « 2 bouteilles » dites sur « 1 bouteille » (src/lib/ditASiri.ts, quantiteApres). null : rien à changer (aucune
-- n'est dite, ou la même : la même demande arrivée deux fois, sauf « encore deux », p_plus).
create or replace function private.quantite_apres(p_avant text, p_dite text, p_plus boolean) returns text
language plpgsql immutable set search_path = '' as $$
declare
  a text[];
  b text[];
  n numeric;
  u text;
  f constant jsonb := '{"kg":["g",1000],"g":["g",1],"l":["ml",1000],"cl":["ml",10],"ml":["ml",1]}';
begin
  if coalesce(p_dite, '') = '' or (p_dite = p_avant and not p_plus) then return null; end if;
  if coalesce(p_avant, '') = '' then return p_dite; end if;
  a := regexp_match(p_avant, '^(\d+(?:[.,]\d+)?)\s*(.*)$');
  b := regexp_match(p_dite, '^(\d+(?:[.,]\d+)?)\s*(.*)$');
  if a is null or b is null then return p_dite; end if;
  if regexp_replace(lower(a[2]), '[sx]$', '') = regexp_replace(lower(b[2]), '[sx]$', '') then
    n := replace(a[1], ',', '.')::numeric + replace(b[1], ',', '.')::numeric;
    -- (« 1 bouteille » et « 2 bouteilles » : 3 bouteilles ; « 1 bocal » et « 1 bocal » : 2 bocaux)
    u := case when length(b[2]) > length(a[2]) then b[2] else a[2] end;
    if n > 1 and u <> '' and not f ? u and u !~ '[sx]$' then u := case when u ~ 'al$' then regexp_replace(u, 'al$', 'aux') when u ~ 'eau$' then u || 'x' else u || 's' end; end if;
  elsif f ? a[2] and f ? b[2] and f -> a[2] ->> 0 = f -> b[2] ->> 0 then
    n := round((replace(a[1], ',', '.')::numeric * (f -> a[2] ->> 1)::numeric + replace(b[1], ',', '.')::numeric * (f -> b[2] ->> 1)::numeric) / (f -> a[2] ->> 1)::numeric, 2);
    u := a[2];
  else return p_dite;
  end if;
  return btrim(replace(trim_scale(n)::text, '.', ',') || ' ' || u);
end; $$;
revoke all on function private.quantite_apres(text, text, boolean) from public, anon, authenticated;

create or replace function public.widget_noter(p_key text, p_lignes jsonb)
 returns jsonb
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare
  k private.widget_keys := private.widget_qui(p_key);
  l jsonb;
  g text;
  v_titre text;
  v_nom text;
  v_qui uuid[];
  v_pour uuid;
  v_quand timestamptz;
  v_jour date;
  v_rep text;
  v_id uuid;
  v_fait boolean;
  v_deja_id uuid;
  v_avant text;
  v_qte text;
  v_ajoutes text[] := '{}';
  v_deja text[] := '{}';
begin
  if p_lignes is null or jsonb_typeof(p_lignes) <> 'array' or jsonb_array_length(p_lignes) not between 1 and 20 then
    raise exception 'RIEN_A_AJOUTER';
  end if;
  -- les déclencheurs reconnaissent la personne à son compte : le temps de cet appel, on est cette personne
  perform set_config('request.jwt.claims', jsonb_build_object('sub', k.user_id, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', k.user_id::text, true);
  -- pas plus de 60 choses en dix minutes
  if jsonb_array_length(p_lignes)
     + (select count(*) from public.list_items i where i.family_id = k.family_id and i.created_by = k.member_id and i.created_at > now() - interval '10 minutes')
     + (select count(*) from public.events e where e.family_id = k.family_id and e.created_by = k.member_id and e.created_at > now() - interval '10 minutes')
     + (select count(*) from public.gift_wishes w where w.family_id = k.family_id and w.created_at > now() - interval '10 minutes')
     + (select count(*) from public.envies_lieux x where x.family_id = k.family_id and x.added_by = k.member_id and x.created_at > now() - interval '10 minutes')
     + (select count(*) from public.menus m where m.family_id = k.family_id and m.added_by = k.member_id and m.created_at > now() - interval '10 minutes')
     + (select count(*) from public.moments o where o.family_id = k.family_id and o.member_id = k.member_id and o.created_at > now() - interval '10 minutes')
     > 60 then
    raise exception 'DOUCEMENT';
  end if;

  for l in select x from jsonb_array_elements(p_lignes) x loop
    g := l ->> 'genre';
    v_titre := btrim(regexp_replace(coalesce(l ->> 'titre', ''), '\s+', ' ', 'g'));
    continue when v_titre = '';
    v_rep := l ->> 'repete';
    if v_rep is not null and v_rep not in ('jour', 'semaine', '2semaines', 'mois', 'annee') then raise exception 'RYTHME_INCONNU'; end if;
    -- les personnes nommées : seulement celles de cette maison
    select coalesce(array_agg(m.id order by q.o), '{}') into v_qui
      from jsonb_array_elements_text(case when jsonb_typeof(coalesce(l -> 'qui', l -> 'members')) = 'array' then coalesce(l -> 'qui', l -> 'members') else '[]'::jsonb end) with ordinality q(v, o)
      join public.members m on m.id::text = q.v and m.family_id = k.family_id;
    v_fait := true;

    if g in ('course', 'tache') then
      v_titre := left(v_titre, 80);
      v_jour := case when g = 'tache' then (l ->> 'echeance')::date end;
      -- l'iPhone choisit l'identifiant d'une tâche : la notification qu'il a posée la reconnaît, et la même dite deux fois n'y est qu'une fois
      v_id := case when g = 'tache' and (l ->> 'id') ~* '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' then (l ->> 'id')::uuid end;
      -- le nom seul, sans sa quantité ni son pluriel : « Mangues · 3 » et « mangue », c'est le même article
      v_nom := regexp_replace(lower(split_part(v_titre, ' · ', 1)), '[sx]\M', '', 'g');
      if g = 'course' then
        -- « deux laits » quand « Lait » est déjà là : c'est sa quantité qui change, comme dans l'appli (28 déc. : elle se perdait)
        select i.id, i.title into v_deja_id, v_avant from public.list_items i
          where i.family_id = k.family_id and i.kind = 'course' and not i.done
            and regexp_replace(lower(split_part(i.title, ' · ', 1)), '[sx]\M', '', 'g') = v_nom
          order by i.created_at limit 1;
        if v_deja_id is not null then
          v_qte := private.quantite_apres(split_part(v_avant, ' · ', 2), split_part(v_titre, ' · ', 2), coalesce((l ->> 'plus')::boolean, false));
          v_titre := case when v_qte is null then v_avant else left(split_part(v_avant, ' · ', 1) || ' · ' || v_qte, 80) end;
          if v_qte is null then v_fait := false;
          else update public.list_items i set title = v_titre where i.id = v_deja_id;
          end if;
        else
          insert into public.list_items (family_id, kind, title, created_by) values (k.family_id, 'course', v_titre, k.member_id);
        end if;
      elsif v_id is not null and exists (select 1 from public.list_items i where i.id = v_id) then v_fait := false;
      elsif exists (
        select 1 from public.list_items i
        where i.family_id = k.family_id and i.kind = g and not i.done and i.echeance is not distinct from v_jour
          and i.heure is not distinct from (l ->> 'heure')
          and (i.visibilite = 'famille' or k.member_id in (i.created_by, i.assigned_to))
          and regexp_replace(lower(split_part(i.title, ' · ', 1)), '[sx]\M', '', 'g') = v_nom
      ) then v_fait := false;
      else
        insert into public.list_items (id, family_id, kind, title, created_by, assigned_to, aussi_a, echeance, repete, categorie, heure)
        values (coalesce(v_id, gen_random_uuid()), k.family_id, 'tache', v_titre, k.member_id, v_qui[1], coalesce(v_qui[2:], '{}'), v_jour, case when v_jour is not null then v_rep end, nullif(left(l ->> 'categorie', 60), ''),
          case when v_jour is not null and (l ->> 'heure') ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then l ->> 'heure' end);
      end if;

    elsif g = 'evenement' then
      v_titre := left(v_titre, 60);
      v_quand := (l ->> 'starts_at')::timestamptz;
      if v_quand is null or v_quand not between now() - interval '2 years' and now() + interval '10 years' then raise exception 'QUAND'; end if;
      if exists (
        select 1 from public.events e
        where e.family_id = k.family_id and lower(e.title) = lower(v_titre) and (e.kind = 'anniversaire') = ((l ->> 'kind') = 'anniversaire')
          and (e.visibilite = 'famille' or e.created_by = k.member_id or k.member_id = any(e.visible_par))
          -- un anniversaire est noté à sa naissance : c'est le jour de l'année qui compte. Le reste : le même jour et la même heure, ou
          -- toute la journée (28 déc. : le dentiste de 16 h se perdait quand il y en avait un à 9 h).
          and case when (l ->> 'kind') = 'anniversaire' then to_char(e.starts_at at time zone 'Europe/Paris', 'MM-DD') = to_char(v_quand at time zone 'Europe/Paris', 'MM-DD')
            else (e.starts_at at time zone 'Europe/Paris')::date = (v_quand at time zone 'Europe/Paris')::date
              and (e.all_day or coalesce((l ->> 'all_day')::boolean, false) or abs(extract(epoch from e.starts_at - v_quand)) < 600) end
      ) then v_fait := false;
      else
        insert into public.events (family_id, title, kind, starts_at, all_day, ends_on, repete, weekly, yearly, lieu, description, members, created_by, fuseau)
        values (k.family_id, v_titre,
          case when (l ->> 'kind') in ('anniversaire', 'rdv', 'activite', 'repas', 'sortie', 'vacances', 'evenement', 'ecole', 'autre') then l ->> 'kind' else 'autre' end,
          v_quand, coalesce((l ->> 'all_day')::boolean, false), (l ->> 'ends_on')::date, v_rep, coalesce(v_rep = 'semaine', false), coalesce(v_rep = 'annee', false),
          nullif(left(l ->> 'lieu', 200), ''), nullif(left(l ->> 'description', 500), ''), v_qui, k.member_id,
          -- le fuseau de l'heure dite (« heure de Paris »), illisible ou toute la journée : rien
          case when not coalesce((l ->> 'all_day')::boolean, false) and (l ->> 'fuseau') ~ '^[A-Za-z][A-Za-z0-9_+/-]{1,63}$' then l ->> 'fuseau' end);
      end if;

    elsif g = 'envie' then
      v_titre := left(v_titre, 100);
      -- ma liste, ou celle d'un enfant sans téléphone
      select m.id into v_pour from public.members m where m.family_id = k.family_id and m.id::text = l ->> 'pour' and (m.id = k.member_id or m.user_id is null);
      v_pour := coalesce(v_pour, k.member_id);
      if exists (select 1 from public.gift_wishes w where w.family_id = k.family_id and w.owner_id = v_pour and not w.received and lower(btrim(w.title)) = lower(v_titre)) then v_fait := false;
      else
        insert into public.gift_wishes (family_id, owner_id, occasion, title, price)
        values (k.family_id, v_pour, case when (l ->> 'occasion') in ('noel', 'anniversaire', 'quotidien') then l ->> 'occasion' else 'quotidien' end, v_titre, left(coalesce(l ->> 'prix', ''), 40));
      end if;

    elsif g = 'lieu' then
      v_titre := left(v_titre, 80);
      if exists (select 1 from public.envies_lieux x where x.family_id = k.family_id and x.fait_at is null and lower(btrim(x.titre)) = lower(v_titre)) then v_fait := false;
      else
        insert into public.envies_lieux (family_id, genre, titre, adresse, added_by)
        values (k.family_id, case when (l ->> 'sorte') = 'lieu' then 'lieu' else 'resto' end, v_titre, left(coalesce(l ->> 'adresse', ''), 160), k.member_id);
      end if;

    elsif g = 'repas' then
      v_titre := left(v_titre, 80);
      v_jour := (l ->> 'jour')::date;
      if v_jour is null or v_jour not between current_date - 7 and current_date + 370 then raise exception 'QUAND'; end if;
      v_nom := case when (l ->> 'repas') = 'midi' then 'midi' else 'soir' end;
      if exists (select 1 from public.menus m where m.family_id = k.family_id and m.jour = v_jour and m.repas = v_nom
                 and (m.recette = l ->> 'recette' or lower(m.titre) = lower(v_titre))) then v_fait := false;
      else
        -- une recette de l'appli se garde par son identifiant, un autre plat par son nom
        insert into public.menus (family_id, jour, repas, recette, titre, ordre, portions, added_by)
        values (k.family_id, v_jour, v_nom, nullif(left(l ->> 'recette', 80), ''), case when coalesce(l ->> 'recette', '') = '' then v_titre end,
          least(50, coalesce((select max(m.ordre) + 1 from public.menus m where m.family_id = k.family_id and m.jour = v_jour and m.repas = v_nom), 0)),
          -- seulement si on a dit un autre nombre que d'habitude ; hors bornes ou illisible : comme d'habitude
          case when (l ->> 'portions') ~ '^([1-9]|[12][0-9]|30)$' then (l ->> 'portions')::smallint end, k.member_id);
      end if;

    elsif g = 'mot' then
      v_titre := left(btrim(l ->> 'titre'), 1000);
      insert into public.moments (family_id, member_id, body) values (k.family_id, k.member_id, v_titre);

    else raise exception 'GENRE_INCONNU';
    end if;
    if v_fait then v_ajoutes := v_ajoutes || v_titre; else v_deja := v_deja || v_titre; end if;
  end loop;
  if cardinality(v_ajoutes) + cardinality(v_deja) = 0 then raise exception 'RIEN_A_AJOUTER'; end if;
  return jsonb_build_object('ajoutes', to_jsonb(v_ajoutes), 'deja', to_jsonb(v_deja));
end;
$function$;

create or replace function public.widget_siri_etat(p_key text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare
  k private.widget_keys := private.widget_qui(p_key);
begin
  return jsonb_build_object(
    'evenements', (
      select coalesce(jsonb_agg(jsonb_build_object('id', e.id, 'title', e.title, 'kind', e.kind, 'starts_at', e.starts_at, 'all_day', e.all_day, 'ends_on', e.ends_on,
        'lieu', e.lieu, 'members', to_jsonb(e.members), 'repete', coalesce(e.repete, case when e.yearly then 'annee' when e.weekly then 'semaine' end), 'fuseau', e.fuseau, 'par', e.created_by,
        'modifiable', e.created_by = k.member_id or (e.visibilite = 'famille' and (e.created_by is null or (e.kind = 'anniversaire' and e.members = array[k.member_id])))) order by e.starts_at), '[]'::jsonb)
      from (
        select * from public.events e
        where e.family_id = k.family_id
          and (e.visibilite = 'famille' or e.created_by = k.member_id or (e.visibilite = 'selection' and k.member_id = any(e.visible_par)))
          and (e.repete is not null or e.weekly or e.yearly or e.starts_at between now() - interval '60 days' and now() + interval '400 days'
            or e.ends_on >= current_date - 1)
        order by abs(extract(epoch from e.starts_at - now())) limit 300
      ) e
    ),
    'taches', (
      select coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'titre', i.title, 'echeance', i.echeance, 'heure', i.heure, 'repete', i.repete, 'par', i.created_by,
        'qui', to_jsonb(array_remove(array[i.assigned_to] || i.aussi_a, null)), 'modifiable', i.visibilite = 'famille' or i.created_by = k.member_id) order by i.echeance nulls last, i.heure nulls last, i.created_at), '[]'::jsonb)
      from (
        select * from public.list_items i
        where i.family_id = k.family_id and i.kind = 'tache' and not i.done
          and (i.visibilite = 'famille' or k.member_id in (i.created_by, i.assigned_to) or k.member_id = any(i.aussi_a) or (i.visibilite = 'selection' and k.member_id = any(i.visible_par)))
        order by i.echeance nulls last, i.created_at desc limit 200
      ) i
    ),
    'courses', (
      select coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'titre', i.title) order by i.created_at), '[]'::jsonb)
      from (select * from public.list_items i where i.family_id = k.family_id and i.kind = 'course' and not i.done order by i.created_at desc limit 200) i
    ),
    'menus', (
      select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'jour', m.jour, 'repas', m.repas, 'nom', coalesce(a.nom, n.nom, m.titre), 'bebe',
          case when m.recette is not null then coalesce(a.cat, n.cat, '') = 'bebe' else coalesce(m.titre, '') like 'Pour bébé · %' end) order by m.jour, m.repas, m.ordre), '[]'::jsonb)
      from public.menus m
      left join lateral (
        select nullif(x.recette ->> 'nom', '') as nom, x.recette ->> 'cat' as cat from public.recettes_ajoutees x
        where m.recette is not null and x.family_id = m.family_id and x.recette ->> 'id' = m.recette limit 1
      ) a on true
      left join lateral private.recette_nidoo(m.recette) n on true
      where m.family_id = k.family_id and m.jour between current_date - 1 and current_date + 21
    ),
    -- ce que cette personne vient d'ajouter (« Annule », « en fait mardi »)
    'derniers', (
      select coalesce(jsonb_agg(jsonb_build_object('sorte', x.sorte, 'id', x.id, 'titre', x.titre, 'le', x.le) order by x.le desc), '[]'::jsonb)
      from (
        select i.kind as sorte, i.id, i.title as titre, i.created_at as le from public.list_items i
          where i.family_id = k.family_id and i.created_by = k.member_id and not i.done and i.created_at > now() - interval '15 minutes'
        union all
        select 'evenement', e.id, e.title, e.created_at from public.events e
          where e.family_id = k.family_id and e.created_by = k.member_id and e.created_at > now() - interval '15 minutes'
        union all
        select 'repas', m.id, coalesce(m.titre, n.nom, 'le repas'), m.created_at from public.menus m left join lateral private.recette_nidoo(m.recette) n on true
          where m.family_id = k.family_id and m.added_by = k.member_id and m.created_at > now() - interval '15 minutes'
        order by 4 desc limit 20
      ) x
    ),
    -- les restos et les sorties à essayer, les envies de chacun (jamais ce qui est déjà réservé : ce serait gâcher la surprise)
    'lieux', (
      select coalesce(jsonb_agg(jsonb_build_object('titre', x.titre, 'sorte', x.genre) order by x.created_at desc), '[]'::jsonb)
      from (select * from public.envies_lieux x where x.family_id = k.family_id and x.fait_at is null order by x.created_at desc limit 60) x
    ),
    'envies', (
      select coalesce(jsonb_agg(jsonb_build_object('titre', w.title, 'pour', w.owner_id) order by w.favorite desc, w.created_at desc), '[]'::jsonb)
      from (select * from public.gift_wishes w where w.family_id = k.family_id and not w.received order by w.created_at desc limit 120) w
    )
  );
end;
$$;

-- (les droits d'avant restent ; redits ici pour une base neuve)
revoke all on function public.widget_noter(text, jsonb), public.widget_siri_etat(text) from public;
grant execute on function public.widget_noter(text, jsonb), public.widget_siri_etat(text) to anon, authenticated;
