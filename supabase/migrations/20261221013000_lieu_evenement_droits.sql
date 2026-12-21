-- NIDOO — relier un resto ou une sortie à un événement (20261220234500_lieu_evenement.sql) : la colonne event_id n'était
-- pas dans les colonnes qu'on a le droit de changer (UPDATE par colonnes), d'où « Petit souci » après « Planifier »
-- (Elisa, 21 déc.). Et l'événement relié est forcément de la même maison.
grant update (event_id) on public.envies_lieux to authenticated;

create or replace function private.envie_lieu_evenement() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.event_id is not null and not exists (select 1 from public.events e where e.id = new.event_id and e.family_id = new.family_id) then
    raise exception 'EVENEMENT_INCONNU';
  end if;
  return new;
end;
$$;
revoke all on function private.envie_lieu_evenement() from public, anon, authenticated;
drop trigger if exists envies_lieux_evenement on public.envies_lieux;
create trigger envies_lieux_evenement before insert or update of event_id on public.envies_lieux
  for each row execute function private.envie_lieu_evenement();
