-- NIDOO — prévenir les responsables quand quelqu'un demande à rejoindre la maison (Elisa, 21 déc. : « Je n'ai reçu
-- aucune notification lorsqu'une personne a demandé à rejoindre ma maison »). Une notification sur l'iPhone de chaque
-- responsable de la maison (fonction « notifier », sorte « demande ») ; un toucher ouvre Réglages › Demandes en
-- attente, pour accepter ou refuser d'un toucher.

-- À chaque demande (une nouvelle, ou une demande refaite : join_family remet alors created_at à maintenant), on
-- appelle « notifier », si au moins un responsable a un iPhone inscrit. Jamais d'échec de la demande à cause de ça.
create or replace function private.prevenir_demande() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status is distinct from 'attente' then return new; end if;
  if tg_op = 'UPDATE' and old.status = 'attente' and old.created_at = new.created_at then return new; end if;
  begin
    if exists (select 1 from public.appareils ap join public.members m on m.user_id = ap.user_id
               where m.family_id = new.family_id and m.role = 'responsable' and m.user_id is distinct from new.user_id) then
      perform net.http_post(
        url := 'https://udhxnxuhyziuiwqotgle.supabase.co/functions/v1/notifier',
        body := jsonb_build_object('sorte', 'demande', 'id', new.id));
    end if;
  exception when others then null;
  end;
  return new;
end; $$;
revoke all on function private.prevenir_demande() from public, anon, authenticated;

drop trigger if exists prevenir_demande on public.join_requests;
create trigger prevenir_demande after insert or update of status, created_at on public.join_requests
  for each row execute function private.prevenir_demande();

-- Ce que dit la notification, pour « notifier » : le message (les mots d'Elisa) et les iPhone des responsables ;
-- rien si la demande a déjà eu sa réponse, si elle date de plus de 10 minutes, ou si elle a déjà été annoncée.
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
                  from public.appareils a join public.members m on m.user_id = a.user_id
                  where m.family_id = d.family_id and m.role = 'responsable' and m.user_id is distinct from d.user_id)));
end; $$;
revoke all on function public.notification_demande_a_envoyer(uuid) from public, anon, authenticated;
grant execute on function public.notification_demande_a_envoyer(uuid) to service_role;
