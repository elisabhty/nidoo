-- NIDOO — Entrer dans une maison : refuser, bloquer, et garder la trace (Elisa, 25 déc. : « un blocage réellement appliqué
-- côté Supabase, même si la personne change son pseudo ou son personnage », « une limitation des tentatives »,
-- « Qui peut inviter un proche ? », « Qui peut accepter les demandes ? », « Historique des demandes »).
-- Rien n'est effacé ; les versions de l'appli déjà installées marchent comme avant.

-- ───────────────────────── Les réglages de la maison ─────────────────────────

alter table public.families
  -- qui voit et partage le code : les responsables, ou tous ceux qui ont un compte dans la maison
  add column if not exists qui_invite text not null default 'responsables',
  -- qui répond aux demandes : les responsables, ou seulement la personne qui a créé la maison
  add column if not exists qui_accepte text not null default 'responsables',
  -- les personnages (sans prénom) de ceux qui ont un compte, sur l'invitation ouverte
  add column if not exists invitation_proches boolean not null default true;
alter table public.families drop constraint if exists families_qui_invite_check;
alter table public.families add constraint families_qui_invite_check check (qui_invite in ('responsables', 'tous'));
alter table public.families drop constraint if exists families_qui_accepte_check;
alter table public.families add constraint families_qui_accepte_check check (qui_accepte in ('responsables', 'createur'));

-- Cette personne répond-elle aux demandes de cette maison ? Si la maison le réserve à son créateur et qu'il n'en est plus
-- responsable, les responsables reprennent la main : une maison n'est jamais fermée pour toujours.
create or replace function private.accepte_demandes(fid uuid, u uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.members m join public.families f on f.id = m.family_id
    where m.family_id = fid and m.user_id = u and m.role = 'responsable'
      and (f.qui_accepte = 'responsables' or f.created_by = u
        or not exists (select 1 from public.members c where c.family_id = fid and c.user_id = f.created_by and c.role = 'responsable')));
$$;
revoke all on function private.accepte_demandes(uuid, uuid) from public, anon;
grant execute on function private.accepte_demandes(uuid, uuid) to authenticated;

drop policy if exists join_requests_select on public.join_requests;
create policy join_requests_select on public.join_requests for select to authenticated
  using (user_id = (select auth.uid()) or private.accepte_demandes(family_id, (select auth.uid())));
-- on ne l'écrit que par les fonctions
revoke all on public.join_requests from anon;
revoke insert, update, truncate, references, trigger on public.join_requests from authenticated;

-- ───────────────────────── Les personnes bloquées ─────────────────────────

create table if not exists public.personnes_bloquees (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  -- le compte : ni le pseudo ni le personnage n'y changent rien
  user_id uuid references auth.users (id) on delete set null,
  -- et la trace (illisible) de son compte Apple ou Google : supprimer son compte Nidoo pour en refaire un ne suffit pas
  empreintes text[] not null default '{}',
  display_name text not null,
  avatar text not null,
  color text not null,
  bloque_par text,
  created_at timestamptz not null default now()
);
create unique index if not exists personnes_bloquees_compte on public.personnes_bloquees (family_id, user_id) where user_id is not null;
alter table public.personnes_bloquees enable row level security;
revoke all on public.personnes_bloquees from public, anon, authenticated;
-- (ni le compte ni l'empreinte ne sortent de la base)
grant select (id, family_id, display_name, avatar, color, bloque_par, created_at) on public.personnes_bloquees to authenticated;
drop policy if exists personnes_bloquees_lire on public.personnes_bloquees;
create policy personnes_bloquees_lire on public.personnes_bloquees for select to authenticated
  using (private.accepte_demandes(family_id, (select auth.uid())));

create or replace function private.empreintes(u uuid) returns text[]
language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(encode(sha256(convert_to(i.provider || ':' || i.provider_id, 'UTF8')), 'hex')), '{}')
  from auth.identities i where i.user_id = u and i.provider in ('apple', 'google');
$$;
create or replace function private.est_bloque(fid uuid, u uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.personnes_bloquees b
    where b.family_id = fid and (b.user_id = u or b.empreintes && private.empreintes(u)));
$$;
revoke all on function private.empreintes(uuid) from public, anon, authenticated;
revoke all on function private.est_bloque(uuid, uuid) from public, anon, authenticated;

-- ───────────────────────── L'historique des demandes ─────────────────────────

create table if not exists public.demandes_historique (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  user_id uuid references auth.users (id) on delete set null,
  display_name text not null,
  avatar text not null,
  color text not null,
  issue text not null check (issue in ('acceptee', 'refusee', 'bloquee')),
  repondu_par text,
  demande_le timestamptz not null,
  repondu_le timestamptz not null default now()
);
create index if not exists demandes_historique_maison on public.demandes_historique (family_id, repondu_le desc);
alter table public.demandes_historique enable row level security;
revoke all on public.demandes_historique from public, anon, authenticated;
grant select (id, family_id, display_name, avatar, color, issue, repondu_par, demande_le, repondu_le) on public.demandes_historique to authenticated;
drop policy if exists demandes_historique_lire on public.demandes_historique;
create policy demandes_historique_lire on public.demandes_historique for select to authenticated
  using (private.accepte_demandes(family_id, (select auth.uid())));

create or replace function private.noter_demande(req public.join_requests, p_issue text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.demandes_historique (family_id, user_id, display_name, avatar, color, issue, repondu_par, demande_le)
    values (req.family_id, req.user_id, req.display_name, req.avatar, req.color, p_issue,
      (select m.display_name from public.members m where m.family_id = req.family_id and m.user_id = auth.uid()), req.created_at);
  -- un an, pas plus
  delete from public.demandes_historique h where h.family_id = req.family_id and h.repondu_le < now() - interval '1 year';
end; $$;
revoke all on function private.noter_demande(public.join_requests, text) from public, anon, authenticated;

-- Chaque nouvelle demande envoyée (elle fait sonner les téléphones) : cinq par jour au plus pour une même maison.
create table if not exists private.demandes_envoyees (
  family_id uuid not null,
  user_id uuid not null,
  at timestamptz not null default now()
);
create index if not exists demandes_envoyees_idx on private.demandes_envoyees (user_id, family_id, at);
revoke all on private.demandes_envoyees from public, anon, authenticated;

-- ───────────────────────── Demander à entrer ─────────────────────────

create or replace function public.join_family(p_code text, p_display_name text, p_avatar text, p_color text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  fam public.families%rowtype;
  deja public.join_requests%rowtype;
begin
  if uid is null then raise exception 'NON_CONNECTE'; end if;
  perform private.count_attempt();
  select * into fam from public.families f where f.invite_code = upper(trim(p_code));
  if not found then return null; end if;
  -- bloqué : comme un code qui n'existe pas. On ne lui dit pas pourquoi.
  if private.est_bloque(fam.id, uid) then return null; end if;
  if fam.invite_expires_at < now() then raise exception 'CODE_EXPIRE'; end if;
  if exists (select 1 from public.members m where m.family_id = fam.id and m.user_id = uid) then
    return fam.id;
  end if;
  if (select count(*) from public.members m where m.family_id = fam.id and m.user_id is not null) >= (case when fam.plan = 'plus' then 15 else 5 end) then
    raise exception 'FAMILLE_PLEINE';
  end if;
  if (select count(*) from public.join_requests r where r.user_id = uid and r.family_id <> fam.id) >= 3
     or (select count(*) from public.join_requests r where r.family_id = fam.id and r.user_id <> uid and r.status = 'attente') >= 20 then
    raise exception 'TROP_DE_DEMANDES';
  end if;
  select * into deja from public.join_requests r where r.family_id = fam.id and r.user_id = uid;
  if deja.id is null or deja.status <> 'attente' then
    -- refusé trois fois en un mois : on n'insiste plus
    if (select count(*) from public.demandes_historique h where h.family_id = fam.id and h.user_id = uid
        and h.issue = 'refusee' and h.repondu_le > now() - interval '30 days') >= 3 then
      raise exception 'TROP_DE_REFUS';
    end if;
    delete from private.demandes_envoyees d where d.user_id = uid and d.at < now() - interval '1 day';
    if (select count(*) from private.demandes_envoyees d where d.family_id = fam.id and d.user_id = uid) >= 5 then
      raise exception 'TROP_DE_REFUS';
    end if;
    insert into private.demandes_envoyees (family_id, user_id) values (fam.id, uid);
  end if;
  -- la même demande, refaite avant sa réponse (un autre prénom, un autre personnage) : elle garde sa date, et les
  -- téléphones ne sonnent pas une deuxième fois
  insert into public.join_requests (family_id, user_id, display_name, avatar, color)
    values (fam.id, uid, trim(p_display_name), coalesce(p_avatar, 'panda'), coalesce(p_color, 'lavande'))
    on conflict (family_id, user_id) do update
      set display_name = excluded.display_name, avatar = excluded.avatar, color = excluded.color,
          status = 'attente', created_at = case when public.join_requests.status = 'attente' then public.join_requests.created_at else now() end;
  return fam.id;
end;
$$;

create or replace function public.apercu_invitation(p_code text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  fam public.families%rowtype;
  comp public.pets%rowtype;
begin
  if uid is null then raise exception 'NON_CONNECTE'; end if;
  perform private.count_attempt();
  select * into fam from public.families f where f.invite_code = upper(trim(p_code));
  if not found then return jsonb_build_object('etat', 'inconnu'); end if;
  if exists (select 1 from public.members m where m.family_id = fam.id and m.user_id = uid) then
    return jsonb_build_object('etat', 'dedans', 'id', fam.id, 'nom', fam.name, 'maison', fam.house_type);
  end if;
  if private.est_bloque(fam.id, uid) then return jsonb_build_object('etat', 'inconnu'); end if;
  if fam.invite_expires_at < now() then return jsonb_build_object('etat', 'expire'); end if;
  select * into comp from public.pets p where p.family_id = fam.id;
  return jsonb_build_object(
    'etat', case when (select count(*) from public.members m where m.family_id = fam.id and m.user_id is not null) >= (case when fam.plan = 'plus' then 15 else 5 end) then 'pleine' else 'ouverte' end,
    'nom', fam.name,
    'maison', fam.house_type,
    'personnes', (select count(*) from public.members m where m.family_id = fam.id),
    -- les personnages (Elisa, 25 déc. : « les avatars des proches, si la confidentialité le permet ») : jamais un prénom, et
    -- jamais les enfants sans téléphone ; la maison peut les cacher
    'proches', case when fam.invitation_proches then coalesce((select jsonb_agg(jsonb_build_object('avatar', x.avatar, 'color', x.color)) from (
        select m.avatar, m.color from public.members m where m.family_id = fam.id and m.user_id is not null order by m.joined_at limit 5) x), '[]'::jsonb) else '[]'::jsonb end,
    'compagnon', case when comp.family_id is null then null else jsonb_build_object('espece', comp.species, 'nom', comp.name) end
  );
end;
$$;

-- (les versions d'avant le 22 déc.)
create or replace function public.preview_family(p_code text)
returns table (name text, house_type text, member_count int)
language plpgsql security definer set search_path = '' as $$
declare
  fam public.families%rowtype;
begin
  if auth.uid() is null then raise exception 'NON_CONNECTE'; end if;
  perform private.count_attempt();
  select * into fam from public.families f where f.invite_code = upper(trim(p_code));
  if not found or private.est_bloque(fam.id, auth.uid()) then return; end if;
  if fam.invite_expires_at < now() then raise exception 'CODE_EXPIRE'; end if;
  return query select fam.name, fam.house_type, (select count(*)::int from public.members m where m.family_id = fam.id);
end;
$$;

-- ───────────────────────── Y répondre ─────────────────────────

create or replace function public.answer_request(p_request uuid, p_accept boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare
  req public.join_requests%rowtype;
  fam public.families%rowtype;
begin
  select * into req from public.join_requests r where r.id = p_request for update;
  -- déjà traitée par un autre responsable
  if not found or req.status <> 'attente' then raise exception 'DEMANDE_INCONNUE'; end if;
  if not private.accepte_demandes(req.family_id, auth.uid()) then raise exception 'PAS_RESPONSABLE'; end if;
  if not p_accept then
    update public.join_requests set status = 'refusee' where id = req.id;
    perform private.noter_demande(req, 'refusee');
    return;
  end if;
  select * into fam from public.families f where f.id = req.family_id;
  if (select count(*) from public.members m where m.family_id = fam.id and m.user_id is not null) >= (case when fam.plan = 'plus' then 15 else 5 end) then
    raise exception 'FAMILLE_PLEINE';
  end if;
  insert into public.members (family_id, user_id, display_name, avatar, color)
    values (req.family_id, req.user_id, req.display_name, req.avatar, req.color)
    on conflict (family_id, user_id) do nothing;
  perform private.noter_demande(req, 'acceptee');
  delete from public.join_requests where id = req.id;
end;
$$;

-- « Je ne connais pas cette personne » : refuser, et au choix bloquer son compte et changer le code. Renvoie le nouveau code.
create or replace function public.refuser_et_proteger(p_request uuid, p_bloquer boolean, p_nouveau_code boolean)
returns text language plpgsql security definer set search_path = '' as $$
declare
  req public.join_requests%rowtype;
  code text;
begin
  select * into req from public.join_requests r where r.id = p_request for update;
  if not found or req.status <> 'attente' then raise exception 'DEMANDE_INCONNUE'; end if;
  if not private.accepte_demandes(req.family_id, auth.uid()) then raise exception 'PAS_RESPONSABLE'; end if;
  update public.join_requests set status = 'refusee' where id = req.id;
  if p_bloquer then
    insert into public.personnes_bloquees (family_id, user_id, empreintes, display_name, avatar, color, bloque_par)
      values (req.family_id, req.user_id, private.empreintes(req.user_id), req.display_name, req.avatar, req.color,
        (select m.display_name from public.members m where m.family_id = req.family_id and m.user_id = auth.uid()))
      on conflict do nothing;
  end if;
  perform private.noter_demande(req, case when p_bloquer then 'bloquee' else 'refusee' end);
  if p_nouveau_code then
    code := private.gen_invite_code();
    update public.families set invite_code = code, invite_expires_at = now() + interval '7 days' where id = req.family_id;
  end if;
  return code;
end;
$$;

create or replace function public.debloquer_personne(p_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  fid uuid;
begin
  select b.family_id into fid from public.personnes_bloquees b where b.id = p_id;
  if fid is null then return; end if;
  if not private.accepte_demandes(fid, auth.uid()) then raise exception 'PAS_RESPONSABLE'; end if;
  delete from public.personnes_bloquees where id = p_id;
end;
$$;

-- ───────────────────────── Régler ─────────────────────────

-- null : on n'y touche pas. Réserver les demandes au créateur, ou les rendre à tous les responsables : lui seul le décide.
create or replace function public.regler_acces(p_family uuid, p_invite text default null, p_accepte text default null, p_proches boolean default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  fam public.families%rowtype;
begin
  select * into fam from public.families f where f.id = p_family;
  if not found or not private.is_admin(p_family) then raise exception 'PAS_RESPONSABLE'; end if;
  if p_accepte is not null and p_accepte <> fam.qui_accepte and fam.created_by is distinct from auth.uid() then raise exception 'PAS_CREATEUR'; end if;
  update public.families set qui_invite = coalesce(p_invite, qui_invite), qui_accepte = coalesce(p_accepte, qui_accepte),
    invitation_proches = coalesce(p_proches, invitation_proches) where id = p_family;
end;
$$;

-- Un code neuf : un responsable quand il veut ; un membre, si la maison le laisse inviter, seulement quand le code a expiré.
create or replace function public.renew_invite(p_family uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare
  code text := private.gen_invite_code();
begin
  if not private.is_admin(p_family) and not (private.is_member(p_family) and exists (
      select 1 from public.families f where f.id = p_family and f.qui_invite = 'tous' and f.invite_expires_at < now())) then
    raise exception 'PAS_RESPONSABLE';
  end if;
  update public.families set invite_code = code, invite_expires_at = now() + interval '7 days' where id = p_family;
  return code;
end;
$$;

-- ───────────────────────── La notification ─────────────────────────

alter table public.reglages_notifications add column if not exists demandes boolean not null default true;

-- Sonne chez ceux qui peuvent répondre, sauf s'ils l'ont coupée.
create or replace function private.a_prevenir_demande(fid uuid, demandeur uuid) returns setof uuid
language sql stable security definer set search_path = '' as $$
  select m.user_id from public.members m
  where m.family_id = fid and m.user_id is not null and m.user_id is distinct from demandeur and private.accepte_demandes(fid, m.user_id)
    and not exists (select 1 from public.reglages_notifications r where r.user_id = m.user_id and not r.demandes);
$$;
revoke all on function private.a_prevenir_demande(uuid, uuid) from public, anon, authenticated;

create or replace function private.prevenir_demande() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status is distinct from 'attente' then return new; end if;
  if tg_op = 'UPDATE' and old.status = 'attente' and old.created_at = new.created_at then return new; end if;
  begin
    if exists (select 1 from public.appareils ap where ap.user_id in (select private.a_prevenir_demande(new.family_id, new.user_id))) then
      perform net.http_post(
        url := 'https://udhxnxuhyziuiwqotgle.supabase.co/functions/v1/notifier',
        body := jsonb_build_object('sorte', 'demande', 'id', new.id));
    end if;
  exception when others then null;
  end;
  return new;
end; $$;
revoke all on function private.prevenir_demande() from public, anon, authenticated;

create or replace function public.notification_demande_a_envoyer(p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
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
    'titre', '🏡 Quelqu’un frappe à la porte !',
    'corps', coalesce(nullif(trim(d.display_name), ''), 'Un proche') || ' souhaite rejoindre ta maison. Appuie pour répondre à sa demande. 💜',
    'fil', 'demandes-' || d.family_id,
    'ouvrir', jsonb_build_object('ecran', 'demandes', 'maison', d.family_id::text),
    'appareils', (select coalesce(jsonb_agg(jsonb_build_object('jeton', a.jeton, 'bac_a_sable', a.bac_a_sable)), '[]'::jsonb)
                  from public.appareils a where a.user_id in (select private.a_prevenir_demande(d.family_id, d.user_id)))));
end; $$;
revoke all on function public.notification_demande_a_envoyer(uuid) from public, anon, authenticated;
grant execute on function public.notification_demande_a_envoyer(uuid) to service_role;

revoke execute on function public.refuser_et_proteger(uuid, boolean, boolean), public.debloquer_personne(uuid),
  public.regler_acces(uuid, text, text, boolean) from public, anon;
grant execute on function public.refuser_et_proteger(uuid, boolean, boolean) to authenticated;
grant execute on function public.debloquer_personne(uuid) to authenticated;
grant execute on function public.regler_acces(uuid, text, text, boolean) to authenticated;
