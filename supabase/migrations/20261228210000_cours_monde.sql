-- Les calendriers d'école du monde entier (Elisa, 28 déc.) : une séance dit ce que c'est (un examen, une sortie, l'école fermée), si elle
-- dure toute la journée, et l'heure de son école. Rien ne change pour les séances déjà lues : elles restent des cours, et leur fuseau est
-- celui de la maison jusqu'à la prochaine lecture. Écrites par le serveur seulement (sync-ical), comme avant.
alter table public.cours_seances add column if not exists genre text not null default 'cours';
alter table public.cours_seances add column if not exists journee boolean not null default false;
alter table public.cours_seances add column if not exists fuseau text;
alter table public.cours_seances drop constraint if exists cours_seances_genre;
alter table public.cours_seances add constraint cours_seances_genre check (genre in ('cours', 'examen', 'devoir', 'reunion', 'sortie', 'sport', 'vacances', 'ferme', 'evenement'));
