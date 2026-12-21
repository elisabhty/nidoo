-- Retrait de quatre jeux (Elisa, 21 déc. 2026 : « Enlève le jeu chifoumi et qui de nous, qui l’a écrit, deux vérités »,
-- puis « Oui supprime supa ») : leurs tables, leurs fonctions, leurs parties en cours, et leur place dans les contrôles.

-- 1. Chifoumi : ses deux tables (vides) et sa fonction
alter publication supabase_realtime drop table public.chifoumi_parties;
drop function public.chifoumi(uuid, uuid, text, integer, text);
drop table private.chifoumi_coups;
drop table public.chifoumi_parties;

-- 2. « Qui de nous ? » : ses parties (leurs secrets partent avec), son coup, et sa place dans les parties
delete from public.parties where kind = 'quidenous';
alter table public.parties drop constraint parties_kind_check;
alter table public.parties add constraint parties_kind_check
  check (kind = any (array['bataille', 'dessin', 'annee', 'telephone', 'tour', 'moitie']));

-- 3. « Qui l'a écrit ? » et « Deux vérités, un mensonge » : leurs salons (réponses et secrets partent avec), et leur
-- place dans les soirées en direct
delete from public.soirees where jeu in ('ecrit', 'verites');
alter table public.soirees drop constraint soirees_jeu_check;
alter table public.soirees add constraint soirees_jeu_check
  check (jeu = any (array['avoues', 'classe', 'roles', 'grave', 'connait', 'probable', 'trio', 'dilemme']));

-- 4. Les fonctions des parties et des soirées, sans ces jeux
CREATE OR REPLACE FUNCTION public.act_partie(p_partie uuid, p_action jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  pa public.parties%rowtype;
  sec jsonb;
  me uuid;
  side int;
begin
  select * into pa from public.parties where id = p_partie for update;
  if not found then raise exception 'PARTIE_INCONNUE'; end if;
  me := private.my_member(pa.family_id);
  side := array_position(pa.players, me);
  if me is null or side is null then raise exception 'PAS_JOUEUR'; end if;
  if pa.status <> 'en_cours' then raise exception 'PARTIE_FINIE'; end if;
  select data into sec from private.partie_secrets where partie_id = pa.id for update;
  -- à la tour, le panda joue par le téléphone d'un joueur (c'est là que tourne la physique)
  if pa.kind = 'tour' and p_action ->> 'pour' = 'panda' then
    if pa.turn is distinct from '00000000-0000-4000-8000-00000000da7a'::uuid then raise exception 'PAS_TON_TOUR'; end if;
    return private.act_tour(pa, '00000000-0000-4000-8000-00000000da7a'::uuid, array_position(pa.players, '00000000-0000-4000-8000-00000000da7a'::uuid), p_action);
  end if;
  return case pa.kind
    when 'bataille' then private.act_bataille(pa, sec, me, side, p_action)
    when 'dessin' then private.act_dessin(pa, sec, me, side, p_action)
    when 'annee' then private.act_annee(pa, sec, me, side, p_action)
    when 'tour' then private.act_tour(pa, me, side, p_action)
    when 'moitie' then private.act_moitie(pa, sec, me, side, p_action)
    else private.act_telephone(pa, sec, me, side, p_action)
  end;
end;
$function$;

CREATE OR REPLACE FUNCTION public.secret_partie(p_partie uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  pa public.parties%rowtype;
  sec jsonb;
  me uuid;
  side int;
  n int;
  k int;
  j int;
  etapes jsonb := '[]';
begin
  select * into pa from public.parties where id = p_partie;
  if not found then raise exception 'PARTIE_INCONNUE'; end if;
  me := private.my_member(pa.family_id);
  side := array_position(pa.players, me);
  if me is null or side is null then return '{}'; end if;
  select data into sec from private.partie_secrets where partie_id = pa.id;
  n := cardinality(pa.players);
  if pa.kind = 'bataille' then
    return jsonb_build_object('flotte', sec -> ('f' || side));
  elsif pa.kind = 'dessin' then
    if pa.status = 'en_cours' and pa.state ->> 'phase' = 'dessin' and pa.turn = me then
      return jsonb_build_object('mot', sec ->> 'mot');
    end if;
    return '{}';
  elsif pa.kind = 'tour' then
    return '{}';
  elsif pa.kind = 'moitie' then
    -- mes moitiés pas encore recollées (celles des dessins que l'autre n'a pas encore faits)
    for k in jsonb_array_length(pa.state -> 'reveles') .. (pa.state -> 'faits' ->> (side - 1))::int - 1 loop
      etapes := etapes || jsonb_build_array(jsonb_build_object('k', k, 'd', sec -> 'm' -> k -> ((k + side - 1) % 2)));
    end loop;
    return jsonb_build_object('moities', etapes);
  elsif pa.kind = 'annee' then
    if side = 1 then return jsonb_build_object('annees', sec -> 'annees'); end if;
    return jsonb_build_object('mes', sec -> 'reponses' -> me::text);
  end if;
  if pa.status <> 'en_cours' then return '{}'; end if;
  for k in 0..n - 1 loop
    j := (pa.state -> 'avance' ->> k)::int;
    if j < n and pa.players[((k + j) % n) + 1] = me then
      etapes := etapes || jsonb_build_array(jsonb_build_object('k', k, 'j', j, 'avant', case when j > 0 then sec -> 'carnets' -> k -> (j - 1) -> 'v' end));
    end if;
  end loop;
  return jsonb_build_object('etapes', etapes);
end;
$function$;

CREATE OR REPLACE FUNCTION public.start_partie(p_family uuid, p_kind text, p_players uuid[], p_setup jsonb DEFAULT '{}'::jsonb)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  me uuid := private.my_member(p_family);
  pl uuid[];
  x uuid;
  n int;
  pid uuid;
  st jsonb;
  sec jsonb := '{}';
  tour uuid;
  photos text[];
  an int := extract(year from now())::int;
begin
  if me is null then raise exception 'PAS_MEMBRE'; end if;
  if p_kind not in ('bataille', 'dessin', 'annee', 'telephone', 'tour', 'moitie') then raise exception 'JEU_INCONNU'; end if;
  pl := array[me];
  foreach x in array coalesce(p_players, '{}') loop
    if x is not null and not x = any (pl) then pl := pl || x; end if;
  end loop;
  if exists (
    select 1 from unnest(pl) y
    where not (p_kind = 'tour' and y = '00000000-0000-4000-8000-00000000da7a'::uuid)
      and not exists (select 1 from public.members m where m.id = y and m.family_id = p_family and m.user_id is not null)
  ) then
    raise exception 'ADVERSAIRE_INCONNU';
  end if;
  n := cardinality(pl);
  if (p_kind in ('bataille', 'dessin', 'tour', 'moitie') and n <> 2)
     or (p_kind = 'annee' and n not between 2 and 8)
     or (p_kind = 'telephone' and n not between 3 and 8) then
    raise exception 'JOUEURS';
  end if;
  if (select count(*) from public.parties p where p.family_id = p_family and p.status = 'en_cours') >= 40 then
    raise exception 'TROP_DE_PARTIES';
  end if;

  if p_kind = 'bataille' then
    st := jsonb_build_object('phase', 'placement', 'pret', '[false, false]'::jsonb,
      'b1', (select jsonb_agg(0) from generate_series(1, 64)), 'b2', (select jsonb_agg(0) from generate_series(1, 64)),
      's1', '[]'::jsonb, 's2', '[]'::jsonb);
    sec := jsonb_build_object('f1', private.bataille_flotte(), 'f2', private.bataille_flotte());
  elsif p_kind = 'dessin' then
    st := jsonb_build_object('n', 4, 'i', 0, 'phase', 'dessin', 'dessin', null, 'essais', '[]'::jsonb, 'rondes', '[]'::jsonb, 'trouves', 0);
    sec := jsonb_build_object('mot', private.mot_au_hasard());
    tour := me;
  elsif p_kind = 'annee' then
    select array_agg(v order by o) into photos from jsonb_array_elements_text(p_setup -> 'photos') with ordinality t(v, o);
    if coalesce(cardinality(photos), 0) not between 1 and 5
       or jsonb_typeof(p_setup -> 'annees') <> 'array' or jsonb_array_length(p_setup -> 'annees') <> cardinality(photos)
       or exists (select 1 from jsonb_array_elements(p_setup -> 'annees') y where jsonb_typeof(y) <> 'number' or y::int not between 1850 and an) then
      raise exception 'ANNEE_INVALIDE';
    end if;
    if (select count(*) from storage.objects o
        where o.bucket_id = 'jeux' and o.name = any (photos) and o.name like p_family::text || '/%') <> cardinality(photos) then
      raise exception 'PHOTO_INCONNUE';
    end if;
    st := jsonb_build_object('photos', to_jsonb(photos), 'fait', '[]'::jsonb);
    sec := jsonb_build_object('annees', p_setup -> 'annees', 'reponses', '{}'::jsonb);
  elsif p_kind = 'tour' then
    st := jsonb_build_object('pieces', '[]'::jsonb, 'prochaine', floor(random() * 9)::int);
    tour := me;
  elsif p_kind = 'moitie' then
    st := jsonb_build_object('sujets', (select jsonb_agg(t.sujet) from (select u.sujet from unnest(private.sujets_moitie()) as u(sujet) order by random() limit 3) t),
      'faits', '[0, 0]'::jsonb, 'reveles', '[]'::jsonb);
    sec := jsonb_build_object('m', '[[null, null], [null, null], [null, null]]'::jsonb);
  else
    st := jsonb_build_object('avance', (select jsonb_agg(0) from generate_series(1, n)));
    sec := jsonb_build_object('carnets', (select jsonb_agg('[]'::jsonb) from generate_series(1, n)));
  end if;

  insert into public.parties (family_id, kind, players, turn, state) values (p_family, p_kind, pl, tour, st) returning id into pid;
  insert into private.partie_secrets (partie_id, data) values (pid, sec);
  return pid;
end;
$function$;

CREATE OR REPLACE FUNCTION private.soiree_contenu_ok(p_jeu text, c jsonb)
 RETURNS boolean
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO ''
AS $function$
declare
  liste text;
  long int;
  n int := 3;
begin
  if c is null or jsonb_typeof(c) <> 'object' or octet_length(c::text) > 1500 then return false; end if;
  if c ? 'amb' and (jsonb_typeof(c -> 'amb') <> 'string' or char_length(c ->> 'amb') > 20) then return false; end if;
  if c ? 'n' and jsonb_typeof(c -> 'n') <> 'number' then return false; end if;
  if p_jeu in ('avoues', 'grave', 'roles', 'connait', 'probable') then
    if jsonb_typeof(c -> 'q') is distinct from 'string' or char_length(btrim(c ->> 'q')) not between 3 and 160 then return false; end if;
  end if;
  if p_jeu in ('avoues', 'grave', 'probable') then return true; end if;
  if p_jeu = 'connait' then
    return jsonb_typeof(c -> 'vedette') = 'string'
      and (c ->> 'vedette') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';
  end if;
  if p_jeu = 'classe' then
    if jsonb_typeof(c -> 'titre') is distinct from 'string' or char_length(btrim(c ->> 'titre')) not between 3 and 60 then return false; end if;
    liste := 'items'; long := 100;
  elsif p_jeu = 'roles' then
    liste := 'roles'; long := 50;
  elsif p_jeu = 'trio' then
    liste := 'items'; long := 60;
  elsif p_jeu = 'dilemme' then
    liste := 'items'; long := 100; n := 2;
  else
    return false;
  end if;
  if jsonb_typeof(c -> liste) is distinct from 'array' then return false; end if;
  if jsonb_array_length(c -> liste) <> n then return false; end if;
  return not exists (
    select 1 from jsonb_array_elements(c -> liste) x
    where jsonb_typeof(x) <> 'string' or char_length(btrim(x #>> '{}')) not between 2 and long
  );
end $function$;

CREATE OR REPLACE FUNCTION private.soiree_valeur_ok(p_jeu text, v jsonb, p_joueurs uuid[])
 RETURNS boolean
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO ''
AS $function$
declare
  ids text[];
begin
  if v is null then return false; end if;
  if p_jeu = 'avoues' then return jsonb_typeof(v) = 'boolean'; end if;
  if p_jeu = 'grave' then return jsonb_typeof(v) = 'number' and (v #>> '{}') ~ '^(10|[0-9])$'; end if;
  if p_jeu = 'dilemme' then return jsonb_typeof(v) = 'number' and (v #>> '{}') in ('0', '1'); end if;
  if p_jeu = 'probable' then
    return jsonb_typeof(v) = 'string'
      and (v #>> '{}') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      and (v #>> '{}')::uuid = any (p_joueurs);
  end if;
  if p_jeu = 'connait' then return jsonb_typeof(v) = 'string' and char_length(btrim(v #>> '{}')) between 1 and 45; end if;
  if jsonb_typeof(v) <> 'array' then return false; end if;
  if jsonb_array_length(v) <> 3 then return false; end if;
  if p_jeu in ('classe', 'trio') then
    if exists (select 1 from jsonb_array_elements(v) x where jsonb_typeof(x) <> 'number') then return false; end if;
    return (select array_agg(x #>> '{}' order by x #>> '{}') from jsonb_array_elements(v) x) = array['1', '2', '3'];
  end if;
  if p_jeu = 'roles' then
    if exists (
      select 1 from jsonb_array_elements(v) x
      where jsonb_typeof(x) <> 'string' or (x #>> '{}') !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    ) then return false; end if;
    select array_agg(x #>> '{}') into ids from jsonb_array_elements(v) x;
    if exists (select 1 from unnest(ids) i where not (i::uuid = any (p_joueurs))) then return false; end if;
    return cardinality(p_joueurs) < 3 or (select count(distinct i) from unnest(ids) i) = 3;
  end if;
  return false;
end $function$;

CREATE OR REPLACE FUNCTION private.soiree_vote_ok(p_jeu text, v jsonb, p_vue jsonb, p_secret jsonb, p_contenu jsonb, p_moi uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO ''
AS $function$
begin
  if v is null then return false; end if;
  if p_jeu = 'connait' then
    if (p_contenu ->> 'vedette') is distinct from p_moi::text then return false; end if;
    if jsonb_typeof(v) <> 'array' or jsonb_array_length(v) > 12 then return false; end if;
    return not exists (
      select 1 from jsonb_array_elements(v) x
      where jsonb_typeof(x) <> 'string' or not (coalesce(p_vue -> 'reponses', '{}') ? (x #>> '{}')) or (x #>> '{}') = p_moi::text
    );
  end if;
  return false;
end $function$;

CREATE OR REPLACE FUNCTION private.soiree_etape2(p_id uuid)
 RETURNS soirees
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  s public.soirees;
  v jsonb;
  sec jsonb;
begin
  select * into s from public.soirees where id = p_id;
  -- « Qui me connaît ? » : la vedette voit les réponses de chacun
  select jsonb_build_object('reponses', coalesce(jsonb_object_agg(membre::text, valeur), '{}'::jsonb)), '{}'::jsonb
  into v, sec from private.soiree_reponses where soiree = s.id and manche = s.manche and etape = 1;
  insert into private.soiree_secrets (soiree, manche, secret) values (s.id, s.manche, sec)
  on conflict (soiree, manche) do update set secret = excluded.secret;
  update public.soirees set etape = 2, vue = v, ont_repondu = '{}', revision = revision + 1, maj = now()
  where id = s.id returning * into s;
  return s;
end $function$;

CREATE OR REPLACE FUNCTION private.soiree_suite(p_id uuid)
 RETURNS soirees
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  s public.soirees;
begin
  select * into s from public.soirees where id = p_id;
  if s.jeu <> 'connait' then
    select * into s from private.soiree_reveler(p_id);
  elsif s.etape = 1 then
    select * into s from private.soiree_etape2(p_id);
  else
    select * into s from private.soiree_finir(p_id);
  end if;
  return s;
end $function$;

CREATE OR REPLACE FUNCTION public.soiree(p_famille uuid, p_jeu text, p_action text, p_id uuid DEFAULT NULL::uuid, p_manche integer DEFAULT NULL::integer, p_valeur jsonb DEFAULT NULL::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  moi uuid := private.my_member(p_famille);
  s public.soirees;
  deux_temps boolean := p_jeu = 'connait';
  sec jsonb;
begin
  if moi is null then raise exception 'PAS_MEMBRE'; end if;
  if p_jeu is null or p_jeu not in ('avoues', 'classe', 'roles', 'grave', 'connait', 'probable', 'trio', 'dilemme') then
    raise exception 'JEU_INCONNU';
  end if;

  if p_action = 'entrer' then
    delete from public.soirees where family_id = p_famille and maj < now() - interval '2 days';
    select * into s from public.soirees
    where family_id = p_famille and jeu = p_jeu and maj > now() - interval '3 hours'
    order by maj desc limit 1 for update;
    if not found then
      if not private.soiree_contenu_ok(p_jeu, p_valeur) then raise exception 'CONTENU'; end if;
      insert into public.soirees (family_id, jeu, joueurs, contenu) values (p_famille, p_jeu, array[moi], p_valeur)
      returning * into s;
    elsif s.maj < now() - interval '15 minutes' then
      -- personne n'a joué depuis un quart d'heure : ceux d'avant sont partis, on repart d'une manche neuve
      if not private.soiree_contenu_ok(p_jeu, p_valeur) then raise exception 'CONTENU'; end if;
      delete from private.soiree_reponses where soiree = s.id;
      delete from private.soiree_secrets where soiree = s.id;
      update public.soirees set joueurs = array[moi], manche = manche + 1, contenu = p_valeur, ont_repondu = '{}',
        reponses = null, etape = 1, vue = null, revision = revision + 1, maj = now()
      where id = s.id returning * into s;
    elsif not moi = any (s.joueurs) then
      if cardinality(s.joueurs) >= 12 then raise exception 'SALON_PLEIN'; end if;
      update public.soirees set joueurs = joueurs || moi, revision = revision + 1, maj = now()
      where id = s.id returning * into s;
    end if;
    return private.soiree_vue(s, moi);
  end if;

  select * into s from public.soirees where id = p_id and family_id = p_famille and jeu = p_jeu for update;
  if not found then raise exception 'SALON_INCONNU'; end if;
  -- un autre téléphone est passé avant : on renvoie le salon tel qu'il est
  if p_action in ('repondre', 'reveler', 'suivante') and p_manche is distinct from s.manche then
    return private.soiree_vue(s, moi);
  end if;

  case p_action
  when 'repondre' then
    if s.reponses is null then
      if not moi = any (s.joueurs) then
        if cardinality(s.joueurs) >= 12 then raise exception 'SALON_PLEIN'; end if;
        s.joueurs := s.joueurs || moi;
      end if;
      if deux_temps and s.etape = 2 then
        select secret into sec from private.soiree_secrets where soiree = s.id and manche = s.manche;
        if not private.soiree_vote_ok(p_jeu, p_valeur, s.vue, sec, s.contenu, moi) then raise exception 'COUP_INTERDIT'; end if;
      elsif not private.soiree_valeur_ok(p_jeu, p_valeur, s.joueurs) then
        raise exception 'COUP_INTERDIT';
      end if;
      insert into private.soiree_reponses (soiree, manche, etape, membre, valeur) values (s.id, s.manche, s.etape, moi, p_valeur)
      on conflict (soiree, manche, etape, membre) do update set valeur = excluded.valeur;
      update public.soirees
      set joueurs = s.joueurs,
          ont_repondu = case when moi = any (ont_repondu) then ont_repondu else ont_repondu || moi end,
          revision = revision + 1, maj = now()
      where id = s.id returning * into s;
      if p_jeu = 'connait' and s.etape = 2 then
        -- la vedette a validé les bonnes réponses : c'est fini
        select * into s from private.soiree_finir(s.id);
      elsif cardinality(s.joueurs) >= 2 and s.joueurs <@ s.ont_repondu then
        select * into s from private.soiree_suite(s.id);
      end if;
    end if;
  when 'reveler' then
    if s.reponses is null then
      if deux_temps and s.etape = 1 then
        -- passer aux votes : il faut au moins deux réponses
        if (select count(*) from private.soiree_reponses where soiree = s.id and manche = s.manche and etape = 1) >= 2 then
          select * into s from private.soiree_etape2(s.id);
        end if;
      else
        select * into s from private.soiree_suite(s.id);
      end if;
    end if;
  when 'suivante' then
    if not private.soiree_contenu_ok(p_jeu, p_valeur) then raise exception 'CONTENU'; end if;
    delete from private.soiree_reponses where soiree = s.id;
    delete from private.soiree_secrets where soiree = s.id;
    update public.soirees
    set manche = manche + 1, contenu = p_valeur, ont_repondu = '{}', reponses = null, etape = 1, vue = null,
        joueurs = case when moi = any (joueurs) then joueurs else joueurs || moi end,
        revision = revision + 1, maj = now()
    where id = s.id returning * into s;
  when 'quitter' then
    update public.soirees set joueurs = array_remove(joueurs, moi), revision = revision + 1, maj = now()
    where id = s.id returning * into s;
    -- le dernier qui n'avait pas répondu s'en va : les autres passent à la suite
    if s.reponses is null and cardinality(s.joueurs) > 0 and cardinality(s.ont_repondu) > 0 and s.joueurs <@ s.ont_repondu
       and not (p_jeu = 'connait' and s.etape = 2) then
      if deux_temps and s.etape = 1
         and (select count(*) from private.soiree_reponses where soiree = s.id and manche = s.manche and etape = 1) < 2 then
        null;
      else
        select * into s from private.soiree_suite(s.id);
      end if;
    end if;
  when 'lire' then
    null;
  else
    raise exception 'ACTION_INCONNUE';
  end case;
  return private.soiree_vue(s, moi);
end $function$;

drop function private.act_quidenous(public.parties, jsonb, uuid, jsonb);
