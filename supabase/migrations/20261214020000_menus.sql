-- Les menus de la semaine (Elisa, 14 déc. : « un onglet pour planifier les plats de la semaine », batch cooking,
-- glisser-déposer). Un plat posé un jour, le midi ou le soir : une recette de Nidoo ou de la famille (son identifiant
-- dans l'appli), ou un simple mot (« Restes », « Chez mamie »). Toute la famille voit et modifie la même semaine.
create table public.menus (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  jour date not null,
  repas text not null check (repas in ('midi', 'soir')),
  recette text check (recette is null or char_length(recette) between 1 and 80),
  titre text check (titre is null or char_length(titre) between 1 and 80),
  ordre smallint not null default 0 check (ordre between 0 and 50),
  portions smallint check (portions is null or portions between 1 and 30),
  batch boolean not null default false,
  added_by uuid references public.members(id) on delete set null,
  created_at timestamptz not null default now(),
  check (recette is not null or titre is not null)
);
create index menus_family_jour on public.menus(family_id, jour);
alter table public.menus enable row level security;
revoke all on public.menus from anon, authenticated;
grant select, insert, delete on public.menus to authenticated;
grant update(jour, repas, ordre, portions, batch) on public.menus to authenticated;

create policy menus_lire on public.menus for select to authenticated using (private.is_member(family_id));
create policy menus_poser on public.menus for insert to authenticated with check (
  private.is_member(family_id) and added_by = private.my_member(family_id)
);
create policy menus_changer on public.menus for update to authenticated
  using (private.is_member(family_id)) with check (private.is_member(family_id));
create policy menus_retirer on public.menus for delete to authenticated using (private.is_member(family_id));

-- la semaine bouge en direct sur les téléphones de la famille
alter publication supabase_realtime add table public.menus;
