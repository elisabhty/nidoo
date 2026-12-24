-- Un enfant, deux maisons (Elisa, 24 déc.) : la même fiche dans la maison de chacun de ses parents, un rythme et des
-- échanges décidés à deux, et un lien privé pour l'autre parent s'il n'a pas Nidoo.
--   • personne n'entre dans la maison de l'autre : seul l'enfant est relié ;
--   • rien ne change sans le oui de l'autre, et chaque demande reste écrite (ni modifiée, ni effacée) ;
--   • tout passe par les fonctions ci-dessous : les tables ne se lisent ni ne s'écrivent directement.

-- Deux parents, et le lien privé entre eux. Un seul lien pour tous les enfants qu'ils ont ensemble.
create table public.deux_parents (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  -- la maison qui a créé le lien, et celui qui décide pour elle
  a_family uuid not null references public.families(id) on delete cascade,
  a_parent uuid not null references public.members(id) on delete cascade,
  -- l'autre maison, si elle a Nidoo
  b_family uuid references public.families(id) on delete set null,
  b_parent uuid references public.members(id) on delete set null,
  -- comment on dit « chez… »
  a_nom text not null check (char_length(a_nom) between 1 and 24),
  b_nom text not null check (char_length(b_nom) between 1 and 24),
  -- le lien de l'autre parent (64 lettres et chiffres au hasard) ; sans personne de confirmé, il s'éteint au bout de 7 jours
  jeton text unique,
  jeton_fin timestamptz
);
create index deux_parents_a on public.deux_parents(a_family);
create index deux_parents_b on public.deux_parents(b_family);
-- Un enfant, dans leurs deux maisons : son rythme, ses vacances.
create table public.deux_maisons (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  lien uuid not null references public.deux_parents(id) on delete cascade,
  a_enfant uuid not null unique references public.members(id) on delete cascade,
  b_enfant uuid unique references public.members(id) on delete set null,
  rythme jsonb,
  vacances jsonb not null default '[]',
  -- les adresses des agendas auxquels chacun s'abonne
  agenda_a text not null unique,
  agenda_b text not null unique
);
create index deux_maisons_lien on public.deux_maisons(lien);

-- Les appareils qui ont ouvert le lien : rien ne s'y affiche tant que celui qui l'a envoyé n'a pas dit « c'est bien lui ».
create table public.deux_maisons_appareils (
  id uuid primary key default gen_random_uuid(),
  lien uuid not null references public.deux_parents(id) on delete cascade,
  cle text not null check (char_length(cle) between 20 and 80),
  etat text not null default 'attend' check (etat in ('attend', 'oui', 'non')),
  -- « j'ai Nidoo » : la maison à relier, et qui sont les enfants chez elle ({ deux_maisons.id : member.id }, sinon ils arrivent)
  family uuid references public.families(id) on delete cascade,
  parent uuid references public.members(id) on delete cascade,
  enfants jsonb not null default '{}',
  created_at timestamptz not null default now(),
  vu_at timestamptz not null default now(),
  unique (lien, cle)
);
create table public.deux_maisons_demandes (
  id uuid primary key default gen_random_uuid(),
  enfant uuid not null references public.deux_maisons(id) on delete cascade,
  par text not null check (par in ('a', 'b')),
  genre text not null check (genre in ('rythme', 'echange')),
  contenu jsonb not null,
  etat text not null default 'attend' check (etat in ('attend', 'oui', 'non', 'annule')),
  created_at timestamptz not null default now(),
  repondu_at timestamptz
);
create index deux_maisons_demandes_enfant on public.deux_maisons_demandes(enfant, created_at desc);
-- une seule demande en attente à la fois, par sujet
create unique index deux_maisons_une_attente on public.deux_maisons_demandes(enfant, genre) where etat = 'attend';

alter table public.deux_parents enable row level security;
alter table public.deux_maisons enable row level security;
alter table public.deux_maisons_appareils enable row level security;
alter table public.deux_maisons_demandes enable row level security;
revoke all on public.deux_parents, public.deux_maisons, public.deux_maisons_appareils, public.deux_maisons_demandes from public, anon, authenticated;

-- ───── Les outils ─────
create or replace function private.deux_jeton() returns text language sql volatile set search_path = '' as $$
  -- 244 bits tirés au hasard par la base, en 64 lettres et chiffres
  select replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')
$$;
create or replace function private.deux_jour(j text) returns boolean language plpgsql immutable set search_path = '' as $$
begin
  return j ~ '^\d{4}-\d{2}-\d{2}$' and to_char(j::date, 'YYYY-MM-DD') = j;
exception when others then return false;
end;
$$;
create or replace function private.deux_contenu(p_genre text, c jsonb) returns boolean language plpgsql stable set search_path = '' as $$
declare v_prend text := c ->> 'prend'; v_rend text := c ->> 'rend';
begin
  if c is null or jsonb_typeof(c) <> 'object' or pg_column_size(c) > 1500 then return false; end if;
  if p_genre = 'rythme' then
    return coalesce(c ->> 'cycle' ~ '^[ab]{14}$' and c ->> 'cycle' ~ 'a' and c ->> 'cycle' ~ 'b' and private.deux_jour(c ->> 'ref')
      and c ->> 'heure' ~ '^([01]\d|2[0-3]):[0-5]\d$' and c ->> 'lieu' in ('ecole', 'maison') and c ->> 'vacances' in ('moitie', 'rythme')
      and c ->> 'premiere' in ('a', 'b') and c ->> 'annee' ~ '^\d{4}$' and c ->> 'modele' in ('semaine', '223', '2255', 'weekend', 'perso'), false);
  end if;
  return coalesce(p_genre = 'echange' and c ->> 'pour' in ('a', 'b') and private.deux_jour(v_prend) and (v_rend is null or private.deux_jour(v_rend)) and v_prend is distinct from v_rend
    and v_prend::date between current_date - 1 and current_date + 200 and (v_rend is null or v_rend::date between current_date - 1 and current_date + 200), false);
end;
$$;
/** De quel côté est-on, et décide-t-on ? (null : ce n'est pas notre maison, ou on n'est pas le parent) */
create or replace function private.deux_cote(l public.deux_parents) returns text language sql stable security definer set search_path = '' as $$
  select case when private.my_member(l.a_family) = l.a_parent then 'a' when l.b_family is not null and private.my_member(l.b_family) = l.b_parent then 'b' end
$$;
create or replace function private.deux_fiche_de(p_membre uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('prenom', m.display_name, 'avatar', m.avatar, 'color', m.color) from public.members m where m.id = p_membre
$$;
create or replace function private.deux_etat(l public.deux_parents, e public.deux_maisons, p_cote text, p_decide boolean) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', e.id, 'lien', l.id, 'cote', p_cote, 'decide', p_decide, 'cree', e.created_at,
    'enfant', case p_cote when 'a' then e.a_enfant else e.b_enfant end,
    'moi', case p_cote when 'a' then l.a_nom else l.b_nom end,
    'autre', case p_cote when 'a' then l.b_nom else l.a_nom end,
    'fiche', private.deux_fiche_de(e.a_enfant),
    'rythme', e.rythme, 'vacances', e.vacances,
    'echanges', coalesce((select jsonb_agg(d.contenu order by d.repondu_at) from public.deux_maisons_demandes d where d.enfant = e.id and d.genre = 'echange' and d.etat = 'oui'), '[]'),
    'relie', l.b_family is not null or exists (select 1 from public.deux_maisons_appareils x where x.lien = l.id and x.etat = 'oui'),
    'demandes', case when p_decide then coalesce((select jsonb_agg(to_jsonb(d) - 'enfant' order by d.created_at desc) from (select * from public.deux_maisons_demandes where enfant = e.id order by created_at desc limit 60) d), '[]') else '[]' end,
    'agenda', case when p_decide then case p_cote when 'a' then e.agenda_a else e.agenda_b end end)
    || case when p_decide and p_cote = 'a' then jsonb_build_object('jeton', l.jeton, 'jeton_fin', l.jeton_fin, 'maison', e.b_enfant is not null,
      'appareils', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'etat', x.etat, 'cree', x.created_at, 'vu', x.vu_at, 'nidoo', x.family is not null) order by x.created_at desc) from public.deux_maisons_appareils x where x.lien = l.id), '[]')) else '{}' end
$$;
/** L'enfant dans l'autre maison : le même prénom y est déjà, sans téléphone et pas encore relié ? C'est lui. Sinon il arrive. */
create or replace function private.deux_double(p_enfant uuid, p_family uuid, p_parent uuid) returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  select b.id into v_id from public.members b join public.members a on a.id = p_enfant
    where b.family_id = p_family and b.user_id is null and lower(btrim(b.display_name)) = lower(btrim(a.display_name))
      and not exists (select 1 from public.deux_maisons d where b.id in (d.a_enfant, d.b_enfant)) limit 1;
  if v_id is null then
    insert into public.members(family_id, user_id, display_name, avatar, color, role, managed_by)
      select p_family, null, m.display_name, m.avatar, m.color, 'membre', p_parent from public.members m where m.id = p_enfant returning id into v_id;
  else
    update public.members b set display_name = a.display_name, avatar = a.avatar, color = a.color from public.members a where b.id = v_id and a.id = p_enfant;
  end if;
  return v_id;
end;
$$;

-- ───── Prévenir l'autre, s'il a l'appli ─────
create table private.deux_avis (
  id uuid primary key default gen_random_uuid(),
  enfant uuid not null references public.deux_maisons(id) on delete cascade,
  vers text not null check (vers in ('a', 'b')),
  quoi text not null check (quoi in ('ouvert', 'rythme', 'echange', 'oui', 'non', 'relie')),
  created_at timestamptz not null default now()
);
create index deux_avis_enfant on private.deux_avis(enfant);
alter table private.deux_avis enable row level security;
revoke all on private.deux_avis from public, anon, authenticated;
/** Une notification sur l'iPhone de ce parent-là (fonction « notifier », sorte « maisons »). Elle ne fait jamais échouer
 *  une demande ; sans appareil inscrit, rien ne part. */
create or replace function private.deux_prevenir(p_enfant uuid, p_vers text, p_quoi text) returns void language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if not exists (select 1 from public.deux_maisons e join public.deux_parents l on l.id = e.lien join public.members m on m.id = case p_vers when 'a' then l.a_parent else l.b_parent end join public.appareils a on a.user_id = m.user_id where e.id = p_enfant) then return; end if;
  delete from private.deux_avis where enfant = p_enfant and created_at < now() - interval '1 day';
  -- la même chose pour deux frères et sœurs, d'un seul geste : une seule notification
  if exists (select 1 from private.deux_avis v join public.deux_maisons a on a.id = v.enfant join public.deux_maisons b on b.id = p_enfant where a.lien = b.lien and a.id <> b.id and v.vers = p_vers and v.quoi = p_quoi and v.created_at > now() - interval '20 seconds') then return; end if;
  insert into private.deux_avis(enfant, vers, quoi) values (p_enfant, p_vers, p_quoi) returning id into v_id;
  perform net.http_post(url := 'https://udhxnxuhyziuiwqotgle.supabase.co/functions/v1/notifier', body := jsonb_build_object('sorte', 'maisons', 'id', v_id));
exception when others then null;
end;
$$;
/** Ce que dit la notification : rien de privé sur l'écran verrouillé (ni date, ni lieu). Une seule fois, dans les 10 minutes. */
create or replace function public.notification_maisons_a_envoyer(p_id uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare v private.deux_avis; l public.deux_parents; e public.deux_maisons; v_prenom text; v_autre text; v_moi uuid;
begin
  select * into v from private.deux_avis where id = p_id and created_at > now() - interval '10 minutes';
  if v.id is null then return '[]'; end if;
  insert into private.notifications_envoyees (cle) values ('maisons:' || p_id) on conflict do nothing;
  if not found then return '[]'; end if;
  select * into e from public.deux_maisons where id = v.enfant;
  select * into l from public.deux_parents where id = e.lien;
  select display_name into v_prenom from public.members where id = e.a_enfant;
  v_autre := case v.vers when 'a' then l.b_nom else l.a_nom end;
  v_moi := case v.vers when 'a' then l.a_parent else l.b_parent end;
  return jsonb_build_array(jsonb_build_object(
    'titre', case v.quoi when 'ouvert' then 'Ton invitation a été ouverte' when 'rythme' then v_autre || ' te propose un planning' when 'echange' then v_autre || ' souhaite échanger une nuit'
      when 'oui' then v_autre || ' a accepté' when 'non' then v_autre || ' a décliné ta demande' else v_prenom || ' a ses deux maisons' end,
    'corps', case v.quoi when 'ouvert' then 'Est-ce bien ' || v_autre || ' ? Confirme son identité pour partager le planning.' when 'oui' then 'Le planning est à jour pour vous deux.' when 'non' then 'Le planning ne change pas.' when 'relie' then v_autre || ' et toi partagez maintenant le même planning.' else v_prenom || ' : appuie pour voir et répondre.' end,
    'fil', 'maisons-' || l.id,
    'ouvrir', jsonb_build_object('ecran', 'deux', 'maison', (case v.vers when 'a' then l.a_family else l.b_family end)::text, 'enfant', (case v.vers when 'a' then e.a_enfant else e.b_enfant end)::text),
    'appareils', (select coalesce(jsonb_agg(jsonb_build_object('jeton', a.jeton, 'bac_a_sable', a.bac_a_sable)), '[]'::jsonb) from public.appareils a join public.members m on m.user_id = a.user_id where m.id = v_moi)));
end;
$$;
revoke all on function public.notification_maisons_a_envoyer(uuid) from public, anon, authenticated;
grant execute on function public.notification_maisons_a_envoyer(uuid) to service_role;

-- proposer, répondre : la même règle pour l'appli et pour la page du lien
create or replace function private.deux_proposer(p_enfant uuid, p_cote text, p_genre text, p_contenu jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.deux_contenu(p_genre, p_contenu) then raise exception 'CONTENU'; end if;
  if p_genre = 'echange' and (select rythme from public.deux_maisons where id = p_enfant) is null then raise exception 'SANS_RYTHME'; end if;
  if (select count(*) from public.deux_maisons_demandes where enfant = p_enfant and created_at > now() - interval '1 day') >= 30 then raise exception 'TROP'; end if;
  -- « Proposer autre chose » : la demande de l'autre est refusée ; la mienne, encore en attente, est remplacée
  update public.deux_maisons_demandes set etat = case when par = p_cote then 'annule' else 'non' end, repondu_at = now() where enfant = p_enfant and genre = p_genre and etat = 'attend';
  insert into public.deux_maisons_demandes(enfant, par, genre, contenu) values (p_enfant, p_cote, p_genre, p_contenu);
  perform private.deux_prevenir(p_enfant, case p_cote when 'a' then 'b' else 'a' end, p_genre);
end;
$$;
create or replace function private.deux_repondre(p_enfant uuid, p_cote text, p_demande uuid, p_oui boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare v public.deux_maisons_demandes;
begin
  select * into v from public.deux_maisons_demandes where id = p_demande and enfant = p_enfant for update;
  if v.id is null then raise exception 'INCONNUE'; end if;
  if v.etat <> 'attend' then raise exception 'DEJA'; end if;
  if v.par = p_cote then
    -- retirer sa propre demande ; on ne se répond pas « oui » à soi-même
    if p_oui then raise exception 'PAS_A_TOI'; end if;
    update public.deux_maisons_demandes set etat = 'annule', repondu_at = now() where id = v.id;
    return;
  end if;
  update public.deux_maisons_demandes set etat = case when p_oui then 'oui' else 'non' end, repondu_at = now() where id = v.id;
  if p_oui and v.genre = 'rythme' then update public.deux_maisons set rythme = v.contenu where id = p_enfant; end if;
  perform private.deux_prevenir(p_enfant, v.par, case when p_oui then 'oui' else 'non' end);
end;
$$;

-- ───── L'appli ─────
create or replace function public.mes_deux_maisons(p_family uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_member(p_family) then raise exception 'PAS_MEMBRE'; end if;
  return coalesce((select jsonb_agg(private.deux_etat(l, e, c.cote, coalesce(private.deux_cote(l) = c.cote, false)) order by e.created_at)
    from public.deux_parents l join public.deux_maisons e on e.lien = l.id cross join lateral (select case when l.a_family = p_family then 'a' else 'b' end as cote) c
    where l.a_family = p_family or (l.b_family = p_family and e.b_enfant is not null)), '[]');
end;
$$;
/** Relier un enfant. `p_lien` : à un parent déjà relié pour un frère ou une sœur (rien à renvoyer, il le voit aussitôt). */
create or replace function public.relier_enfant(p_enfant uuid, p_moi text, p_autre text, p_lien uuid default null) returns uuid language plpgsql security definer set search_path = '' as $$
declare v_m public.members; v_moi uuid; v_id uuid; l public.deux_parents; c text; v_a uuid := p_enfant; v_b uuid;
begin
  select * into v_m from public.members where id = p_enfant;
  v_moi := private.my_member(v_m.family_id);
  if v_moi is null then raise exception 'PAS_MEMBRE'; end if;
  -- un enfant sans téléphone, ajouté par un proche de la maison (jamais un autre adulte à son insu)
  if v_m.user_id is not null then raise exception 'A_UN_COMPTE'; end if;
  if exists (select 1 from public.deux_maisons where a_enfant = p_enfant or b_enfant = p_enfant) then raise exception 'DEJA'; end if;
  if p_lien is null then
    insert into public.deux_parents(a_family, a_parent, a_nom, b_nom, jeton, jeton_fin)
      values (v_m.family_id, v_moi, left(btrim(p_moi), 24), left(btrim(p_autre), 24), private.deux_jeton(), now() + interval '7 days') returning * into l;
  else
    select * into l from public.deux_parents where id = p_lien for update;
    c := private.deux_cote(l);
    if l.id is null or c is null or v_m.family_id is distinct from (case c when 'a' then l.a_family else l.b_family end) then raise exception 'PAS_AUTORISE'; end if;
    if c = 'b' then v_b := p_enfant; v_a := private.deux_double(p_enfant, l.a_family, l.a_parent);
    elsif l.b_family is not null then v_b := private.deux_double(p_enfant, l.b_family, l.b_parent);
    end if;
  end if;
  insert into public.deux_maisons(lien, a_enfant, b_enfant, agenda_a, agenda_b) values (l.id, v_a, v_b, private.deux_jeton(), private.deux_jeton()) returning id into v_id;
  if v_b is not null then perform private.deux_prevenir(v_id, case c when 'a' then 'b' else 'a' end, 'relie'); end if;
  return v_id;
end;
$$;
/** `p_enfant` : l'enfant relié (deux_maisons.id). Le lien et ses appareils sont ceux de ses deux parents. */
create or replace function public.deux_agir(p_enfant uuid, p_action text, p_x jsonb default '{}') returns void language plpgsql security definer set search_path = '' as $$
declare l public.deux_parents; e public.deux_maisons; f public.deux_maisons; c text; x public.deux_maisons_appareils; v_b uuid;
begin
  select * into e from public.deux_maisons where id = p_enfant;
  select * into l from public.deux_parents where id = e.lien for update;
  c := private.deux_cote(l);
  if l.id is null or c is null then raise exception 'PAS_AUTORISE'; end if;
  if p_action = 'proposer' then perform private.deux_proposer(p_enfant, c, p_x ->> 'genre', p_x -> 'contenu');
  elsif p_action = 'repondre' then perform private.deux_repondre(p_enfant, c, (p_x ->> 'demande')::uuid, (p_x ->> 'oui')::boolean);
  elsif p_action = 'vacances' then
    if jsonb_typeof(p_x -> 'vacances') <> 'array' or jsonb_array_length(p_x -> 'vacances') > 40 or pg_column_size(p_x) > 8000
      or exists (select 1 from jsonb_array_elements(p_x -> 'vacances') v where not (private.deux_jour(v ->> 'debut') and private.deux_jour(v ->> 'fin') and v ->> 'fin' > v ->> 'debut' and char_length(coalesce(v ->> 'nom', '')) <= 80)) then raise exception 'CONTENU'; end if;
    update public.deux_maisons set vacances = p_x -> 'vacances' where id = p_enfant;
  elsif p_action = 'couper' then
    -- chacun garde son enfant dans sa maison ; son calendrier, son agenda et ses demandes s'effacent ; le lien aussi, au dernier enfant
    delete from public.deux_maisons where id = p_enfant;
    delete from public.deux_parents where id = l.id and not exists (select 1 from public.deux_maisons where lien = l.id);
  elsif c <> 'a' then raise exception 'PAS_AUTORISE';
  elsif p_action in ('changer', 'fermer') then
    -- l'ancien lien et les anciens agendas ne marchent plus, tout de suite
    delete from public.deux_maisons_appareils where lien = l.id;
    update public.deux_parents set jeton = case p_action when 'changer' then private.deux_jeton() end, jeton_fin = case p_action when 'changer' then now() + interval '7 days' end where id = l.id;
    update public.deux_maisons set agenda_b = private.deux_jeton() where lien = l.id;
  elsif p_action = 'confirmer' then
    select * into x from public.deux_maisons_appareils where id = (p_x ->> 'appareil')::uuid and lien = l.id for update;
    if x.id is null then raise exception 'INCONNUE'; end if;
    if not (p_x ->> 'oui')::boolean then
      update public.deux_maisons_appareils set etat = 'non', family = null, parent = null, enfants = '{}' where id = x.id;
    else
      if x.family is not null then
        if l.b_family is not null then raise exception 'DEJA'; end if;
        for f in select * from public.deux_maisons where lien = l.id order by created_at loop
          v_b := nullif(x.enfants ->> f.id::text, '')::uuid;
          if v_b is not null and exists (select 1 from public.members m where m.id = v_b and m.family_id = x.family and m.user_id is null) and not exists (select 1 from public.deux_maisons d where v_b in (d.a_enfant, d.b_enfant)) then
            update public.members b set display_name = a.display_name, avatar = a.avatar, color = a.color from public.members a where b.id = v_b and a.id = f.a_enfant;
          else v_b := private.deux_double(f.a_enfant, x.family, x.parent);
          end if;
          update public.deux_maisons set b_enfant = v_b where id = f.id;
        end loop;
        update public.deux_parents set b_family = x.family, b_parent = x.parent where id = l.id;
        perform private.deux_prevenir(p_enfant, 'b', 'relie');
      end if;
      update public.deux_maisons_appareils set etat = 'oui' where id = x.id;
      -- quelqu'un est là : le lien ne s'éteint plus tout seul
      update public.deux_parents set jeton_fin = null where id = l.id;
    end if;
  else raise exception 'ACTION';
  end if;
end;
$$;
create or replace function private.deux_premier(p_lien uuid) returns uuid language sql stable security definer set search_path = '' as $$
  select id from public.deux_maisons where lien = p_lien order by created_at limit 1
$$;
create or replace function private.deux_enfants(p_lien uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(private.deux_fiche_de(e.a_enfant) || jsonb_build_object('id', e.id) order by e.created_at), '[]') from public.deux_maisons e where e.lien = p_lien
$$;
/** « J'ai déjà Nidoo » : l'autre parent demande à relier les enfants à sa maison ; celui qui a envoyé le lien confirme.
 *  `p_enfants` : { enfant relié : l'enfant chez moi } ; ceux qui n'y sont pas arrivent avec la confirmation. */
create or replace function public.deux_rejoindre(p_jeton text, p_family uuid, p_enfants jsonb default '{}') returns text language plpgsql security definer set search_path = '' as $$
declare l public.deux_parents; v_moi uuid := private.my_member(p_family); v_etat text;
begin
  if v_moi is null then raise exception 'PAS_MEMBRE'; end if;
  select * into l from public.deux_parents where jeton = p_jeton and (jeton_fin is null or jeton_fin > now());
  if l.id is null then raise exception 'LIEN'; end if;
  if l.a_family = p_family then raise exception 'MEME_MAISON'; end if;
  if l.b_family is not null then raise exception 'DEJA'; end if;
  if jsonb_typeof(p_enfants) <> 'object' or pg_column_size(p_enfants) > 2000
    or exists (select 1 from jsonb_each_text(p_enfants) v where v.value is not null and not exists (select 1 from public.members m where m.id::text = v.value and m.family_id = p_family and m.user_id is null)) then raise exception 'PAS_ENFANT'; end if;
  if exists (select 1 from jsonb_each_text(p_enfants) v join public.deux_maisons d on v.value in (d.a_enfant::text, d.b_enfant::text)) then raise exception 'DEJA'; end if;
  insert into public.deux_maisons_appareils(lien, cle, family, parent, enfants) values (l.id, 'nidoo-' || v_moi::text, p_family, v_moi, p_enfants)
    on conflict (lien, cle) do update set etat = case when public.deux_maisons_appareils.etat = 'non' then 'non' else 'attend' end, family = excluded.family, parent = excluded.parent, enfants = excluded.enfants, vu_at = now()
    returning etat into v_etat;
  if v_etat = 'attend' then perform private.deux_prevenir(private.deux_premier(l.id), 'a', 'ouvert'); end if;
  return v_etat;
end;
$$;
/** Ce que le lien ouvre, pour l'autre parent dans son appli : les enfants, et de qui il vient. */
create or replace function public.deux_apercu(p_jeton text) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('enfants', private.deux_enfants(l.id), 'de', l.a_nom, 'moi', l.b_nom, 'ma_maison', private.is_member(l.a_family), 'deja', l.b_family is not null)
  from public.deux_parents l where l.jeton = p_jeton and (l.jeton_fin is null or l.jeton_fin > now()) and (select auth.uid()) is not null
$$;

-- ───── La page de l'autre parent, sans compte ─────
/** `p_cle` : le secret de cet appareil (tiré au hasard par la page). Avant la confirmation, elle ne dit que le prénom des
 *  enfants et de qui vient le lien. */
create or replace function public.page_enfant(p_jeton text, p_cle text, p_action text default 'voir', p_x jsonb default '{}') returns jsonb language plpgsql security definer set search_path = '' as $$
declare l public.deux_parents; x public.deux_maisons_appareils; v_enfant uuid;
begin
  if p_jeton is null or char_length(p_jeton) <> 64 or p_cle is null or char_length(p_cle) not between 20 and 80 or p_cle like 'nidoo-%' then return jsonb_build_object('etat', 'ferme'); end if;
  select * into l from public.deux_parents where jeton = p_jeton and (jeton_fin is null or jeton_fin > now());
  if l.id is null then return jsonb_build_object('etat', 'ferme'); end if;
  select * into x from public.deux_maisons_appareils where lien = l.id and cle = p_cle for update;
  if x.id is null then
    if p_action <> 'moi' then return jsonb_build_object('etat', 'nouveau', 'enfants', private.deux_enfants(l.id), 'autre', l.a_nom, 'moi', l.b_nom); end if;
    if (select count(*) from public.deux_maisons_appareils where lien = l.id) >= 12 then raise exception 'TROP'; end if;
    insert into public.deux_maisons_appareils(lien, cle) values (l.id, p_cle) returning * into x;
    perform private.deux_prevenir(private.deux_premier(l.id), 'a', 'ouvert');
  end if;
  update public.deux_maisons_appareils set vu_at = now() where id = x.id;
  if x.etat <> 'oui' then return jsonb_build_object('etat', x.etat, 'enfants', private.deux_enfants(l.id), 'autre', l.a_nom, 'moi', l.b_nom); end if;
  if p_action in ('proposer', 'repondre') then
    select id into v_enfant from public.deux_maisons where id = (p_x ->> 'enfant')::uuid and lien = l.id;
    if v_enfant is null then raise exception 'INCONNUE'; end if;
    if p_action = 'proposer' then perform private.deux_proposer(v_enfant, 'b', p_x ->> 'genre', p_x -> 'contenu');
    else perform private.deux_repondre(v_enfant, 'b', (p_x ->> 'demande')::uuid, (p_x ->> 'oui')::boolean);
    end if;
  end if;
  return jsonb_build_object('etat', 'oui', 'autre', l.a_nom, 'moi', l.b_nom, 'enfants', coalesce((select jsonb_agg(private.deux_etat(l, e, 'b', true) order by e.created_at) from public.deux_maisons e where e.lien = l.id), '[]'));
end;
$$;
/** L'agenda auquel on s'abonne : de quoi calculer les passages, rien d'autre. */
create or replace function public.agenda_enfant(p_agenda text) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', e.id, 'cote', case when e.agenda_a = p_agenda then 'a' else 'b' end, 'prenom', m.display_name, 'rythme', e.rythme, 'vacances', e.vacances,
    'jeton', case when e.agenda_b = p_agenda and l.b_family is null then l.jeton end,
    'echanges', coalesce((select jsonb_agg(d.contenu order by d.repondu_at) from public.deux_maisons_demandes d where d.enfant = e.id and d.genre = 'echange' and d.etat = 'oui'), '[]'))
  from public.deux_maisons e join public.deux_parents l on l.id = e.lien join public.members m on m.id = e.a_enfant where char_length(p_agenda) = 64 and (e.agenda_a = p_agenda or e.agenda_b = p_agenda)
$$;

-- ───── La même fiche dans les deux maisons : son prénom et son personnage se suivent ─────
create or replace function private.deux_fiche() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if pg_trigger_depth() > 1 then return null; end if;
  update public.members m set display_name = new.display_name, avatar = new.avatar, color = new.color
    from public.deux_maisons l where (l.a_enfant = new.id and m.id = l.b_enfant) or (l.b_enfant = new.id and m.id = l.a_enfant);
  return null;
end;
$$;
create trigger deux_fiche after update of display_name, avatar, color on public.members for each row
  when (old.display_name is distinct from new.display_name or old.avatar is distinct from new.avatar or old.color is distinct from new.color) execute function private.deux_fiche();
/** L'autre parent parti, ou plus aucun enfant chez lui : sa maison n'est plus reliée (le lien et l'historique restent à celui qui
 *  l'a créé). Plus aucun enfant du tout : le lien s'efface. */
create or replace function private.deux_depart() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  -- (les références à `old` sont déjà vides : les clés étrangères passent avant)
  update public.deux_parents l set b_family = null, b_parent = null where l.b_family = old.family_id
    and (l.b_parent is null or not exists (select 1 from public.deux_maisons e where e.lien = l.id and e.b_enfant is not null));
  update public.deux_maisons e set b_enfant = null from public.deux_parents l where l.id = e.lien and l.b_family is null and e.b_enfant is not null;
  -- il faudra reconfirmer s'il revient ; sans autre appareil confirmé, le lien s'éteint au bout de 7 jours, comme au début
  delete from public.deux_maisons_appareils x using public.deux_parents l where l.id = x.lien and l.b_family is null and x.family = old.family_id and x.etat = 'oui';
  update public.deux_parents l set jeton_fin = now() + interval '7 days' where l.b_family is null and l.jeton is not null and l.jeton_fin is null and not exists (select 1 from public.deux_maisons_appareils x where x.lien = l.id and x.etat = 'oui');
  delete from public.deux_parents l where l.a_family = old.family_id and not exists (select 1 from public.deux_maisons e where e.lien = l.id);
  return null;
end;
$$;
create trigger deux_depart after delete on public.members for each row execute function private.deux_depart();

revoke all on function public.mes_deux_maisons(uuid), public.relier_enfant(uuid, text, text, uuid), public.deux_agir(uuid, text, jsonb), public.deux_rejoindre(text, uuid, jsonb), public.deux_apercu(text), public.page_enfant(text, text, text, jsonb), public.agenda_enfant(text) from public, anon, authenticated;
grant execute on function public.mes_deux_maisons(uuid), public.relier_enfant(uuid, text, text, uuid), public.deux_agir(uuid, text, jsonb), public.deux_rejoindre(text, uuid, jsonb), public.deux_apercu(text) to authenticated;
grant execute on function public.page_enfant(text, text, text, jsonb), public.agenda_enfant(text) to anon, authenticated;
do $$ declare f regprocedure; begin
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'private' and p.proname like 'deux\_%' loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
  end loop;
end $$;
