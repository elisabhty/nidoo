-- NIDOO — le potager est effacé de la base (Elisa, 20 déc. : « oui, efface », après son retrait de l'appli et des
-- widgets). Ses parcelles, ses arrosages, les graines, l'engrais et le panier du placard, la décoration « Petit potager »
-- et ses soins s'en vont, avec ses tables et ses fonctions. L'historique des étoiles (star_log) reste tel quel.

-- les soins : sans le potager
create or replace function public.care_item(p_family uuid, p_key text)
 returns integer
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare
  mid uuid := private.my_member(p_family);
  amount int := case p_key when 'compagnon' then 3 when 'cabane' then 3 when 'fleurs' then 1 end;
  today date := (now() at time zone 'Europe/Paris')::date;
begin
  if mid is null then raise exception 'PAS_MEMBRE'; end if;
  if amount is null then raise exception 'PAS_DE_SOIN'; end if;
  if p_key = 'compagnon' then
    if not exists (select 1 from public.pets p where p.family_id = p_family) then raise exception 'PAS_DE_COMPAGNON'; end if;
  elsif not exists (select 1 from public.house_items h where h.family_id = p_family and h.item_key = p_key) then
    raise exception 'PAS_INSTALLE';
  end if;
  insert into public.house_care (family_id, item_key, day, member_id) values (p_family, p_key, today, mid)
  on conflict do nothing;
  if not found then raise exception 'DEJA_FAIT'; end if;
  if p_key in ('compagnon', 'cabane') then
    update public.families set food = food - 1 where id = p_family and food > 0;
    if not found then raise exception 'PLUS_DE_CROQUETTES'; end if;
  end if;
  if p_key = 'compagnon' then
    update public.pets set love = love + 2 where family_id = p_family;
  end if;
  perform private.award(p_family, mid, 'soin:' || p_key, amount);
  return amount;
end;
$function$;

-- les gestes des widgets : sans arroser ni récolter
create or replace function public.widget_agir(p_key text, p_action text, p_args jsonb default '{}'::jsonb)
 returns jsonb
 language plpgsql
 security definer
 set search_path to ''
as $function$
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
          or k.member_id = any(i.aussi_a) or (i.visibilite = 'selection' and k.member_id = any(i.visible_par)));
    if not found then raise exception 'TACHE_INCONNUE'; end if;

  elsif p_action = 'humeur' then
    v_txt := a ->> 'h';
    if v_txt is not null and v_txt not in ('heureux', 'serein', 'motive', 'fete', 'fatigue', 'stresse', 'nostalgique', 'triste') then
      raise exception 'HUMEUR_INCONNUE';
    end if;
    -- la même humeur qu'hier : on la repose, pour qu'elle soit bien celle d'aujourd'hui
    if v_txt is not null and exists (
      select 1 from public.members m
      where m.id = k.member_id and m.mood = v_txt
        and (m.mood_at at time zone 'Europe/Paris')::date < (now() at time zone 'Europe/Paris')::date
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

-- les données
delete from public.house_care where item_key = 'potager';
delete from public.family_stock where item_key like 'graines:%' or item_key = 'engrais' or item_key like 'panier:%';
delete from public.house_items where item_key = 'potager';
delete from public.house_catalog where key = 'potager';
delete from private.shop_catalog where key like 'graines:%' or key = 'engrais';

-- les fonctions et les tables
drop function if exists public.arroser_potager(uuid);
drop function if exists public.fertilize(uuid);
drop function if exists public.harvest(uuid, integer);
drop function if exists public.plant_seed(uuid, integer, text);
drop function if exists public.utiliser_recolte(uuid, text);
drop function if exists private.widget_potager(uuid, uuid);
drop function if exists private.plant_info(text);
drop table if exists public.garden_water;
drop table if exists public.garden_plots;
