-- NIDOO — les textes définitifs des notifications (Elisa, 26 déc.), et ce qui se corrige avec eux :
--  • un bébé qui dort dans son autre maison : plus de « Ce soir, tu commences » ni de relais ici (private.deux_ici, le même calcul que
--    l'appli : src/lib/garde.ts, « nuit ») ;
--  • le rappel d'une demande faite après 22 h 30 arrive le lendemain à 18 h 30, plus le surlendemain ;
--  • les jeux ont leurs deux réglages : les invitations à jouer, le mot mystère ;
--  • un mot laissé avec un « oui » se dit, comme avec un « non ».
-- Les titres n'ont plus d'emoji. Rien d'autre ne change : à qui, quand, et ce qu'un toucher ouvre.

alter table public.reglages_notifications add column if not exists jeux boolean not null default true;
alter table public.reglages_notifications add column if not exists mot boolean not null default true;

-- Chez qui dort-il la nuit du jour j (du soir j au lendemain matin) ? Une date changée d'un commun accord d'abord, puis les vacances
-- partagées (dix nuits au moins, moitié chacun), puis le cycle de deux semaines. null : pas de planning.
create or replace function private.deux_nuit(e public.deux_maisons, j date) returns text
language plpgsql stable security definer set search_path = '' as $$
declare r jsonb := e.rythme; x jsonb; v jsonb; d date; f int; i int; un text;
begin
  if r is null then return null; end if;
  select c.contenu into x from public.deux_maisons_demandes c
    where c.enfant = e.id and c.genre = 'echange' and c.etat = 'oui' and j::text in (c.contenu ->> 'prend', c.contenu ->> 'rend')
    order by c.repondu_at desc nulls last limit 1;
  if x is not null then return case when x ->> 'prend' = j::text then x ->> 'pour' when x ->> 'pour' = 'a' then 'b' else 'a' end; end if;
  if r ->> 'vacances' = 'moitie' then
    for v in select z from jsonb_array_elements(e.vacances) z loop
      -- du dernier soir de classe à l'avant-dernier : la veille de la reprise, le rythme a repris
      d := (v ->> 'debut')::date - 1; f := (v ->> 'fin')::date - 1 - d; i := j - d;
      continue when f < 10 or i < 0 or i >= f;
      un := r ->> 'premiere';
      if (extract(year from (v ->> 'debut')::date - interval '8 months')::int - (r ->> 'annee')::int) % 2 <> 0 then un := case un when 'a' then 'b' else 'a' end; end if;
      return case when i < f / 2 then un when un = 'a' then 'b' else 'a' end;
    end loop;
  end if;
  return substr(r ->> 'cycle', ((j - (r ->> 'ref')::date) % 14 + 14) % 14 + 1, 1);
end; $$;

-- Le bébé dort-il dans cette maison-ci, cette nuit-là ? Oui s'il n'a pas deux maisons, ou pas encore de planning.
create or replace function private.deux_ici(p_membre uuid, j date) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare e public.deux_maisons; o text;
begin
  select * into e from public.deux_maisons where p_membre in (a_enfant, b_enfant) limit 1;
  if e.id is null then return true; end if;
  o := private.deux_nuit(e, j);
  return o is null or o = case when e.a_enfant = p_membre then 'a' else 'b' end;
exception when others then return true;
end; $$;
revoke all on function private.deux_nuit(public.deux_maisons, date) from public, anon, authenticated;
revoke all on function private.deux_ici(uuid, date) from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.notification_a_envoyer(p_sorte text, p_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v jsonb := '[]'::jsonb;
  li public.list_items%rowtype;
  m public.moments%rowtype;
  parent public.moments%rowtype;
  pub public.moments%rowtype;
  auteur public.members%rowtype;
  dest record;
begin
  -- un peu de ménage, de temps en temps
  if random() < 0.02 then delete from private.notifications_envoyees where le < now() - interval '2 days'; end if;

  if p_sorte = 'tache' then
    select * into li from public.list_items where id = p_id;
    if not found or li.kind <> 'tache' or not exists (select 1 from unnest(array[li.assigned_to] || li.aussi_a) x where x is not null and x is distinct from li.created_by)
       or li.created_at < now() - interval '10 minutes' then
      return v;
    end if;
    select * into auteur from public.members where id = li.created_by;
    for dest in
      select mb.user_id from public.members mb
      where mb.id = any (array[li.assigned_to] || li.aussi_a) and mb.user_id is not null and mb.user_id is distinct from auteur.user_id
        and not exists (select 1 from public.reglages_notifications r where r.user_id = mb.user_id and not r.taches)
    loop
      insert into private.notifications_envoyees (cle) values ('tache:' || p_id || ':' || dest.user_id) on conflict do nothing;
      if not found then return v; end if;
      v := v || jsonb_build_array(jsonb_build_object(
        'titre', coalesce(auteur.display_name, 'Un proche') || ' te confie une tâche',
        'corps', li.title,
        'fil', 'taches-' || li.family_id,
        'ouvrir', jsonb_build_object('ecran', 'afaire', 'maison', li.family_id),
        'appareils', (select coalesce(jsonb_agg(jsonb_build_object('jeton', a.jeton, 'bac_a_sable', a.bac_a_sable)), '[]'::jsonb)
                      from public.appareils a where a.user_id = dest.user_id)));
    end loop;
    return v;
  end if;

  if p_sorte = 'commentaire' then
    select * into m from public.moments where id = p_id;
    if not found or m.reply_to is null or m.created_at < now() - interval '10 minutes' then return v; end if;
    select * into parent from public.moments where id = m.reply_to;
    if not found then return v; end if;
    -- la publication : celle qu'on commente, ou celle du commentaire auquel on répond
    if parent.reply_to is null then
      pub := parent;
    else
      select * into pub from public.moments where id = parent.reply_to;
      if not found then return v; end if;
    end if;
    select * into auteur from public.members where id = m.member_id;
    insert into private.notifications_envoyees (cle) values ('commentaire:' || p_id) on conflict do nothing;
    if not found then return v; end if;
    -- celui à qui on répond, puis l'auteur de la publication (une seule fois chacun, jamais soi-même)
    for dest in
      select distinct on (mb.user_id) mb.user_id, (mb.id = parent.member_id) as direct
      from public.members mb
      where mb.id in (parent.member_id, pub.member_id) and mb.user_id is not null and mb.user_id is distinct from auteur.user_id
        and not exists (select 1 from public.reglages_notifications r where r.user_id = mb.user_id and not r.reponses)
      order by mb.user_id, (mb.id = parent.member_id) desc
    loop
      v := v || jsonb_build_array(jsonb_build_object(
        'titre', auteur.display_name || case
          when parent.reply_to is null then ' a commenté ta publication'
          when dest.direct then ' a répondu à ton commentaire'
          else ' a répondu sous ta publication' end,
        'corps', left(coalesce(nullif(btrim(m.body), ''), 'Une photo'), 160),
        'fil', 'publication-' || pub.id,
        'ouvrir', jsonb_build_object('ecran', 'fil', 'maison', m.family_id, 'publication', pub.id),
        'appareils', (select coalesce(jsonb_agg(jsonb_build_object('jeton', a.jeton, 'bac_a_sable', a.bac_a_sable)), '[]'::jsonb)
                      from public.appareils a where a.user_id = dest.user_id)));
    end loop;
    return v;
  end if;

  return v;
end; $function$;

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

CREATE OR REPLACE FUNCTION public.notification_jeu_a_envoyer(p_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  inv private.invitations_jeu%rowtype;
  auteur public.members%rowtype;
  g public.mot_maison%rowtype;
  v_user uuid;
  v_nom text;
  v_titre text;
  v_corps text;
  n integer;
begin
  select * into inv from private.invitations_jeu where id = p_id;
  if not found or inv.cree < now() - interval '10 minutes' then return '[]'::jsonb; end if;
  select * into auteur from public.members where id = inv.de;
  select m.user_id into v_user from public.members m where m.id = inv.a;
  if v_user is null or v_user is not distinct from auteur.user_id then return '[]'::jsonb; end if;
  -- « Les invitations à jouer » et « Le mot mystère » se coupent chacun de leur côté (Famille › Réglages › Notifications)
  if exists (select 1 from public.reglages_notifications r where r.user_id = v_user and not case when inv.jeu = 'mot' then r.mot else r.jeux end) then return '[]'::jsonb; end if;
  v_nom := coalesce(auteur.display_name, 'Un proche');
  v_titre := v_nom || ' t’invite à jouer';
  v_corps := E'Une partie de «\u00a0' || inv.nom || E'\u00a0» en direct, ça te dit\u00a0?';
  if inv.jeu = 'mot' then
    select * into g from public.mot_maison where family_id = inv.family_id and day = private.jour_paris();
    n := coalesce(cardinality(g.mots), 0);
    if n = 0 or g.solution is not null or g.auteurs[n] = inv.a then return '[]'::jsonb; end if;
    v_titre := case when n = 1 then v_nom || ' a lancé le mot mystère' when n = 5 then 'Mot mystère · dernier essai' else 'Mot mystère · encore ' || (6 - n) || ' essais' end;
    v_corps := case when n = 1 then 'Il vous reste 5 essais pour le trouver ensemble.' else v_nom || ' vient de jouer. ' || case when n = 5 then E'Une dernière idée\u00a0?' else E'Quel mot proposes-tu\u00a0?' end end;
  end if;
  insert into private.notifications_envoyees (cle) values ('jeu:' || p_id) on conflict do nothing;
  if not found then return '[]'::jsonb; end if;
  return jsonb_build_array(jsonb_build_object(
    'titre', v_titre,
    'corps', v_corps,
    'fil', case when inv.jeu = 'mot' then 'mot-' else 'jeux-' end || inv.family_id,
    'ouvrir', jsonb_build_object('ecran', 'jeux', 'maison', inv.family_id::text, 'jeu', inv.jeu),
    'appareils', (select coalesce(jsonb_agg(jsonb_build_object('jeton', a.jeton, 'bac_a_sable', a.bac_a_sable)), '[]'::jsonb)
                  from public.appareils a where a.user_id = v_user)));
end; $function$;

CREATE OR REPLACE FUNCTION public.notification_demande_a_envoyer(p_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  d public.join_requests%rowtype;
begin
  select * into d from public.join_requests where id = p_id;
  if not found or d.status <> 'attente' or d.created_at < now() - interval '10 minutes' then return '[]'::jsonb; end if;
  insert into private.notifications_envoyees (cle)
    values ('demande:' || p_id || ':' || floor(extract(epoch from d.created_at))::bigint)
    on conflict do nothing;
  if not found then return '[]'::jsonb; end if;
  return jsonb_build_array(jsonb_build_object(
    'titre', coalesce(nullif(trim(d.display_name), ''), 'Un proche') || ' souhaite rejoindre ta maison',
    'corps', 'Ouvre la demande pour l’accepter ou la refuser.',
    'fil', 'demandes-' || d.family_id,
    'ouvrir', jsonb_build_object('ecran', 'demandes', 'maison', d.family_id::text),
    'appareils', (select coalesce(jsonb_agg(jsonb_build_object('jeton', a.jeton, 'bac_a_sable', a.bac_a_sable)), '[]'::jsonb)
                  from public.appareils a where a.user_id in (select private.a_prevenir_demande(d.family_id, d.user_id)))));
end; $function$;

CREATE OR REPLACE FUNCTION public.notification_rappel_a_envoyer(p_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  d public.join_requests%rowtype;
  quand timestamptz;
begin
  select * into d from public.join_requests where id = p_id;
  if not found or d.status <> 'attente' then return '[]'::jsonb; end if;
  select r.le into quand from private.rappels_demandes r where r.famille = d.family_id and r.demandeur = d.user_id;
  if quand is null or quand < now() - interval '10 minutes' then return '[]'::jsonb; end if;
  insert into private.notifications_envoyees (cle)
    values ('rappel:' || p_id || ':' || floor(extract(epoch from quand))::bigint) on conflict do nothing;
  if not found then return '[]'::jsonb; end if;
  return jsonb_build_array(jsonb_build_object(
    'titre', coalesce(nullif(trim(d.display_name), ''), 'Un proche') || ' te fait un petit signe',
    'corps', 'Sa demande est toujours en attente. Appuie pour répondre.',
    'fil', 'demandes-' || d.family_id,
    'ouvrir', jsonb_build_object('ecran', 'demandes', 'maison', d.family_id::text),
    'appareils', (select coalesce(jsonb_agg(jsonb_build_object('jeton', a.jeton, 'bac_a_sable', a.bac_a_sable)), '[]'::jsonb)
                  from public.appareils a where a.user_id in (select private.a_prevenir_demande(d.family_id, d.user_id)))));
end; $function$;

CREATE OR REPLACE FUNCTION public.notification_acceptee_a_envoyer(p_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  m public.members%rowtype;
begin
  select * into m from public.members where id = p_id;
  if not found or m.user_id is null or m.joined_at < now() - interval '10 minutes' then return '[]'::jsonb; end if;
  insert into private.notifications_envoyees (cle) values ('acceptee:' || p_id) on conflict do nothing;
  if not found then return '[]'::jsonb; end if;
  return jsonb_build_array(jsonb_build_object(
    'titre', E'Ta demande est acceptée\u00a0!',
    'corps', 'Tu peux entrer dans la maison.',
    'fil', 'bienvenue-' || m.family_id,
    'ouvrir', jsonb_build_object('ecran', 'bienvenue', 'maison', m.family_id::text),
    'appareils', (select coalesce(jsonb_agg(jsonb_build_object('jeton', a.jeton, 'bac_a_sable', a.bac_a_sable)), '[]'::jsonb)
                  from public.appareils a where a.user_id = m.user_id)));
end; $function$;

CREATE OR REPLACE FUNCTION public.notification_fiche_a_envoyer(p_sorte text, p_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare p public.fiche_partages; v_quand timestamptz; v_enfant text;
begin
  select * into p from public.fiche_partages x where x.id = p_id;
  v_quand := case p_sorte when 'fiche' then p.ouvert_le when 'correction' then p.signale_le end;
  if p.id is null or v_quand is null or v_quand < now() - interval '10 minutes' then return '[]'::jsonb; end if;
  insert into private.notifications_envoyees (cle) values (p_sorte || ':' || p_id || ':' || floor(extract(epoch from v_quand))::bigint) on conflict do nothing;
  if not found then return '[]'::jsonb; end if;
  v_enfant := (select m.display_name from public.members m where m.id = p.member_id);
  return jsonb_build_array(jsonb_build_object(
    'titre', case p_sorte when 'fiche' then p.nom || ' a ouvert la fiche ' || private.dit_de(v_enfant) else p.nom || ' propose une modification' end,
    'corps', case p_sorte when 'fiche' then 'Premier accès avec ce code.' else 'Sur la fiche ' || private.dit_de(v_enfant) || '. Rien ne change sans ta réponse.' end,
    'fil', 'fiche-' || p.member_id,
    'ouvrir', jsonb_build_object('ecran', 'partages', 'maison', p.family_id::text, 'enfant', p.member_id::text),
    'appareils', (select coalesce(jsonb_agg(jsonb_build_object('jeton', a.jeton, 'bac_a_sable', a.bac_a_sable)), '[]'::jsonb) from public.appareils a join public.members m on m.user_id = a.user_id where m.id = p.par)));
end;
$function$;

CREATE OR REPLACE FUNCTION public.notification_maisons_a_envoyer(p_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v private.deux_avis; l public.deux_parents; e public.deux_maisons; d public.deux_maisons_demandes; p text; o text; v_moi uuid; v_user uuid; v_maison uuid; v_enfant uuid; t text; c text; v_ou text; v_deux boolean; v_mot text;
begin
  select * into v from private.deux_avis where id = p_id and created_at > now() - interval '10 minutes';
  if v.id is null then return '[]'; end if;
  if v.quoi = 'fini' then
    v_moi := (v.dit ->> 'membre')::uuid; o := v.dit ->> 'autre'; v_maison := (v.dit ->> 'maison')::uuid; v_enfant := (v.dit ->> 'enfant')::uuid; l.id := (v.dit ->> 'lien')::uuid;
  else
    select * into e from public.deux_maisons where id = v.enfant;
    select * into l from public.deux_parents where id = e.lien;
    if l.id is null then return '[]'; end if;
    o := case v.vers when 'a' then l.b_nom else l.a_nom end;
    v_moi := case v.vers when 'a' then l.a_parent else l.b_parent end;
    v_maison := case v.vers when 'a' then l.a_family else l.b_family end;
    v_enfant := case v.vers when 'a' then e.a_enfant else e.b_enfant end;
  end if;
  select user_id into v_user from public.members where id = v_moi;
  if v_user is null or exists (select 1 from public.reglages_notifications r where r.user_id = v_user and not r.maisons) then return '[]'; end if;
  select display_name into p from public.members where id = coalesce(v_enfant, e.a_enfant);
  p := coalesce(p, 'Ton enfant');
  if v.demande is not null then
    select * into d from public.deux_maisons_demandes where id = v.demande;
    -- déjà répondue ou retirée entre-temps : il n'y a plus rien à demander
    if v.quoi in ('rythme','nouveau','autre','echange','attente') and d.etat <> 'attend' then return '[]'; end if;
    if d.genre = 'echange' then v_ou := private.deux_dit(d.contenu, v.vers, o); v_deux := d.contenu ->> 'rend' is not null; end if;
    -- un mot laissé avec la réponse, un « oui » comme un « non »
    if d.motif_reponse is not null then v_mot := ' ' || o || ' t’a laissé un mot.'; end if;
  end if;
  insert into private.notifications_envoyees (cle) values ('maisons:' || p_id) on conflict do nothing;
  if not found then return '[]'; end if;
  t := case v.quoi
    when 'ouvert' then 'Quelqu’un a ouvert ton lien'
    when 'relie' then 'Les deux maisons sont reliées'
    when 'rythme' then o || ' te propose un planning de garde'
    when 'nouveau' then o || ' te propose un nouveau planning de garde'
    when 'echange' then o || ' propose de changer ' || case when v_deux then 'deux dates' else 'une date' end
    when 'autre' then o || ' propose ' || case when d.genre = 'rythme' then 'un autre planning' when v_deux then 'd’autres dates' else 'une autre date' end
    when 'attente' then case when v_ou is null then 'Planning ' || private.dit_de(p) else E'Rappel\u00a0: proposition ' || private.dit_de(o) end
    when 'oui' then o || case when d.genre = 'rythme' then ' a accepté le planning' else ' a accepté le changement' end
    when 'non' then o || ' a décliné ta proposition'
    when 'retire' then o || ' a retiré sa demande'
    when 'fini' then o || ' a mis fin au partage du planning' end;
  c := case v.quoi
    when 'ouvert' then 'Est-ce bien ' || o || E'\u00a0? Demande-lui son code, puis écris-le ici pour valider son accès.'
    when 'relie' then o || ' et toi partagez maintenant le même planning de garde.'
    when 'fini' then p || ' reste dans ta maison Nidoo.' || case when exists (select 1 from public.deux_maisons_copies k where v_user in (k.a_user, k.b_user) and k.created_at > now() - interval '10 minutes') then ' L’historique est gardé dans Nidoo.' else '' end
    when 'oui' then case when d.genre = 'rythme' then 'Vous avez maintenant le même planning pour ' || p || '.' else p || ' dormira ' || v_ou || '.' end || coalesce(v_mot, '')
    when 'non' then 'Rien n’a changé pour ' || p || '.' || coalesce(v_mot, '')
    when 'retire' then 'Tu n’as plus à répondre. Rien n’a changé pour ' || p || '.'
    when 'attente' then case when v_ou is null then 'La proposition ' || private.dit_de(o) || ' attend ta réponse.' else p || ' dormirait ' || v_ou || '.' end || ' Rien ne change sans ta réponse.'
    else case when v_ou is null then 'Pour ' || p || '. Rien ne change sans ta réponse.'
      else p || ' dormirait ' || v_ou || '. ' || case when v.quoi = 'autre' and v_deux then E'Ces dates te conviennent\u00a0?' when v.quoi = 'autre' then E'Cette date te convient\u00a0?' when v_deux then E'Es-tu d’accord\u00a0?' else 'Rien ne change sans ta réponse.' end end end;
  return jsonb_build_array(jsonb_build_object(
    'titre', t, 'corps', c,
    'fil', 'maisons-' || l.id,
    -- une demande, puis « retirée » : la seconde prend la place de la première sur l'iPhone
    'remplace', case when v.quoi in ('rythme','nouveau','autre','echange','attente','retire') then 'maisons-' || l.id || '-' || coalesce(d.genre, '') end,
    'ouvrir', jsonb_build_object('ecran', 'deux', 'maison', v_maison::text, 'enfant', v_enfant::text),
    'appareils', (select coalesce(jsonb_agg(jsonb_build_object('jeton', a.jeton, 'bac_a_sable', a.bac_a_sable)), '[]'::jsonb) from public.appareils a where a.user_id = v_user)));
end; $function$;

CREATE OR REPLACE FUNCTION public.notification_nuits_a_envoyer(p_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v private.nuits_avis; n public.nuits; s record; v_user uuid; b text; o text; t text; c text; ce text; v_cle text; v_autre uuid; ch int; v_ici boolean;
begin
  select * into v from private.nuits_avis where id = p_id and created_at > now() - interval '10 minutes';
  if v.id is null then return '[]'; end if;
  select * into n from public.nuits where bebe_id = v.bebe;
  if n.bebe_id is null or not (v.a = any (n.parents)) then return '[]'; end if;
  select user_id into v_user from public.members where id = v.a;
  if v_user is null or exists (select 1 from public.reglages_notifications r where r.user_id = v_user and not r.nuits) then return '[]'; end if;
  if v.quoi = 'relais' and not exists (select 1 from public.reglages_notifications r where r.user_id = v_user and r.relais) then return '[]'; end if;
  v_autre := case when n.parents[1] = v.a then n.parents[2] else n.parents[1] end;
  select split_part(btrim(display_name), ' ', 1) into o from public.members where id = v_autre;
  -- l'autre parent n'est plus dans la maison : plus de relais à annoncer
  if o is null then return '[]'; end if;
  select * into s from private.nuit_de(n);
  -- il dort dans son autre maison : personne ne veille ici cette nuit, il n'y a ni tour ni relais à annoncer
  v_ici := private.deux_ici(n.bebe_id, s.soir);
  if not v_ici and v.quoi in ('soir','relais','tour') then return '[]'; end if;
  -- des jumeaux, avec les mêmes heures et le même tour : une seule notification le soir
  if v.quoi in ('soir','relais') then
    select string_agg(x.nom, ' et ' order by x.nom) into b from (select split_part(btrim(m.display_name), ' ', 1) nom from public.nuits k join public.members m on m.id = k.bebe_id
      where k.family_id = n.family_id and k.parents @> n.parents and (k.debut, k.releve) = (n.debut, n.releve) and (select z.premier from private.nuit_de(k) z) = s.premier and private.deux_ici(k.bebe_id, s.soir)) x;
  else select split_part(btrim(display_name), ' ', 1) into b from public.members where id = v.bebe; end if;
  v_cle := case when v.quoi in ('soir','relais') then 'nuits:' || v.quoi || ':' || v.a || ':' || s.soir || ':' || n.debut || ':' || n.releve else 'nuits:' || p_id end;
  insert into private.notifications_envoyees (cle) values (v_cle) on conflict do nothing;
  if not found then return '[]'; end if;
  ce := case when s.en_cours then 'Cette nuit' else 'Ce soir' end;
  if v.quoi = 'partage' then
    t := o || ' partage les nuits avec toi';
    c := 'Vous veillez à tour de rôle.' || case when not v_ici then '' when s.premier = v.a then ' ' || ce || ', tu veilles sur ' || b || ' en premier.' else ' ' || ce || ', ' || o || ' veille sur ' || b || ' en premier.' end;
  elsif v.quoi = 'heures' then
    ch := ((v.avant ->> 'debut')::int <> n.debut)::int + ((v.avant ->> 'releve')::int <> n.releve)::int + ((v.avant ->> 'fin')::int <> n.fin)::int;
    if ch <> 1 then
      t := o || ' a modifié les horaires pour ' || b;
      c := 'Dès la prochaine nuit, vous veillez de ' || private.dit_heure(n.debut) || ' à ' || private.dit_heure(n.fin) || ', avec un relais à ' || private.dit_heure(n.releve) || '.';
    elsif (v.avant ->> 'releve')::int <> n.releve then
      t := o || ' a décalé le relais'; c := 'Dès la prochaine nuit, le relais pour ' || b || ' se fera à ' || private.dit_heure(n.releve) || '.';
    elsif (v.avant ->> 'debut')::int <> n.debut then
      t := o || ' a modifié le début de nuit'; c := 'Pour ' || b || ', la prochaine nuit commencera à ' || private.dit_heure(n.debut) || '.';
    else
      t := o || ' a modifié la fin de nuit'; c := 'Pour ' || b || ', la prochaine nuit se terminera à ' || private.dit_heure(n.fin) || '.';
    end if;
  elsif v.quoi = 'relais' then
    t := 'C’est à toi de veiller sur ' || b;
    c := o || ' veillait jusqu’ici. À toi jusqu’à ' || private.dit_heure(s.fin) || '.';
  elsif v.quoi = 'tour' and s.en_cours then
    -- les tours changent en pleine nuit : c'est à lui tout de suite, ou l'autre veille et il prendra (ou a déjà pris) son tour
    if s.veille = v.a then t := 'À toi de veiller sur ' || b || ' maintenant'; c := o || ' vient d’inverser vos tours pour cette nuit.';
    else t := o || ' a inversé vos tours'; c := o || ' veille sur ' || b || case when s.second = v.a then '. Tu prends le relais à ' || private.dit_heure(s.releve) || '.' else ' jusqu’à ' || private.dit_heure(s.fin) || '.' end; end if;
  elsif s.premier = v.a then
    t := ce || ', tu commences';
    c := case when v.quoi = 'tour' then o || ' a inversé vos tours pour veiller sur ' || b || '.' else 'Tu veilles sur ' || b || ' jusqu’à ' || private.dit_heure(s.releve) || '. ' || o || ' prend ensuite le relais.' end;
  elsif v.quoi = 'tour' then
    t := o || ' a inversé vos tours'; c := ce || ', ' || o || ' veille sur ' || b || ' en premier.';
  else
    t := ce || ', ' || o || ' commence'; c := 'Tu prends le relais à ' || private.dit_heure(s.releve) || ' pour veiller sur ' || b || '.';
  end if;
  return jsonb_build_array(jsonb_build_object(
    'titre', t, 'corps', c, 'fil', 'nuits-' || n.bebe_id,
    'remplace', case when v.quoi in ('tour','soir') then 'nuits-' || n.bebe_id || '-tour' when v.quoi = 'heures' then 'nuits-' || n.bebe_id || '-heures' end,
    -- la nuit, on ne réveille pas celui qui dort : elle l'attend sans un bruit (sauf si c'est à lui de veiller)
    'silencieux', s.en_cours and s.veille is distinct from v.a,
    -- ses widgets et l'écran verrouillé se remettent à jour
    'rafraichir', true,
    'ouvrir', jsonb_build_object('ecran', 'nuits', 'maison', n.family_id::text, 'enfant', n.bebe_id::text),
    'appareils', (select coalesce(jsonb_agg(jsonb_build_object('jeton', ap.jeton, 'bac_a_sable', ap.bac_a_sable)), '[]'::jsonb) from public.appareils ap where ap.user_id = v_user)));
end; $function$;

CREATE OR REPLACE FUNCTION private.horloge(p_quand timestamp with time zone DEFAULT now())
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare n public.nuits; v_matin timestamp := date_trunc('day', p_quand at time zone 'Europe/Paris') + interval '6 hours 30 minutes'; s record; d record; p uuid; m int := (extract(hour from p_quand at time zone 'Europe/Paris') * 60 + extract(minute from p_quand at time zone 'Europe/Paris'))::int;
begin
  for n in select * from public.nuits loop
    begin
      select * into s from private.nuit_de(n, p_quand);
      -- il dort dans son autre maison : personne ne veille ici cette nuit
      continue when not private.deux_ici(n.bebe_id, s.soir);
      if not s.en_cours and (s.minute - n.debut + 60 + 1440) % 1440 < 15 then
        foreach p in array n.parents loop perform private.nuits_dire(n.bebe_id, p, null, 'soir'); end loop;
      elsif s.en_cours and (s.minute - s.releve + 1440) % 1440 < 15 and exists (select 1 from public.members x join public.reglages_notifications r on r.user_id = x.user_id where x.id = s.second and r.relais) then
        perform private.nuits_dire(n.bebe_id, s.second, null, 'relais');
      end if;
    exception when others then null;
    end;
  end loop;
  -- la demande d'hier, encore sans réponse : rappelée une fois, ce soir à 18 h 30 (une demande faite tard le soir aussi, jusqu'à
  -- 6 h 30 du matin ; avant, passé 22 h 30, elle attendait le surlendemain)
  if m >= 1110 and m < 1125 then
    for d in select x.id, x.enfant, x.par from public.deux_maisons_demandes x where x.etat = 'attend' and x.created_at at time zone 'Europe/Paris' >= v_matin - interval '1 day' and x.created_at at time zone 'Europe/Paris' < v_matin order by x.created_at loop
      perform private.deux_prevenir(d.enfant, case d.par when 'a' then 'b' else 'a' end, 'attente', d.id);
    end loop;
  end if;
end; $function$;

-- comme avant : seule la fonction « notifier » peut demander quoi envoyer
do $$ declare f regprocedure; begin
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname in ('notification_a_envoyer','notification_geste_a_envoyer','notification_jeu_a_envoyer','notification_demande_a_envoyer','notification_rappel_a_envoyer','notification_acceptee_a_envoyer','notification_fiche_a_envoyer','notification_maisons_a_envoyer','notification_nuits_a_envoyer') loop
    execute format('revoke all on function %s from public, anon, authenticated', f); execute format('grant execute on function %s to service_role', f);
  end loop;
end $$;
revoke all on function private.horloge(timestamptz) from public, anon, authenticated;
