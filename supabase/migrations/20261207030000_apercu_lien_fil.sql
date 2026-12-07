-- Le lien reste dans body. Seul l'aperçu du premier lien peut être masqué.
alter table public.moments add column if not exists apercu_lien_masque text;
