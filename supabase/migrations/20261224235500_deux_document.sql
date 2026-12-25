-- « Deux maisons » : l'historique devient une pièce à laquelle on peut se fier (Elisa, 24 déc. au soir, d'après son modèle).
--   • un motif, si on veut : gardé mot pour mot avec la demande, ou avec la réponse ;
--   • verrouillé : une fois envoyée, une demande ne se réécrit plus ; une fois répondue, plus rien n'y change, même par
--     erreur d'une fonction ;
--   • chaque document téléchargé reçoit sa référence, et la base garde ce qu'il contient : la page de vérification le montre
--     à qui a la référence (seize caractères au hasard), pendant cinq ans ;
--   • l'historique entier, ou une période ;
--   • quand un planning partagé est supprimé, chaque parent garde sa copie de l'historique, et peut l'effacer pour lui.
-- Rien n'est effacé. Les vrais noms, écrits au moment du téléchargement, ne viennent jamais ici.
alter table public.deux_maisons_demandes
  add column if not exists motif text check (char_length(motif) between 1 and 280),
  add column if not exists motif_reponse text check (char_length(motif_reponse) between 1 and 280);

-- ───── Le verrou ─────
create or replace function private.deux_verrou() returns trigger language plpgsql set search_path = '' as $$
begin
  if old.etat <> 'attend' or (new.id, new.enfant, new.par, new.genre, new.contenu, new.motif, new.created_at) is distinct from (old.id, old.enfant, old.par, old.genre, old.contenu, old.motif, old.created_at)
    or (old.vu_at is not null and new.vu_at is distinct from old.vu_at) or (old.motif_reponse is not null and new.motif_reponse is distinct from old.motif_reponse) then raise exception 'VERROUILLE'; end if;
  return new;
end;
$$;
create or replace trigger deux_verrou before update on public.deux_maisons_demandes for each row execute function private.deux_verrou();
create or replace function private.deux_verrou_acces() returns trigger language plpgsql set search_path = '' as $$ begin raise exception 'VERROUILLE'; end; $$;
create or replace trigger deux_verrou_acces before update on public.deux_maisons_acces for each row execute function private.deux_verrou_acces();

create or replace function private.deux_proposer(p_enfant uuid, p_cote text, p_genre text, p_contenu jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare v_motif text; v_contenu jsonb;
begin
  if jsonb_typeof(p_contenu) is distinct from 'object' then raise exception 'CONTENU'; end if;
  v_motif := nullif(btrim(p_contenu ->> 'motif'), ''); v_contenu := p_contenu - 'motif';
  if char_length(v_motif) > 280 or not private.deux_contenu(p_genre, v_contenu) then raise exception 'CONTENU'; end if;
  if p_genre = 'echange' and (select rythme from public.deux_maisons where id = p_enfant) is null then raise exception 'SANS_RYTHME'; end if;
  if (select count(*) from public.deux_maisons_demandes where enfant = p_enfant and created_at > now() - interval '1 day') >= 30 then raise exception 'TROP'; end if;
  -- « Proposer autre chose » : la demande de l'autre est refusée ; la mienne, encore en attente, est remplacée
  update public.deux_maisons_demandes set etat = case when par = p_cote then 'annule' else 'non' end, repondu_at = now(), vu_at = case when par = p_cote then vu_at else coalesce(vu_at, now()) end where enfant = p_enfant and genre = p_genre and etat = 'attend';
  insert into public.deux_maisons_demandes(enfant, par, genre, contenu, motif) values (p_enfant, p_cote, p_genre, v_contenu, v_motif);
  perform private.deux_prevenir(p_enfant, case p_cote when 'a' then 'b' else 'a' end, p_genre);
end;
$$;
/** Pourquoi on accepte ou on décline, juste avant la réponse (et avec elle : si elle ne passe pas, le motif non plus). */
create or replace function private.deux_motiver(p_enfant uuid, p_cote text, p_demande uuid, p_motif text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if nullif(btrim(p_motif), '') is null then return; end if;
  if char_length(btrim(p_motif)) > 280 then raise exception 'CONTENU'; end if;
  update public.deux_maisons_demandes set motif_reponse = btrim(p_motif) where id = p_demande and enfant = p_enfant and par <> p_cote and etat = 'attend';
end;
$$;

-- ───── Le document ─────
create table if not exists public.deux_maisons_documents (
  ref text primary key check (ref ~ '^[0-9A-F]{16}$'),
  created_at timestamptz not null default now(),
  fin timestamptz not null default now() + interval '5 years',
  -- l'enfant relié (ou sa copie), sans clé étrangère : un document reste vérifiable si le planning est supprimé
  enfant uuid not null,
  contenu jsonb not null
);
create index if not exists deux_maisons_documents_enfant on public.deux_maisons_documents(enfant, created_at);
-- la copie de chaque parent, quand le planning partagé est supprimé : son compte, ou son appareil s'il n'a pas Nidoo
create table if not exists public.deux_maisons_copies (
  id uuid primary key,
  created_at timestamptz not null default now(),
  contenu jsonb not null,
  a_user uuid references auth.users(id) on delete set null,
  b_user uuid references auth.users(id) on delete set null,
  jeton text,
  cles text[] not null default '{}'
);
create index if not exists deux_maisons_copies_a on public.deux_maisons_copies(a_user);
create index if not exists deux_maisons_copies_b on public.deux_maisons_copies(b_user);
create index if not exists deux_maisons_copies_jeton on public.deux_maisons_copies(jeton);
alter table public.deux_maisons_documents enable row level security;
alter table public.deux_maisons_copies enable row level security;
revoke all on public.deux_maisons_documents, public.deux_maisons_copies from public, anon, authenticated;

-- les comptes des deux parents, notés avec le lien : si l'un quitte sa maison, sa copie reste à lui
alter table public.deux_parents add column if not exists a_user uuid references auth.users(id) on delete set null, add column if not exists b_user uuid references auth.users(id) on delete set null;
create or replace function private.deux_qui() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.a_user := coalesce((select user_id from public.members where id = new.a_parent), new.a_user);
  new.b_user := coalesce((select user_id from public.members where id = new.b_parent), new.b_user);
  return new;
end;
$$;
create or replace trigger deux_qui before insert or update of a_parent, b_parent on public.deux_parents for each row execute function private.deux_qui();
update public.deux_parents set a_parent = a_parent;

/** Tout l'historique d'un enfant, comme il est aujourd'hui ; les numéros sont ceux de toutes les demandes. */
create or replace function private.deux_tout(p_enfant uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  with d as (select (to_jsonb(x) - 'enfant') || jsonb_build_object('n', row_number() over (order by x.created_at, x.id)) j, x.genre, x.etat, x.repondu_at, x.created_at, x.id
    from public.deux_maisons_demandes x where x.enfant = p_enfant and not (x.etat = 'annule' and x.vu_at is null))
  select jsonb_build_object('prenom', coalesce((select display_name from public.members where id = e.a_enfant), (select display_name from public.members where id = e.b_enfant), ''), 'a', l.a_nom, 'b', l.b_nom, 'cree', e.created_at, 'rythme', e.rythme,
    'total', (select count(*) from d),
    'actuel', (select j from d where genre = 'rythme' and etat = 'oui' order by repondu_at desc limit 1), 'initial', (select j from d where genre = 'rythme' and etat = 'oui' order by repondu_at limit 1),
    'demandes', coalesce((select jsonb_agg(j order by created_at, id) from d), '[]'),
    'acces', coalesce((select jsonb_agg(jsonb_build_object('quoi', a.quoi, 'quand', a.created_at) order by a.created_at) from public.deux_maisons_acces a where a.lien = l.id), '[]'))
  from public.deux_maisons e join public.deux_parents l on l.id = e.lien where e.id = p_enfant
$$;
/** Une période, en jours de Paris : une demande y est si quelque chose s'y est passé (envoyée, lue, répondue), ou si elle attend encore. */
create or replace function private.deux_periode(p jsonb, p_du date, p_au date) returns jsonb language sql stable set search_path = '' as $$
  with b as (select coalesce(p_du::timestamp at time zone 'Europe/Paris', '-infinity'::timestamptz) deb, coalesce((p_au + 1)::timestamp at time zone 'Europe/Paris', 'infinity'::timestamptz) fin)
  select p || jsonb_build_object('du', p_du, 'au', p_au, 'quand', now(),
    'avant', (select d from jsonb_array_elements(p -> 'demandes') d, b where d ->> 'genre' = 'rythme' and d ->> 'etat' = 'oui' and (d ->> 'repondu_at')::timestamptz < b.deb order by (d ->> 'repondu_at')::timestamptz desc limit 1),
    'demandes', coalesce((select jsonb_agg(d order by (d ->> 'n')::int) from jsonb_array_elements(p -> 'demandes') d, b
      where exists (select 1 from unnest(array[d ->> 'created_at', d ->> 'vu_at', d ->> 'repondu_at']) t where t::timestamptz >= b.deb and t::timestamptz < b.fin) or (d ->> 'etat' = 'attend' and (d ->> 'created_at')::timestamptz < b.fin)), '[]'),
    'acces', coalesce((select jsonb_agg(a order by a ->> 'quand') from jsonb_array_elements(p -> 'acces') a, b where (a ->> 'quand')::timestamptz >= b.deb and (a ->> 'quand')::timestamptz < b.fin), '[]'))
$$;
/** Un document : sa référence, et ce qu'il contient, gardé tel quel. */
create or replace function private.deux_editer(p jsonb, p_par text, p_du date, p_au date, p_enfant uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_ref text; v jsonb; u text;
begin
  if p is null then raise exception 'INCONNUE'; end if;
  if p_du > p_au then raise exception 'CONTENU'; end if;
  delete from public.deux_maisons_documents where fin < now();
  if (select count(*) from public.deux_maisons_documents where enfant = p_enfant and created_at > now() - interval '1 day') >= 40 then raise exception 'TROP'; end if;
  u := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
  v_ref := upper(substr(u, 1, 8) || substr(u, 33, 8));
  v := private.deux_periode(p, p_du, p_au) || jsonb_build_object('ref', v_ref, 'par', p_par);
  insert into public.deux_maisons_documents(ref, enfant, contenu) values (v_ref, p_enfant, v);
  return v;
end;
$$;
/** Mon document, depuis l'appli : un planning en cours, ou ma copie d'un planning supprimé. Null pour les dates : depuis le début. */
create or replace function public.deux_document(p_enfant uuid, p_du date default null, p_au date default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare l public.deux_parents; k public.deux_maisons_copies; c text; v_moi uuid := (select auth.uid());
begin
  select p.* into l from public.deux_parents p join public.deux_maisons e on e.lien = p.id where e.id = p_enfant;
  if l.id is not null then
    c := private.deux_cote(l);
    if c is null then raise exception 'PAS_AUTORISE'; end if;
    return private.deux_editer(private.deux_tout(p_enfant), c, p_du, p_au, p_enfant);
  end if;
  select * into k from public.deux_maisons_copies where id = p_enfant and v_moi in (a_user, b_user);
  if k.id is null then raise exception 'PAS_AUTORISE'; end if;
  return private.deux_editer(k.contenu, case when k.a_user = v_moi then 'a' else 'b' end, p_du, p_au, p_enfant);
end;
$$;
/** La page de vérification : ce que la base a gardé du document, pour qui a sa référence. */
create or replace function public.verifier_document(p_ref text) returns jsonb language sql stable security definer set search_path = '' as $$
  select contenu from public.deux_maisons_documents where ref = upper(regexp_replace(coalesce(p_ref, ''), '[^0-9A-Fa-f]', '', 'g')) and fin > now()
$$;

-- ───── Une copie pour chacun ─────
create or replace function private.deux_garder() returns trigger language plpgsql security definer set search_path = '' as $$
declare e public.deux_maisons; l public.deux_parents;
begin
  for e in select m.* from public.deux_maisons m where case tg_table_name when 'deux_parents' then m.lien = old.id when 'members' then m.a_enfant = old.id else m.id = old.id end loop
    select * into l from public.deux_parents where id = e.lien;
    -- (le lien s'efface avec ses enfants : il a déjà fait les copies, juste avant)
    if l.id is null or not exists (select 1 from public.deux_maisons_demandes d where d.enfant = e.id and not (d.etat = 'annule' and d.vu_at is null)) then continue; end if;
    insert into public.deux_maisons_copies(id, contenu, a_user, b_user, jeton, cles)
      select e.id, private.deux_tout(e.id), (select u.id from auth.users u where u.id = l.a_user), (select u.id from auth.users u where u.id = l.b_user), l.jeton, coalesce((select array_agg(a.cle) from public.deux_maisons_appareils a where a.lien = l.id and a.etat = 'oui' and a.family is null), '{}')
      on conflict (id) do nothing;
    delete from public.deux_maisons_copies where id = e.id and a_user is null and b_user is null and cles = '{}';
  end loop;
  return old;
end;
$$;
create or replace trigger deux_garder before delete on public.deux_maisons for each row execute function private.deux_garder();
create or replace trigger deux_garder before delete on public.deux_parents for each row execute function private.deux_garder();
-- (l'enfant retiré de sa maison, ou la maison supprimée avec le compte : la copie se fait tant que son prénom est encore là)
create or replace trigger deux_garder before delete on public.members for each row when (old.user_id is null) execute function private.deux_garder();
-- plus personne à qui elle appartienne (effacée par les deux, ou comptes supprimés) : elle s'efface
create or replace function private.deux_sans_personne() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  delete from public.deux_maisons_copies where id = new.id and a_user is null and b_user is null and cles = '{}';
  return null;
end;
$$;
create or replace trigger deux_sans_personne after update of a_user, b_user on public.deux_maisons_copies for each row execute function private.deux_sans_personne();
create or replace function private.deux_copie(k public.deux_maisons_copies, p_cote text) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('id', k.id, 'fini', k.created_at, 'cote', p_cote, 'prenom', k.contenu ->> 'prenom', 'moi', k.contenu ->> p_cote, 'autre', k.contenu ->> case p_cote when 'a' then 'b' else 'a' end, 'piece', private.deux_periode(k.contenu, null, null))
$$;
create or replace function public.mes_copies_deux() returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(private.deux_copie(k, case when k.a_user = (select auth.uid()) then 'a' else 'b' end) order by k.created_at desc), '[]') from public.deux_maisons_copies k where (select auth.uid()) in (k.a_user, k.b_user)
$$;
create or replace function private.deux_copies_page(p_jeton text, p_cle text) returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(private.deux_copie(k, 'b') order by k.created_at desc), '[]') from public.deux_maisons_copies k where k.jeton = p_jeton and p_cle = any(k.cles)
$$;
/** Ma copie à moi : l'autre parent garde la sienne. */
create or replace function public.effacer_copie_deux(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
declare v_moi uuid := (select auth.uid());
begin
  if v_moi is null then raise exception 'PAS_AUTORISE'; end if;
  update public.deux_maisons_copies set a_user = nullif(a_user, v_moi), b_user = nullif(b_user, v_moi) where id = p_id and v_moi in (a_user, b_user);
  if not found then raise exception 'PAS_AUTORISE'; end if;
end;
$$;

-- ───── Les mêmes fonctions, avec le motif et le document ─────
create or replace function private.deux_etat(l public.deux_parents, e public.deux_maisons, p_cote text, p_decide boolean) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', e.id, 'lien', l.id, 'cote', p_cote, 'decide', p_decide, 'cree', e.created_at,
    'piece', true, 'partage', case when case p_cote when 'a' then l.a_partage else l.b_partage end then 'maison' else 'prive' end,
    'enfant', case p_cote when 'a' then e.a_enfant else e.b_enfant end,
    'moi', case p_cote when 'a' then l.a_nom else l.b_nom end,
    'autre', case p_cote when 'a' then l.b_nom else l.a_nom end,
    'fiche', private.deux_fiche_de(e.a_enfant),
    'rythme', e.rythme, 'vacances', e.vacances,
    'echanges', coalesce((select jsonb_agg(d.contenu order by d.repondu_at) from public.deux_maisons_demandes d where d.enfant = e.id and d.genre = 'echange' and d.etat = 'oui'), '[]'),
    'relie', l.b_family is not null or exists (select 1 from public.deux_maisons_appareils x where x.lien = l.id and x.etat = 'oui'),
    'demandes', case when p_decide then coalesce((select jsonb_agg(to_jsonb(d) - 'enfant' order by d.created_at desc) from (select * from public.deux_maisons_demandes where enfant = e.id and not (etat = 'annule' and vu_at is null) order by created_at desc limit 60) d), '[]') else '[]' end,
    'agenda', case when p_decide then case p_cote when 'a' then e.agenda_a else e.agenda_b end end)
    || case when p_decide and p_cote = 'a' then jsonb_build_object('jeton', l.jeton, 'jeton_fin', l.jeton_fin, 'maison', e.b_enfant is not null,
      'appareils', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'etat', x.etat, 'cree', x.created_at, 'vu', x.vu_at, 'nidoo', x.family is not null,
        'code', case when x.etat = 'attend' then (select 100 + sum(ascii(substr(x.cle || l.jeton, i, 1))::bigint * i * i) % 900 from generate_series(1, char_length(x.cle || l.jeton)) i)::text end) order by x.created_at desc) from public.deux_maisons_appareils x where x.lien = l.id), '[]')) else '{}' end
$$;

create or replace function public.deux_agir(p_enfant uuid, p_action text, p_x jsonb default '{}') returns void language plpgsql security definer set search_path = '' as $$
declare l public.deux_parents; e public.deux_maisons; f public.deux_maisons; c text; x public.deux_maisons_appareils; v_b uuid;
begin
  select * into e from public.deux_maisons where id = p_enfant;
  select * into l from public.deux_parents where id = e.lien for update;
  c := private.deux_cote(l);
  if l.id is null or c is null then raise exception 'PAS_AUTORISE'; end if;
  if p_action = 'proposer' then perform private.deux_proposer(p_enfant, c, p_x ->> 'genre', p_x -> 'contenu');
  elsif p_action = 'repondre' then perform private.deux_motiver(p_enfant, c, (p_x ->> 'demande')::uuid, p_x ->> 'motif'); perform private.deux_repondre(p_enfant, c, (p_x ->> 'demande')::uuid, (p_x ->> 'oui')::boolean);
  elsif p_action = 'vu' then perform private.deux_vu(p_enfant, c);
  elsif p_action = 'montrer' then
    -- à toute ma maison, ou à moi uniquement ; la maison de l'autre parent n'est pas concernée
    if jsonb_typeof(p_x -> 'oui') is distinct from 'boolean' then raise exception 'CONTENU'; end if;
    update public.deux_parents set a_partage = case c when 'a' then (p_x ->> 'oui')::boolean else a_partage end, b_partage = case c when 'b' then (p_x ->> 'oui')::boolean else b_partage end where id = l.id;
  elsif p_action = 'vacances' then
    if jsonb_typeof(p_x -> 'vacances') <> 'array' or jsonb_array_length(p_x -> 'vacances') > 40 or pg_column_size(p_x) > 8000
      or exists (select 1 from jsonb_array_elements(p_x -> 'vacances') v where not (private.deux_jour(v ->> 'debut') and private.deux_jour(v ->> 'fin') and v ->> 'fin' > v ->> 'debut' and char_length(coalesce(v ->> 'nom', '')) <= 80)) then raise exception 'CONTENU'; end if;
    update public.deux_maisons set vacances = p_x -> 'vacances' where id = p_enfant;
  elsif p_action = 'couper' then
    -- chacun garde son enfant dans sa maison, et sa copie de l'historique (deux_garder) ; le lien s'efface avec le dernier enfant
    delete from public.deux_maisons where id = p_enfant;
    delete from public.deux_parents where id = l.id and not exists (select 1 from public.deux_maisons where lien = l.id);
  elsif c <> 'a' then raise exception 'PAS_AUTORISE';
  elsif p_action in ('changer', 'fermer') then
    -- l'ancien lien et les anciens agendas ne marchent plus, tout de suite ; l'historique s'en souvient, si quelqu'un avait accès
    insert into public.deux_maisons_acces(lien, quoi) select l.id, case p_action when 'fermer' then 'retire' else 'lien' end where exists (select 1 from public.deux_maisons_appareils a where a.lien = l.id and a.etat = 'oui');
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
        update public.deux_parents set b_family = x.family, b_parent = x.parent, b_partage = false where id = l.id;
        perform private.deux_prevenir(p_enfant, 'b', 'relie');
      end if;
      if x.etat <> 'oui' then insert into public.deux_maisons_acces(lien, quoi) values (l.id, 'autorise'); end if;
      update public.deux_maisons_appareils set etat = 'oui' where id = x.id;
      -- quelqu'un est là : le lien ne s'éteint plus tout seul
      update public.deux_parents set jeton_fin = null where id = l.id;
    end if;
  else raise exception 'ACTION';
  end if;
end;
$$;

create or replace function public.page_enfant(p_jeton text, p_cle text, p_action text default 'voir', p_x jsonb default '{}') returns jsonb language plpgsql security definer set search_path = '' as $$
declare l public.deux_parents; x public.deux_maisons_appareils; v_enfant uuid; v_copies jsonb; v_piece jsonb;
begin
  if p_jeton is null or char_length(p_jeton) <> 64 or p_cle is null or char_length(p_cle) not between 20 and 80 or p_cle like 'nidoo-%' then return jsonb_build_object('etat', 'ferme'); end if;
  select * into l from public.deux_parents where jeton = p_jeton and (jeton_fin is null or jeton_fin > now());
  -- les plannings supprimés dont cet appareil avait l'accès : il garde sa copie de l'historique
  v_copies := private.deux_copies_page(p_jeton, p_cle);
  if p_action = 'document' and exists (select 1 from jsonb_array_elements(v_copies) k where k ->> 'id' = p_x ->> 'enfant') then
    v_piece := private.deux_editer((select k.contenu from public.deux_maisons_copies k where k.id = (p_x ->> 'enfant')::uuid), 'b', (p_x ->> 'du')::date, (p_x ->> 'au')::date, (p_x ->> 'enfant')::uuid);
  end if;
  if l.id is null then return case when v_copies = '[]' then jsonb_build_object('etat', 'ferme') else jsonb_build_object('etat', 'fini', 'copies', v_copies, 'document', v_piece) end; end if;
  select * into x from public.deux_maisons_appareils where lien = l.id and cle = p_cle for update;
  if x.id is null then
    if p_action <> 'moi' then return jsonb_build_object('etat', 'nouveau', 'enfants', private.deux_enfants(l.id), 'autre', l.a_nom, 'moi', l.b_nom); end if;
    if (select count(*) from public.deux_maisons_appareils where lien = l.id) >= 12 then raise exception 'TROP'; end if;
    insert into public.deux_maisons_appareils(lien, cle) values (l.id, p_cle) returning * into x;
    perform private.deux_prevenir(private.deux_premier(l.id), 'a', 'ouvert');
  end if;
  update public.deux_maisons_appareils set vu_at = now() where id = x.id;
  if x.etat <> 'oui' then return jsonb_build_object('etat', x.etat, 'enfants', private.deux_enfants(l.id), 'autre', l.a_nom, 'moi', l.b_nom); end if;
  if p_action in ('proposer', 'repondre', 'vu', 'historique') or (p_action = 'document' and v_piece is null) then
    select id into v_enfant from public.deux_maisons where id = (p_x ->> 'enfant')::uuid and lien = l.id;
    if v_enfant is null then raise exception 'INCONNUE'; end if;
    if p_action = 'proposer' then perform private.deux_proposer(v_enfant, 'b', p_x ->> 'genre', p_x -> 'contenu');
    elsif p_action = 'vu' then perform private.deux_vu(v_enfant, 'b');
    elsif p_action = 'document' then v_piece := private.deux_editer(private.deux_tout(v_enfant), 'b', (p_x ->> 'du')::date, (p_x ->> 'au')::date, v_enfant);
    elsif p_action = 'repondre' then perform private.deux_motiver(v_enfant, 'b', (p_x ->> 'demande')::uuid, p_x ->> 'motif'); perform private.deux_repondre(v_enfant, 'b', (p_x ->> 'demande')::uuid, (p_x ->> 'oui')::boolean);
    end if;
  end if;
  return jsonb_build_object('etat', 'oui', 'autre', l.a_nom, 'moi', l.b_nom, 'enfants', coalesce((select jsonb_agg(private.deux_etat(l, e, 'b', true) order by e.created_at) from public.deux_maisons e where e.lien = l.id), '[]'))
    || case when p_action = 'historique' then jsonb_build_object('historique', private.deux_histoire(v_enfant)) else '{}' end
    || case when v_copies <> '[]' then jsonb_build_object('copies', v_copies) else '{}' end || case when v_piece is not null then jsonb_build_object('document', v_piece) else '{}' end;
end;
$$;

revoke all on function public.deux_document(uuid, date, date), public.verifier_document(text), public.mes_copies_deux(), public.effacer_copie_deux(uuid) from public, anon, authenticated;
grant execute on function public.deux_document(uuid, date, date), public.mes_copies_deux(), public.effacer_copie_deux(uuid) to authenticated;
grant execute on function public.verifier_document(text) to anon, authenticated;
revoke all on function private.deux_verrou(), private.deux_verrou_acces(), private.deux_motiver(uuid, text, uuid, text), private.deux_qui(), private.deux_tout(uuid), private.deux_periode(jsonb, date, date), private.deux_editer(jsonb, text, date, date, uuid), private.deux_garder(), private.deux_sans_personne(), private.deux_copie(public.deux_maisons_copies, text), private.deux_copies_page(text, text) from public, anon, authenticated;
