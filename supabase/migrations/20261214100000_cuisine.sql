-- Les préférences cuisine de la maison (Elisa, 14 déc. : régimes, appareils, pour combien on cuisine, allergies,
-- aliments à éviter, batch cooking), partagées avec toute la famille : une allergie saisie par l'un compte pour tous.
-- Une ligne par famille ; le contenu (prefs) est décrit dans src/lib/cuisine.ts.
create table public.cuisine (
  family_id uuid primary key references public.families(id) on delete cascade,
  prefs jsonb not null default '{}'::jsonb check (pg_column_size(prefs) < 8000),
  updated_by uuid references public.members(id) on delete set null,
  updated_at timestamptz not null default now()
);
alter table public.cuisine enable row level security;
revoke all on public.cuisine from anon, authenticated;
grant select, insert, update on public.cuisine to authenticated;

create policy cuisine_lire on public.cuisine for select to authenticated using (private.is_member(family_id));
create policy cuisine_poser on public.cuisine for insert to authenticated with check (private.is_member(family_id));
create policy cuisine_changer on public.cuisine for update to authenticated
  using (private.is_member(family_id)) with check (private.is_member(family_id));

alter publication supabase_realtime add table public.cuisine;
