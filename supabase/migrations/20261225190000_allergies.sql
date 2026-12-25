-- Les allergies de chacun (Elisa, 25 déc.) : une information de santé, sur la fiche d'une personne.
--  · gardée seulement avec un accord (accord_le, accord_par) ;
--  · la personne qui l'écrit choisit qui la voit ; les autres savent seulement qu'elle existe (sinon « pas renseigné »
--    laisserait croire qu'il n'y a rien) ;
--  · écrite par soi-même, ou, pour un proche sans téléphone, par qui s'en occupe ou un responsable ;
--  · la table n'est jamais lue directement : tout passe par les trois fonctions plus bas.
-- Le contenu est décrit dans src/lib/allergies.ts.
create table public.allergies (
  member_id uuid primary key references public.members(id) on delete cascade,
  family_id uuid not null references public.families(id) on delete cascade,
  statut text not null check (statut in ('liste', 'aucune', 'inconnu')),
  liste jsonb not null default '[]'::jsonb check (jsonb_typeof(liste) = 'array' and pg_column_size(liste) < 6000),
  consigne text not null default '' check (char_length(consigne) <= 300),
  -- le contact prioritaire d'abord : {"m": membre} ou, pour quelqu'un qui n'est pas sur Nidoo, {"nom", "numero"}
  prevenir jsonb not null default '[]'::jsonb check (jsonb_typeof(prevenir) = 'array' and pg_column_size(prevenir) < 2000),
  visibilite text not null default 'prive' check (visibilite in ('famille', 'prive', 'selection')),
  visible_par uuid[] not null default '{}',
  created_by uuid references public.members(id) on delete set null,
  accord_par uuid references public.members(id) on delete set null,
  accord_le timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index allergies_famille on public.allergies(family_id);
create index allergies_auteur on public.allergies(created_by);
create index allergies_accord on public.allergies(accord_par);
alter table public.allergies enable row level security;
revoke all on public.allergies from public, anon, authenticated;

create function private.voit_allergies(a public.allergies, moi uuid) returns boolean
language sql immutable set search_path = '' as $$
  select moi is not null and (a.visibilite = 'famille' or a.created_by = moi or a.member_id = moi or (a.visibilite = 'selection' and moi = any(a.visible_par)));
$$;
revoke all on function private.voit_allergies(public.allergies, uuid) from public, anon, authenticated;

-- Je peux écrire cette fiche : la mienne, ou celle d'un proche sans téléphone dont je m'occupe (ou que je gère).
create function private.gere_allergies(p_membre uuid) returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare m public.members; moi uuid;
begin
  select * into m from public.members x where x.id = p_membre;
  moi := private.my_member(m.family_id);
  if m.id is null or moi is null then raise exception 'Non autorisé'; end if;
  if m.id <> moi and not (m.user_id is null and (m.managed_by = moi or private.is_admin(m.family_id))) then raise exception 'Non autorisé'; end if;
  return moi;
end;
$$;
revoke all on function private.gere_allergies(uuid) from public, anon, authenticated;

-- La maison relit ses préférences cuisine quand cette ligne change : elle relit les allergies avec.
create function private.allergies_signal(p_family uuid) returns void
language sql security definer set search_path = '' as $$
  insert into public.cuisine(family_id) values (p_family) on conflict (family_id) do update set updated_at = now();
$$;
revoke all on function private.allergies_signal(uuid) from public, anon, authenticated;

create function public.lire_allergies(p_family uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare moi uuid := private.my_member(p_family);
begin
  if moi is null then raise exception 'PAS_MEMBRE'; end if;
  return coalesce((
    select jsonb_agg(
      case when private.voit_allergies(a, moi) then jsonb_build_object(
        'membre', a.member_id, 'nom', m.display_name, 'statut', a.statut, 'liste', a.liste, 'consigne', a.consigne, 'prevenir', a.prevenir,
        'acces', jsonb_build_object('visibilite', a.visibilite, 'visible_par', to_jsonb(a.visible_par)), 'par', a.created_by, 'maj_le', a.updated_at)
      else jsonb_build_object(
        'membre', a.member_id, 'nom', m.display_name, 'statut', 'liste', 'liste', '[]'::jsonb, 'consigne', '', 'prevenir', '[]'::jsonb,
        'acces', jsonb_build_object('visibilite', 'prive', 'visible_par', '[]'::jsonb), 'par', a.created_by, 'maj_le', a.updated_at, 'masquee', true)
      end order by m.joined_at)
    from public.allergies a join public.members m on m.id = a.member_id where a.family_id = p_family), '[]'::jsonb);
end;
$$;

-- Les contacts, dans l'ordre choisi : ceux de la maison qui ont un téléphone (leur numéro n'est pas recopié : c'est celui
-- qu'ils donnent eux-mêmes), et ceux de l'extérieur, avec un nom et un numéro.
create function private.contacts_propres(p jsonb, fid uuid, p_membre uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare c jsonb; r jsonb := '[]'::jsonb;
begin
  if jsonb_typeof(p) is distinct from 'array' or jsonb_array_length(p) > 12 then raise exception 'CONTACT_INVALIDE'; end if;
  for c in select value from jsonb_array_elements(p) loop
    if c ? 'm' then
      if exists (select 1 from public.members m where m.id::text = c->>'m' and m.family_id = fid and m.user_id is not null and m.id <> p_membre)
        and not r @> jsonb_build_array(jsonb_build_object('m', c->>'m')) then r := r || jsonb_build_array(jsonb_build_object('m', c->>'m')); end if;
    else
      if coalesce(char_length(btrim(c->>'nom')), 0) not between 1 and 40 or coalesce(c->>'numero', '') !~ '^\+?[0-9]{6,16}$' then raise exception 'CONTACT_INVALIDE'; end if;
      if not r @> jsonb_build_array(jsonb_build_object('numero', c->>'numero')) then r := r || jsonb_build_array(jsonb_build_object('nom', btrim(c->>'nom'), 'numero', c->>'numero')); end if;
    end if;
  end loop;
  if jsonb_array_length(r) > 6 then raise exception 'CONTACT_INVALIDE'; end if;
  return r;
end;
$$;
revoke all on function private.contacts_propres(jsonb, uuid, uuid) from public, anon, authenticated;

create function public.garder_allergies(p_membre uuid, p_statut text, p_liste jsonb, p_consigne text, p_prevenir jsonb, p_visibilite text, p_visible_par uuid[]) returns void
language plpgsql security definer set search_path = '' as $$
declare
  moi uuid := private.gere_allergies(p_membre);
  fid uuid := (select m.family_id from public.members m where m.id = p_membre);
  avant public.allergies;
  propre jsonb := '[]'::jsonb;
  voient uuid[];
  proches jsonb;
  auteur uuid := moi;
  acces text := p_visibilite;
begin
  select * into avant from public.allergies a where a.member_id = p_membre for update;
  if avant.member_id is not null and not private.voit_allergies(avant, moi) then raise exception 'ALLERGIES_PRIVEES'; end if;
  if p_statut = 'liste' then
    if jsonb_typeof(p_liste) is distinct from 'array' or jsonb_array_length(p_liste) not between 1 and 30 then raise exception 'ALLERGIES_VIDES'; end if;
    if exists (select 1 from jsonb_array_elements(p_liste) x where jsonb_typeof(x) <> 'object' or coalesce(char_length(x->>'k'), 0) not between 1 and 40
      or coalesce(x->>'gravite', 'legere') not in ('severe', 'legere')) then raise exception 'ALLERGIES_VIDES'; end if;
    select jsonb_agg(jsonb_build_object('k', x->>'k', 'gravite', x->>'gravite')) into propre from jsonb_array_elements(p_liste) x;
  end if;
  proches := private.contacts_propres(coalesce(p_prevenir, '[]'::jsonb), fid, p_membre);
  voient := case when p_visibilite = 'selection' then coalesce((select array_agg(m.id) from public.members m where m.family_id = fid and m.user_id is not null and m.id = any(p_visible_par)), '{}') else '{}' end;
  -- seule la personne qui l'a écrite règle qui la voit (sauf si elle a quitté la maison)
  if avant.member_id is not null and avant.created_by is not null and avant.created_by <> moi then
    auteur := avant.created_by; acces := avant.visibilite; voient := avant.visible_par;
  end if;
  insert into public.allergies(member_id, family_id, statut, liste, consigne, prevenir, visibilite, visible_par, created_by, accord_par)
  values (p_membre, fid, p_statut, propre, btrim(coalesce(p_consigne, '')), proches, acces, voient, auteur, moi)
  on conflict (member_id) do update set statut = excluded.statut, liste = excluded.liste, consigne = excluded.consigne, prevenir = excluded.prevenir, visibilite = excluded.visibilite,
    visible_par = excluded.visible_par, created_by = excluded.created_by, accord_par = excluded.accord_par, accord_le = now(), updated_at = now();
  perform private.allergies_signal(fid);
end;
$$;

create function public.effacer_allergies(p_membre uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare moi uuid := private.gere_allergies(p_membre); a public.allergies;
begin
  select * into a from public.allergies x where x.member_id = p_membre;
  if a.member_id is null then return; end if;
  if not private.voit_allergies(a, moi) then raise exception 'ALLERGIES_PRIVEES'; end if;
  delete from public.allergies x where x.member_id = p_membre;
  perform private.allergies_signal(a.family_id);
end;
$$;

-- Une fiche que seule la personne qui part voyait ne reste pas dans la base, où plus personne ne pourrait la lire.
create function private.allergies_depart() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.allergies a where a.created_by = old.id and a.member_id <> old.id
    and (a.visibilite = 'prive' or (a.visibilite = 'selection' and not exists (select 1 from public.members m where m.id = any(a.visible_par) and m.id <> old.id)));
  update public.allergies a set visible_par = array_remove(a.visible_par, old.id),
      prevenir = coalesce((select jsonb_agg(x.c order by x.o) from jsonb_array_elements(a.prevenir) with ordinality x(c, o) where x.c->>'m' is distinct from old.id::text), '[]'::jsonb)
    where a.family_id = old.family_id and (old.id = any(a.visible_par) or a.prevenir @> jsonb_build_array(jsonb_build_object('m', old.id)));
  return old;
end;
$$;
create trigger allergies_depart before delete on public.members for each row execute function private.allergies_depart();

revoke all on function public.lire_allergies(uuid), public.garder_allergies(uuid, text, jsonb, text, jsonb, text, uuid[]), public.effacer_allergies(uuid) from public, anon;
grant execute on function public.lire_allergies(uuid), public.garder_allergies(uuid, text, jsonb, text, jsonb, text, uuid[]), public.effacer_allergies(uuid) to authenticated;
