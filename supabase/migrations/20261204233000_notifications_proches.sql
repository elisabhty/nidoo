-- NIDOO — Les notifications des proches (Elisa, 4 déc., après la réunion des testeurs : « ajouter une notification
-- quand on te confie une tâche ou qu'on te répond »). L'iPhone sonne, même l'appli fermée :
--   · un proche te confie une tâche          → « Papa t'a confié une tâche » · « Sortir les poubelles »
--   · un commentaire sur ta publication      → « Léa a commenté ta publication » · le commentaire
--   · une réponse à ton commentaire          → « Léa a répondu à ton commentaire » · la réponse
-- Le chemin : l'écriture (une tâche, un commentaire) appelle, sans l'attendre, la fonction « notifier » du serveur
-- (pg_net) ; elle demande ici ce qu'il faut envoyer et à quels iPhone, puis l'envoie à Apple (APNs). Rien d'autre
-- ne sort de la base : le prénom de l'auteur et le texte, jusqu'à l'iPhone du destinataire.

create extension if not exists pg_net with schema extensions;

-- ── Les iPhone où arrivent mes notifications : leur jeton Apple, rien d'autre. Personne ne les lit, sauf le serveur.
create table if not exists public.appareils (
  jeton text primary key check (char_length(jeton) between 32 and 200),
  user_id uuid not null references auth.users (id) on delete cascade,
  -- un iPhone de test, branché à Xcode, passe par le serveur « bac à sable » d'Apple
  bac_a_sable boolean not null default false,
  maj_le timestamptz not null default now()
);
create index if not exists appareils_user_idx on public.appareils (user_id);
alter table public.appareils enable row level security;

create or replace function public.enregistrer_appareil(p_jeton text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'NON_CONNECTE'; end if;
  -- le même iPhone passé à un autre compte : il change de propriétaire
  insert into public.appareils (jeton, user_id) values (p_jeton, auth.uid())
  on conflict (jeton) do update set user_id = excluded.user_id, maj_le = now();
end; $$;

create or replace function public.oublier_appareil(p_jeton text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.appareils where jeton = p_jeton and user_id = auth.uid();
end; $$;

revoke all on function public.enregistrer_appareil(text) from public, anon;
revoke all on function public.oublier_appareil(text) from public, anon;
grant execute on function public.enregistrer_appareil(text) to authenticated;
grant execute on function public.oublier_appareil(text) to authenticated;

-- ── Ce que chacun veut recevoir (tout, tant qu'il n'a rien changé)
create table if not exists public.reglages_notifications (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  taches boolean not null default true,
  reponses boolean not null default true
);
alter table public.reglages_notifications enable row level security;
drop policy if exists "mes réglages de notifications, lus" on public.reglages_notifications;
drop policy if exists "mes réglages de notifications, créés" on public.reglages_notifications;
drop policy if exists "mes réglages de notifications, changés" on public.reglages_notifications;
create policy "mes réglages de notifications, lus" on public.reglages_notifications
  for select to authenticated using (user_id = (select auth.uid()));
create policy "mes réglages de notifications, créés" on public.reglages_notifications
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "mes réglages de notifications, changés" on public.reglages_notifications
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- ── Une notification ne part qu'une fois, même si la fonction est appelée deux fois pour la même écriture
create table if not exists private.notifications_envoyees (
  cle text primary key,
  le timestamptz not null default now()
);

-- ── Ce qu'il faut envoyer pour cette écriture : un message par destinataire, avec ses iPhone. Rien si c'est trop
-- ancien (plus de 10 minutes : la fonction ne sert pas à renvoyer de vieilles nouvelles), déjà envoyé, ou coupé dans
-- les réglages. Seul le serveur l'appelle.
create or replace function public.notification_a_envoyer(p_sorte text, p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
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
    if not found or li.kind <> 'tache' or li.assigned_to is null or li.assigned_to is not distinct from li.created_by
       or li.created_at < now() - interval '10 minutes' then
      return v;
    end if;
    select * into auteur from public.members where id = li.created_by;
    for dest in
      select mb.user_id from public.members mb
      where mb.id = li.assigned_to and mb.user_id is not null and mb.user_id is distinct from auteur.user_id
        and not exists (select 1 from public.reglages_notifications r where r.user_id = mb.user_id and not r.taches)
    loop
      insert into private.notifications_envoyees (cle) values ('tache:' || p_id) on conflict do nothing;
      if not found then return v; end if;
      v := v || jsonb_build_array(jsonb_build_object(
        'titre', coalesce(auteur.display_name, 'Un proche') || ' t’a confié une tâche',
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
        'corps', left(coalesce(nullif(btrim(m.body), ''), '📷 Une photo'), 160),
        'fil', 'publication-' || pub.id,
        'ouvrir', jsonb_build_object('ecran', 'fil', 'maison', m.family_id, 'publication', pub.id),
        'appareils', (select coalesce(jsonb_agg(jsonb_build_object('jeton', a.jeton, 'bac_a_sable', a.bac_a_sable)), '[]'::jsonb)
                      from public.appareils a where a.user_id = dest.user_id)));
    end loop;
    return v;
  end if;

  return v;
end; $$;

revoke all on function public.notification_a_envoyer(text, uuid) from public, anon, authenticated;
grant execute on function public.notification_a_envoyer(text, uuid) to service_role;

-- ── L'écriture appelle la fonction « notifier », sans l'attendre et sans jamais échouer à cause d'elle
create or replace function private.appeler_notifier() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- personne n'a encore d'iPhone inscrit : rien à envoyer
  if not exists (select 1 from public.appareils) then return null; end if;
  if tg_table_name = 'list_items' then
    if new.kind <> 'tache' or new.assigned_to is null or new.assigned_to is not distinct from new.created_by then return null; end if;
    perform net.http_post(
      url := 'https://udhxnxuhyziuiwqotgle.supabase.co/functions/v1/notifier',
      body := jsonb_build_object('sorte', 'tache', 'id', new.id));
  elsif tg_table_name = 'moments' then
    if new.reply_to is null then return null; end if;
    perform net.http_post(
      url := 'https://udhxnxuhyziuiwqotgle.supabase.co/functions/v1/notifier',
      body := jsonb_build_object('sorte', 'commentaire', 'id', new.id));
  end if;
  return null;
exception when others then
  return null;
end; $$;

drop trigger if exists list_items_notifier on public.list_items;
create trigger list_items_notifier after insert on public.list_items
  for each row execute function private.appeler_notifier();
drop trigger if exists moments_notifier on public.moments;
create trigger moments_notifier after insert on public.moments
  for each row execute function private.appeler_notifier();
