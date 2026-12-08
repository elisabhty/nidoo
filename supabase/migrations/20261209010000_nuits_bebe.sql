-- Les nuits d'un bébé, à deux (Elisa, 9 déc.) : la nuit coupée en deux gardes (une ligne de réglages par bébé), et
-- le journal des réveils (tétée, biberon, couche, câlin), que celui qui prend la relève lit sans réveiller l'autre.
-- Toute la maison peut lire ; seuls les deux parents (ou le proche qui gère le bébé) changent les réglages, et chacun
-- ne note ou ne retire que ses propres réveils.

create table public.nuits (
  bebe_id uuid primary key references public.members(id) on delete cascade,
  family_id uuid not null references public.families(id) on delete cascade,
  parents uuid[] not null check (cardinality(parents) = 2 and parents[1] <> parents[2]),
  debut smallint not null check (debut between 0 and 1439),
  releve smallint not null check (releve between 0 and 1439),
  fin smallint not null check (fin between 0 and 1439),
  premier uuid not null check (premier = any(parents)),
  ref date not null,
  repas text not null default 'sein' check (repas in ('sein', 'biberon', 'mixte')),
  allaite uuid check (allaite is null or allaite = any(parents)),
  updated_at timestamptz not null default now()
);
create index nuits_famille on public.nuits(family_id);

create table public.nuit_reveils (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  bebe_id uuid not null references public.members(id) on delete cascade,
  member_id uuid not null references public.members(id) on delete cascade,
  kind text not null check (kind in ('tetee', 'biberon', 'couche', 'calin')),
  cote text check (cote is null or (kind = 'tetee' and cote in ('g', 'd'))),
  at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index nuit_reveils_famille on public.nuit_reveils(family_id, bebe_id, at desc);

alter table public.nuits enable row level security;
alter table public.nuit_reveils enable row level security;
revoke all on public.nuits, public.nuit_reveils from anon, authenticated;
grant select, insert, update, delete on public.nuits to authenticated;
grant select, insert, delete on public.nuit_reveils to authenticated;

create policy nuits_lire on public.nuits for select to authenticated using (private.is_member(family_id));
create policy nuits_poser on public.nuits for insert to authenticated with check (
  private.is_member(family_id)
  and exists (select 1 from public.members b where b.id = bebe_id and b.family_id = nuits.family_id and b.user_id is null
    and (private.my_member(nuits.family_id) = any(parents) or b.managed_by = private.my_member(nuits.family_id)))
  and (select count(*) from public.members m where m.id = any(parents) and m.family_id = nuits.family_id and m.user_id is not null) = 2
);
create policy nuits_changer on public.nuits for update to authenticated using (
  private.is_member(family_id)
  and exists (select 1 from public.members b where b.id = bebe_id and b.family_id = nuits.family_id
    and (private.my_member(nuits.family_id) = any(parents) or b.managed_by = private.my_member(nuits.family_id)))
) with check (
  private.is_member(family_id)
  and exists (select 1 from public.members b where b.id = bebe_id and b.family_id = nuits.family_id and b.user_id is null
    and (private.my_member(nuits.family_id) = any(parents) or b.managed_by = private.my_member(nuits.family_id)))
  and (select count(*) from public.members m where m.id = any(parents) and m.family_id = nuits.family_id and m.user_id is not null) = 2
);
create policy nuits_retirer on public.nuits for delete to authenticated using (
  private.is_member(family_id)
  and exists (select 1 from public.members b where b.id = bebe_id and b.family_id = nuits.family_id
    and (private.my_member(nuits.family_id) = any(parents) or b.managed_by = private.my_member(nuits.family_id)))
);

create policy reveils_lire on public.nuit_reveils for select to authenticated using (private.is_member(family_id));
create policy reveils_noter on public.nuit_reveils for insert to authenticated with check (
  member_id = private.my_member(family_id)
  and exists (select 1 from public.members b where b.id = bebe_id and b.family_id = nuit_reveils.family_id and b.user_id is null)
);
create policy reveils_retirer on public.nuit_reveils for delete to authenticated using (member_id = private.my_member(family_id));

alter publication supabase_realtime add table public.nuits, public.nuit_reveils;
