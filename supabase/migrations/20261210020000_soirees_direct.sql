-- Les jeux de soirée en direct (Elisa, 10 décembre : ses maquettes « T’avoues ou pas ? », « Classe-moi ça ! »,
-- « Donne les rôles » et « Grave à combien ? », avec « Temps réel ») : chacun joue sur son téléphone, dans le salon
-- de la famille pour ce jeu. Chaque réponse reste cachée (private.soiree_reponses) jusqu’à ce que tous les joueurs
-- aient répondu, ou qu’on révèle sans attendre ; la base recopie alors les réponses dans le salon, que tous reçoivent
-- en direct (supabase_realtime). On voit seulement qui a déjà répondu (ont_repondu), jamais quoi, avant la révélation.

create table public.soirees (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families on delete cascade,
  jeu text not null check (jeu in ('avoues', 'classe', 'roles', 'grave')),
  joueurs uuid[] not null default '{}' check (cardinality(joueurs) <= 12),
  manche integer not null default 1,
  contenu jsonb not null,
  ont_repondu uuid[] not null default '{}',
  -- null tant que ce n'est pas révélé ; ensuite { membre: réponse }
  reponses jsonb,
  revision bigint not null default 0,
  maj timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index soirees_famille_jeu on public.soirees (family_id, jeu, maj desc);
alter table public.soirees enable row level security;
revoke all on public.soirees from public, anon, authenticated;
grant select on public.soirees to authenticated;
create policy soirees_famille on public.soirees for select to authenticated using (private.is_member(family_id));
alter publication supabase_realtime add table public.soirees;

create table private.soiree_reponses (
  soiree uuid not null references public.soirees on delete cascade,
  manche integer not null,
  membre uuid not null,
  valeur jsonb not null,
  primary key (soiree, manche, membre)
);
alter table private.soiree_reponses enable row level security;
revoke all on private.soiree_reponses from public, anon, authenticated;

-- Ce qu'on joue : la question (T'avoues, Grave), les 3 situations à classer et le titre de l'échelle (Classe-moi),
-- la situation et ses 3 rôles (Donne les rôles). Plus, pour l'appli, l'ambiance (amb) et le numéro (n).
create function private.soiree_contenu_ok(p_jeu text, c jsonb) returns boolean
language plpgsql immutable set search_path = '' as $$
declare
  liste text;
  long int;
begin
  if c is null or jsonb_typeof(c) <> 'object' or octet_length(c::text) > 1500 then return false; end if;
  if c ? 'amb' and (jsonb_typeof(c -> 'amb') <> 'string' or char_length(c ->> 'amb') > 20) then return false; end if;
  if c ? 'n' and jsonb_typeof(c -> 'n') <> 'number' then return false; end if;
  if p_jeu in ('avoues', 'grave', 'roles') then
    if jsonb_typeof(c -> 'q') is distinct from 'string' or char_length(btrim(c ->> 'q')) not between 3 and 160 then return false; end if;
  end if;
  if p_jeu in ('avoues', 'grave') then return true; end if;
  if p_jeu = 'classe' then
    if jsonb_typeof(c -> 'titre') is distinct from 'string' or char_length(btrim(c ->> 'titre')) not between 3 and 60 then return false; end if;
    liste := 'items'; long := 100;
  elsif p_jeu = 'roles' then
    liste := 'roles'; long := 50;
  else
    return false;
  end if;
  if jsonb_typeof(c -> liste) is distinct from 'array' then return false; end if;
  if jsonb_array_length(c -> liste) <> 3 then return false; end if;
  return not exists (
    select 1 from jsonb_array_elements(c -> liste) x
    where jsonb_typeof(x) <> 'string' or char_length(btrim(x #>> '{}')) not between 2 and long
  );
end $$;

-- Une réponse : avoué ou non (T'avoues), une note de 0 à 10 (Grave), le rang 1, 2 ou 3 de chaque situation
-- (Classe-moi), et un joueur du salon pour chaque rôle, trois différents dès qu'on est trois (Donne les rôles).
create function private.soiree_valeur_ok(p_jeu text, v jsonb, p_joueurs uuid[]) returns boolean
language plpgsql immutable set search_path = '' as $$
declare
  ids text[];
begin
  if v is null then return false; end if;
  if p_jeu = 'avoues' then return jsonb_typeof(v) = 'boolean'; end if;
  if p_jeu = 'grave' then return jsonb_typeof(v) = 'number' and (v #>> '{}') ~ '^(10|[0-9])$'; end if;
  if jsonb_typeof(v) <> 'array' then return false; end if;
  if jsonb_array_length(v) <> 3 then return false; end if;
  if p_jeu = 'classe' then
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

create function private.soiree_reveler(p_id uuid) returns public.soirees
language sql security definer set search_path = '' as $$
  update public.soirees s
  set reponses = coalesce((select jsonb_object_agg(r.membre::text, r.valeur) from private.soiree_reponses r
                           where r.soiree = s.id and r.manche = s.manche), '{}'::jsonb),
      revision = s.revision + 1, maj = now()
  where s.id = p_id
  returning *;
$$;

create function private.soiree_vue(s public.soirees, p_moi uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select to_jsonb(s) || jsonb_build_object('ma_reponse',
    (select r.valeur from private.soiree_reponses r where r.soiree = s.id and r.manche = s.manche and r.membre = p_moi));
$$;

-- entrer : rejoindre le salon de la famille pour ce jeu (ou l'ouvrir, avec p_valeur pour première manche) ;
-- repondre, reveler, suivante (p_valeur : la manche suivante) : sur la manche p_manche seulement, pour que deux
-- téléphones qui appuient en même temps ne sautent pas une manche ; quitter ; lire.
create function public.soiree(p_famille uuid, p_jeu text, p_action text, p_id uuid default null,
  p_manche integer default null, p_valeur jsonb default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  moi uuid := private.my_member(p_famille);
  s public.soirees;
begin
  if moi is null then raise exception 'PAS_MEMBRE'; end if;
  if p_jeu is null or p_jeu not in ('avoues', 'classe', 'roles', 'grave') then raise exception 'JEU_INCONNU'; end if;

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
      update public.soirees set joueurs = array[moi], manche = manche + 1, contenu = p_valeur, ont_repondu = '{}',
        reponses = null, revision = revision + 1, maj = now()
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
      if not private.soiree_valeur_ok(p_jeu, p_valeur, s.joueurs) then raise exception 'COUP_INTERDIT'; end if;
      insert into private.soiree_reponses (soiree, manche, membre, valeur) values (s.id, s.manche, moi, p_valeur)
      on conflict (soiree, manche, membre) do update set valeur = excluded.valeur;
      update public.soirees
      set joueurs = s.joueurs,
          ont_repondu = case when moi = any (ont_repondu) then ont_repondu else ont_repondu || moi end,
          revision = revision + 1, maj = now()
      where id = s.id returning * into s;
      if s.joueurs <@ s.ont_repondu then
        select * into s from private.soiree_reveler(s.id);
      end if;
    end if;
  when 'reveler' then
    if s.reponses is null then
      select * into s from private.soiree_reveler(s.id);
    end if;
  when 'suivante' then
    if not private.soiree_contenu_ok(p_jeu, p_valeur) then raise exception 'CONTENU'; end if;
    delete from private.soiree_reponses where soiree = s.id;
    update public.soirees
    set manche = manche + 1, contenu = p_valeur, ont_repondu = '{}', reponses = null,
        joueurs = case when moi = any (joueurs) then joueurs else joueurs || moi end,
        revision = revision + 1, maj = now()
    where id = s.id returning * into s;
  when 'quitter' then
    update public.soirees set joueurs = array_remove(joueurs, moi), revision = revision + 1, maj = now()
    where id = s.id returning * into s;
    -- le dernier qui n'avait pas répondu s'en va : les autres voient la révélation
    if s.reponses is null and cardinality(s.joueurs) > 0 and cardinality(s.ont_repondu) > 0 and s.joueurs <@ s.ont_repondu then
      select * into s from private.soiree_reveler(s.id);
    end if;
  when 'lire' then
    null;
  else
    raise exception 'ACTION_INCONNUE';
  end case;
  return private.soiree_vue(s, moi);
end $$;

revoke all on function private.soiree_contenu_ok(text, jsonb) from public, anon, authenticated;
revoke all on function private.soiree_valeur_ok(text, jsonb, uuid[]) from public, anon, authenticated;
revoke all on function private.soiree_reveler(uuid) from public, anon, authenticated;
revoke all on function private.soiree_vue(public.soirees, uuid) from public, anon, authenticated;
revoke all on function public.soiree(uuid, text, text, uuid, integer, jsonb) from public, anon;
grant execute on function public.soiree(uuid, text, text, uuid, integer, jsonb) to authenticated;
