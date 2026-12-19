-- L'audience est choisie à la création. Les participants ne sont pas un droit de lecture.
-- Les anciens événements et les anciennes versions du client restent en mode famille.
alter table public.events
  add column visibilite text not null default 'famille' check (visibilite in ('famille','prive','selection')),
  add column visible_par uuid[] not null default '{}',
  add constraint events_destinataires check (
    (visibilite = 'selection' and cardinality(visible_par) > 0) or
    (visibilite <> 'selection' and cardinality(visible_par) = 0)
  );

alter policy events_select on public.events using (
  private.is_member(family_id) and (
    visibilite = 'famille' or created_by = private.my_member(family_id)
    or (visibilite = 'selection' and private.my_member(family_id) = any(visible_par))
  )
);
alter policy events_insert on public.events with check (
  private.is_member(family_id)
  and (created_by = private.my_member(family_id) or (visibilite = 'famille' and created_by is null))
  and private.tous_de_la_maison(visible_par, family_id)
);
-- Pour un événement restreint, même l'anniversaire de quelqu'un reste sous le contrôle de l'auteur.
alter policy events_update on public.events using (
  private.is_member(family_id) and (created_by = private.my_member(family_id)
    or (visibilite = 'famille' and (created_by is null or (kind = 'anniversaire' and members = array[private.my_member(family_id)]))))
) with check (
  private.is_member(family_id) and (created_by = private.my_member(family_id)
    or (visibilite = 'famille' and (created_by is null or (kind = 'anniversaire' and members = array[private.my_member(family_id)]))))
);
alter policy events_delete on public.events using (
  private.is_member(family_id) and (created_by = private.my_member(family_id)
    or (visibilite = 'famille' and (created_by is null or (kind = 'anniversaire' and members = array[private.my_member(family_id)]))))
);

create function private.garder_acces_evenement() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.visibilite <> old.visibilite or new.visible_par <> old.visible_par
    or new.family_id <> old.family_id or new.id <> old.id
    or (new.created_by is distinct from old.created_by and not (new.created_by is null and pg_trigger_depth() > 1)) then
    raise exception 'ACCES_EVENEMENT';
  end if;
  return new;
end;
$$;
revoke all on function private.garder_acces_evenement() from public, anon, authenticated;
create trigger events_garder_acces before update on public.events
  for each row execute function private.garder_acces_evenement();

-- Les sous-requêtes sont exécutées avec les droits du lecteur, donc avec la politique de l'événement.
alter policy evenement_billets_lire on public.evenement_billets using (
  exists (select 1 from public.events e where e.id = evenement_billets.event_id and e.family_id = evenement_billets.family_id)
);
-- Éviter la lecture récursive de la table depuis sa propre politique d'insertion.
alter policy evenement_billets_ajouter on public.evenement_billets with check (
  ajoute_par = private.my_member(family_id)
  and exists (select 1 from public.events e where e.id = evenement_billets.event_id and e.family_id = evenement_billets.family_id)
  and chemin like family_id::text || '/' || event_id::text || '/%'
);
create function private.limite_billets_evenement() returns trigger
language plpgsql set search_path = '' as $$
begin
  if (select count(*) from public.evenement_billets b where b.event_id = new.event_id) >= 12 then
    raise exception 'LIMITE_BILLETS';
  end if;
  return new;
end;
$$;
revoke all on function private.limite_billets_evenement() from public, anon, authenticated;
create trigger evenement_billets_limite before insert on public.evenement_billets
  for each row execute function private.limite_billets_evenement();

alter policy evenement_billets_retirer on public.evenement_billets using (
  exists (select 1 from public.events e where e.id = evenement_billets.event_id and e.family_id = evenement_billets.family_id
    and private.my_member(e.family_id) in (e.created_by, evenement_billets.ajoute_par))
);
-- Les fichiers sont rangés sous maison/événement/fichier, avant la création de la ligne du billet.
alter policy billets_lire on storage.objects using (
  bucket_id = 'billets' and exists (select 1 from public.events e
    where e.family_id = private.family_of_path(name) and e.id::text = split_part(name, '/', 2))
);
alter policy billets_ajouter on storage.objects with check (
  bucket_id = 'billets' and exists (select 1 from public.events e
    where e.family_id = private.family_of_path(name) and e.id::text = split_part(name, '/', 2))
);
alter policy billets_retirer on storage.objects using (
  bucket_id = 'billets' and exists (select 1 from public.events e
    where e.family_id = private.family_of_path(name) and e.id::text = split_part(name, '/', 2)
      and (owner_id = (select auth.uid())::text or e.created_by = private.my_member(e.family_id)))
);

-- Les listes de cadeaux et les albums ont leur propre audience. On ne lie que des dates familiales.
-- Une tâche liée ne peut pas révéler les préparatifs à une personne qui ne voit pas la date.
create or replace function private.tache_meme_maison() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  ev public.events%rowtype;
  permis uuid[];
begin
  if new.event_id is null then return new; end if;
  select * into ev from public.events where id = new.event_id and family_id = new.family_id;
  if not found then raise exception 'EVENEMENT_AILLEURS'; end if;
  if ev.visibilite = 'famille' then return new; end if;
  if tg_table_name <> 'list_items' then raise exception 'EVENEMENT_AILLEURS'; end if;
  permis := array_remove(array[ev.created_by] || ev.visible_par, null);
  if new.visibilite = 'famille'
     or not (array_remove(array[new.created_by, new.assigned_to] || new.aussi_a || new.visible_par, null) <@ permis)
     or (auth.uid() is not null and pg_trigger_depth() = 1 and
         not coalesce(private.my_member(new.family_id) = any(permis), false)) then
    raise exception 'ACCES_PREPARATIFS';
  end if;
  return new;
end;
$$;
drop trigger list_items_event_meme_maison on public.list_items;
create trigger list_items_event_meme_maison before insert or update of event_id, family_id, visibilite, visible_par, assigned_to, aussi_a, created_by
  on public.list_items for each row execute function private.tache_meme_maison();

-- Le widget iPhone s'exécute avec les droits du serveur. Filtrer avant le tri et la limite
-- sans écraser les autres modules du widget, ni changer les droits de la fonction.
do $migration$
declare
  definition text := pg_get_functiondef('private.widget_etat_base(uuid,uuid)'::regprocedure);
  clause text := 'where e.family_id = p_family';
begin
  if array_length(string_to_array(definition, clause), 1) <> 2 then raise exception 'WIDGET_AGENDA_INATTENDU'; end if;
  execute replace(definition, clause, clause || $filtre$
      and (e.visibilite = 'famille' or e.created_by = p_me or (e.visibilite = 'selection' and p_me = any(e.visible_par)))$filtre$);
end;
$migration$;

-- Le widget peut lui aussi cocher un préparatif. Vérifier le lecteur de sa clé
-- même lorsque le bouton est utilisé sans session interactive.
do $migration$
declare
  definition text := pg_get_functiondef('public.widget_agir(text,text,jsonb)'::regprocedure);
  clause text := $ancien$where i.id = (a ->> 'id')::uuid and i.family_id = k.family_id;$ancien$;
begin
  if array_length(string_to_array(definition, clause), 1) <> 2 then raise exception 'WIDGET_TACHE_INATTENDU'; end if;
  execute replace(definition, clause, $filtre$where i.id = (a ->> 'id')::uuid and i.family_id = k.family_id
        and (i.visibilite = 'famille' or k.member_id in (i.created_by, i.assigned_to)
          or k.member_id = any(i.aussi_a) or (i.visibilite = 'selection' and k.member_id = any(i.visible_par)));$filtre$);
end;
$migration$;
