-- Même sélection pour les métadonnées et le fichier privé (widget_photo_chemin).
-- Le jour du dernier partage on commence par celui-ci, puis on remonte dans
-- les photos explicitement partagées. Les jours sont des dates civiles à Paris.
create or replace function private.widget_photo_de(p_family uuid) returns public.moments
language sql stable security definer set search_path = '' as $$
  with photos as (
    select m.id, row_number() over (order by m.created_at desc, m.id desc) - 1 as rang,
           count(*) over () as n,
           (max(m.created_at) over () at time zone 'Europe/Paris')::date as debut
    from public.moments m
    where m.family_id = p_family and m.widget and m.image_path is not null
      and m.deleted_at is null and m.reply_to is null
  )
  select m.* from photos p join public.moments m on m.id = p.id
  where p.rang = greatest(0, (now() at time zone 'Europe/Paris')::date - p.debut) % p.n;
$$;
revoke all on function private.widget_photo_de(uuid) from public, anon, authenticated;

-- Ajouter le cœur sans réécrire les autres widgets qui composent le même état.
do $$
declare
  definition text := pg_get_functiondef('private.widget_etat(uuid,uuid)'::regprocedure);
  avant text := $ancien$'l', ph.body)$ancien$;
  apres text := $nouveau$'l', ph.body,
      'aime', exists (
        select 1 from public.reactions r where r.moment_id = ph.id
          and r.member_id = p_me and r.family_id = p_family and r.emoji in ('coeur', '❤️', '❤')
      ))$nouveau$;
begin
  if position(avant in definition) = 0 then raise exception 'widget_etat : photo introuvable'; end if;
  execute replace(definition, avant, apres);
end;
$$;

-- Une réaction par membre et par moment, comme dans le fil. L'identité et la
-- maison viennent exclusivement de la clé. Un ancien bouton ne peut pas réagir
-- à la place du nouveau, ni effacer une autre réaction mise depuis le fil.
create or replace function public.widget_photo_coeur(p_key text, p_photo uuid, p_aimer boolean)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  k private.widget_keys := private.widget_qui(p_key);
begin
  if not exists (select 1 from public.members m where m.id = k.member_id
                 and m.family_id = k.family_id and m.user_id = k.user_id) then
    raise exception 'CLE_INCONNUE';
  end if;
  if p_aimer is null or p_photo is null or p_photo is distinct from (private.widget_photo_de(k.family_id)).id then
    raise exception 'PHOTO_CHANGE';
  end if;
  perform 1 from public.moments m where m.id = p_photo and m.family_id = k.family_id
    and m.widget and m.deleted_at is null and m.image_path is not null and m.reply_to is null for share;
  if not found then raise exception 'PHOTO_CHANGE'; end if;

  perform set_config('request.jwt.claims', jsonb_build_object('sub', k.user_id, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', k.user_id::text, true);
  if p_aimer then
    insert into public.reactions as r (moment_id, member_id, family_id, emoji)
      values (p_photo, k.member_id, k.family_id, 'coeur')
    on conflict (moment_id, member_id) do update set emoji = 'coeur'
      where r.family_id = k.family_id and r.emoji not in ('coeur', '❤️', '❤');
  else
    delete from public.reactions where family_id = k.family_id and member_id = k.member_id
      and moment_id = p_photo and emoji in ('coeur', '❤️', '❤');
  end if;
  return private.widget_etat(k.family_id, k.member_id);
end;
$$;
revoke all on function public.widget_photo_coeur(text, uuid, boolean) from public, anon, authenticated;
grant execute on function public.widget_photo_coeur(text, uuid, boolean) to anon, authenticated;
