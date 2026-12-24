-- Les nuits du bébé, seulement pour ses deux parents (Elisa, 24 déc., d'après la relecture de Muse). Avant : toute la
-- maison pouvait lire l'allaitement et le journal, et n'importe qui pouvait noter un réveil, à n'importe quelle heure.
--   1. lire, régler, noter : les deux qui se partagent les nuits, personne d'autre ; les autres savent seulement que
--      c'est déjà réglé (nuits_prises), sans rien voir ;
--   2. un réveil se note de 36 h en arrière à maintenant ;
--   3. chaque changement garde sa trace : qui, quand, avant, après (écrite par la base, pas par l'appli) ;
--   4. un parent quitte la maison : l'autre garde tout et choisit avec qui continuer ; les deux partent : tout s'efface.

alter table public.nuits add column if not exists fuseau text check (fuseau is null or char_length(fuseau) between 1 and 60);

create table public.nuit_changements (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  bebe_id uuid not null references public.members(id) on delete cascade,
  par uuid references public.members(id) on delete set null,
  at timestamptz not null default now(),
  avant jsonb not null,
  apres jsonb not null
);
create index nuit_changements_bebe on public.nuit_changements(family_id, bebe_id, at desc);
alter table public.nuit_changements enable row level security;
revoke all on public.nuit_changements from anon, authenticated;
grant select on public.nuit_changements to authenticated;

-- ───── 1 et 2 : qui lit, qui règle, qui note ─────
drop policy nuits_lire on public.nuits;
drop policy nuits_poser on public.nuits;
drop policy nuits_changer on public.nuits;
drop policy nuits_retirer on public.nuits;
create policy nuits_lire on public.nuits for select to authenticated using (private.my_member(family_id) = any(parents));
create policy nuits_poser on public.nuits for insert to authenticated with check (
  private.my_member(family_id) = any(parents)
  and exists (select 1 from public.members b where b.id = bebe_id and b.family_id = nuits.family_id and b.user_id is null)
  and (select count(*) from public.members m where m.id = any(parents) and m.family_id = nuits.family_id and m.user_id is not null) = 2
);
create policy nuits_changer on public.nuits for update to authenticated using (private.my_member(family_id) = any(parents)) with check (
  private.my_member(family_id) = any(parents)
  and exists (select 1 from public.members b where b.id = bebe_id and b.family_id = nuits.family_id and b.user_id is null)
  and (select count(*) from public.members m where m.id = any(parents) and m.family_id = nuits.family_id and m.user_id is not null) = 2
);
create policy nuits_retirer on public.nuits for delete to authenticated using (private.my_member(family_id) = any(parents));

drop policy reveils_lire on public.nuit_reveils;
drop policy reveils_noter on public.nuit_reveils;
create policy reveils_lire on public.nuit_reveils for select to authenticated using (
  exists (select 1 from public.nuits n where n.bebe_id = nuit_reveils.bebe_id and n.family_id = nuit_reveils.family_id and private.my_member(n.family_id) = any(n.parents))
);
create policy reveils_noter on public.nuit_reveils for insert to authenticated with check (
  member_id = private.my_member(family_id)
  and at between now() - interval '36 hours' and now() + interval '10 minutes'
  and exists (select 1 from public.nuits n where n.bebe_id = nuit_reveils.bebe_id and n.family_id = nuit_reveils.family_id and private.my_member(n.family_id) = any(n.parents))
);
create policy changements_lire on public.nuit_changements for select to authenticated using (
  exists (select 1 from public.nuits n where n.bebe_id = nuit_changements.bebe_id and n.family_id = nuit_changements.family_id and private.my_member(n.family_id) = any(n.parents))
);

-- Les bébés dont les nuits sont déjà partagées : la maison sait que c'est réglé, sans savoir par qui ni comment.
create or replace function public.nuits_prises(p_family uuid) returns uuid[]
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_member(p_family) then raise exception 'PAS_MEMBRE'; end if;
  return coalesce((select array_agg(n.bebe_id) from public.nuits n where n.family_id = p_family), '{}');
end;
$$;
revoke all on function public.nuits_prises(uuid) from public, anon;
grant execute on function public.nuits_prises(uuid) to authenticated;

-- ───── 3 : la trace ─────
create or replace function private.nuits_trace() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  a jsonb := to_jsonb(old) - 'updated_at' - 'fuseau' - 'family_id' - 'bebe_id';
  b jsonb := to_jsonb(new) - 'updated_at' - 'fuseau' - 'family_id' - 'bebe_id';
begin
  new.updated_at := now();
  if a is distinct from b then
    insert into public.nuit_changements(family_id, bebe_id, par, avant, apres) values (new.family_id, new.bebe_id, private.my_member(new.family_id), a, b);
    delete from public.nuit_changements c where c.bebe_id = new.bebe_id
      and c.id not in (select x.id from public.nuit_changements x where x.bebe_id = new.bebe_id order by x.at desc limit 30);
  end if;
  return new;
end;
$$;
create trigger nuits_trace before update on public.nuits for each row execute function private.nuits_trace();

-- ───── 4 : les départs ─────
create or replace function private.nuits_depart() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.nuits n where n.family_id = old.family_id and old.id = any(n.parents)
    and not exists (select 1 from public.members m where m.id = any(n.parents) and m.family_id = n.family_id);
  return null;
end;
$$;
create trigger nuits_depart after delete on public.members for each row execute function private.nuits_depart();
create or replace function private.nuits_effacees() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.nuit_reveils v where v.bebe_id = old.bebe_id;
  delete from public.nuit_changements c where c.bebe_id = old.bebe_id;
  return null;
end;
$$;
create trigger nuits_effacees after delete on public.nuits for each row execute function private.nuits_effacees();
