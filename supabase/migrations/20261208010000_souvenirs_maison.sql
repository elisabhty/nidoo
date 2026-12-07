-- Un souvenir peut rester hors du fil sans être une photo du défi.
alter table public.moments drop constraint if exists moments_hors_fil;
alter table public.moments add constraint moments_hors_fil
  check (not hors_fil or challenge is not null or (image_path is not null and reply_to is null));

-- L'enregistrement de la photo et l'accrochage sont indissociables.
-- SECURITY INVOKER : les règles existantes de la famille et du membre s'appliquent.
create or replace function public.accrocher_souvenir_maison(
  p_family uuid, p_member uuid, p_id uuid, p_image text,
  p_partager boolean, p_attendu text[], p_places text[]
) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  if p_partager is null or p_image is distinct from (p_family::text || '/' || p_id::text || '.jpg')
     or p_places is null or cardinality(p_places) > 5
     or not coalesce(('m:' || p_id::text) = any(p_places), false)
     or cardinality(array_positions(p_places, 'm:' || p_id::text)) <> 1 then
    raise exception 'Souvenir invalide';
  end if;
  update public.families set house_photo_ids = p_places
    where id = p_family and house_photo_ids is not distinct from p_attendu;
  if not found then raise exception 'La corde a changé. Réessaie.'; end if;
  insert into public.moments(id, family_id, member_id, image_path, hors_fil)
    values(p_id, p_family, p_member, p_image, not p_partager);
end;
$$;
revoke all on function public.accrocher_souvenir_maison(uuid,uuid,uuid,text,boolean,text[],text[]) from public, anon;
grant execute on function public.accrocher_souvenir_maison(uuid,uuid,uuid,text,boolean,text[],text[]) to authenticated;
