-- Siri répond, coche, déplace et supprime, et « rappelle-moi à 18 h » sonne à 18 h (Elisa, 26 déc. : « prends en compte et améliore
-- notre système », après la recherche sur ce que les gens disent à Siri). Avant, « C'est quand le dentiste ? » et « Supprime le
-- dentiste » partaient dans les courses, et une tâche n'avait qu'un jour.

-- ───────── L'heure d'une tâche ─────────
-- « 18:00 », avec son jour (echeance). C'est l'heure de la montre : 18 h là où est le téléphone. Vide : pas d'heure, comme avant.
alter table public.list_items add column if not exists heure text;
alter table public.list_items drop constraint if exists list_items_heure;
alter table public.list_items add constraint list_items_heure check (heure is null or heure ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$');
comment on column public.list_items.heure is 'L''heure d''une tâche (« 18:00 »), le jour de son échéance : le téléphone sonne à ce moment-là. Null : pas d''heure.';

-- Une heure va avec un jour : sans date (ou sur une course), elle s'en va. Et la même limite que pour la date (private.tache_echeance) :
-- une tâche privée ou partagée, son auteur seulement. (Son nom la fait passer après list_items_repetee, qui pose le jour.)
create or replace function private.tache_heure() returns trigger language plpgsql security definer set search_path to '' as $$
begin
  if new.kind <> 'tache' or new.echeance is null then new.heure := null; end if;
  if tg_op = 'UPDATE' and new.heure is distinct from old.heure and new.echeance is not null and old.visibilite <> 'famille'
     and (select auth.uid()) is not null and pg_trigger_depth() = 1 and old.created_by is distinct from private.my_member(new.family_id) then
    raise exception 'ACCES_TACHE';
  end if;
  return new;
end;
$$;
revoke execute on function private.tache_heure() from public;
drop trigger if exists list_items_sonne on public.list_items;
create trigger list_items_sonne before insert or update of heure, echeance, repete, kind on public.list_items for each row execute function private.tache_heure();

-- Celle qui revient garde son heure (20261222120000_taches_repetees.sql ; une colonne en plus).
create or replace function private.tache_suivante() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  s uuid := coalesce(new.serie, new.id);
  -- (sans ceux qui ont quitté la maison entre-temps)
  prevus uuid[];
  lecteurs uuid[];
  prochaine date;
  evt uuid;
begin
  if new.kind <> 'tache' or new.repete is null or new.echeance is null then return null; end if;
  if new.done and not old.done then
    -- une seule en attente par série (deux téléphones, une tâche recochée)
    if exists (select 1 from public.list_items i where i.serie = s and not i.done and i.id <> new.id) then return null; end if;
    prevus := array(select x from unnest(new.aussi_a) x where exists (select 1 from public.members m where m.id = x and m.family_id = new.family_id));
    lecteurs := array(select x from unnest(new.visible_par) x where exists (select 1 from public.members m where m.id = x and m.family_id = new.family_id));
    prochaine := private.tache_prochaine(new.repete, new.repete_origine, new.echeance, (now() at time zone 'Europe/Paris')::date);
    -- liée à une date qui revient (le judo du mercredi), elle le reste ; à un dîner passé, non
    select e.id into evt from public.events e where e.id = new.event_id and (e.repete is not null or e.weekly or e.yearly);
    begin
      insert into public.list_items (family_id, kind, title, created_by, assigned_to, aussi_a, visibilite, visible_par,
        categorie, event_id, repete, repete_origine, serie, echeance, heure)
      values (new.family_id, 'tache', new.title, new.created_by, new.assigned_to, prevus, new.visibilite, lecteurs,
        new.categorie, evt, new.repete, new.repete_origine, s, prochaine, new.heure);
    exception when raise_exception then
      -- l'événement ne lui est plus ouvert (son accès a changé) : elle revient sans lui, et on peut toujours la cocher
      insert into public.list_items (family_id, kind, title, created_by, assigned_to, aussi_a, visibilite, visible_par,
        categorie, repete, repete_origine, serie, echeance, heure)
      values (new.family_id, 'tache', new.title, new.created_by, new.assigned_to, prevus, new.visibilite, lecteurs,
        new.categorie, new.repete, new.repete_origine, s, prochaine, new.heure);
    end;
    -- « Terminées » garde la dernière fois de chaque série : une tâche de tous les jours n'y met pas sept lignes par semaine
    -- (les étoiles gagnées restent : star_log ne dépend pas de la ligne)
    delete from public.list_items i where (i.serie = s or i.id = s) and i.done and i.id <> new.id;
  elsif old.done and not new.done then
    delete from public.list_items i where i.serie = s and not i.done and i.id <> new.id and i.echeance > new.echeance;
  end if;
  return null;
end;
$$;

-- ───────── Ce que Siri note : l'heure et l'identifiant d'une tâche ─────────
-- La même fonction qu'avant (20261226213000_siri_fuseau.sql) : les applis d'avant, qui n'envoient ni l'un ni l'autre, ne voient
-- aucune différence.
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
      if v_id is not null and exists (select 1 from public.list_items i where i.id = v_id) then v_fait := false;
      elsif exists (
        select 1 from public.list_items i
        where i.family_id = k.family_id and i.kind = g and not i.done and i.echeance is not distinct from v_jour
          and (g = 'course' or i.heure is not distinct from (l ->> 'heure'))
          and (i.visibilite = 'famille' or k.member_id in (i.created_by, i.assigned_to))
          and regexp_replace(lower(split_part(i.title, ' · ', 1)), '[sx]\M', '', 'g') = v_nom
      ) then v_fait := false;
      elsif g = 'course' then
        insert into public.list_items (family_id, kind, title, created_by) values (k.family_id, 'course', v_titre, k.member_id);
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
          and (e.starts_at at time zone 'Europe/Paris')::date = (v_quand at time zone 'Europe/Paris')::date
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

-- ───────── Ce que Siri lit pour répondre ─────────
-- Seulement ce que la personne voit dans l'appli (les mêmes règles que les lectures de events, list_items et menus).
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
    )
  );
end;
$$;

-- ───────── Ce que Siri change ─────────
-- Cocher, supprimer, déplacer : par les mêmes droits que dans l'appli (les règles d'écriture de events, list_items et menus), une
-- chose à la fois. Ce qui n'est pas permis, ou n'existe plus, revient dans « refus » : Siri le dit.
create or replace function public.widget_changer(p_key text, p_changements jsonb) returns jsonb language plpgsql security definer set search_path to '' as $$
declare
  k private.widget_keys := private.widget_qui(p_key);
  c jsonb;
  v_action text;
  v_sorte text;
  v_id uuid;
  v_quand timestamptz;
  v_faits text[] := '{}';
  v_refus text[] := '{}';
begin
  if p_changements is null or jsonb_typeof(p_changements) <> 'array' or jsonb_array_length(p_changements) not between 1 and 20 then raise exception 'RIEN_A_CHANGER'; end if;
  perform set_config('request.jwt.claims', jsonb_build_object('sub', k.user_id, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', k.user_id::text, true);
  for c in select x from jsonb_array_elements(p_changements) x loop
    v_action := c ->> 'action';
    v_sorte := c ->> 'sorte';
    v_id := (c ->> 'id')::uuid;
    begin
      if v_action in ('cocher', 'decocher') and v_sorte in ('tache', 'course') then
        update public.list_items i set done = (v_action = 'cocher'), done_by = case when v_action = 'cocher' then k.member_id end
          where i.id = v_id and i.family_id = k.family_id and i.kind = v_sorte
            and (i.visibilite = 'famille' or k.member_id in (i.created_by, i.assigned_to) or k.member_id = any(i.aussi_a) or (i.visibilite = 'selection' and k.member_id = any(i.visible_par)));

      elsif v_action = 'supprimer' and v_sorte in ('tache', 'course') then
        delete from public.list_items i
          where i.id = v_id and i.family_id = k.family_id and i.kind = v_sorte
            and (i.visibilite = 'famille' or i.created_by = k.member_id
              or (i.created_by is null and (k.member_id = i.assigned_to or k.member_id = any(i.aussi_a) or (i.visibilite = 'selection' and k.member_id = any(i.visible_par)))));

      elsif v_action = 'supprimer' and v_sorte = 'evenement' then
        delete from public.events e
          where e.id = v_id and e.family_id = k.family_id
            and (e.created_by = k.member_id or (e.visibilite = 'famille' and (e.created_by is null or (e.kind = 'anniversaire' and e.members = array[k.member_id]))));

      elsif v_action = 'supprimer' and v_sorte = 'repas' then
        delete from public.menus m where m.id = v_id and m.family_id = k.family_id;

      elsif v_action = 'deplacer' and v_sorte = 'tache' then
        update public.list_items i set echeance = (c ->> 'echeance')::date, heure = c ->> 'heure'
          where i.id = v_id and i.family_id = k.family_id and i.kind = 'tache' and (i.visibilite = 'famille' or i.created_by = k.member_id);

      elsif v_action = 'deplacer' and v_sorte = 'evenement' then
        v_quand := (c ->> 'starts_at')::timestamptz;
        if v_quand is null or v_quand not between now() - interval '2 years' and now() + interval '10 years' then raise exception 'QUAND'; end if;
        -- (un rendez-vous qui revient se change dans l'appli : ici, toutes ses fois bougeraient)
        update public.events e set starts_at = v_quand, all_day = coalesce((c ->> 'all_day')::boolean, e.all_day), ends_on = (c ->> 'ends_on')::date,
            fuseau = case when (c ->> 'fuseau') ~ '^[A-Za-z][A-Za-z0-9_+/-]{1,63}$' then c ->> 'fuseau' else e.fuseau end
          where e.id = v_id and e.family_id = k.family_id and e.repete is null and not e.weekly and not e.yearly
            and (e.created_by = k.member_id or (e.visibilite = 'famille' and e.created_by is null));

      else raise exception 'CHANGEMENT_INCONNU';
      end if;
      if found then v_faits := v_faits || v_id::text; else v_refus := v_refus || v_id::text; end if;
    -- (une règle de l'appli a dit non, « ACCES_TACHE » : ce changement-là seulement)
    exception when raise_exception then
      if sqlerrm in ('CHANGEMENT_INCONNU', 'QUAND') then raise; end if;
      v_refus := v_refus || v_id::text;
    end;
  end loop;
  return jsonb_build_object('faits', to_jsonb(v_faits), 'refus', to_jsonb(v_refus));
end;
$$;

revoke execute on function public.widget_noter(text, jsonb), public.widget_siri_etat(text), public.widget_changer(text, jsonb) from public, anon, authenticated;
-- Siri n'a pas de session : il se présente avec sa clé, comme les widgets
grant execute on function public.widget_noter(text, jsonb), public.widget_siri_etat(text), public.widget_changer(text, jsonb) to anon, authenticated;
notify pgrst, 'reload schema';
