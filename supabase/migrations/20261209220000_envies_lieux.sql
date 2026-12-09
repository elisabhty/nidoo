-- La boîte à envies de la famille (Elisa, 9 déc.) : à côté des cadeaux de chacun, les restos à tester et les lieux à
-- faire, pour toute la famille. Un lien du Fil (une vidéo TikTok, Instagram) s'y range d'un toucher ; « Y aller » ouvre
-- Plans ; « Testé » le garde en souvenir.
create table public.envies_lieux (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  genre text not null check (genre in ('resto', 'lieu')),
  titre text not null check (char_length(btrim(titre)) between 1 and 80),
  adresse text not null default '' check (char_length(adresse) <= 160),
  note text not null default '' check (char_length(note) <= 200),
  lien text not null default '' check (char_length(lien) <= 2000 and (lien = '' or lien ~ '^https?://')),
  photo text check (photo is null or (char_length(photo) <= 220000 and photo like 'data:image/jpeg;base64,%')),
  added_by uuid references public.members(id) on delete set null,
  moment_id uuid references public.moments(id) on delete set null,
  fait_at timestamptz,
  created_at timestamptz not null default now()
);
create index envies_lieux_family on public.envies_lieux(family_id, created_at desc);
alter table public.envies_lieux enable row level security;
revoke all on public.envies_lieux from anon, authenticated;
grant select, insert, delete on public.envies_lieux to authenticated;
grant update(genre, titre, adresse, note, fait_at) on public.envies_lieux to authenticated;

create policy envies_lieux_lire on public.envies_lieux for select to authenticated using (private.is_member(family_id));
create policy envies_lieux_ajouter on public.envies_lieux for insert to authenticated with check (
  private.is_member(family_id) and added_by = private.my_member(family_id)
  and (moment_id is null or exists (select 1 from public.moments m where m.id = moment_id and m.family_id = envies_lieux.family_id))
);
create policy envies_lieux_modifier on public.envies_lieux for update to authenticated
  using (private.is_member(family_id)) with check (private.is_member(family_id));
create policy envies_lieux_retirer on public.envies_lieux for delete to authenticated using (private.is_member(family_id));
