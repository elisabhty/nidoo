-- NIDOO — offrir un cadeau à plusieurs (Elisa, 15 déc. : « On l'offre à plusieurs », d'accord pour la table).
-- Avant : une seule réservation par cadeau. Maintenant : une par personne et par cadeau, et chacune dit si elle est
-- ouverte aux autres (a_plusieurs). Un cadeau pris par quelqu'un qui l'offre seul reste à lui seul ; s'il l'a ouvert,
-- les autres peuvent s'y joindre. Les applis pas encore à jour réservent « seul », comme avant.
-- Le secret ne change pas : la personne à qui on l'offre ne lit toujours rien (reservations_read).
alter table public.gift_reservations add column a_plusieurs boolean not null default false;
alter table public.gift_reservations drop constraint gift_reservations_pkey;
alter table public.gift_reservations add primary key (wish_id, member_id);

-- La règle, tenue par la base : deux personnes sur le même cadeau, seulement si les deux l'offrent à plusieurs. Les
-- réservations d'un même cadeau passent l'une après l'autre (le verrou sur l'envie). Après l'écriture, donc après les
-- droits : quelqu'un qui n'a pas le droit de réserver est refusé pareil, que le cadeau soit pris ou non (rien ne fuit).
create function private.cadeau_a_plusieurs() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.gift_wishes w where w.id = new.wish_id for no key update;
  if exists (
    select 1 from public.gift_reservations r
    where r.wish_id = new.wish_id and r.member_id <> new.member_id and not (r.a_plusieurs and new.a_plusieurs)
  ) then
    raise exception 'CADEAU_PRIS' using errcode = '23505';
  end if;
  return null;
end $$;
revoke all on function private.cadeau_a_plusieurs() from public;

create trigger gift_reservations_a_plusieurs after insert or update on public.gift_reservations
  for each row execute function private.cadeau_a_plusieurs();

-- ouvrir aux autres un cadeau que j'ai déjà réservé (ou le reprendre pour moi, si personne ne s'y est joint)
grant update (a_plusieurs) on public.gift_reservations to authenticated;
create policy reservations_edit on public.gift_reservations for update to authenticated
  using (member_id = private.my_member(family_id))
  with check (
    member_id = private.my_member(family_id) and exists (
      select 1 from public.gift_wishes w where w.id = wish_id and w.family_id = gift_reservations.family_id
        and w.owner_id <> member_id and not w.received
    )
  );
