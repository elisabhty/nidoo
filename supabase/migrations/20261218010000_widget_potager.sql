-- Le widget « Notre potager » (Elisa, 18 déc. : « faire un widget plante pour cet écran, comme celui du chien ») :
-- l'état des widgets dit où en est le potager (ouvert ou pas, les trois carrés, mon arrosage du jour), et le widget
-- sait arroser et récolter, avec les mêmes fonctions que l'appli (arroser_potager, harvest).

create or replace function private.widget_potager(p_family uuid, p_me uuid) returns jsonb
language sql stable security definer set search_path = ''
as $$
  with jour as (select (now() at time zone 'Europe/Paris')::date as d)
  select jsonb_build_object(
    'ouvert', exists (select 1 from public.house_items h where h.family_id = p_family and h.item_key = 'potager'),
    'palier', coalesce((select c.cost from public.house_catalog c where c.key = 'potager'), 50),
    -- moi, aujourd'hui ; et combien l'ont fait, sur combien (toute la famille : ça pousse deux fois plus)
    'arrose', exists (select 1 from public.garden_water w, jour where w.family_id = p_family and w.day = jour.d and w.member_id = p_me),
    'arroseurs', (select count(*) from public.garden_water w, jour where w.family_id = p_family and w.day = jour.d),
    'famille', (select count(*) from public.members m where m.family_id = p_family and m.user_id is not null),
    'carres', coalesce((
      select jsonb_agg(jsonb_build_object('c', g.plot, 'p', g.plant, 'g', g.growth, 'm', i.ripe, 'r', i.reward) order by g.plot)
      from public.garden_plots g cross join lateral private.plant_info(g.plant) i
      where g.family_id = p_family
    ), '[]'::jsonb)
  );
$$;
revoke all on function private.widget_potager(uuid, uuid) from public, anon, authenticated;

-- l'état des widgets : le même, et le potager en plus
do $m$
declare
  d text;
begin
  d := pg_get_functiondef('private.widget_etat(uuid, uuid)'::regprocedure);
  if position('widget_potager' in d) = 0 then
    d := regexp_replace(d, '\)\);\s*\$function\$\s*$', ')) || jsonb_build_object(''potager'', private.widget_potager(p_family, p_me));' || chr(10) || '$function$' || chr(10));
    if position('widget_potager' in d) = 0 then raise exception 'widget_etat : je ne trouve pas la fin'; end if;
    execute d;
  end if;
end;
$m$;

-- les boutons des widgets : arroser et récolter en plus (juste avant le vote)
do $m$
declare
  d text;
begin
  d := pg_get_functiondef('public.widget_agir(text, text, jsonb)'::regprocedure);
  if position('''arroser''' in d) = 0 then
    d := replace(d, '  elsif p_action = ''vote'' then', $x$  elsif p_action = 'arroser' then
    -- le widget « Notre potager » : l'arrosage du jour, comme dans l'appli (+1 étoile, et ça pousse)
    perform public.arroser_potager(k.family_id);

  elsif p_action = 'recolter' then
    v_n := (a ->> 'c')::int;
    if v_n is null or v_n not between 0 and 2 then raise exception 'PARCELLE_VIDE'; end if;
    perform public.harvest(k.family_id, v_n);

  elsif p_action = 'vote' then$x$);
    if position('''arroser''' in d) = 0 then raise exception 'widget_agir : je ne trouve pas le vote'; end if;
    execute d;
  end if;
end;
$m$;
