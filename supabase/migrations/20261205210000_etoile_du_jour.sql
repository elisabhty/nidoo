-- Revenir chaque jour (Elisa, 5 déc., inspirée de Cozy Couples) : l'étoile du jour, une fois par jour et par membre,
-- dès qu'on passe à la maison. Elle grandit avec la série : +1, +2 dès 3 jours de suite, +3 dès 7 jours.
-- Un jour compte dès qu'on a gagné au moins une étoile (l'étoile du jour suffit) ; les jours sont ceux de Paris.
-- Rien de nouveau à stocker : la série se lit dans star_log.

create or replace function public.etoile_du_jour(p_family uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  mid uuid := private.my_member(p_family);
  aujourdhui date := (now() at time zone 'Europe/Paris')::date;
  d date := aujourdhui - 1;
  serie int := 1;
  gain int;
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
  -- la série jusqu'à hier, plus aujourd'hui
  while serie < 400 and exists (
    select 1 from public.star_log s
    where s.member_id = mid and s.amount > 0
      and s.created_at >= (d::timestamp at time zone 'Europe/Paris')
      and s.created_at < ((d + 1)::timestamp at time zone 'Europe/Paris')
  ) loop
    serie := serie + 1;
    d := d - 1;
  end loop;
  gain := case when serie >= 7 then 3 when serie >= 3 then 2 else 1 end;
  perform private.award(p_family, mid, 'jour', gain);
  return jsonb_build_object('gain', gain, 'serie', serie);
end;
$$;

revoke all on function public.etoile_du_jour(uuid) from public, anon;
grant execute on function public.etoile_du_jour(uuid) to authenticated;
