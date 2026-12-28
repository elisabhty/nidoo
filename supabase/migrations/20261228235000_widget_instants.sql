create or replace function private.widget_photos(p_family uuid, p_me uuid)
returns table (id uuid, genre text, de uuid, le timestamptz, defi text, legende text, pour text, seau text, chemin text, sorte text)
language sql stable security definer set search_path = '' as $$
  select y.id, y.genre, y.de, y.le, y.defi, y.legende, y.pour, y.seau, y.chemin, y.sorte from (
    select x.*, row_number() over (partition by x.genre order by x.le desc) as rang from (
      (select m.id, 'fil'::text, m.member_id, m.created_at, m.challenge, m.body, null::text, 'moments'::text, m.image_path, null::text
       from public.moments m
       where m.family_id = p_family and m.widget and m.image_path is not null and m.deleted_at is null and m.reply_to is null
         and (not m.hors_fil or m.created_at > now() - interval '24 hours')
       order by m.created_at desc limit 8)
      union all
      (select d.id, 'attention', d.from_member, d.created_at, null, null, coalesce(d.to_member::text, 'tous'), 'instants', d.vignette_path,
         -- une carte : un cadre, et aucun trait (src/lib/vignette.ts, « enGrand »)
         case when d.photo_path is not null then 'photo'
              when d.data ->> 'fr' is not null and coalesce(d.data -> 's', '[]'::jsonb) = '[]'::jsonb then 'carte'
              else 'dessin' end
       from public.drawings d
       where d.family_id = p_family and d.vignette_path is not null and d.from_member <> p_me
         and d.created_at > now() - interval '24 hours'
         and (d.to_member = p_me or (d.to_member is null and not exists (
           -- La planche publie normalement une seconde copie pour tous. Garder la vignette
           -- si cette publication manque, sans doubler une carte qui vient d'arriver.
           select 1 from public.moments m where m.family_id = p_family and m.member_id = d.from_member
             and m.created_at between d.created_at and d.created_at + interval '2 minutes'
             and m.challenge = case when d.photo_path is not null then 'Photo pour toute la famille'
               when d.data ->> 'fr' is not null and coalesce(d.data -> 's', '[]'::jsonb) = '[]'::jsonb then 'Carte pour toute la famille'
               else 'Dessin pour toute la famille' end
         )))
       order by d.created_at desc limit 8)
    ) x (id, genre, de, le, defi, legende, pour, seau, chemin, sorte)
  ) y
  order by (y.rang > 4), y.le desc limit 8;
$$;
revoke all on function private.widget_photos(uuid, uuid) from public, anon, authenticated;

-- Les anciens widgets ne doivent pas retrouver un instant expiré via la photo unique.
do $$
declare
  definition text := pg_get_functiondef('private.widget_photo_de(uuid)'::regprocedure);
  avant text := 'and m.widget and m.image_path is not null';
begin
  if position(avant in definition) = 0 then raise exception 'widget_photo_de incompatible'; end if;
  execute replace(definition, avant, avant || ' and (not m.hors_fil or m.created_at > now() - interval ''24 hours'')');
end $$;

-- Champ indépendant pour les textes. Les anciennes versions ne tenteront pas de télécharger une image.
create or replace function private.widget_courrier(p_family uuid, p_me uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'de', x.auteur, 'q', x.le,
    's', x.sorte, 'l', x.texte, 'pour', x.dest) order by x.le desc), '[]'::jsonb)
  from (
    (select t.id, t.from_member as auteur, t.created_at as le, t.kind::text as sorte,
       case when t.kind = 'mot' then t.message end as texte, t.to_member as dest
     from public.thoughts t
     where t.family_id = p_family and t.to_member = p_me and t.from_member <> p_me
       and t.kind in ('mot','calin','bisou','coeur','courage')
       and t.created_at > now() - interval '24 hours'
     order by t.created_at desc limit 8)
    union all
    (select m.id, m.member_id, m.created_at, 'biscuit', left(split_part(m.body, E'\n', 2), 240), null::uuid
     from public.moments m
     where m.family_id = p_family and m.member_id <> p_me and not m.hors_fil
       and m.deleted_at is null and m.reply_to is null and m.image_path is null
       and m.body like E'🥠 Mon biscuit porte-bonheur · %\n« % »'
     order by m.created_at desc limit 4)
  ) x;
$$;
revoke all on function private.widget_courrier(uuid, uuid) from public, anon, authenticated;

-- Préserver les adaptations des autres widgets et les droits de la fonction.
do $$
declare
  definition text := pg_get_functiondef('private.widget_etat(uuid,uuid)'::regprocedure);
  avant text := $s$'s', x.sorte,$s$;
  photos text := $s$jsonb_build_object('photos', ($s$;
begin
  if position(avant in definition) = 0 or position(photos in definition) = 0 then
    raise exception 'widget_etat incompatible';
  end if;
  definition := replace(definition, avant, avant || $s$
      'ephemere', x.genre = 'attention' or exists (
        select 1 from public.moments m where m.id = x.id and m.family_id = p_family and m.hors_fil),$s$);
  execute replace(definition, photos, $s$jsonb_build_object('courrier', private.widget_courrier(p_family, p_me), 'photos', ($s$);
end $$;
