-- NIDOO — Un défi photo peut rester dans le défi du jour, sans paraître dans le fil (Elisa, 29 novembre : « une photo,
-- on veut peut-être pas la mettre dans le fil, même si on fait le défi »). Par défaut, il va dans le fil, comme avant.
-- La famille le voit toujours dans le défi du jour ; seuls les défis peuvent rester hors du fil.

alter table public.moments add column if not exists hors_fil boolean not null default false;

alter table public.moments drop constraint if exists moments_hors_fil;
alter table public.moments
  add constraint moments_hors_fil check (not hors_fil or challenge is not null);
