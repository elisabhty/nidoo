-- Deux tables séparées : aucune information sur les réservations dans les envies du destinataire.
create table public.gift_wishes (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  owner_id uuid not null references public.members(id) on delete cascade,
  occasion text not null check (occasion in ('noel','anniversaire','quotidien') or (occasion like 'autre:%' and char_length(occasion) between 7 and 46)),
  title text not null check (char_length(trim(title)) between 1 and 100),
  price text not null default '' check (char_length(price) <= 40),
  link text not null default '' check (char_length(link) <= 2000 and (link = '' or link ~ '^https?://')),
  photo text check (photo is null or (char_length(photo) <= 220000 and photo like 'data:image/jpeg;base64,%')),
  favorite boolean not null default false,
  received boolean not null default false,
  created_at timestamptz not null default now(),
  unique (id, family_id)
);
create index gift_wishes_family on public.gift_wishes(family_id, owner_id);
create table public.gift_reservations (
  wish_id uuid primary key,
  family_id uuid not null,
  member_id uuid not null references public.members(id) on delete cascade,
  foreign key (wish_id, family_id) references public.gift_wishes(id, family_id) on delete cascade
);
create index gift_reservations_family on public.gift_reservations(family_id);
alter table public.gift_wishes enable row level security;
alter table public.gift_reservations enable row level security;
revoke all on public.gift_wishes, public.gift_reservations from anon, authenticated;
grant select, insert, delete on public.gift_wishes to authenticated;
grant update(title, price, link, photo, favorite, received) on public.gift_wishes to authenticated;
grant select, insert, delete on public.gift_reservations to authenticated;

create policy gifts_read on public.gift_wishes for select to authenticated using (private.is_member(family_id));
create policy gifts_add on public.gift_wishes for insert to authenticated with check (
  private.is_member(family_id) and exists (
    select 1 from public.members m where m.id = owner_id and m.family_id = gift_wishes.family_id
      and (m.id = private.my_member(m.family_id) or (m.user_id is null and m.managed_by = private.my_member(m.family_id)))
  )
);
create policy gifts_edit on public.gift_wishes for update to authenticated using (
  private.is_member(family_id) and exists (select 1 from public.members m where m.id = owner_id and m.family_id = gift_wishes.family_id
    and (m.id = private.my_member(m.family_id) or (m.user_id is null and m.managed_by = private.my_member(m.family_id))))
) with check (
  private.is_member(family_id) and exists (select 1 from public.members m where m.id = owner_id and m.family_id = gift_wishes.family_id
    and (m.id = private.my_member(m.family_id) or (m.user_id is null and m.managed_by = private.my_member(m.family_id))))
);
create policy gifts_remove on public.gift_wishes for delete to authenticated using (
  private.is_member(family_id) and exists (select 1 from public.members m where m.id = owner_id and m.family_id = gift_wishes.family_id
    and (m.id = private.my_member(m.family_id) or (m.user_id is null and m.managed_by = private.my_member(m.family_id))))
);
create policy reservations_read on public.gift_reservations for select to authenticated using (
  private.is_member(family_id) and exists (
    select 1 from public.gift_wishes w where w.id = wish_id and w.family_id = gift_reservations.family_id
      and w.owner_id <> private.my_member(w.family_id)
  )
);
create policy reservations_add on public.gift_reservations for insert to authenticated with check (
  member_id = private.my_member(family_id) and exists (
    select 1 from public.gift_wishes w where w.id = wish_id and w.family_id = gift_reservations.family_id
      and w.owner_id <> member_id and not w.received
  )
);
create policy reservations_remove on public.gift_reservations for delete to authenticated using (
  member_id = private.my_member(family_id)
);
-- Pas de Realtime sur les réservations : même l'événement de suppression pourrait dévoiler une surprise.
