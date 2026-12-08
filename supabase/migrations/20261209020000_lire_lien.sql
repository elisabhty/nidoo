-- « Depuis un lien » (Elisa, 9 déc.) : la fonction lire-lien (supabase/functions/lire-lien) lit une recette, une vidéo
-- TikTok, Instagram ou YouTube, ou une fiche produit, et rend les ingrédients pour les courses ou le cadeau pour la
-- wishlist. Elle seule touche à ces tables (avec la clé de service) : aucun accès pour l'appli.

-- ce que chacun a demandé (pour ne pas épuiser la clé Gemini : 30 liens par heure et par personne, 1500 par jour en tout)
create table public.liens_lus (
  user_id uuid not null,
  at timestamptz not null default now()
);
create index liens_lus_qui on public.liens_lus(user_id, at desc);
create index liens_lus_quand on public.liens_lus(at desc);

-- un lien déjà lu (le même TikTok partagé dans la famille) : la réponse est gardée 7 jours
create table public.liens_cache (
  cle text primary key,
  resultat jsonb not null,
  at timestamptz not null default now()
);

alter table public.liens_lus enable row level security;
alter table public.liens_cache enable row level security;
revoke all on public.liens_lus, public.liens_cache from anon, authenticated;

-- la clé Gemini, gardée chiffrée dans le coffre de Supabase (Vault, nom « gemini_cle »), jamais dans le code ;
-- seule la fonction (clé de service) peut la lire. (Un secret d'Edge Function GEMINI_CLE, s'il existe, passe avant.)
create or replace function public.cle_gemini() returns text
language sql stable security definer set search_path = '' as $$
  select decrypted_secret from vault.decrypted_secrets where name = 'gemini_cle' limit 1
$$;
revoke all on function public.cle_gemini() from public, anon, authenticated;
grant execute on function public.cle_gemini() to service_role;
