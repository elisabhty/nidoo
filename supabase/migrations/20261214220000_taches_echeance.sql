-- L'échéance d'une tâche (Elisa, 14 déc. : « on voit la date limite s'il y en a une » ; d'accord pour la colonne) : un
-- jour, facultatif. Une tâche qui prépare un événement garde la date de l'événement quand elle n'en a pas.
alter table public.list_items add column if not exists echeance date;

-- La même limite que pour le titre et l'événement d'une tâche privée ou partagée (private.tache_acces) : seule la
-- personne qui l'a écrite en change l'échéance. Une tâche de toute la maison : tout le monde, comme le reste.
create or replace function private.tache_echeance() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null or pg_trigger_depth() > 1 then return new; end if;
  if new.echeance is distinct from old.echeance and old.visibilite <> 'famille'
     and old.created_by is distinct from private.my_member(new.family_id) then
    raise exception 'ACCES_TACHE';
  end if;
  return new;
end;
$$;
revoke all on function private.tache_echeance() from public, anon, authenticated;
drop trigger if exists list_items_echeance on public.list_items;
create trigger list_items_echeance before update of echeance on public.list_items
  for each row execute function private.tache_echeance();
