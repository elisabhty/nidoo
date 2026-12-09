-- Les recettes ajoutées par la famille (Elisa, 9 déc. : une recette TikTok, Instagram ou d'un site, gardée dans
-- un filtre à part, « Ajoutées par nous »). Tout le monde dans la famille les voit, les cuisine, les corrige.
create table public.recettes_ajoutees (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  added_by uuid references public.members(id) on delete set null,
  recette jsonb not null check (jsonb_typeof(recette) = 'object' and pg_column_size(recette) <= 60000),
  image text check (image is null or (char_length(image) <= 220000 and image like 'data:image/jpeg;base64,%')),
  lien text not null default '' check (char_length(lien) <= 2000 and (lien = '' or lien ~ '^https?://')),
  created_at timestamptz not null default now()
);
create index recettes_ajoutees_family on public.recettes_ajoutees(family_id, created_at desc);
alter table public.recettes_ajoutees enable row level security;
revoke all on public.recettes_ajoutees from anon, authenticated;
grant select, insert, delete on public.recettes_ajoutees to authenticated;
grant update(recette, image) on public.recettes_ajoutees to authenticated;

create policy recettes_lire on public.recettes_ajoutees for select to authenticated using (private.is_member(family_id));
create policy recettes_ajouter on public.recettes_ajoutees for insert to authenticated with check (
  private.is_member(family_id) and added_by = private.my_member(family_id)
);
create policy recettes_corriger on public.recettes_ajoutees for update to authenticated
  using (private.is_member(family_id)) with check (private.is_member(family_id));
create policy recettes_retirer on public.recettes_ajoutees for delete to authenticated using (private.is_member(family_id));
