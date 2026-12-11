-- Plannings scolaires : l'emploi du temps d'un collégien ou d'un lycéen qui a son compte NIDOO est à lui (Elisa,
-- 11 déc.). Privé au départ ; il choisit de le montrer à certains de la maison, ou à toute la maison. Ceux qui le voient
-- ne le modifient pas, mais cochent ce qu'il faut glisser dans le sac. Lui seul ajoute, change ou retire un cours,
-- règle les semaines A et B, relie ou retire Pronote (sync-ical vérifie la même chose).
-- Un enfant sans téléphone (members.user_id null) : rien ne change, la maison voit et tient son emploi du temps.
-- Le lien Pronote reste dans cours_liens, que l'appli ne relit jamais (ni l'élève, ni la maison).

create table public.cours_partages (
  member_id uuid primary key references public.members (id) on delete cascade,
  family_id uuid not null references public.families (id) on delete cascade,
  mode text not null default 'prive' check (mode in ('prive', 'selection', 'famille')),
  -- les membres de la maison qui le voient, en mode « selection »
  avec uuid[] not null default '{}' check (cardinality(avec) <= 30),
  maj_le timestamptz not null default now()
);
create index cours_partages_famille on public.cours_partages (family_id);

-- Les emplois du temps que je vois, dans toutes mes maisons : ceux des enfants sans téléphone, le mien, et ceux qu'on
-- m'a montrés. Un tableau, lu une fois par requête dans les règles ci-dessous (« (select …) »), pas une fois par ligne.
create function private.cours_visibles() returns uuid[]
language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(m.id), '{}')
  from public.members moi
  join public.members m on m.family_id = moi.family_id
  left join public.cours_partages p on p.member_id = m.id and p.family_id = m.family_id
  where moi.user_id = (select auth.uid())
    and (m.user_id is null
      or m.user_id = moi.user_id
      or p.mode = 'famille'
      or (p.mode = 'selection' and moi.id = any (p.avec)));
$$;

-- Ceux que je peux modifier : le mien, et ceux des enfants sans téléphone de mes maisons.
create function private.cours_modifiables() returns uuid[]
language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(m.id), '{}')
  from public.members moi
  join public.members m on m.family_id = moi.family_id
  where moi.user_id = (select auth.uid())
    and (m.user_id is null or m.user_id = moi.user_id);
$$;

-- tous de la maison (le partage ne s'étend pas à une autre famille)
create function private.tous_de_la_maison(p_membres uuid[], p_famille uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select not exists (
    select 1 from unnest(p_membres) x
    where not exists (select 1 from public.members m where m.id = x and m.family_id = p_famille)
  );
$$;

revoke all on function private.cours_visibles() from public, anon;
revoke all on function private.cours_modifiables() from public, anon;
revoke all on function private.tous_de_la_maison(uuid[], uuid) from public, anon;
grant execute on function private.cours_visibles() to authenticated;
grant execute on function private.cours_modifiables() to authenticated;
grant execute on function private.tous_de_la_maison(uuid[], uuid) to authenticated;

-- Le réglage du partage : lu et changé par l'élève seulement (ceux qui voient son emploi du temps ne savent pas qui
-- d'autre le voit). Pas de suppression : « Privé » suffit.
alter table public.cours_partages enable row level security;
grant select, insert, update on public.cours_partages to authenticated;
create policy cours_partages_lire on public.cours_partages for select to authenticated
  using (member_id = private.my_member(family_id));
create policy cours_partages_creer on public.cours_partages for insert to authenticated
  with check (member_id = private.my_member(family_id) and private.tous_de_la_maison(avec, family_id));
create policy cours_partages_regler on public.cours_partages for update to authenticated
  using (member_id = private.my_member(family_id))
  with check (member_id = private.my_member(family_id) and private.tous_de_la_maison(avec, family_id));

-- Les cours de la semaine : vus selon le partage, modifiés par l'élève (ou la maison, pour un enfant sans téléphone).
drop policy cours_lire on public.cours;
drop policy cours_ajouter on public.cours;
drop policy cours_modifier on public.cours;
drop policy cours_retirer on public.cours;
create policy cours_lire on public.cours for select to authenticated
  using (private.is_member(family_id) and member_id = any (coalesce((select private.cours_visibles()), '{}')));
create policy cours_ajouter on public.cours for insert to authenticated
  with check (private.is_member(family_id) and private.membre_de(member_id, family_id) and member_id = any (coalesce((select private.cours_modifiables()), '{}')));
create policy cours_modifier on public.cours for update to authenticated
  using (private.is_member(family_id) and member_id = any (coalesce((select private.cours_modifiables()), '{}')))
  with check (private.is_member(family_id) and private.membre_de(member_id, family_id) and member_id = any (coalesce((select private.cours_modifiables()), '{}')));
create policy cours_retirer on public.cours for delete to authenticated
  using (private.is_member(family_id) and member_id = any (coalesce((select private.cours_modifiables()), '{}')));

-- La semaine A et l'état du lien : vus selon le partage ; la semaine A, réglée par qui peut modifier.
drop policy cours_enfants_lire on public.cours_enfants;
drop policy cours_enfants_ajouter on public.cours_enfants;
drop policy cours_enfants_regler on public.cours_enfants;
create policy cours_enfants_lire on public.cours_enfants for select to authenticated
  using (private.is_member(family_id) and member_id = any (coalesce((select private.cours_visibles()), '{}')));
create policy cours_enfants_ajouter on public.cours_enfants for insert to authenticated
  with check (private.is_member(family_id) and private.membre_de(member_id, family_id) and member_id = any (coalesce((select private.cours_modifiables()), '{}'))
    and ical_nom is null and ical_sync is null and ical_erreur is null and not ical_fichier);
create policy cours_enfants_regler on public.cours_enfants for update to authenticated
  using (private.is_member(family_id) and member_id = any (coalesce((select private.cours_modifiables()), '{}')))
  with check (private.is_member(family_id) and private.membre_de(member_id, family_id) and member_id = any (coalesce((select private.cours_modifiables()), '{}')));

-- Les séances lues dans Pronote : vues selon le partage.
drop policy cours_seances_lire on public.cours_seances;
create policy cours_seances_lire on public.cours_seances for select to authenticated
  using (private.is_member(family_id) and member_id = any (coalesce((select private.cours_visibles()), '{}')));

-- Le sac : coché ou décoché par tous ceux qui voient l'emploi du temps.
drop policy cours_prets_lire on public.cours_prets;
drop policy cours_prets_cocher on public.cours_prets;
drop policy cours_prets_decocher on public.cours_prets;
create policy cours_prets_lire on public.cours_prets for select to authenticated
  using (private.is_member(family_id) and member_id = any (coalesce((select private.cours_visibles()), '{}')));
create policy cours_prets_cocher on public.cours_prets for insert to authenticated
  with check (private.is_member(family_id) and private.membre_de(member_id, family_id) and member_id = any (coalesce((select private.cours_visibles()), '{}'))
    and (par is null or par = private.my_member(family_id)));
create policy cours_prets_decocher on public.cours_prets for delete to authenticated
  using (private.is_member(family_id) and member_id = any (coalesce((select private.cours_visibles()), '{}')));
