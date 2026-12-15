-- NIDOO — des albums privés, ou vus seulement par certains (Elisa, 15 déc. : « fais en sorte qu'il y ait des albums qui
-- soient privés ou vus que par certains »). Depuis le 28 novembre, toute la famille voyait tous les albums : c'est
-- toujours le cas par défaut, et rien ne change pour les albums déjà là (reserve = false).
--   - reserve = false : toute la maison le voit, y compris ceux qui la rejoindront ;
--   - reserve = true  : son créateur et les personnes de folder_members seulement (personne d'autre : il est privé). Même
--     la personne qui a créé la maison ne le voit pas.
alter table public.folders add column if not exists reserve boolean not null default false;

-- Toutes les règles d'accès passent par cette seule fonction : l'album, ses souvenirs, leurs fichiers, la corbeille, qui
-- en est membre, le renommer, y ajouter.
create or replace function private.in_folder(rid uuid)
returns boolean
language sql
stable
security definer
set search_path to ''
as $$
  select exists (
    select 1 from public.folders f
    join public.members m on m.family_id = f.family_id
    where f.id = rid and m.user_id = (select auth.uid())
      and (not f.reserve or m.id = f.owner_id
        or exists (select 1 from public.folder_members fm where fm.folder_id = f.id and fm.member_id = m.id))
  );
$$;

-- Créer un album, réservé dès sa naissance s'il doit l'être : son nom (« Surprise pour Papa ») n'est jamais passé chez les
-- autres. Une seule fonction, pas deux : les versions de l'appli qui ne connaissent pas p_reserve l'appellent comme avant.
drop function if exists public.create_folder(uuid, text, uuid, uuid[]);
create or replace function public.create_folder(p_family uuid, p_name text, p_parent uuid default null, p_members uuid[] default '{}', p_reserve boolean default false)
returns uuid language plpgsql security definer set search_path = '' as $$
declare me uuid; fid uuid := gen_random_uuid();
begin
  if p_parent is not null then raise exception 'DOSSIERS_IMBRIQUES_INDISPONIBLES'; end if;
  me := private.my_member(p_family);
  if me is null then raise exception 'PAS_MEMBRE'; end if;
  insert into public.folders (id, family_id, parent_id, root_id, owner_id, name, reserve)
    values (fid, p_family, null, fid, me, trim(p_name), coalesce(p_reserve, false));
  insert into public.folder_members (folder_id, member_id, family_id)
    select fid, m.id, p_family from public.members m
    where m.family_id = p_family and (m.id = me or m.id = any (coalesce(p_members, '{}')));
  return fid;
end;
$$;
revoke execute on function public.create_folder(uuid, text, uuid, uuid[], boolean) from public, anon;
grant execute on function public.create_folder(uuid, text, uuid, uuid[], boolean) to authenticated;

-- Changer qui voit un album : la personne qui le gère, d'un coup (la colonne et les personnes ensemble). Son créateur
-- parti de la maison, celle qui le réserve en devient responsable : sinon plus personne ne le verrait.
create or replace function public.regler_acces_album(p_folder uuid, p_reserve boolean, p_members uuid[] default '{}')
returns void language plpgsql security definer set search_path = '' as $$
declare
  f public.folders%rowtype;
  resp uuid;
begin
  select * into f from public.folders where id = p_folder and deleted_at is null for update;
  if not found or not private.in_folder(p_folder) then raise exception 'DOSSIER_INCONNU'; end if;
  if not private.folder_admin(p_folder) then raise exception 'PAS_ADMIN'; end if;
  resp := coalesce(f.owner_id, private.my_member(f.family_id));
  delete from public.folder_members fm
    where fm.folder_id = p_folder and fm.member_id <> resp and not (fm.member_id = any (coalesce(p_members, '{}')));
  insert into public.folder_members (folder_id, member_id, family_id)
    select p_folder, m.id, f.family_id from public.members m
    where m.family_id = f.family_id and (m.id = resp or m.id = any (coalesce(p_members, '{}')))
    on conflict do nothing;
  update public.folders
    set reserve = coalesce(p_reserve, true), owner_id = case when coalesce(p_reserve, true) then resp else owner_id end
    where id = p_folder;
end;
$$;
revoke execute on function public.regler_acces_album(uuid, boolean, uuid[]) from public, anon;
grant execute on function public.regler_acces_album(uuid, boolean, uuid[]) to authenticated;
notify pgrst, 'reload schema';
