-- Les tâches (« À faire ») : un niveau d'accès pour chacune (Elisa, 11 déc. : « pareil pour les tâches, définir un
-- niveau d'accès privé, choisir ou tout le monde »).
-- - « famille » (par défaut, comme avant) : toute la maison la voit, la coche, la modifie ;
-- - « prive » : son auteur seulement ;
-- - « selection » : son auteur et les personnes choisies (visible_par).
-- La personne à qui elle est confiée la voit toujours (on lui a confié : elle doit la trouver, et la notification
-- « … t'a confié une tâche » lui arrive). Une tâche privée ou partagée avec certains : ceux qui la voient la cochent et
-- peuvent la prendre pour eux ; seul son auteur la renomme, la retire, ou change qui la voit.
-- Les courses restent à toute la maison. Ajouts seulement : les tâches déjà là restent « famille ».

alter table public.list_items add column visibilite text not null default 'famille'
  check (visibilite in ('famille', 'prive', 'selection'));
alter table public.list_items add column visible_par uuid[] not null default '{}' check (cardinality(visible_par) <= 30);
alter table public.list_items add constraint list_items_courses_a_tous check (kind = 'tache' or visibilite = 'famille');

-- Mes fiches de membre, dans toutes mes maisons : un tableau lu une fois par requête dans les règles ci-dessous.
create function private.mes_membres() returns uuid[]
language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(m.id), '{}') from public.members m where m.user_id = (select auth.uid());
$$;

-- La même règle pour une tâche, quand on n'en a qu'une à juger (le déclencheur ci-dessous).
create function private.tache_visible(p_vis text, p_par uuid[], p_auteur uuid, p_pour uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_vis = 'famille' or exists (
    select 1 from public.members m
    where m.user_id = (select auth.uid())
      and (m.id = p_auteur or m.id = p_pour or (p_vis = 'selection' and m.id = any (p_par)))
  );
$$;

revoke all on function private.mes_membres() from public, anon;
revoke all on function private.tache_visible(text, uuid[], uuid, uuid) from public, anon;
grant execute on function private.mes_membres() to authenticated;
grant execute on function private.tache_visible(text, uuid[], uuid, uuid) to authenticated;

drop policy list_items_all on public.list_items;
create policy list_items_lire on public.list_items for select to authenticated
  using (private.is_member(family_id) and (
    visibilite = 'famille'
    or array[created_by, assigned_to] && coalesce((select private.mes_membres()), '{}')
    or (visibilite = 'selection' and visible_par && coalesce((select private.mes_membres()), '{}'))));
-- une tâche privée ou partagée avec certains : écrite à son nom, et partagée dans la maison seulement
create policy list_items_ajouter on public.list_items for insert to authenticated
  with check (private.is_member(family_id)
    and (visibilite = 'famille' or created_by = private.my_member(family_id))
    and private.tous_de_la_maison(visible_par, family_id));
create policy list_items_modifier on public.list_items for update to authenticated
  using (private.is_member(family_id) and (
    visibilite = 'famille'
    or array[created_by, assigned_to] && coalesce((select private.mes_membres()), '{}')
    or (visibilite = 'selection' and visible_par && coalesce((select private.mes_membres()), '{}'))))
  with check (private.is_member(family_id) and private.tous_de_la_maison(visible_par, family_id));
-- retirer : toute la maison pour une tâche de toute la maison ; sinon son auteur (ou ceux qui la voient, s'il est parti)
create policy list_items_retirer on public.list_items for delete to authenticated
  using (private.is_member(family_id) and (
    visibilite = 'famille'
    or created_by = any (coalesce((select private.mes_membres()), '{}'))
    or (created_by is null and (
      assigned_to = any (coalesce((select private.mes_membres()), '{}'))
      or (visibilite = 'selection' and visible_par && coalesce((select private.mes_membres()), '{}'))))));

-- Ce que les règles ne savent pas dire colonne par colonne. Le serveur (sans compte) et les mises à null faites par la
-- base quand un membre quitte la maison (déclencheur imbriqué) passent sans contrôle.
create function private.tache_acces() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  moi uuid;
begin
  -- rangé : la liste ne sert qu'aux tâches partagées avec certains, et jamais à leur auteur
  if new.visibilite <> 'selection' then
    new.visible_par := '{}';
  else
    new.visible_par := array(select distinct x from unnest(new.visible_par) x where x is distinct from new.created_by);
  end if;
  if (select auth.uid()) is null or pg_trigger_depth() > 1 then return new; end if;
  moi := private.my_member(new.family_id);

  if tg_op = 'INSERT' then
    if new.visibilite <> 'famille' and new.created_by is distinct from moi then raise exception 'ACCES_TACHE'; end if;
    return new;
  end if;

  -- une tâche que je ne vois pas (le widget écrit par une fonction du serveur) : comme si elle n'existait pas
  if not private.tache_visible(old.visibilite, old.visible_par, old.created_by, old.assigned_to) then
    raise exception 'TACHE_INCONNUE';
  end if;
  if new.created_by is distinct from old.created_by or new.family_id <> old.family_id or new.kind <> old.kind then
    raise exception 'ACCES_TACHE';
  end if;
  if (old.visibilite <> 'famille' or new.visibilite <> 'famille') and old.created_by is distinct from moi then
    -- les autres la cochent, et la prennent pour eux (ou la confient à quelqu'un qui la voit déjà)
    if new.visibilite <> old.visibilite or new.visible_par <> old.visible_par or new.title <> old.title
       or new.event_id is distinct from old.event_id then
      raise exception 'ACCES_TACHE';
    end if;
    if new.assigned_to is distinct from old.assigned_to and new.assigned_to is not null
       and new.assigned_to is distinct from moi and new.assigned_to is distinct from old.created_by
       and not (new.assigned_to = any (old.visible_par)) then
      raise exception 'ACCES_TACHE';
    end if;
  end if;
  return new;
end;
$$;
revoke all on function private.tache_acces() from public, anon, authenticated;
create trigger list_items_acces before insert or update on public.list_items
  for each row execute function private.tache_acces();

-- Les widgets de l'iPhone : la liste ne montre que les tâches que la personne voit dans l'appli (le reste de l'état ne
-- change pas). Le bouton « fait » du widget passe par le déclencheur ci-dessus.
alter function private.widget_etat(uuid, uuid) rename to widget_etat_lieux;
create function private.widget_etat(p_family uuid, p_me uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select private.widget_etat_lieux(p_family, p_me) || jsonb_build_object('liste', (
    select coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'k', i.kind, 't', i.title, 'p', i.assigned_to) order by i.created_at), '[]'::jsonb)
    from (
      select * from public.list_items i
      where i.family_id = p_family and not i.done
        and (i.visibilite = 'famille' or p_me in (i.created_by, i.assigned_to) or (i.visibilite = 'selection' and p_me = any (i.visible_par)))
      order by i.created_at limit 40
    ) i
  ));
$$;
revoke execute on function private.widget_etat(uuid, uuid), private.widget_etat_lieux(uuid, uuid) from public, anon, authenticated;
