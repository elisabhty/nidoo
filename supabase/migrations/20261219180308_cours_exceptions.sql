-- Un cours de la semaine changé pour un seul jour (Elisa, 19 déc. : « quand je modifie, ça se répercute partout, dans
-- toutes les semaines. Il faut un bouton changer que pour ce jour-là, ou pour toutes les semaines »).
-- annule : le cours n'a pas lieu ce jour-là. Sinon, ce qui est donné remplace le cours ce jour-là ; null : comme
-- d'habitude (une salle vide '' : pas de salle ce jour-là). Les mêmes règles que les cours : vus selon le partage,
-- changés par qui peut modifier cet emploi du temps. Le cours retiré, ses jours changés partent avec lui.

create table public.cours_exceptions (
  cours_id uuid not null references public.cours (id) on delete cascade,
  family_id uuid not null references public.families (id) on delete cascade,
  member_id uuid not null references public.members (id) on delete cascade,
  jour date not null,
  annule boolean not null default false,
  debut time,
  fin time,
  titre text check (titre is null or char_length(btrim(titre)) between 1 and 60),
  salle text check (salle is null or char_length(salle) <= 40),
  preparatifs text[] check (preparatifs is null or cardinality(preparatifs) <= 6),
  maj_le timestamptz not null default now(),
  primary key (cours_id, jour),
  check (debut is null or fin is null or fin > debut)
);
create index cours_exceptions_famille on public.cours_exceptions (family_id, member_id, jour);

-- le cours est bien celui de cet élève, dans cette maison
create function private.cours_de(p_cours uuid, p_membre uuid, p_famille uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.cours c where c.id = p_cours and c.member_id = p_membre and c.family_id = p_famille);
$$;
revoke all on function private.cours_de(uuid, uuid, uuid) from public, anon;
grant execute on function private.cours_de(uuid, uuid, uuid) to authenticated;

alter table public.cours_exceptions enable row level security;
grant select, insert, update, delete on public.cours_exceptions to authenticated;

create policy cours_exceptions_lire on public.cours_exceptions for select to authenticated
  using (private.is_member(family_id) and member_id = any (coalesce((select private.cours_visibles()), '{}')));
create policy cours_exceptions_ajouter on public.cours_exceptions for insert to authenticated
  with check (private.is_member(family_id) and private.cours_de(cours_id, member_id, family_id)
    and member_id = any (coalesce((select private.cours_modifiables()), '{}')));
create policy cours_exceptions_modifier on public.cours_exceptions for update to authenticated
  using (private.is_member(family_id) and member_id = any (coalesce((select private.cours_modifiables()), '{}')))
  with check (private.is_member(family_id) and private.cours_de(cours_id, member_id, family_id)
    and member_id = any (coalesce((select private.cours_modifiables()), '{}')));
create policy cours_exceptions_retirer on public.cours_exceptions for delete to authenticated
  using (private.is_member(family_id) and member_id = any (coalesce((select private.cours_modifiables()), '{}')));

notify pgrst, 'reload schema';
