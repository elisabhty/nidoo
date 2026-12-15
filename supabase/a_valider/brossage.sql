-- PAS ENCORE APPLIQUÉ (à valider par Elisa). « Brossage » dans les soins du compagnon (sa maquette du 15 déc.) : le premier
-- brossage du jour de chacun donne +1 d'amour et 1 étoile, comme la caresse. Une fois appliqué : déplacer ce fichier dans
-- supabase/migrations et passer BROSSAGE_RECOMPENSE à true (src/lib/data.ts).
create function public.brush_pet(p_family uuid) returns int
language plpgsql security definer set search_path = '' as $$
declare
  mid uuid := private.my_member(p_family);
  since timestamptz := ((now() at time zone 'Europe/Paris')::date)::timestamp at time zone 'Europe/Paris';
begin
  if mid is null then raise exception 'PAS_MEMBRE'; end if;
  if not exists (select 1 from public.pets p where p.family_id = p_family) then raise exception 'PAS_DE_COMPAGNON'; end if;
  if exists (select 1 from public.star_log s where s.member_id = mid and s.reason = 'brossage' and s.created_at >= since) then
    return 0;
  end if;
  update public.pets set love = love + 1 where family_id = p_family;
  perform private.award(p_family, mid, 'brossage', 1);
  return 1;
end;
$$;
revoke execute on function public.brush_pet(uuid) from public, anon;
grant execute on function public.brush_pet(uuid) to authenticated;
