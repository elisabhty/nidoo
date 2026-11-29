-- NIDOO — Plusieurs photos dans une publication (Elisa, 29 novembre : « pouvoir mettre plusieurs photos, avec les +4 »).
-- La première reste dans image_path (les anciennes versions de l'appli la montrent comme avant) ; les autres, jusqu'à 9,
-- vont dans photos, dans le même espace privé que les photos du fil (bucket « moments », lisible par la maison seulement,
-- chaque fichier rangé sous le dossier de la maison). Rien d'autre ne change : mêmes droits que les publications.

create or replace function private.chemins_de_la_maison(chemins text[], maison uuid)
returns boolean
language sql
immutable
set search_path to ''
as $$
  select coalesce(bool_and(c like maison::text || '/%' and c not like '%..%'), true) from unnest(chemins) as c;
$$;

alter table public.moments add column if not exists photos text[];

alter table public.moments drop constraint if exists moments_photos;
alter table public.moments
  add constraint moments_photos check (
    photos is null
    or (cardinality(photos) between 1 and 9 and image_path is not null and private.chemins_de_la_maison(photos, family_id))
  );
