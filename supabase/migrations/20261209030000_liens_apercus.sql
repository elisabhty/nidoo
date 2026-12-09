-- Les aperçus des liens du Fil (Elisa, 9 déc.) : la fonction lire-lien compte à part les lectures (« lire », 30 par
-- heure et par personne) et les aperçus (« apercu », 120 par heure), dans la même table.
alter table public.liens_lus add column if not exists genre text not null default 'lire';
create index if not exists liens_lus_qui_quand on public.liens_lus (user_id, at);
create index if not exists liens_lus_quand on public.liens_lus (at);
