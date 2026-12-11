-- Une tâche confiée à plusieurs personnes (Elisa, 11 déc. : « pouvoir choisir plusieurs personnes à assigner sur une
-- tâche »). assigned_to reste la première (les anciennes versions de l'appli et les widgets la lisent) ; aussi_a, les
-- autres. Chacune voit la tâche, l'a dans « Pour moi », et reçoit « … t'a confié une tâche ». Ajouts seulement.

alter table public.list_items add column aussi_a uuid[] not null default '{}' check (cardinality(aussi_a) <= 30);

-- Les règles : celles à qui elle est confiée, toutes, la voient
drop policy list_items_lire on public.list_items;
create policy list_items_lire on public.list_items for select to authenticated
  using (private.is_member(family_id) and (
    visibilite = 'famille'
    or (array[created_by, assigned_to] || aussi_a) && coalesce((select private.mes_membres()), '{}')
    or (visibilite = 'selection' and visible_par && coalesce((select private.mes_membres()), '{}'))));
drop policy list_items_ajouter on public.list_items;
create policy list_items_ajouter on public.list_items for insert to authenticated
  with check (private.is_member(family_id)
    and (visibilite = 'famille' or created_by = private.my_member(family_id))
    and private.tous_de_la_maison(visible_par, family_id)
    and private.tous_de_la_maison(aussi_a, family_id));
drop policy list_items_modifier on public.list_items;
create policy list_items_modifier on public.list_items for update to authenticated
  using (private.is_member(family_id) and (
    visibilite = 'famille'
    or (array[created_by, assigned_to] || aussi_a) && coalesce((select private.mes_membres()), '{}')
    or (visibilite = 'selection' and visible_par && coalesce((select private.mes_membres()), '{}'))))
  with check (private.is_member(family_id) and private.tous_de_la_maison(visible_par, family_id)
    and private.tous_de_la_maison(aussi_a, family_id));
drop policy list_items_retirer on public.list_items;
create policy list_items_retirer on public.list_items for delete to authenticated
  using (private.is_member(family_id) and (
    visibilite = 'famille'
    or created_by = any (coalesce((select private.mes_membres()), '{}'))
    or (created_by is null and (
      (array[assigned_to] || aussi_a) && coalesce((select private.mes_membres()), '{}')
      or (visibilite = 'selection' and visible_par && coalesce((select private.mes_membres()), '{}'))))));

-- Le déclencheur : rangé (sans doublon, sans la première), et les mêmes limites que pour assigned_to
create or replace function private.tache_acces() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  moi uuid;
  permis uuid[];
begin
  if new.visibilite <> 'selection' then
    new.visible_par := '{}';
  else
    new.visible_par := array(select distinct x from unnest(new.visible_par) x where x is distinct from new.created_by);
  end if;
  if new.kind <> 'tache' then
    new.aussi_a := '{}';
  else
    new.aussi_a := array(select distinct x from unnest(new.aussi_a) x where x is not null and x is distinct from new.assigned_to);
    if new.assigned_to is null and cardinality(new.aussi_a) > 0 then
      new.assigned_to := new.aussi_a[1];
      new.aussi_a := new.aussi_a[2:];
    end if;
  end if;
  if (select auth.uid()) is null or pg_trigger_depth() > 1 then return new; end if;
  moi := private.my_member(new.family_id);

  if tg_op = 'INSERT' then
    if new.visibilite <> 'famille' and new.created_by is distinct from moi then raise exception 'ACCES_TACHE'; end if;
    return new;
  end if;

  if not (old.visibilite = 'famille' or coalesce((select private.mes_membres()), '{}')
          && (array[old.created_by, old.assigned_to] || old.aussi_a
              || case when old.visibilite = 'selection' then old.visible_par else '{}'::uuid[] end)) then
    raise exception 'TACHE_INCONNUE';
  end if;
  if new.created_by is distinct from old.created_by or new.family_id <> old.family_id or new.kind <> old.kind then
    raise exception 'ACCES_TACHE';
  end if;
  if (old.visibilite <> 'famille' or new.visibilite <> 'famille') and old.created_by is distinct from moi then
    if new.visibilite <> old.visibilite or new.visible_par <> old.visible_par or new.title <> old.title
       or new.event_id is distinct from old.event_id then
      raise exception 'ACCES_TACHE';
    end if;
    -- on la prend pour soi, ou on la confie à quelqu'un qui la voit déjà
    permis := array[moi, old.created_by, old.assigned_to] || old.aussi_a || old.visible_par;
    if exists (select 1 from unnest(array[new.assigned_to] || new.aussi_a) x where x is not null and not (x = any (permis))) then
      raise exception 'ACCES_TACHE';
    end if;
  end if;
  return new;
end;
$$;
revoke all on function private.tache_acces() from public, anon, authenticated;

-- Les widgets, la notification, et l'appel au serveur : toutes celles à qui elle est confiée
do $$
declare
  d text;
  avant text;
begin
  d := pg_get_functiondef('private.widget_etat(uuid, uuid)'::regprocedure);
  avant := d;
  d := replace(d, 'p_me in (i.created_by, i.assigned_to)', '(p_me in (i.created_by, i.assigned_to) or p_me = any (i.aussi_a))');
  if d = avant then raise exception 'widget_etat : motif introuvable'; end if;
  execute d;

  d := pg_get_functiondef('public.notification_a_envoyer(text, uuid)'::regprocedure);
  avant := d;
  d := replace(d, 'li.assigned_to is null or li.assigned_to is not distinct from li.created_by',
    'not exists (select 1 from unnest(array[li.assigned_to] || li.aussi_a) x where x is not null and x is distinct from li.created_by)');
  d := replace(d, 'where mb.id = li.assigned_to and', 'where mb.id = any (array[li.assigned_to] || li.aussi_a) and');
  d := replace(d, '(''tache:'' || p_id) on conflict do nothing', '(''tache:'' || p_id || '':'' || dest.user_id) on conflict do nothing');
  if d = avant or position('li.aussi_a) and' in d) = 0 or position('dest.user_id) on conflict' in d) = 0 then
    raise exception 'notification_a_envoyer : motif introuvable';
  end if;
  execute d;

  d := pg_get_functiondef('private.appeler_notifier()'::regprocedure);
  avant := d;
  d := replace(d, 'new.assigned_to is null or new.assigned_to is not distinct from new.created_by',
    'not exists (select 1 from unnest(array[new.assigned_to] || new.aussi_a) x where x is not null and x is distinct from new.created_by)');
  if d = avant then raise exception 'appeler_notifier : motif introuvable'; end if;
  execute d;
end $$;
