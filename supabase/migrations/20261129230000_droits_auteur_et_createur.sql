-- NIDOO — Qui peut modifier et supprimer (Elisa, 29 novembre) : toute la famille lit ; une note, seule la personne qui
-- l'a écrite la modifie ; une publication, un commentaire ou un souvenir d'album, son auteur le supprime, ou la
-- personne qui a créé la maison. On peut relancer ce fichier sans risque.

-- la personne qui a créé la maison
create or replace function private.cree_la_maison(fid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.families f where f.id = fid and f.created_by = (select auth.uid()));
$$;

-- une note : seulement son auteur la modifie
drop policy if exists folder_items_update on public.folder_items;
create policy folder_items_update on public.folder_items for update
  using (private.in_folder(root_id) and kind = 'note' and author_id = private.my_member(family_id))
  with check (private.in_folder(root_id) and kind = 'note' and author_id = private.my_member(family_id));

-- un souvenir d'album : son auteur, ou la personne qui a créé la maison
drop policy if exists folder_items_delete on public.folder_items;
create policy folder_items_delete on public.folder_items for delete
  using (private.in_folder(root_id) and (author_id = private.my_member(family_id) or private.cree_la_maison(family_id)));

-- une publication ou un commentaire : son auteur, ou la personne qui a créé la maison
drop policy if exists moments_delete on public.moments;
create policy moments_delete on public.moments for delete
  using (member_id = private.my_member(family_id) or (private.is_member(family_id) and private.cree_la_maison(family_id)));

-- la corbeille suit les mêmes règles ; ce qu'on y met, on le retrouve dans ses « Supprimés récemment »
create or replace function public.corbeille_jeter(p_table text, p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_table = 'moments' then
    update public.moments m set deleted_at = now(), deleted_by = private.my_member(m.family_id)
     where m.id = p_id and m.deleted_at is null and private.is_member(m.family_id)
       and (m.member_id = private.my_member(m.family_id) or private.cree_la_maison(m.family_id));
  elsif p_table = 'folder_items' then
    update public.folder_items i set deleted_at = now(), deleted_by = private.my_member(i.family_id)
     where i.id = p_id and i.deleted_at is null and private.in_folder(i.root_id)
       and (i.author_id = private.my_member(i.family_id) or private.cree_la_maison(i.family_id));
  elsif p_table = 'folders' then
    update public.folders f set deleted_at = now(), deleted_by = private.my_member(f.family_id)
     where f.id = p_id and f.deleted_at is null and private.folder_admin(f.id);
  else
    raise exception 'CORBEILLE_INVALIDE';
  end if;
  if not found then raise exception 'CORBEILLE_REFUSEE'; end if;
end; $$;
