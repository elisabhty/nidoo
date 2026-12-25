-- « Envoyer un petit rappel » (Elisa, 25 déc. : « le petit rappel, c'est par notification ») : celui qui attend devant la
-- porte fait sonner, d'un toucher, l'iPhone de ceux qui peuvent lui ouvrir. Un rappel toutes les trois heures au plus, même en
-- annulant puis en refaisant sa demande : on ne harcèle personne. Rejouable.

create table if not exists private.rappels_demandes (
  famille uuid not null references public.families on delete cascade,
  demandeur uuid not null references auth.users on delete cascade,
  le timestamptz not null default now(),
  primary key (famille, demandeur)
);
alter table private.rappels_demandes enable row level security;
revoke all on private.rappels_demandes from public, anon, authenticated;

-- « envoye » ; « trop_tot » : le dernier a moins de trois heures ; « personne » : aucun de ceux qui peuvent ouvrir n'a un
-- iPhone à prévenir (l'appli propose alors un message). Seulement pour ma propre demande, encore en attente.
create or replace function public.rappeler_demande(p_request uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare
  d public.join_requests%rowtype;
begin
  select * into d from public.join_requests r where r.id = p_request and r.user_id = (select auth.uid()) for update;
  if not found or d.status <> 'attente' then raise exception 'DEMANDE_INCONNUE'; end if;
  if not exists (select 1 from public.appareils a where a.user_id in (select private.a_prevenir_demande(d.family_id, d.user_id))) then
    return 'personne';
  end if;
  insert into private.rappels_demandes as r (famille, demandeur) values (d.family_id, d.user_id)
    on conflict (famille, demandeur) do update set le = now() where r.le < now() - interval '3 hours';
  if not found then return 'trop_tot'; end if;
  perform net.http_post(
    url := 'https://udhxnxuhyziuiwqotgle.supabase.co/functions/v1/notifier',
    body := jsonb_build_object('sorte', 'rappel', 'id', d.id));
  return 'envoye';
end; $$;
revoke all on function public.rappeler_demande(uuid) from public, anon;
grant execute on function public.rappeler_demande(uuid) to authenticated;

-- Ce que « notifier » envoie : aux mêmes que la demande, une seule fois par rappel, et plus rien si elle a eu sa réponse.
create or replace function public.notification_rappel_a_envoyer(p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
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
    'titre', '👋 ' || coalesce(nullif(trim(d.display_name), ''), 'Un proche') || ' attend devant la porte',
    'corps', 'Mochi lui tient compagnie. Appuie pour répondre à sa demande. 💜',
    'fil', 'demandes-' || d.family_id,
    'ouvrir', jsonb_build_object('ecran', 'demandes', 'maison', d.family_id::text),
    'appareils', (select coalesce(jsonb_agg(jsonb_build_object('jeton', a.jeton, 'bac_a_sable', a.bac_a_sable)), '[]'::jsonb)
                  from public.appareils a where a.user_id in (select private.a_prevenir_demande(d.family_id, d.user_id)))));
end; $$;
revoke all on function public.notification_rappel_a_envoyer(uuid) from public, anon, authenticated;
grant execute on function public.notification_rappel_a_envoyer(uuid) to service_role;
