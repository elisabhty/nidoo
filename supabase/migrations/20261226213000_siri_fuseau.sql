-- « Et Siri, c'est l'heure de Paris ou l'heure qu'on a choisie dans Nidoo ? » (Elisa, 26 déc.) : un rendez-vous dit à Siri garde
-- le fuseau de l'heure dite (public.events.fuseau, 20261226200000_evenement_fuseau.sql), et la famille lit les deux heures. La
-- même fonction qu'avant (20261226190000_siri_combien.sql), une seule colonne en plus : les applis d'avant, qui n'envoient pas
-- ce fuseau, ne voient aucune différence.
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
      -- le nom seul, sans sa quantité ni son pluriel : « Mangues · 3 » et « mangue », c'est le même article
      v_nom := regexp_replace(lower(split_part(v_titre, ' · ', 1)), '[sx]\M', '', 'g');
      if exists (
        select 1 from public.list_items i
        where i.family_id = k.family_id and i.kind = g and not i.done and i.echeance is not distinct from v_jour
          and (i.visibilite = 'famille' or k.member_id in (i.created_by, i.assigned_to))
          and regexp_replace(lower(split_part(i.title, ' · ', 1)), '[sx]\M', '', 'g') = v_nom
      ) then v_fait := false;
      elsif g = 'course' then
        insert into public.list_items (family_id, kind, title, created_by) values (k.family_id, 'course', v_titre, k.member_id);
      else
        insert into public.list_items (family_id, kind, title, created_by, assigned_to, aussi_a, echeance, repete, categorie)
        values (k.family_id, 'tache', v_titre, k.member_id, v_qui[1], coalesce(v_qui[2:], '{}'), v_jour, case when v_jour is not null then v_rep end, nullif(left(l ->> 'categorie', 60), ''));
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

revoke execute on function public.widget_noter(text, jsonb) from public, anon, authenticated;
-- Siri n'a pas de session : il se présente avec sa clé, comme les widgets
grant execute on function public.widget_noter(text, jsonb) to anon, authenticated;
