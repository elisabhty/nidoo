-- NIDOO — un événement de l'agenda, sa wishlist et son album (Elisa, 15 déc. : « faire un lien avec un événement dans
-- agenda => wishlist ? faire lien album -> événement ? »). Deux colonnes facultatives, rien d'autre ne change :
--   - folders.event_id : l'événement dont c'est l'album (« Mariage de Sofia ») ;
--   - gift_lists.event_id : l'événement pour lequel une liste est faite (l'anniversaire d'un proche et Noël ont déjà la leur).
-- L'événement supprimé : l'album et la liste restent, sans événement.
alter table public.folders add column if not exists event_id uuid references public.events (id) on delete set null;
alter table public.gift_lists add column if not exists event_id uuid references public.events (id) on delete set null;
create index if not exists folders_event_idx on public.folders (event_id) where event_id is not null;
create index if not exists gift_lists_event_idx on public.gift_lists (event_id) where event_id is not null;

-- Qui peut relier : les règles déjà là (folders_update : qui gère l'album ; gift_lists_edit : pour soi ou un proche sans
-- téléphone). On n'ouvre que cette colonne-là.
grant update (event_id) on public.folders to authenticated;
grant update (event_id) on public.gift_lists to authenticated;

-- L'événement est de la même maison : le même garde-fou que les tâches (20261121160000_taches_evenements.sql).
drop trigger if exists folders_event_meme_maison on public.folders;
create trigger folders_event_meme_maison before insert or update of event_id, family_id on public.folders
  for each row execute function private.tache_meme_maison();
drop trigger if exists gift_lists_event_meme_maison on public.gift_lists;
create trigger gift_lists_event_meme_maison before insert or update of event_id, family_id on public.gift_lists
  for each row execute function private.tache_meme_maison();
