-- D'où vient l'heure d'un événement (Elisa, 26 déc. : « on est à Bangkok, est-ce que les personnes à Paris voient à quelle heure
-- aussi l'événement ? »). L'instant (starts_at) ne change pas : chacun le lit à l'heure de son téléphone. On garde en plus le
-- fuseau de l'heure qui a été dite, pour que ceux qui sont ailleurs la lisent à côté : « 14h00 (20h00 à Bangkok) ». Et un
-- événement qui revient garde son heure là-bas toute l'année, même si l'heure d'été ne change pas partout au même moment.
-- Vide : noté avant, ou une journée entière ; l'appli fait comme avant. Une valeur inconnue est ignorée par l'appli.
alter table public.events add column if not exists fuseau text;
alter table public.events drop constraint if exists events_fuseau;
alter table public.events add constraint events_fuseau check (fuseau is null or fuseau ~ '^[A-Za-z][A-Za-z0-9_+/-]{1,63}$');
comment on column public.events.fuseau is 'Le fuseau de l''heure dite en notant l''événement (« Asia/Bangkok »). Null : inconnu, ou une journée entière.';
grant select (fuseau), insert (fuseau), update (fuseau) on public.events to authenticated;
notify pgrst, 'reload schema';
