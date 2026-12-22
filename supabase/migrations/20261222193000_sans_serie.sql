-- NIDOO — plus de série de jours (Elisa, 22 déc. : « supprime la série »). L'étoile du jour reste, toujours la même : +1 en
-- passant à la maison, une fois par jour et par membre (elle grandissait à +2 puis +3 avec les jours de suite).
-- Rien n'est effacé : la série se lisait dans star_log, elle n'avait pas de table.
-- private.widget_serie et la clé « serie » de widget_etat restent le temps que les iPhone passent à la version sans le
-- widget « Notre série ».

create or replace function public.etoile_du_jour(p_family uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  mid uuid := private.my_member(p_family);
  aujourdhui date := (now() at time zone 'Europe/Paris')::date;
begin
  if mid is null then
    raise exception 'PAS_DE_LA_FAMILLE';
  end if;
  -- deux appareils en même temps : un seul passe
  perform pg_advisory_xact_lock(hashtext('etoile_du_jour:' || mid::text));
  if exists (
    select 1 from public.star_log s
    where s.member_id = mid and s.reason = 'jour'
      and s.created_at >= (aujourdhui::timestamp at time zone 'Europe/Paris')
  ) then
    return jsonb_build_object('gain', 0);
  end if;
  perform private.award(p_family, mid, 'jour', 1);
  return jsonb_build_object('gain', 1);
end;
$$;

revoke all on function public.etoile_du_jour(uuid) from public, anon;
grant execute on function public.etoile_du_jour(uuid) to authenticated;
