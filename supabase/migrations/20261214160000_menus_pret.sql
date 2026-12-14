-- Batch cooking : un plat préparé d'avance, une fois cuisiné, se coche « prêt » (Elisa, 14 déc. : « quand on a
-- préparé le plat, comment signifier qu'on a fini la préparation ? »). Toute la famille voit la coche.
-- Un ajout seulement : les plats déjà posés ne sont pas « prêts ».
alter table public.menus add column if not exists pret boolean not null default false;
grant update(pret) on public.menus to authenticated;
