-- NIDOO — le mot mystère, tous ensemble (Elisa, 22 déc. : « chaque jour, un nouveau mot à deviner en famille ! »).
-- Une seule grille pour la maison : chacun propose un mot à son tour, les 6 essais sont communs, et plus la famille le
-- trouve vite, plus elle rapporte d'étoiles, de 6 au premier essai à 1 au dernier. La grille de chacun pour soi
-- (mot_essais, private.mot_mots) reste en base pour les jours d'avant.

create table if not exists public.mot_maison (
  family_id uuid not null references public.families (id) on delete cascade,
  day date not null,
  mots text[] not null default '{}',
  motifs text[] not null default '{}',
  -- qui a proposé chaque mot, dans l'ordre
  auteurs uuid[] not null default '{}',
  trouve boolean not null default false,
  etoiles integer not null default 0,
  -- le mot, seulement une fois la grille finie
  solution text,
  -- quand celui qui vient de jouer peut rejouer, si personne d'autre n'a proposé de mot entre-temps
  reprise timestamptz,
  updated_at timestamptz not null default now(),
  primary key (family_id, day)
);
alter table public.mot_maison enable row level security;
-- la maison la lit ; personne n'y écrit, sauf la fonction ci-dessous
revoke all on public.mot_maison from public, anon, authenticated;
grant select on public.mot_maison to authenticated;
drop policy if exists mot_maison_select on public.mot_maison;
create policy mot_maison_select on public.mot_maison for select to authenticated using (private.is_member(family_id));

do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'mot_maison') then
    alter publication supabase_realtime add table public.mot_maison;
  end if;
end $$;

/** « À toi de jouer » : le premier mot du jour prévient toute la maison ; ensuite, seulement ceux qui jouent déjà
 *  aujourd'hui. Jamais entre 21 h 30 et 8 h. Une notification ne fait jamais échouer un essai. */
create or replace function private.prevenir_mot(p_family uuid, p_de uuid, p_avant uuid[]) returns void
language plpgsql security definer set search_path = '' as $$
declare
  h time := (now() at time zone 'Europe/Paris')::time;
  cible uuid;
  v_id uuid;
begin
  if h < time '08:00' or h >= time '21:30' then return; end if;
  for cible in
    select m.id from public.members m
    where m.family_id = p_family and m.id <> p_de and m.user_id is not null
      and (cardinality(p_avant) = 0 or m.id = any (p_avant))
      and exists (select 1 from public.appareils a where a.user_id = m.user_id)
  loop
    insert into private.invitations_jeu (family_id, de, a, jeu, nom) values (p_family, p_de, cible, 'mot', 'Mot mystère') returning id into v_id;
    perform net.http_post(
      url := 'https://udhxnxuhyziuiwqotgle.supabase.co/functions/v1/notifier',
      body := jsonb_build_object('sorte', 'jeu', 'id', v_id));
  end loop;
exception when others then null;
end; $$;
revoke all on function private.prevenir_mot(uuid, uuid, uuid[]) from public, anon, authenticated;

/** Proposer un mot dans la grille de la maison. p_rang : la ligne que l'on croit remplir ; si un proche a joué entre-temps,
 *  l'essai ne part pas (il faut d'abord voir sa ligne). Rend la grille à jour. */
create or replace function public.mot_proposer(p_family uuid, p_mot text, p_rang integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := private.my_member(p_family);
  d date := private.jour_paris();
  w text := upper(private.norm(coalesce(p_mot, '')));
  sol text;
  g public.mot_maison%rowtype;
  avant uuid[];
  n integer;
  joueurs integer;
  v_trouve boolean;
  v_fini boolean;
begin
  if me is null then raise exception 'PAS_MEMBRE'; end if;
  if w !~ '^[A-Z]{5}$' then raise exception 'MOT_5_LETTRES'; end if;
  insert into public.mot_maison (family_id, day) values (p_family, d) on conflict do nothing;
  select * into g from public.mot_maison where family_id = p_family and day = d for update;
  n := cardinality(g.mots);
  if g.trouve or n >= 6 then raise exception 'MOT_ENSEMBLE_FINI'; end if;
  if n is distinct from p_rang then raise exception 'MOT_GRILLE_CHANGEE'; end if;
  if w = any (g.mots) then raise exception 'MOT_DEJA_ESSAYE'; end if;
  select count(*) into joueurs from public.members m where m.family_id = p_family and m.user_id is not null;
  -- chacun son tour : pas deux mots de suite, sauf seul dans la maison, ou si personne n'a pris la suite à temps
  if joueurs > 1 and n > 0 and g.auteurs[n] = me and g.reprise > now() then raise exception 'MOT_PAS_TON_TOUR'; end if;
  sol := private.mot_du_jour(d);
  avant := g.auteurs;
  n := n + 1;
  v_trouve := w = sol;
  v_fini := v_trouve or n >= 6;
  update public.mot_maison set
    mots = mots || w,
    motifs = motifs || private.mot_motif(w, sol),
    auteurs = auteurs || me,
    trouve = v_trouve,
    etoiles = case when v_trouve then 7 - n else 0 end,
    solution = case when v_fini then sol end,
    -- une heure pour laisser la main ; le soir, plus personne n'attend après 23 h
    reprise = case when v_fini or joueurs <= 1 then null
      else least(now() + interval '1 hour', greatest(now(), (d + time '23:00') at time zone 'Europe/Paris')) end,
    updated_at = now()
  where family_id = p_family and day = d
  returning * into g;
  if v_trouve then perform private.award(p_family, me, 'mot', 7 - n); end if;
  if not v_fini then perform private.prevenir_mot(p_family, me, avant); end if;
  return to_jsonb(g) - 'family_id' - 'updated_at';
end; $$;
revoke all on function public.mot_proposer(uuid, text, integer) from public, anon;
grant execute on function public.mot_proposer(uuid, text, integer) to authenticated;

-- L'ancienne grille s'arrête : une appli restée ouverte depuis la veille ne joue plus le mot de son côté.
create or replace function public.mot_essai(p_family uuid, p_mot text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  raise exception 'MOT_ENSEMBLE';
end; $$;
revoke all on function public.mot_essai(uuid, text) from public, anon;
grant execute on function public.mot_essai(uuid, text) to authenticated;

-- Le jour du passage : une grille déjà finie par quelqu'un devient celle de la maison (avec les 2 étoiles d'avant), pour que
-- le mot du jour ne se rejoue pas ; la grille commune commence avec le mot suivant.
insert into public.mot_maison (family_id, day, mots, motifs, auteurs, trouve, etoiles, solution)
select distinct on (e.family_id) e.family_id, e.day, m.mots, e.motifs, array_fill(e.member_id, array[cardinality(e.motifs)]), e.trouve,
  case when e.trouve then 2 else 0 end, private.mot_du_jour(e.day)
from public.mot_essais e join private.mot_mots m on m.member_id = e.member_id and m.day = e.day
where e.day = private.jour_paris() and (e.trouve or cardinality(e.motifs) >= 6)
order by e.family_id, e.trouve desc, cardinality(e.motifs)
on conflict do nothing;

-- Ce que dit la notification d'une invitation (20261221110000_invitations_jeux.sql) ; pour le mot mystère, à qui le tour et
-- combien d'essais il reste ; rien si la grille est finie ou si la personne vient de jouer.
create or replace function public.notification_jeu_a_envoyer(p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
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
  v_nom := coalesce(auteur.display_name, 'Un proche');
  v_titre := v_nom || ' t’attend pour jouer';
  v_corps := '« ' || inv.nom || ' » en direct : rejoins la partie !';
  if inv.jeu = 'mot' then
    select * into g from public.mot_maison where family_id = inv.family_id and day = private.jour_paris();
    n := coalesce(cardinality(g.mots), 0);
    if n = 0 or g.solution is not null or g.auteurs[n] = inv.a then return '[]'::jsonb; end if;
    v_titre := case when n = 1 then '🔍 ' || v_nom || ' a lancé le mot mystère' else '🔍 À toi de proposer un mot !' end;
    v_corps := case when n = 1 then 'À toi de proposer un mot : ' else v_nom || ' vient de jouer. ' end
      || case when n = 5 then 'il reste un seul essai !' else 'il reste ' || (6 - n) || ' essais pour le trouver ensemble.' end;
    if n > 1 then v_corps := replace(v_corps, 'jouer. il', 'jouer. Il'); end if;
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
end; $$;
revoke all on function public.notification_jeu_a_envoyer(uuid) from public, anon, authenticated;
grant execute on function public.notification_jeu_a_envoyer(uuid) to service_role;
