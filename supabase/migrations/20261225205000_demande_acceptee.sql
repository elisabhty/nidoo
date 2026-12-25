-- « On te préviendra dès qu'elle sera acceptée » (Elisa, 25 déc.) : celui qui attend devant la porte reçoit une notification
-- sur son iPhone quand un responsable accepte sa demande. Un refus ne sonne pas : il le lit dans l'appli.
-- Rejouable.

-- Cet iPhone est-il inscrit ? (l'écran d'attente ne promet de prévenir que si c'est vrai)
create or replace function public.previent_acceptation() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.appareils a where a.user_id = (select auth.uid()));
$$;
revoke all on function public.previent_acceptation() from public, anon;
grant execute on function public.previent_acceptation() to authenticated;

-- Il vient d'entrer, et sa demande était en attente (answer_request l'efface juste après l'avoir fait entrer) : pas celui
-- qui crée sa maison, ni un enfant ajouté par un proche. Un souci de notification n'empêche jamais d'entrer.
create or replace function private.prevenir_acceptee() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.user_id is null then return new; end if;
  begin
    if exists (select 1 from public.join_requests r where r.family_id = new.family_id and r.user_id = new.user_id and r.status = 'attente')
       and exists (select 1 from public.appareils a where a.user_id = new.user_id) then
      perform net.http_post(
        url := 'https://udhxnxuhyziuiwqotgle.supabase.co/functions/v1/notifier',
        body := jsonb_build_object('sorte', 'acceptee', 'id', new.id));
    end if;
  exception when others then null;
  end;
  return new;
end; $$;
revoke all on function private.prevenir_acceptee() from public, anon, authenticated;
drop trigger if exists members_acceptee on public.members;
create trigger members_acceptee after insert on public.members for each row execute function private.prevenir_acceptee();

-- Ce que « notifier » envoie, une seule fois, et seulement pour une entrée de moins de 10 minutes.
create or replace function public.notification_acceptee_a_envoyer(p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  m public.members%rowtype;
begin
  select * into m from public.members where id = p_id;
  if not found or m.user_id is null or m.joined_at < now() - interval '10 minutes' then return '[]'::jsonb; end if;
  insert into private.notifications_envoyees (cle) values ('acceptee:' || p_id) on conflict do nothing;
  if not found then return '[]'::jsonb; end if;
  return jsonb_build_array(jsonb_build_object(
    'titre', '🔑 Ta demande est acceptée !',
    'corps', 'Mochi a la clé, et tes proches t’attendent. Appuie pour entrer. 💜',
    'fil', 'bienvenue-' || m.family_id,
    'ouvrir', jsonb_build_object('ecran', 'bienvenue', 'maison', m.family_id::text),
    'appareils', (select coalesce(jsonb_agg(jsonb_build_object('jeton', a.jeton, 'bac_a_sable', a.bac_a_sable)), '[]'::jsonb)
                  from public.appareils a where a.user_id = m.user_id)));
end; $$;
revoke all on function public.notification_acceptee_a_envoyer(uuid) from public, anon, authenticated;
grant execute on function public.notification_acceptee_a_envoyer(uuid) to service_role;
