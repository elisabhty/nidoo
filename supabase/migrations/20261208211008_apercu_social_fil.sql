-- Métadonnées personnalisées du lien principal ; l'image reste dans le stockage familial existant.
alter table public.moments add column if not exists apercu_lien jsonb;
