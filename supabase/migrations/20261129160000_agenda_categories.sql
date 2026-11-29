-- L'agenda en 8 catégories (Elisa, 29 et 30 novembre) : anniversaire, rendez-vous, activité, repas en famille,
-- sortie, vacances, événement, autre. Les anciennes versions de l'appli lisent les nouvelles comme un « événement ».
alter table public.events drop constraint if exists events_kind_check;
alter table public.events add constraint events_kind_check
  check (kind in ('anniversaire', 'rdv', 'activite', 'repas', 'sortie', 'vacances', 'evenement', 'autre'));

-- Son anniversaire, avec son accord : la personne concernée peut changer sa date ou le retirer de l'agenda,
-- même quand un proche l'a ajouté pour elle (avant, seul l'auteur d'un événement pouvait y toucher).
drop policy if exists events_update on public.events;
create policy events_update on public.events for update
  using (private.is_member(family_id) and (created_by is null or created_by = private.my_member(family_id)
    or (kind = 'anniversaire' and members = array[private.my_member(family_id)])))
  with check (private.is_member(family_id) and (created_by is null or created_by = private.my_member(family_id)
    or (kind = 'anniversaire' and members = array[private.my_member(family_id)])));
drop policy if exists events_delete on public.events;
create policy events_delete on public.events for delete
  using (private.is_member(family_id) and (created_by is null or created_by = private.my_member(family_id)
    or (kind = 'anniversaire' and members = array[private.my_member(family_id)])));
