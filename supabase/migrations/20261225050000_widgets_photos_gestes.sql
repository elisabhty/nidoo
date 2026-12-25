-- NIDOO — « Photos et dessins » à feuilleter, et un geste qui arrive tout de suite (Elisa, 25 déc. : « dans le widget photo il y
-- aura les photos, le défi photo, qu'on veut envoyer à nos proches », « un widget qui retranscrit les gestes, câlin etc.,
-- pour celui qui reçoit, et la possibilité de le rendre »).
--   1. la photo (ou le dessin) envoyée à un proche garde une image d'elle, décorée : le widget la montre ;
--   2. le widget reçoit toutes les photos à feuilleter, plus seulement le souvenir du jour ;
--   3. un geste, ou une photo envoyée, sonne chez celui qui la reçoit, met ses widgets à jour, et s'ouvre dans l'île.
-- Rien n'est retiré : les applis d'avant continuent avec « photo » et widget_photo_chemin.

-- ───────── 1. Une photo envoyée, telle qu'on la voit ─────────
-- L'appli la dessine en une seule image (la photo cadrée, les traits, les stickers, le cadre) au moment de l'envoi : un
-- widget ne sait pas les composer.
alter table public.drawings add column if not exists vignette_path text
  check (vignette_path is null or vignette_path like family_id::text || '/%');
grant insert (vignette_path) on public.drawings to authenticated;

-- Peut-on voir ce fichier ? Les mêmes règles que l'instant lui-même, pour sa photo comme pour son image décorée.
create or replace function private.can_see_instant(p text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.drawings d
    where p in (d.photo_path, d.vignette_path)
      and private.is_member(d.family_id)
      and (d.to_member is null or private.my_member(d.family_id) in (d.from_member, d.to_member))
  );
$$;

-- ───────── 2. Les photos et les dessins à feuilleter ─────────
-- Un seul widget pour tout (Elisa, 25 déc. : « fusionner les widgets avec les défis photos […] les photos spontanées et tout,
-- genre les dessins ») : celles du fil, le défi compris, que la famille a mises « Sur les widgets » ; et les photos, dessins et
-- cartes qu'un proche m'a envoyés, depuis deux semaines. Huit au plus, la dernière d'abord ; une
-- journée de photos dans le fil ne chasse pas les dessins, ni l'inverse : les quatre derniers de chaque passent avant.
-- « Publié dans le fil, ça reste, et dans la carte, c'est un jour » : gardée hors du fil, une photo s'en va après 24 heures.
-- Ce qu'on envoie à toute la famille a déjà sa photo du jour dans public.moments (src/components/planche.tsx) : l'attention
-- elle-même n'est montrée ici que si elle est pour moi seul.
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
      (select d.id, 'attention', d.from_member, d.created_at, null, null, d.to_member::text, 'instants', d.vignette_path,
         -- une carte : un cadre, et aucun trait (src/lib/vignette.ts, « enGrand »)
         case when d.photo_path is not null then 'photo'
              when d.data ->> 'fr' is not null and coalesce(d.data -> 's', '[]'::jsonb) = '[]'::jsonb then 'carte'
              else 'dessin' end
       from public.drawings d
       where d.family_id = p_family and d.vignette_path is not null and d.from_member <> p_me
         and d.to_member = p_me and d.created_at > now() - interval '14 days'
       order by d.created_at desc limit 8)
    ) x (id, genre, de, le, defi, legende, pour, seau, chemin, sorte)
  ) y
  order by (y.rang > 4), y.le desc limit 8;
$$;
revoke all on function private.widget_photos(uuid, uuid) from public, anon, authenticated;

-- L'état des widgets : tout ce qu'il donnait, avec les photos, et si j'ai relevé le défi du jour (chez moi, à mon heure).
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

-- Le fichier d'une de mes photos, pour la fonction « widget-photo » (le serveur seul) : null si elle n'est pas dans ma pile.
create or replace function public.widget_photo_fichier(p_key text, p_photo uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  k private.widget_keys := private.widget_qui(p_key);
begin
  return (
    select jsonb_build_object('id', x.id, 'seau', x.seau, 'chemin', x.chemin)
    from private.widget_photos(k.family_id, k.member_id) x where x.id = p_photo
  );
end; $$;
revoke all on function public.widget_photo_fichier(text, uuid) from public, anon, authenticated;
grant execute on function public.widget_photo_fichier(text, uuid) to service_role;

-- Le cœur : sur n'importe quelle photo du fil de ma pile (avant, seulement celle du jour).
create or replace function public.widget_photo_coeur(p_key text, p_photo uuid, p_aimer boolean)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  k private.widget_keys := private.widget_qui(p_key);
begin
  if not exists (select 1 from public.members m where m.id = k.member_id
                 and m.family_id = k.family_id and m.user_id = k.user_id) then
    raise exception 'CLE_INCONNUE';
  end if;
  if p_aimer is null or p_photo is null or (
    p_photo is distinct from (private.widget_photo_de(k.family_id)).id
    and not exists (select 1 from private.widget_photos(k.family_id, k.member_id) x where x.id = p_photo and x.genre = 'fil')
  ) then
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
end; $$;

-- ───────── 3. Un geste, ou une photo, sonne chez celui qui la reçoit ─────────

-- (un réglage à part : « Quand un proche… te fait un câlin, t'envoie une photo »)
alter table public.reglages_notifications add column if not exists gestes boolean not null default true;

-- Le jeton d'Apple pour ouvrir l'île dynamique de cet iPhone à distance (iOS 17.2), à côté de celui des notifications.
alter table public.appareils add column if not exists direct text check (direct is null or char_length(direct) between 32 and 400);

create or replace function public.enregistrer_direct(p_jeton text, p_direct text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'NON_CONNECTE'; end if;
  update public.appareils set direct = p_direct, maj_le = now()
    where jeton = p_jeton and user_id = auth.uid() and direct is distinct from p_direct;
end; $$;
revoke all on function public.enregistrer_direct(text, text) from public, anon;
grant execute on function public.enregistrer_direct(text, text) to authenticated;

-- L'écriture appelle « notifier », sans l'attendre et sans jamais échouer à cause d'elle, si quelqu'un d'autre a un iPhone.
create or replace function private.prevenir_geste() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (
    select 1 from public.appareils ap join public.members m on m.user_id = ap.user_id
    where m.family_id = new.family_id and m.id <> new.from_member and (new.to_member is null or m.id = new.to_member)
  ) then
    perform net.http_post(
      url := 'https://udhxnxuhyziuiwqotgle.supabase.co/functions/v1/notifier',
      body := jsonb_build_object('sorte', case tg_table_name when 'thoughts' then 'geste' else 'photo' end, 'id', new.id));
  end if;
  return null;
exception when others then
  return null;
end; $$;
revoke all on function private.prevenir_geste() from public, anon, authenticated;

drop trigger if exists thoughts_notifier on public.thoughts;
create trigger thoughts_notifier after insert on public.thoughts for each row execute function private.prevenir_geste();
drop trigger if exists drawings_notifier on public.drawings;
create trigger drawings_notifier after insert on public.drawings for each row execute function private.prevenir_geste();

-- Ce que « notifier » envoie : un message par personne, avec ses iPhone. Rien si c'est trop ancien, déjà envoyé, ou coupé
-- dans ses réglages. Dix câlins à la suite ne sonnent qu'une fois par minute.
create or replace function public.notification_geste_a_envoyer(p_sorte text, p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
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
          when 'calin' then ' te fait un câlin 🤗' when 'bisou' then ' te fait un bisou 😘'
          when 'courage' then ' croit en toi 💪' when 'coeur' then ' pense à toi 💜' else ' t’a écrit 💌' end,
        'corps', case t.kind
          when 'calin' then 'Un câlin en retour ?' when 'bisou' then 'Un bisou en retour ?'
          when 'courage' then 'Allez ' || split_part(dest.display_name, ' ', 1) || ', tu vas y arriver !'
          when 'coeur' then 'Et toi, tu penses à qui ?'
          else left(coalesce(nullif(btrim(t.message), ''), 'Un petit mot t’attend'), 160) end,
        'fil', 'gestes-' || t.family_id,
        'ouvrir', jsonb_build_object('ecran', 'recus', 'maison', t.family_id),
        'rafraichir', true,
        -- l'île dynamique (GesteDirect, ios/App/Partage/GesteDirect.swift) : les mêmes noms, à la lettre
        'direct', jsonb_build_object(
          'type', 'GesteDirect',
          'attributs', jsonb_build_object('id', t.id, 'de', t.from_member, 'nom', auteur.display_name, 'moi', dest.id, 'monNom', dest.display_name),
          'etat', jsonb_strip_nulls(jsonb_build_object('k', t.kind, 'mot', left(t.message, 140)))),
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
        'titre', auteur.display_name || case when d.to_member is null
          then case when v_photo then ' vous envoie une photo 📸' else ' vous a fait un dessin 🎨' end
          else case when v_photo then ' t’envoie une photo 📸' else ' t’a fait un dessin 🎨' end end,
        'corps', case when v_photo then 'Elle' else 'Il' end || ' t’attend dans Nidoo, et sur ton widget « Photos et dessins ».',
        'fil', 'gestes-' || d.family_id,
        'ouvrir', jsonb_build_object('ecran', 'attention', 'maison', d.family_id, 'attention', d.id),
        'rafraichir', true,
        'appareils', (select coalesce(jsonb_agg(jsonb_build_object('jeton', a.jeton, 'bac_a_sable', a.bac_a_sable)), '[]'::jsonb)
                      from public.appareils a where a.user_id = dest.user_id)));
    end loop;
  end if;
  return v;
end; $$;
revoke all on function public.notification_geste_a_envoyer(text, uuid) from public, anon, authenticated;
grant execute on function public.notification_geste_a_envoyer(text, uuid) to service_role;
