-- « Deux maisons » : l'historique à télécharger, et le planning privé (Elisa, 24 déc. au soir).
--   • privé par défaut : dans une maison, le parent uniquement reçoit le planning ; les autres, seulement s'il l'a montré
--     (`a_partage`, `b_partage` : chacun décide pour la sienne) ;
--   • une demande retirée avant que l'autre parent l'ait vue n'y figure pas ; vue, elle y reste (`vu_at`) ;
--   • tout l'historique d'un enfant, depuis le début, pour les deux parents (l'écran n'en lit que les 60 dernières demandes) ;
--   • l'accès donné, retiré ou renouvelé y est aussi ;
--   • les notifications : « propose un changement », et le code à demander.
-- Rien n'est effacé, aucune demande n'est modifiée ; les fonctions gardent les mêmes droits.
alter table public.deux_maisons_demandes add column if not exists vu_at timestamptz;
alter table public.deux_parents add column if not exists a_partage boolean not null default false, add column if not exists b_partage boolean not null default false;
create table if not exists public.deux_maisons_acces (
  id uuid primary key default gen_random_uuid(),
  lien uuid not null references public.deux_parents(id) on delete cascade,
  quoi text not null check (quoi in ('autorise', 'retire', 'lien')),
  created_at timestamptz not null default now()
);
create index if not exists deux_maisons_acces_lien on public.deux_maisons_acces(lien, created_at);
alter table public.deux_maisons_acces enable row level security;
revoke all on public.deux_maisons_acces from public, anon, authenticated;

/** L'autre parent a la demande sous les yeux. */
create or replace function private.deux_vu(p_enfant uuid, p_cote text) returns void language sql security definer set search_path = '' as $$
  update public.deux_maisons_demandes set vu_at = now() where enfant = p_enfant and etat = 'attend' and par <> p_cote and vu_at is null
$$;
create or replace function private.deux_histoire(p_enfant uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'demandes', coalesce((select jsonb_agg(to_jsonb(d) - 'enfant' order by d.created_at desc) from public.deux_maisons_demandes d where d.enfant = p_enfant and not (d.etat = 'annule' and d.vu_at is null)), '[]'),
    'acces', coalesce((select jsonb_agg(jsonb_build_object('quoi', a.quoi, 'quand', a.created_at) order by a.created_at) from public.deux_maisons_acces a join public.deux_maisons e on e.lien = a.lien where e.id = p_enfant), '[]'))
$$;
create or replace function public.deux_historique(p_enfant uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare l public.deux_parents;
begin
  select p.* into l from public.deux_parents p join public.deux_maisons e on e.lien = p.id where e.id = p_enfant;
  if l.id is null or private.deux_cote(l) is null then raise exception 'PAS_AUTORISE'; end if;
  return private.deux_histoire(p_enfant);
end;
$$;

create or replace function private.deux_etat(l public.deux_parents, e public.deux_maisons, p_cote text, p_decide boolean) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', e.id, 'lien', l.id, 'cote', p_cote, 'decide', p_decide, 'cree', e.created_at,
    'partage', case when case p_cote when 'a' then l.a_partage else l.b_partage end then 'maison' else 'prive' end,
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

/** Les enfants reliés de ma maison. Je suis leur parent, ou il a montré le planning : tout ; sinon, seulement de quoi ne pas
 *  proposer de le relier une deuxième fois (ni dates, ni prénom de l'autre parent). */
create or replace function public.mes_deux_maisons(p_family uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_member(p_family) then raise exception 'PAS_MEMBRE'; end if;
  return coalesce((select jsonb_agg(case when c.moi or c.montre then private.deux_etat(l, e, c.cote, c.moi)
      else jsonb_build_object('enfant', case c.cote when 'a' then e.a_enfant else e.b_enfant end, 'decide', false, 'partage', 'prive') end order by e.created_at)
    from public.deux_parents l join public.deux_maisons e on e.lien = l.id
    cross join lateral (select case when l.a_family = p_family then 'a' else 'b' end as cote, case when l.a_family = p_family then l.a_partage else l.b_partage end as montre,
      coalesce(private.deux_cote(l) = case when l.a_family = p_family then 'a' else 'b' end, false) as moi) c
    where l.a_family = p_family or (l.b_family = p_family and e.b_enfant is not null)), '[]');
end;
$$;

create or replace function private.deux_proposer(p_enfant uuid, p_cote text, p_genre text, p_contenu jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.deux_contenu(p_genre, p_contenu) then raise exception 'CONTENU'; end if;
  if p_genre = 'echange' and (select rythme from public.deux_maisons where id = p_enfant) is null then raise exception 'SANS_RYTHME'; end if;
  if (select count(*) from public.deux_maisons_demandes where enfant = p_enfant and created_at > now() - interval '1 day') >= 30 then raise exception 'TROP'; end if;
  -- « Proposer autre chose » : la demande de l'autre est refusée ; la mienne, encore en attente, est remplacée
  update public.deux_maisons_demandes set etat = case when par = p_cote then 'annule' else 'non' end, repondu_at = now(), vu_at = case when par = p_cote then vu_at else coalesce(vu_at, now()) end where enfant = p_enfant and genre = p_genre and etat = 'attend';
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
  update public.deux_maisons_demandes set etat = case when p_oui then 'oui' else 'non' end, repondu_at = now(), vu_at = coalesce(vu_at, now()) where id = v.id;
  if p_oui and v.genre = 'rythme' then update public.deux_maisons set rythme = v.contenu where id = p_enfant; end if;
  perform private.deux_prevenir(p_enfant, v.par, case when p_oui then 'oui' else 'non' end);
end;
$$;

create or replace function public.deux_agir(p_enfant uuid, p_action text, p_x jsonb default '{}') returns void language plpgsql security definer set search_path = '' as $$
declare l public.deux_parents; e public.deux_maisons; f public.deux_maisons; c text; x public.deux_maisons_appareils; v_b uuid;
begin
  select * into e from public.deux_maisons where id = p_enfant;
  select * into l from public.deux_parents where id = e.lien for update;
  c := private.deux_cote(l);
  if l.id is null or c is null then raise exception 'PAS_AUTORISE'; end if;
  if p_action = 'proposer' then perform private.deux_proposer(p_enfant, c, p_x ->> 'genre', p_x -> 'contenu');
  elsif p_action = 'repondre' then perform private.deux_repondre(p_enfant, c, (p_x ->> 'demande')::uuid, (p_x ->> 'oui')::boolean);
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
    -- chacun garde son enfant dans sa maison ; son calendrier, son agenda et ses demandes s'effacent ; le lien aussi, au dernier enfant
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
    'titre', case v.quoi when 'ouvert' then 'Ton invitation a été ouverte' when 'rythme' then v_autre || ' te propose un planning de garde' when 'echange' then v_autre || ' propose un changement'
      when 'oui' then v_autre || ' a accepté' when 'non' then v_autre || ' a décliné ta demande' else v_prenom || ' a ses deux maisons' end,
    'corps', case v.quoi when 'ouvert' then 'Est-ce bien ' || v_autre || ' ? Demande-lui son code, puis écris-le dans Nidoo.' when 'oui' then 'Le planning est à jour pour vous deux.' when 'non' then 'Le planning ne change pas.' when 'relie' then v_autre || ' et toi partagez maintenant le même planning.' else v_prenom || ' : appuie pour voir et répondre.' end,
    'fil', 'maisons-' || l.id,
    'ouvrir', jsonb_build_object('ecran', 'deux', 'maison', (case v.vers when 'a' then l.a_family else l.b_family end)::text, 'enfant', (case v.vers when 'a' then e.a_enfant else e.b_enfant end)::text),
    'appareils', (select coalesce(jsonb_agg(jsonb_build_object('jeton', a.jeton, 'bac_a_sable', a.bac_a_sable)), '[]'::jsonb) from public.appareils a join public.members m on m.user_id = a.user_id where m.id = v_moi)));
end;
$$;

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
  if p_action in ('proposer', 'repondre', 'vu', 'historique') then
    select id into v_enfant from public.deux_maisons where id = (p_x ->> 'enfant')::uuid and lien = l.id;
    if v_enfant is null then raise exception 'INCONNUE'; end if;
    if p_action = 'proposer' then perform private.deux_proposer(v_enfant, 'b', p_x ->> 'genre', p_x -> 'contenu');
    elsif p_action = 'vu' then perform private.deux_vu(v_enfant, 'b');
    elsif p_action = 'repondre' then perform private.deux_repondre(v_enfant, 'b', (p_x ->> 'demande')::uuid, (p_x ->> 'oui')::boolean);
    end if;
  end if;
  return jsonb_build_object('etat', 'oui', 'autre', l.a_nom, 'moi', l.b_nom, 'enfants', coalesce((select jsonb_agg(private.deux_etat(l, e, 'b', true) order by e.created_at) from public.deux_maisons e where e.lien = l.id), '[]'))
    || case when p_action = 'historique' then jsonb_build_object('historique', private.deux_histoire(v_enfant)) else '{}' end;
end;
$$;

revoke all on function public.deux_historique(uuid) from public, anon, authenticated;
grant execute on function public.deux_historique(uuid) to authenticated;
revoke all on function private.deux_vu(uuid, text), private.deux_histoire(uuid) from public, anon, authenticated;
