-- NIDOO — des catégories pour les tâches (Elisa, 21 déc. : « pour les tâches c'est possible de mettre des catégories ?
-- Tâches ménagères etc. » ; « oui celles-là + crée les miennes avec filtre »). Les catégories proposées (Ménage,
-- Cuisine, Enfants, Administratif, Achats, Bricolage, Animaux) vivent dans l'appli : la tâche garde leur clé ; celles
-- que la maison crée vivent ici, et la tâche garde « perso:<id> ».

alter table public.list_items add column if not exists categorie text
  check (categorie is null or char_length(categorie) between 1 and 60);

create table if not exists public.categories_taches (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  nom text not null check (char_length(btrim(nom)) between 1 and 24),
  emoji text not null default '🏷️' check (char_length(emoji) between 1 and 16),
  created_by uuid references public.members (id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists categories_taches_famille on public.categories_taches (family_id);

alter table public.categories_taches enable row level security;
-- toute la maison les voit, en crée (à son nom), les renomme et les retire
create policy categories_taches_lire on public.categories_taches for select to authenticated
  using (private.is_member(family_id));
create policy categories_taches_ajouter on public.categories_taches for insert to authenticated
  with check (private.is_member(family_id) and created_by = private.my_member(family_id));
create policy categories_taches_modifier on public.categories_taches for update to authenticated
  using (private.is_member(family_id)) with check (private.is_member(family_id));
create policy categories_taches_retirer on public.categories_taches for delete to authenticated
  using (private.is_member(family_id));
grant select, insert, update, delete on public.categories_taches to authenticated;

-- une catégorie retirée : ses tâches restent, sans catégorie
create or replace function private.categorie_tache_retiree() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.list_items set categorie = null
  where family_id = old.family_id and categorie = 'perso:' || old.id::text;
  return old;
end;
$$;
revoke all on function private.categorie_tache_retiree() from public, anon, authenticated;
create trigger categories_taches_retiree after delete on public.categories_taches
  for each row execute function private.categorie_tache_retiree();
