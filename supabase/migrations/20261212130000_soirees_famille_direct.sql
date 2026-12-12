-- Les jeux de soirée passent tous en direct (Elisa, 12 déc. : « soit ils sont en solo, soit ils sont à plusieurs
-- en même temps, dans des salles en temps réel ») : « Qui est le plus susceptible de… », « Garde, échange ou
-- zappe ? » et « Tu préfères ? » ne se jouent plus en se passant un seul téléphone, mais dans le salon de la
-- famille, chacun sur le sien, comme « T'avoues ou pas ? ».
--   probable : la question (q) ; on vote pour un joueur du salon.
--   trio     : trois choses (items) ; à chacune son geste, 1 garde, 2 échange, 3 zappe, chacun une fois.
--   dilemme  : deux choix (items) ; on répond 0 ou 1.

alter table public.soirees drop constraint soirees_jeu_check;
alter table public.soirees add constraint soirees_jeu_check
  check (jeu in ('avoues', 'classe', 'roles', 'grave', 'ecrit', 'verites', 'connait', 'probable', 'trio', 'dilemme'));

create or replace function private.soiree_contenu_ok(p_jeu text, c jsonb) returns boolean
language plpgsql immutable set search_path = '' as $$
declare
  liste text;
  long int;
  n int := 3;
begin
  if c is null or jsonb_typeof(c) <> 'object' or octet_length(c::text) > 1500 then return false; end if;
  if c ? 'amb' and (jsonb_typeof(c -> 'amb') <> 'string' or char_length(c ->> 'amb') > 20) then return false; end if;
  if c ? 'n' and jsonb_typeof(c -> 'n') <> 'number' then return false; end if;
  if p_jeu in ('avoues', 'grave', 'roles', 'ecrit', 'verites', 'connait', 'probable') then
    if jsonb_typeof(c -> 'q') is distinct from 'string' or char_length(btrim(c ->> 'q')) not between 3 and 160 then return false; end if;
  end if;
  if p_jeu in ('avoues', 'grave', 'ecrit', 'verites', 'probable') then return true; end if;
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
end $$;

create or replace function private.soiree_valeur_ok(p_jeu text, v jsonb, p_joueurs uuid[]) returns boolean
language plpgsql immutable set search_path = '' as $$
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
  if p_jeu = 'ecrit' then return jsonb_typeof(v) = 'string' and char_length(btrim(v #>> '{}')) between 1 and 40; end if;
  if p_jeu = 'connait' then return jsonb_typeof(v) = 'string' and char_length(btrim(v #>> '{}')) between 1 and 45; end if;
  if p_jeu = 'verites' then
    if jsonb_typeof(v) <> 'object' or jsonb_typeof(v -> 'phrases') is distinct from 'array' then return false; end if;
    if jsonb_array_length(v -> 'phrases') <> 3 then return false; end if;
    if exists (select 1 from jsonb_array_elements(v -> 'phrases') x
               where jsonb_typeof(x) <> 'string' or char_length(btrim(x #>> '{}')) not between 2 and 80) then return false; end if;
    return jsonb_typeof(v -> 'mensonge') = 'number' and (v ->> 'mensonge') in ('0', '1', '2');
  end if;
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
end $$;

create or replace function public.soiree(p_famille uuid, p_jeu text, p_action text, p_id uuid default null,
  p_manche integer default null, p_valeur jsonb default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  moi uuid := private.my_member(p_famille);
  s public.soirees;
  deux_temps boolean := p_jeu in ('ecrit', 'verites', 'connait');
  sec jsonb;
begin
  if moi is null then raise exception 'PAS_MEMBRE'; end if;
  if p_jeu is null or p_jeu not in ('avoues', 'classe', 'roles', 'grave', 'ecrit', 'verites', 'connait', 'probable', 'trio', 'dilemme') then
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
end $$;
