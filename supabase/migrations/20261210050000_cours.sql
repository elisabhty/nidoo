-- Plannings scolaires (Elisa, 10 déc. : sa maquette « Organiser · Plannings scolaires ») : l'emploi du temps de chaque
-- enfant, dans l'agenda (« 🎒 Cours ») et dans « À venir » (sa journée, et ce qu'il faut glisser dans le sac).
-- Trois façons de le remplir : une photo de la feuille de rentrée ou une capture d'écran (lue par Gemini, vérifiée
-- avant d'enregistrer), le lien iCal de Pronote ou d'ÉcoleDirecte (lu par le serveur), ou à la main (une journée type
-- d'école primaire, ou un cours). Sans notification : rien ne part tout seul (Elisa, 10 déc.).

-- Les cours qui reviennent chaque semaine (ou une semaine sur deux, A ou B).
create table public.cours (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  member_id uuid not null references public.members (id) on delete cascade,
  jour smallint not null check (jour between 1 and 6),
  debut time not null,
  fin time not null check (fin > debut),
  titre text not null check (char_length(btrim(titre)) between 1 and 60),
  salle text check (salle is null or char_length(salle) <= 40),
  semaine text not null default 'toutes' check (semaine in ('toutes', 'A', 'B')),
  preparatifs text[] not null default '{}' check (cardinality(preparatifs) <= 6),
  created_at timestamptz not null default now()
);
create index cours_famille on public.cours (family_id, member_id, jour);

-- Pour chaque enfant : le lundi d'une semaine A (pour l'alternance A/B), et où en est son lien Pronote.
create table public.cours_enfants (
  member_id uuid primary key references public.members (id) on delete cascade,
  family_id uuid not null references public.families (id) on delete cascade,
  semaine_a date,
  ical_nom text check (ical_nom is null or char_length(ical_nom) <= 40),
  ical_sync timestamptz,
  ical_erreur text
);
create index cours_enfants_famille on public.cours_enfants (family_id);

-- Le lien iCal (il contient un jeton du compte de l'élève) : jamais relu par l'appli, seul le serveur s'en sert.
create table public.cours_liens (
  member_id uuid primary key references public.members (id) on delete cascade,
  family_id uuid not null references public.families (id) on delete cascade,
  url text not null check (char_length(url) <= 1000)
);

-- Les séances datées lues dans le lien (cours déplacés ou annulés compris) : écrites par le serveur seulement.
create table public.cours_seances (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  member_id uuid not null references public.members (id) on delete cascade,
  uid text not null,
  debut timestamptz not null,
  fin timestamptz not null,
  titre text not null,
  salle text,
  annule boolean not null default false,
  motif text,
  unique (member_id, uid, debut)
);
create index cours_seances_famille on public.cours_seances (family_id, member_id, debut);

-- « À glisser dans le sac » : coché pour un jour, vu par toute la famille.
create table public.cours_prets (
  family_id uuid not null references public.families (id) on delete cascade,
  member_id uuid not null references public.members (id) on delete cascade,
  jour date not null,
  libelle text not null check (char_length(libelle) between 1 and 40),
  par uuid references public.members (id) on delete set null,
  at timestamptz not null default now(),
  primary key (member_id, jour, libelle)
);
create index cours_prets_famille on public.cours_prets (family_id, jour);

-- La zone des vacances scolaires de la maison (A, B ou C).
create table public.cours_reglages (
  family_id uuid primary key references public.families (id) on delete cascade,
  zone text check (zone in ('A', 'B', 'C'))
);

-- un enfant de la maison (et pas d'une autre)
create function private.membre_de(p_membre uuid, p_famille uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.members m where m.id = p_membre and m.family_id = p_famille);
$$;
revoke all on function private.membre_de(uuid, uuid) from public, anon;
grant execute on function private.membre_de(uuid, uuid) to authenticated;

alter table public.cours enable row level security;
alter table public.cours_enfants enable row level security;
alter table public.cours_liens enable row level security;
alter table public.cours_seances enable row level security;
alter table public.cours_prets enable row level security;
alter table public.cours_reglages enable row level security;

grant select, insert, update, delete on public.cours to authenticated;
grant select, insert, update on public.cours_enfants to authenticated;
grant select on public.cours_seances to authenticated;
grant select, insert, delete on public.cours_prets to authenticated;
grant select, insert, update on public.cours_reglages to authenticated;
revoke all on public.cours_liens from anon, authenticated;

create policy cours_lire on public.cours for select to authenticated using (private.is_member(family_id));
create policy cours_ajouter on public.cours for insert to authenticated
  with check (private.is_member(family_id) and private.membre_de(member_id, family_id));
create policy cours_modifier on public.cours for update to authenticated
  using (private.is_member(family_id)) with check (private.is_member(family_id) and private.membre_de(member_id, family_id));
create policy cours_retirer on public.cours for delete to authenticated using (private.is_member(family_id));

create policy cours_enfants_lire on public.cours_enfants for select to authenticated using (private.is_member(family_id));
create policy cours_enfants_ajouter on public.cours_enfants for insert to authenticated
  with check (private.is_member(family_id) and private.membre_de(member_id, family_id) and ical_nom is null and ical_sync is null and ical_erreur is null);
-- l'appli règle la semaine A ; l'état du lien, c'est le serveur
create policy cours_enfants_regler on public.cours_enfants for update to authenticated
  using (private.is_member(family_id)) with check (private.is_member(family_id) and private.membre_de(member_id, family_id));
revoke update on public.cours_enfants from authenticated;
grant update (member_id, family_id, semaine_a) on public.cours_enfants to authenticated;

create policy cours_seances_lire on public.cours_seances for select to authenticated using (private.is_member(family_id));

create policy cours_prets_lire on public.cours_prets for select to authenticated using (private.is_member(family_id));
create policy cours_prets_cocher on public.cours_prets for insert to authenticated
  with check (private.is_member(family_id) and private.membre_de(member_id, family_id) and (par is null or par = private.my_member(family_id)));
create policy cours_prets_decocher on public.cours_prets for delete to authenticated using (private.is_member(family_id));

create policy cours_reglages_lire on public.cours_reglages for select to authenticated using (private.is_member(family_id));
create policy cours_reglages_ajouter on public.cours_reglages for insert to authenticated with check (private.is_member(family_id));
create policy cours_reglages_modifier on public.cours_reglages for update to authenticated
  using (private.is_member(family_id)) with check (private.is_member(family_id));
