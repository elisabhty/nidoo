-- NIDOO — inviter à une partie en direct, même l'appli fermée (Elisa, 21 déc. : « comment ils vont savoir que j'ai
-- ouvert un jeu pour qu'eux ils viennent ? Est-ce qu'on doit pas partager le jeu ? »). L'invitation en direct (le canal
-- de la maison) ne touchait que ceux qui avaient l'appli ouverte ; elle est maintenant gardée ici, et part aussi en
-- notification sur leurs iPhone (fonction « notifier »), qui ouvre la salle du jeu d'un toucher.

create table if not exists private.invitations_jeu (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  de uuid not null references public.members (id) on delete cascade,
  a uuid not null references public.members (id) on delete cascade,
  jeu text not null check (char_length(jeu) between 1 and 40),
  nom text not null check (char_length(nom) between 1 and 80),
  cree timestamptz not null default now()
);
create index if not exists invitations_jeu_recentes on private.invitations_jeu (de, a, jeu, cree desc);

-- Inviter des proches de la maison (pas soi-même, seulement ceux qui ont un compte) ; une seule invitation par minute
-- pour la même personne et le même jeu. Rend combien sont partis.
create or replace function public.inviter_jeu(p_family uuid, p_jeu text, p_nom text, p_a uuid[]) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v_moi uuid;
  v_id uuid;
  cible uuid;
  n integer := 0;
begin
  if not private.is_member(p_family) then raise exception 'Non autorisé'; end if;
  v_moi := private.my_member(p_family);
  if v_moi is null then raise exception 'Non autorisé'; end if;
  if p_a is null or coalesce(array_length(p_a, 1), 0) = 0 then return 0; end if;
  if array_length(p_a, 1) > 12 then raise exception 'TROP_D_INVITES'; end if;
  if char_length(coalesce(p_jeu, '')) not between 1 and 40 or char_length(coalesce(p_nom, '')) not between 1 and 80 then
    raise exception 'JEU_INCONNU';
  end if;
  delete from private.invitations_jeu where cree < now() - interval '2 days';
  foreach cible in array p_a loop
    continue when cible = v_moi;
    continue when not exists (select 1 from public.members m where m.id = cible and m.family_id = p_family and m.user_id is not null);
    continue when exists (select 1 from private.invitations_jeu i where i.de = v_moi and i.a = cible and i.jeu = p_jeu and i.cree > now() - interval '1 minute');
    insert into private.invitations_jeu (family_id, de, a, jeu, nom) values (p_family, v_moi, cible, p_jeu, p_nom) returning id into v_id;
    n := n + 1;
    begin
      if exists (select 1 from public.appareils ap join public.members m on m.user_id = ap.user_id where m.id = cible) then
        perform net.http_post(
          url := 'https://udhxnxuhyziuiwqotgle.supabase.co/functions/v1/notifier',
          body := jsonb_build_object('sorte', 'jeu', 'id', v_id));
      end if;
    exception when others then null; -- la notification ne fait jamais échouer l'invitation
    end;
  end loop;
  return n;
end; $$;
revoke all on function public.inviter_jeu(uuid, text, text, uuid[]) from public, anon;
grant execute on function public.inviter_jeu(uuid, text, text, uuid[]) to authenticated;

-- Ce que dit la notification d'une invitation, pour « notifier » (sorte « jeu ») : un message, avec les iPhone de
-- l'invité ; rien si c'est trop ancien (10 minutes) ou déjà envoyé. Seul le serveur l'appelle.
create or replace function public.notification_jeu_a_envoyer(p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  inv private.invitations_jeu%rowtype;
  auteur public.members%rowtype;
  v_user uuid;
begin
  select * into inv from private.invitations_jeu where id = p_id;
  if not found or inv.cree < now() - interval '10 minutes' then return '[]'::jsonb; end if;
  select * into auteur from public.members where id = inv.de;
  select m.user_id into v_user from public.members m where m.id = inv.a;
  if v_user is null or v_user is not distinct from auteur.user_id then return '[]'::jsonb; end if;
  insert into private.notifications_envoyees (cle) values ('jeu:' || p_id) on conflict do nothing;
  if not found then return '[]'::jsonb; end if;
  return jsonb_build_array(jsonb_build_object(
    'titre', coalesce(auteur.display_name, 'Un proche') || ' t’attend pour jouer',
    'corps', '« ' || inv.nom || ' » en direct : rejoins la partie !',
    'fil', 'jeux-' || inv.family_id,
    'ouvrir', jsonb_build_object('ecran', 'jeux', 'maison', inv.family_id::text, 'jeu', inv.jeu),
    'appareils', (select coalesce(jsonb_agg(jsonb_build_object('jeton', a.jeton, 'bac_a_sable', a.bac_a_sable)), '[]'::jsonb)
                  from public.appareils a where a.user_id = v_user)));
end; $$;
revoke all on function public.notification_jeu_a_envoyer(uuid) from public, anon, authenticated;
grant execute on function public.notification_jeu_a_envoyer(uuid) to service_role;
