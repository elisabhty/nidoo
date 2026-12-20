-- NIDOO — un resto ou une sortie de la wishlist relié à un événement (Elisa, 20 déc. : « on peut relier à un resto /
-- sortie », sur l'événement et depuis le resto). L'événement supprimé : le resto reste dans la wishlist, sans lien.
alter table public.envies_lieux add column if not exists event_id uuid references public.events(id) on delete set null;
create index if not exists envies_lieux_event_id on public.envies_lieux (event_id) where event_id is not null;
