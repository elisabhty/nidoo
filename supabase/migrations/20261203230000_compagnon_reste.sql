-- Le compagnon ne part plus jamais, même oublié plusieurs jours (Elisa, 3 déc. : « le compagnon doit donner envie de
-- revenir sur Nidoo par affection, et non par culpabilité »). Seule la cabane des oiseaux garde sa règle : sans
-- graines pendant 4 jours, ils s'envolent.
--
-- L'appli appelle maintenant check_cabane ; tant que cette migration n'est pas passée, l'appel échoue sans bruit et
-- rien ne part. check_garden reste pour les anciennes versions de l'appli, et ne fait plus que la même chose.

create or replace function public.check_cabane(p_family uuid) returns text[]
language plpgsql security definer set search_path = '' as $$
declare
  today date := (now() at time zone 'Europe/Paris')::date;
  gone text[] := '{}';
  base date;
begin
  if private.my_member(p_family) is null then raise exception 'PAS_MEMBRE'; end if;
  select coalesce(
    (select max(c.day) from public.house_care c where c.family_id = p_family and c.item_key = 'cabane'),
    (select (h.unlocked_at at time zone 'Europe/Paris')::date from public.house_items h where h.family_id = p_family and h.item_key = 'cabane')
  ) into base;
  if base is not null and today - base >= 4 then
    delete from public.house_items where family_id = p_family and item_key = 'cabane';
    insert into public.star_log (family_id, member_id, reason, amount) values (p_family, null, 'parti:cabane', 0);
    gone := gone || 'cabane'::text;
  end if;
  return gone;
end;
$$;

create or replace function public.check_garden(p_family uuid) returns text[]
language sql security definer set search_path = '' as $$
  select public.check_cabane(p_family);
$$;

revoke execute on function public.check_cabane(uuid) from public, anon;
grant execute on function public.check_cabane(uuid) to authenticated;
