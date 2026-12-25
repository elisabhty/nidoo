-- NIDOO — une petite description pour un album (Elisa, 25 déc. : « pouvoir mettre une petite description de l'album »).
-- Une colonne facultative, rien d'autre ne change. Qui la voit : ceux qui voient l'album (folders_select). Qui l'écrit :
-- la personne qui gère l'album (folders_update), comme son nom. On n'ouvre que cette colonne-là.
alter table public.folders add column if not exists description text;
alter table public.folders drop constraint if exists folders_description_check;
alter table public.folders add constraint folders_description_check check (description is null or char_length(description) between 1 and 200);
grant update (description) on public.folders to authenticated;
