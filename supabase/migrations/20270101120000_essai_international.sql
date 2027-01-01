-- L'essai international du 1er janvier 2027 : ce que les widgets et Siri comptaient autrement que l'appli d'un bout du monde à l'autre, ou
-- à plusieurs. Trois fonctions refaites, rien d'autre ne change (ni table, ni droit).
--   private.evenement_prochain : un anniversaire noté en Californie restait au bon jour partout, sauf à quinze heures de là.
--   public.widget_noter : deux enfants, la même tâche ou le même rendez-vous : les deux se notent.
--   public.widget_agir : une tâche cochée par deux personnes à la fois reste à la première.

CREATE OR REPLACE FUNCTION private.evenement_prochain(p_starts timestamp with time zone, p_ends_on date, p_all_day boolean, p_rythme text, p_fuseau text, p_ici text, p_jour date)
 RETURNS TABLE(debut timestamp without time zone, duree integer)
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
AS $function$
declare
  z text := p_ici;
  l timestamp := p_starts at time zone p_ici;
  u timestamp := p_starts at time zone 'UTC';
  n timestamp;
begin
  if p_all_day then
    -- une journée entière est rangée à 9 h de là où on l'a notée : lue de très loin, elle changerait de jour. Minuit ici ne dit rien :
    -- 9 h à Los Angeles, c'est minuit à Manille, et l'anniversaire y passait au lendemain (le même calcul que vraiJour, src/lib/fuseau.ts)
    if not (extract(minute from l) = 0 and extract(hour from l) = 9) then
      l := (u::date + case when extract(hour from u) >= 20 then 1 else 0 end) + time '09:00';
    end if;
  elsif p_rythme is not null and p_fuseau is not null and p_fuseau <> p_ici then
    -- ce qui revient garde son heure de là-bas toute l'année ; un fuseau inconnu ne doit pas casser le widget
    begin
      l := p_starts at time zone p_fuseau;
      z := p_fuseau;
    exception when others then null;
    end;
  end if;
  duree := greatest(0, coalesce(p_ends_on - l::date, 0));
  n := private.evenement_fois(l, duree, p_rythme, case when z = p_ici then p_jour else ((p_jour::timestamp at time zone p_ici) at time zone z)::date - 1 end);
  for i in 1..4 loop
    debut := case when z = p_ici then n else (n at time zone z) at time zone p_ici end;
    exit when z = p_ici or debut::date + duree >= p_jour;
    n := private.evenement_fois(l, duree, p_rythme, n::date + duree + 1);
  end loop;
  return next;
end;
$function$;

CREATE OR REPLACE FUNCTION public.widget_noter(p_key text, p_lignes jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
          -- « Léa range sa chambre », puis « Tom range sa chambre » : deux tâches (la seconde se perdait) ; personne de nommé : la même
          and (cardinality(v_qui) = 0 or (v_qui @> array_remove(array[i.assigned_to] || i.aussi_a, null) and array_remove(array[i.assigned_to] || i.aussi_a, null) @> v_qui))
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
          -- le dentiste de Léa et celui de Tom, à la même heure : deux rendez-vous
          and (cardinality(v_qui) = 0 or cardinality(e.members) = 0 or e.members && v_qui)
          -- un anniversaire est noté à sa naissance : c'est le jour de l'année qui compte. Le reste : le même jour et la même heure, ou
          -- toute la journée (28 déc. : le dentiste de 16 h se perdait quand il y en avait un à 9 h).
          and case when (l ->> 'kind') = 'anniversaire' then to_char(e.starts_at at time zone private.fuseau_de(k.family_id), 'MM-DD') = to_char(v_quand at time zone private.fuseau_de(k.family_id), 'MM-DD')
            else (e.starts_at at time zone private.fuseau_de(k.family_id))::date = (v_quand at time zone private.fuseau_de(k.family_id))::date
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

CREATE OR REPLACE FUNCTION public.widget_agir(p_key text, p_action text, p_args jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  k private.widget_keys := private.widget_qui(p_key);
  a jsonb := coalesce(p_args, '{}'::jsonb);
  v_id uuid;
  v_txt text;
  v_n int;
  v_fait boolean;
begin
  -- Les fonctions de l'appli (jouer un coup, donner une friandise…) reconnaissent la personne à son compte :
  -- le temps de cet appel, et de lui seul, on est cette personne.
  perform set_config('request.jwt.claims', jsonb_build_object('sub', k.user_id, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', k.user_id::text, true);

  if p_action = 'attention' then
    v_id := (a ->> 'a')::uuid;
    v_txt := a ->> 'k';
    if v_txt is null or v_txt not in ('coeur', 'calin', 'courage', 'bisou') then raise exception 'ATTENTION_INCONNUE'; end if;
    if v_id is null or v_id = k.member_id
       or not exists (select 1 from public.members m where m.id = v_id and m.family_id = k.family_id) then
      raise exception 'PROCHE_INCONNU';
    end if;
    -- un bouton sous le pouce d'un enfant : pas plus de 20 attentions en dix minutes
    if (select count(*) from public.thoughts t
        where t.family_id = k.family_id and t.from_member = k.member_id and t.created_at > now() - interval '10 minutes') >= 20 then
      raise exception 'DOUCEMENT';
    end if;
    insert into public.thoughts (family_id, from_member, to_member, kind) values (k.family_id, k.member_id, v_id, v_txt);

  elsif p_action = 'en_route' then
    -- « Je suis en route » : le même petit mot à chacun de ses proches qui a un téléphone (le widget l'écrit, avec
    -- l'heure d'arrivée s'il la connaît ; sinon « Je suis en route 🚗 »)
    v_txt := left(btrim(coalesce(a ->> 'm', '')), 140);
    if v_txt = '' then v_txt := 'Je suis en route' || chr(160) || '🚗'; end if;
    if (select count(*) from public.thoughts t
        where t.family_id = k.family_id and t.from_member = k.member_id and t.created_at > now() - interval '10 minutes') >= 20 then
      raise exception 'DOUCEMENT';
    end if;
    insert into public.thoughts (family_id, from_member, to_member, kind, message)
    select k.family_id, k.member_id, m.id, 'mot', v_txt
    from public.members m
    where m.family_id = k.family_id and m.id <> k.member_id and m.user_id is not null;
    if not found then raise exception 'PERSONNE_A_PREVENIR'; end if;

  elsif p_action = 'tache' then
    v_fait := coalesce((a ->> 'fait')::boolean, true);
    update public.list_items i
      set done = v_fait, done_by = case when v_fait then k.member_id end
      where i.id = (a ->> 'id')::uuid and i.family_id = k.family_id
        and (i.visibilite = 'famille' or k.member_id in (i.created_by, i.assigned_to)
          or k.member_id = any(i.aussi_a) or (i.visibilite = 'selection' and k.member_id = any(i.visible_par)))
        -- un proche vient de la cocher, ce widget ne le savait pas encore : c'est lui qui l'a faite
        and i.done is distinct from v_fait;
    if not found and not exists (select 1 from public.list_items i where i.id = (a ->> 'id')::uuid and i.family_id = k.family_id
      and (i.visibilite = 'famille' or k.member_id in (i.created_by, i.assigned_to)
        or k.member_id = any(i.aussi_a) or (i.visibilite = 'selection' and k.member_id = any(i.visible_par)))) then raise exception 'TACHE_INCONNUE'; end if;

  elsif p_action = 'humeur' then
    v_txt := a ->> 'h';
    if v_txt is not null and v_txt not in ('heureux', 'serein', 'motive', 'fete', 'fatigue', 'stresse', 'nostalgique', 'triste') then
      raise exception 'HUMEUR_INCONNUE';
    end if;
    -- la même humeur qu'hier : on la repose, pour qu'elle soit bien celle d'aujourd'hui
    if v_txt is not null and exists (
      select 1 from public.members m
      where m.id = k.member_id and m.mood = v_txt
        and (m.mood_at at time zone private.fuseau_de(k.family_id))::date < private.jour_de(k.family_id)
    ) then
      update public.members set mood = null, mood_note = null where id = k.member_id;
    end if;
    update public.members set mood = v_txt, mood_note = null where id = k.member_id;

  elsif p_action = 'jeu_lancer' then
    v_txt := a ->> 'k';
    if v_txt is null or v_txt not in ('morpion', 'puissance4') then raise exception 'JEU_INCONNU'; end if;
    perform public.start_game(k.family_id, v_txt, (a ->> 'a')::uuid, null);

  elsif p_action = 'jeu_coup' then
    v_id := (a ->> 'id')::uuid;
    if not exists (select 1 from public.games g where g.id = v_id and g.family_id = k.family_id) then raise exception 'PARTIE_INCONNUE'; end if;
    perform public.play_game(v_id, (a ->> 'c')::int);

  elsif p_action = 'friandise' then
    perform public.give_treat(k.family_id);

  elsif p_action = 'soin' then
    v_txt := a ->> 'g';
    v_fait := true;
    if a ->> 'n' is not null then
      update private.widget_keys w
        set soins = (w.soins || (a ->> 'n')::bigint)[greatest(1, cardinality(w.soins) - 18):]
        where w.key_hash = k.key_hash and not (a ->> 'n')::bigint = any (w.soins);
      v_fait := found;
    end if;
    if v_fait then
      if v_txt = 'caresse' then perform public.pet_animal(k.family_id, 'compagnon');
      elsif v_txt = 'brosse' then perform public.brush_pet(k.family_id);
      elsif v_txt = 'jeu' then perform public.play_pet(k.family_id, coalesce(a ->> 'j', ''));
      elsif v_txt = 'repas' then perform public.care_item(k.family_id, 'compagnon');
      elsif v_txt = 'friandise' then perform public.give_treat(k.family_id);
      else raise exception 'ACTION_INCONNUE';
      end if;
    end if;

  elsif p_action = 'vote' then
    v_id := (a ->> 'id')::uuid;
    v_n := (a ->> 'c')::int;
    if v_n is null or not exists (
      select 1 from public.moments mo
      where mo.id = v_id and mo.family_id = k.family_id and mo.poll_options is not null
        and v_n between 0 and array_length(mo.poll_options, 1) - 1
    ) then
      raise exception 'SONDAGE_INVALIDE';
    end if;
    insert into public.poll_votes (moment_id, family_id, member_id, option_index) values (v_id, k.family_id, k.member_id, v_n)
      on conflict (moment_id, member_id) do update set option_index = excluded.option_index;

  else
    raise exception 'ACTION_INCONNUE';
  end if;

  return private.widget_etat(k.family_id, k.member_id);
end;
$function$;
