-- NIDOO — « Notre série » sur l'écran verrouillé (Elisa, 20 déc.) : l'état des widgets dit aussi mes jours de suite.
-- La série : les jours (heure de Paris) où j'ai gagné au moins une étoile, jusqu'à aujourd'hui, ou jusqu'à hier tant
-- qu'aujourd'hui n'a pas encore compté (comme serieDe dans src/lib/serie.ts, et etoile_du_jour).

create or replace function private.widget_serie(p_me uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  aujourdhui date := (now() at time zone 'Europe/Paris')::date;
  ajd boolean;
  d date;
  n int := 0;
begin
  ajd := exists (
    select 1 from public.star_log s
    where s.member_id = p_me and s.amount > 0 and s.created_at >= (aujourdhui::timestamp at time zone 'Europe/Paris')
  );
  d := case when ajd then aujourdhui else aujourdhui - 1 end;
  while n < 400 and exists (
    select 1 from public.star_log s
    where s.member_id = p_me and s.amount > 0
      and s.created_at >= (d::timestamp at time zone 'Europe/Paris')
      and s.created_at < ((d + 1)::timestamp at time zone 'Europe/Paris')
  ) loop
    n := n + 1;
    d := d - 1;
  end loop;
  return jsonb_build_object('n', n, 'ajd', ajd);
end;
$$;
revoke all on function private.widget_serie(uuid) from public, anon, authenticated;

create or replace function private.widget_etat(p_family uuid, p_me uuid)
 returns jsonb
 language sql
 stable security definer
 set search_path to ''
as $function$
  select private.widget_etat_lieux(p_family, p_me) || jsonb_build_object('photo', (
    select jsonb_build_object('id', ph.id, 'de', ph.member_id, 'q', ph.created_at, 'd', ph.challenge, 'l', ph.body)
    from private.widget_photo_de(p_family) ph where ph.id is not null
  )) || jsonb_build_object('liste', (
    select coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'k', i.kind, 't', i.title, 'p', i.assigned_to) order by i.created_at), '[]'::jsonb)
    from (
      select * from public.list_items i
      where i.family_id = p_family and not i.done
        and (i.visibilite = 'famille' or (p_me in (i.created_by, i.assigned_to) or p_me = any (i.aussi_a)) or (i.visibilite = 'selection' and p_me = any (i.visible_par)))
      order by i.created_at limit 40
    ) i
  )) || jsonb_build_object('potager', private.widget_potager(p_family, p_me))
     || jsonb_build_object('serie', private.widget_serie(p_me));
$function$;
