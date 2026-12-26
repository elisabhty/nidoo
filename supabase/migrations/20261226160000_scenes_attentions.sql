-- Chaque attention a plusieurs scènes, qui passent chacune à leur tour (Elisa, 26 déc. : « toutes, pour changer, que les mêmes
-- ne reviennent pas à chaque fois »). Le numéro de la scène part avec l'attention : l'appli, le widget et l'île dynamique, chez
-- celui qui l'envoie comme chez celui qui la reçoit, montrent la même. (Les mêmes nombres : src/lib/scenesRegles.ts et
-- Scenes, ios/App/Partage/GesteDirect.swift.)

alter table public.thoughts add column if not exists scene smallint;
alter table public.thoughts drop constraint if exists thoughts_scene_check;
alter table public.thoughts add constraint thoughts_scene_check check (scene is null or scene between 0 and 9);

/* Combien de scènes a ce geste. Un petit mot long n'en a qu'une : la lettre, où il se lit en entier. */
create or replace function private.scenes_du_geste(p_kind text, p_mot text) returns int
language sql immutable set search_path = '' as $$
  select case p_kind when 'bisou' then 2 when 'mot' then case when char_length(coalesce(p_mot, '')) > 30 then 1 else 3 end else 3 end
$$;

/* La scène d'une attention qui part : celle qu'on vient de voir en l'écrivant, sinon la suivante de la dernière du même genre,
   entre les deux mêmes personnes. */
create or replace function private.choisir_scene() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  n int := private.scenes_du_geste(new.kind, new.message);
  v_derniere smallint;
begin
  if new.scene is null or new.scene < 0 or new.scene >= n then
    select t.scene into v_derniere from public.thoughts t
    where t.to_member = new.to_member and t.from_member = new.from_member and t.kind = new.kind and t.family_id = new.family_id
    order by t.created_at desc limit 1;
    new.scene := case when found then (coalesce(v_derniere, 0) + 1) % n else 0 end;
  end if;
  return new;
end $$;
revoke all on function private.scenes_du_geste(text, text) from public, anon, authenticated;
revoke all on function private.choisir_scene() from public, anon, authenticated;

drop trigger if exists thoughts_scene on public.thoughts;
create trigger thoughts_scene before insert on public.thoughts for each row execute function private.choisir_scene();

/* Pour les widgets : la scène des dernières attentions reçues, et où j'en suis avec chacun (la dernière que je lui ai envoyée,
   de chaque genre : la prochaine sera la suivante). */
create or replace function private.widget_scenes(p_family uuid, p_me uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'scenes', (
      select coalesce(jsonb_object_agg(x.id, x.scene), '{}'::jsonb) from (
        select t.id, t.scene from public.thoughts t
        where t.to_member = p_me and t.family_id = p_family order by t.created_at desc limit 12
      ) x where x.scene is not null),
    'tour', (
      select coalesce(jsonb_object_agg(y.a, y.genres), '{}'::jsonb) from (
        select x.a, jsonb_object_agg(x.kind, x.scene) genres from (
          select distinct on (t.to_member, t.kind) t.to_member a, t.kind, coalesce(t.scene, 0) scene
          from public.thoughts t where t.family_id = p_family and t.from_member = p_me
          order by t.to_member, t.kind, t.created_at desc
        ) x group by x.a
      ) y));
$$;
revoke all on function private.widget_scenes(uuid, uuid) from public, anon, authenticated;

/* L'état des widgets : le même qu'avant, avec les scènes. */
create or replace function private.widget_etat(p_family uuid, p_me uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select private.widget_etat_lieux(p_family, p_me) || jsonb_build_object('photo', (
    select jsonb_build_object('id', ph.id, 'de', ph.member_id, 'q', ph.created_at, 'd', ph.challenge, 'l', ph.body,
      'aime', exists (
        select 1 from public.reactions r where r.moment_id = ph.id
          and r.member_id = p_me and r.family_id = p_family and r.emoji in ('coeur', '❤️', '❤')
      ))
    from private.widget_photo_de(p_family) ph where ph.id is not null
  )) || jsonb_build_object('liste', (
    select coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'k', i.kind, 't', i.title, 'p', i.assigned_to,
      'v', coalesce(i.visibilite, 'famille'),
      'a', case when cardinality(i.aussi_a) > 0 then to_jsonb(i.aussi_a) end) order by i.created_at), '[]'::jsonb)
    from (
      select * from public.list_items i
      where i.family_id = p_family and not i.done
        and (i.visibilite = 'famille' or (p_me in (i.created_by, i.assigned_to) or p_me = any (i.aussi_a)) or (i.visibilite = 'selection' and p_me = any (i.visible_par)))
        and not (i.serie is not null and i.repete is not null and i.echeance > (now() at time zone 'Europe/Paris')::date)
      order by i.created_at limit 40
    ) i
  )) || jsonb_build_object('serie', private.widget_serie(p_me))
     || jsonb_build_object('menus', private.widget_menus(p_family))
     || private.widget_scenes(p_family, p_me)
     || jsonb_build_object('photos', (
    select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'de', x.de, 'q', x.le, 'd', x.defi, 'l', x.legende, 'pour', x.pour, 's', x.sorte,
      'aime', case when x.genre = 'fil' then exists (
        select 1 from public.reactions r where r.moment_id = x.id
          and r.member_id = p_me and r.family_id = p_family and r.emoji in ('coeur', '❤️', '❤')) end) order by x.le desc), '[]'::jsonb)
    from private.widget_photos(p_family, p_me) x
  )) || jsonb_build_object('defi_fait', exists (
    select 1 from public.moments m
    where m.family_id = p_family and m.member_id = p_me and m.challenge is not null and m.image_path is not null
      and m.challenge !~ ' pour toute la famille$' and m.reply_to is null and m.deleted_at is null
      and (m.created_at at time zone private.widget_fuseau_de(p_me))::date = (now() at time zone private.widget_fuseau_de(p_me))::date
  ));
$$;

/* L'île dynamique ouverte à distance : la même qu'avant, avec la scène. */
CREATE OR REPLACE FUNCTION public.notification_geste_a_envoyer(p_sorte text, p_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  t public.thoughts%rowtype;
  d public.drawings%rowtype;
  auteur public.members%rowtype;
  dest record;
  v jsonb := '[]'::jsonb;
  v_photo boolean;
begin
  if p_sorte = 'geste' then
    select * into t from public.thoughts where id = p_id;
    if not found or t.created_at < now() - interval '10 minutes' or t.seen_at is not null then return v; end if;
    select * into auteur from public.members where id = t.from_member;
    insert into private.notifications_envoyees (cle)
      values ('geste:' || t.from_member || ':' || t.to_member || ':' || floor(extract(epoch from t.created_at) / 60)::bigint)
      on conflict do nothing;
    if not found then return v; end if;
    for dest in
      select mb.id, mb.user_id, mb.display_name from public.members mb
      where mb.id = t.to_member and mb.user_id is not null and mb.user_id is distinct from auteur.user_id
        and not exists (select 1 from public.reglages_notifications r where r.user_id = mb.user_id and not r.gestes)
    loop
      v := v || jsonb_build_array(jsonb_build_object(
        'titre', auteur.display_name || case t.kind
          when 'calin' then ' te fait un câlin' when 'bisou' then ' te fait un bisou'
          when 'courage' then ' croit en toi' when 'coeur' then ' pense à toi' else ' t’a laissé un mot' end,
        'corps', case t.kind
          when 'calin' then E'Un câlin en retour\u00a0?' when 'bisou' then E'Un bisou en retour\u00a0?'
          when 'courage' then 'Tu vas y arriver, ' || split_part(btrim(dest.display_name), ' ', 1) || '.'
          when 'coeur' then ''
          else left(coalesce(nullif(btrim(t.message), ''), 'Un petit mot t’attend dans Nidoo.'), 160) end,
        'fil', 'gestes-' || t.family_id,
        'ouvrir', jsonb_build_object('ecran', 'recus', 'maison', t.family_id),
        'rafraichir', true,
        'direct', jsonb_build_object(
          'type', 'GesteDirect',
          'attributs', jsonb_build_object('id', t.id, 'de', t.from_member, 'nom', auteur.display_name, 'moi', dest.id, 'monNom', dest.display_name),
          -- (la scène : les mêmes noms que GesteDirect, ios/App/Partage/GesteDirect.swift)
          'etat', jsonb_strip_nulls(jsonb_build_object('k', t.kind, 'mot', left(t.message, 140), 's', t.scene))),
        'appareils', (select coalesce(jsonb_agg(jsonb_build_object('jeton', a.jeton, 'bac_a_sable', a.bac_a_sable, 'direct', a.direct)), '[]'::jsonb)
                      from public.appareils a where a.user_id = dest.user_id)));
    end loop;
    return v;
  end if;
  if p_sorte = 'photo' then
    select * into d from public.drawings where id = p_id;
    if not found or d.created_at < now() - interval '10 minutes' then return v; end if;
    select * into auteur from public.members where id = d.from_member;
    insert into private.notifications_envoyees (cle) values ('photo:' || p_id) on conflict do nothing;
    if not found then return v; end if;
    v_photo := d.photo_path is not null;
    for dest in
      select mb.user_id from public.members mb
      where mb.family_id = d.family_id and mb.id <> d.from_member and (d.to_member is null or mb.id = d.to_member)
        and mb.user_id is not null and mb.user_id is distinct from auteur.user_id
        and not exists (select 1 from public.reglages_notifications r where r.user_id = mb.user_id and not r.gestes)
    loop
      v := v || jsonb_build_array(jsonb_build_object(
        'titre', case when d.to_member is null
          then case when v_photo then 'Nouvelle photo dans la maison' else 'Un dessin pour toute la maison' end
          else auteur.display_name || case when v_photo then ' t’envoie une photo' else ' a dessiné pour toi' end end,
        'corps', case when d.to_member is null
          then case when v_photo then auteur.display_name || ' l’a partagée avec tout le monde.' else 'Viens voir ce que ' || auteur.display_name || ' a dessiné pour vous.' end
          else case when v_photo then 'Ouvre Nidoo pour la voir.' else E'Viens voir le résultat\u00a0!' end end,
        'fil', 'gestes-' || d.family_id,
        'ouvrir', jsonb_build_object('ecran', 'attention', 'maison', d.family_id, 'attention', d.id),
        'rafraichir', true,
        'appareils', (select coalesce(jsonb_agg(jsonb_build_object('jeton', a.jeton, 'bac_a_sable', a.bac_a_sable)), '[]'::jsonb)
                      from public.appareils a where a.user_id = dest.user_id)));
    end loop;
  end if;
  return v;
end; $function$;
revoke all on function public.notification_geste_a_envoyer(text, uuid) from public, anon, authenticated;
grant execute on function public.notification_geste_a_envoyer(text, uuid) to service_role;
