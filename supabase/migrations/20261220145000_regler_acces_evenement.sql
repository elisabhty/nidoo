-- Changer qui voit un événement après sa création (Elisa, 20 déc. : « on ne peut plus changer la confidentialité de
-- l'event »). L'audience restait figée (20261219193000_agenda_confidentialite.sql) parce que les fichiers, les
-- préparatifs, l'album et la liste de cadeaux en dépendent : ce changement passe donc par une seule fonction qui les
-- remet d'accord.
--  • seul l'auteur le peut ; une date de toute la maison sans auteur (un anniversaire ajouté par l'appli) devient celle de
--    qui la restreint ;
--  • les préparatifs suivent la nouvelle audience ; un préparatif fait ou confié par quelqu'un qui ne verrait plus la date
--    se détache d'elle (il reste dans les tâches, avec les droits qu'il avait) ;
--  • un album ou une liste de cadeaux ne se lie qu'à une date de toute la maison : la date restreinte, le lien part
--    (l'album et la liste restent) ;
--  • les fichiers suivent tout seuls (leurs règles lisent celles de l'événement).

create or replace function private.garder_acces_evenement() returns trigger
language plpgsql set search_path = '' as $$
begin
  -- regler_acces_evenement change l'audience (et l'auteur d'une date sans auteur) en connaissance de cause
  if coalesce(current_setting('nidoo.regler_acces', true), '') = 'oui' then
    if new.family_id <> old.family_id or new.id <> old.id then raise exception 'ACCES_EVENEMENT'; end if;
    return new;
  end if;
  if new.visibilite <> old.visibilite or new.visible_par <> old.visible_par
    or new.family_id <> old.family_id or new.id <> old.id
    or (new.created_by is distinct from old.created_by and not (new.created_by is null and pg_trigger_depth() > 1)) then
    raise exception 'ACCES_EVENEMENT';
  end if;
  return new;
end;
$$;
revoke all on function private.garder_acces_evenement() from public, anon, authenticated;

-- Les préparatifs remis d'accord par regler_acces_evenement : la normalisation habituelle, sans le contrôle « seul
-- l'auteur change les droits d'une tâche » (c'est l'auteur de la date qui décide, pour toutes).
do $migration$
declare
  definition text := pg_get_functiondef('private.tache_acces()'::regprocedure);
  clause text := 'if (select auth.uid()) is null or pg_trigger_depth() > 1 then return new; end if;';
begin
  if array_length(string_to_array(definition, clause), 1) <> 2 then raise exception 'TACHE_ACCES_INATTENDU'; end if;
  execute replace(definition, clause,
    'if (select auth.uid()) is null or pg_trigger_depth() > 1 or coalesce(current_setting(''nidoo.regler_acces'', true), '''') = ''oui'' then return new; end if;');
end;
$migration$;

create or replace function public.regler_acces_evenement(p_event uuid, p_visibilite text, p_visible_par uuid[] default '{}')
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  ev public.events%rowtype;
  moi uuid;
  auteur uuid;
  vis text := p_visibilite;
  par uuid[];
  permis uuid[];
  reste uuid[];
  t record;
  detaches int := 0;
  liens int := 0;
  n int;
begin
  select * into ev from public.events where id = p_event for update;
  if not found then raise exception 'EVENEMENT_INCONNU'; end if;
  moi := private.my_member(ev.family_id);
  if moi is null then raise exception 'EVENEMENT_INCONNU'; end if;
  if not (ev.created_by = moi or (ev.created_by is null and ev.visibilite = 'famille')) then raise exception 'AUTEUR_SEUL'; end if;
  if vis is null or vis not in ('famille', 'prive', 'selection') then raise exception 'ACCES_EVENEMENT'; end if;
  auteur := coalesce(ev.created_by, moi);
  -- des membres de la maison, sans l'auteur ; une sélection vide, c'est « moi uniquement »
  par := array(select distinct x from unnest(coalesce(p_visible_par, '{}'::uuid[])) x
               where x is distinct from auteur and exists (select 1 from public.members m where m.id = x and m.family_id = ev.family_id));
  if vis <> 'selection' then par := '{}'; elsif cardinality(par) = 0 then vis := 'prive'; end if;
  if vis = ev.visibilite and par = ev.visible_par then
    return jsonb_build_object('preparatifs_detaches', 0, 'liens_retires', 0);
  end if;

  perform set_config('nidoo.regler_acces', 'oui', true);
  update public.events
     set visibilite = vis, visible_par = par, created_by = case when vis = 'famille' then ev.created_by else auteur end
   where id = ev.id;

  if vis <> 'famille' then
    update public.folders set event_id = null where event_id = ev.id;
    get diagnostics n = row_count; liens := liens + n;
    update public.gift_lists set event_id = null where event_id = ev.id;
    get diagnostics n = row_count; liens := liens + n;
  end if;

  permis := array_remove(array[auteur] || par, null);
  for t in select * from public.list_items where event_id = ev.id loop
    if vis = 'famille' then
      update public.list_items set visibilite = 'famille', visible_par = '{}' where id = t.id;
    elsif array_remove(array[t.created_by, t.assigned_to] || t.aussi_a, null) <@ permis then
      reste := array_remove(permis, t.created_by);
      update public.list_items
         set visibilite = case when cardinality(reste) = 0 then 'prive' else 'selection' end, visible_par = reste
       where id = t.id;
    else
      update public.list_items set event_id = null where id = t.id;
      detaches := detaches + 1;
    end if;
  end loop;
  perform set_config('nidoo.regler_acces', '', true);
  return jsonb_build_object('preparatifs_detaches', detaches, 'liens_retires', liens);
end;
$$;
revoke all on function public.regler_acces_evenement(uuid, text, uuid[]) from public, anon;
grant execute on function public.regler_acces_evenement(uuid, text, uuid[]) to authenticated;
