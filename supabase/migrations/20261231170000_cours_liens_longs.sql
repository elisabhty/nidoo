-- Certains abonnements signés dépassent 1 000 caractères.
alter table public.cours_liens
  drop constraint cours_liens_url_check,
  add constraint cours_liens_url_check check (char_length(url) <= 4096);
