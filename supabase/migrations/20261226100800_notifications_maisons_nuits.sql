-- Les notifications des deux maisons et des nuits du bébé, situation par situation (Elisa, 25 déc. : « il faut d'autres
-- notifications pour les autres situations : gardes, demandes, gardes alternées, changement de garde, bébé, nuits »).
-- Ses mots : rien de transactionnel pour un enfant (jamais « échange », « contre ») ; pour les nuits, jamais « garde » : on veille,
-- on prend le relais. Le planning ne se dit qu'au parent concerné, les nuits qu'aux deux parents : personne d'autre dans la maison.
-- Rejouable.

-- ───── Ce que chacun veut recevoir ─────
alter table public.reglages_notifications add column if not exists maisons boolean not null default true;
alter table public.reglages_notifications add column if not exists nuits boolean not null default true;
-- la sonnerie en pleine nuit, au moment du relais : seulement si on la demande
alter table public.reglages_notifications add column if not exists relais boolean not null default false;

-- ───── Les mots ─────
create or replace function private.dit_jour(d date) returns text language sql immutable set search_path = '' as $$
  select case when extract(day from d) = 1 then '1er' else extract(day from d)::int::text end || ' '
    || (array['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'])[extract(month from d)::int] $$;
create or replace function private.dit_heure(m int) returns text language sql immutable set search_path = '' as $$
  select case when m % 1440 = 0 then 'minuit' else (m / 60)::text || E'\u00a0h' || case when m % 60 = 0 then '' else E'\u00a0' || lpad((m % 60)::text, 2, '0') end end $$;
create or replace function private.dit_de(nom text) returns text language sql immutable set search_path = '' as $$
  select case when nom ~* '^[aeiouyhàâéèêëîïôöûü]' then 'd’' else 'de ' end || nom $$;
-- « le 6 février chez toi et le 13 chez Papa » (la même phrase que dans l'appli : direChangement, src/lib/deuxMots.ts)
create or replace function private.deux_dit(c jsonb, p_moi text, p_autre text) returns text language plpgsql immutable set search_path = '' as $$
declare un date := (c ->> 'prend')::date; de date := (c ->> 'rend')::date; cu text := c ->> 'pour'; cd text := case c ->> 'pour' when 'a' then 'b' else 'a' end; x date; y text;
begin
  if de < un then x := un; un := de; de := x; y := cu; cu := cd; cd := y; end if;
  return 'le ' || private.dit_jour(un) || case when cu = p_moi then ' chez toi' else ' chez ' || p_autre end
    || case when de is null then '' else ' et le ' || case when date_trunc('month', un) = date_trunc('month', de) then split_part(private.dit_jour(de), ' ', 1) else private.dit_jour(de) end
      || case when cd = p_moi then ' chez toi' else ' chez ' || p_autre end end;
end; $$;

-- ───── Un enfant, deux maisons ─────
alter table private.deux_avis drop constraint if exists deux_avis_quoi_check;
alter table private.deux_avis add constraint deux_avis_quoi_check check (quoi in ('ouvert','relie','rythme','nouveau','autre','echange','oui','non','retire','attente','fini'));
alter table private.deux_avis alter column enfant drop not null;
alter table private.deux_avis alter column vers drop not null;
alter table private.deux_avis add column if not exists demande uuid references public.deux_maisons_demandes on delete cascade;
-- « fini » : l'enfant relié n'existe plus, on garde de quoi le dire
alter table private.deux_avis add column if not exists dit jsonb;

drop function if exists private.deux_prevenir(uuid, text, text);
create or replace function private.deux_prevenir(p_enfant uuid, p_vers text, p_quoi text, p_demande uuid default null) returns void
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if not exists (select 1 from public.deux_maisons e join public.deux_parents l on l.id = e.lien join public.members m on m.id = case p_vers when 'a' then l.a_parent else l.b_parent end join public.appareils a on a.user_id = m.user_id where e.id = p_enfant) then return; end if;
  delete from private.deux_avis where created_at < now() - interval '2 days';
  -- la même chose pour deux frères et sœurs, d'un seul geste : une seule notification
  if exists (select 1 from private.deux_avis v join public.deux_maisons a on a.id = v.enfant join public.deux_maisons b on b.id = p_enfant where a.lien = b.lien and a.id <> b.id and v.vers = p_vers and v.quoi = p_quoi and v.created_at > now() - interval '20 seconds') then return; end if;
  insert into private.deux_avis(enfant, vers, quoi, demande) values (p_enfant, p_vers, p_quoi, p_demande) returning id into v_id;
  perform net.http_post(url := 'https://udhxnxuhyziuiwqotgle.supabase.co/functions/v1/notifier', body := jsonb_build_object('sorte', 'maisons', 'id', v_id));
exception when others then null;
end; $$;
revoke all on function private.deux_prevenir(uuid, text, text, uuid) from public, anon, authenticated;

create or replace function private.deux_proposer(p_enfant uuid, p_cote text, p_genre text, p_contenu jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare v_motif text; v_contenu jsonb; v_id uuid; v_reponse boolean; v_quoi text;
begin
  if jsonb_typeof(p_contenu) is distinct from 'object' then raise exception 'CONTENU'; end if;
  v_motif := nullif(btrim(p_contenu ->> 'motif'), ''); v_contenu := p_contenu - 'motif';
  if char_length(v_motif) > 280 or not private.deux_contenu(p_genre, v_contenu) then raise exception 'CONTENU'; end if;
  if p_genre = 'echange' and (select rythme from public.deux_maisons where id = p_enfant) is null then raise exception 'SANS_RYTHME'; end if;
  if (select count(*) from public.deux_maisons_demandes where enfant = p_enfant and created_at > now() - interval '1 day') >= 30 then raise exception 'TROP'; end if;
  -- la mienne répond-elle à la sienne ? (la notification le dit : « une autre date »)
  v_reponse := exists (select 1 from public.deux_maisons_demandes where enfant = p_enfant and genre = p_genre and etat = 'attend' and par <> p_cote);
  v_quoi := case when v_reponse then 'autre' when p_genre = 'rythme' and (select rythme from public.deux_maisons where id = p_enfant) is not null then 'nouveau' else p_genre end;
  -- « Proposer autre chose » : la demande de l'autre est refusée ; la mienne, encore en attente, est remplacée
  update public.deux_maisons_demandes set etat = case when par = p_cote then 'annule' else 'non' end, repondu_at = now(), vu_at = case when par = p_cote then vu_at else coalesce(vu_at, now()) end where enfant = p_enfant and genre = p_genre and etat = 'attend';
  insert into public.deux_maisons_demandes(enfant, par, genre, contenu, motif) values (p_enfant, p_cote, p_genre, v_contenu, v_motif) returning id into v_id;
  perform private.deux_prevenir(p_enfant, case p_cote when 'a' then 'b' else 'a' end, v_quoi, v_id);
end; $$;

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
    -- l'autre l'a eue sous les yeux, ou sa notification est sur son iPhone : on lui dit qu'il n'y a plus rien à répondre
    if v.vu_at is not null or v.created_at < now() - interval '1 minute' then perform private.deux_prevenir(p_enfant, case p_cote when 'a' then 'b' else 'a' end, 'retire', v.id); end if;
    return;
  end if;
  update public.deux_maisons_demandes set etat = case when p_oui then 'oui' else 'non' end, repondu_at = now(), vu_at = coalesce(vu_at, now()) where id = v.id;
  if p_oui and v.genre = 'rythme' then update public.deux_maisons set rythme = v.contenu where id = p_enfant; end if;
  perform private.deux_prevenir(p_enfant, v.par, case when p_oui then 'oui' else 'non' end, v.id);
end; $$;
revoke all on function private.deux_proposer(uuid, text, text, jsonb), private.deux_repondre(uuid, text, uuid, boolean) from public, anon, authenticated;

-- l'un des deux parents supprime le planning partagé : l'autre l'apprend par Nidoo, pas en cherchant son planning
create or replace function private.deux_fin() returns trigger language plpgsql security definer set search_path = '' as $$
declare l public.deux_parents; c text; v_moi uuid; v_id uuid;
begin
  begin
    select * into l from public.deux_parents where id = old.lien;
    if l.id is not null then c := private.deux_cote(l); end if;
    v_moi := case c when 'a' then l.b_parent when 'b' then l.a_parent end;
    if v_moi is not null and exists (select 1 from public.members m join public.appareils a on a.user_id = m.user_id where m.id = v_moi)
      and not exists (select 1 from private.deux_avis where quoi = 'fini' and dit ->> 'membre' = v_moi::text and created_at > now() - interval '20 seconds') then
      insert into private.deux_avis(quoi, dit) values ('fini', jsonb_build_object('membre', v_moi, 'autre', case c when 'a' then l.a_nom else l.b_nom end,
        'maison', case c when 'a' then l.b_family else l.a_family end, 'enfant', case c when 'a' then old.b_enfant else old.a_enfant end, 'lien', l.id)) returning id into v_id;
      perform net.http_post(url := 'https://udhxnxuhyziuiwqotgle.supabase.co/functions/v1/notifier', body := jsonb_build_object('sorte', 'maisons', 'id', v_id));
    end if;
  exception when others then null;
  end;
  return old;
end; $$;
revoke all on function private.deux_fin() from public, anon, authenticated;
drop trigger if exists deux_fin on public.deux_maisons;
create trigger deux_fin before delete on public.deux_maisons for each row execute function private.deux_fin();

create or replace function public.notification_maisons_a_envoyer(p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v private.deux_avis; l public.deux_parents; e public.deux_maisons; d public.deux_maisons_demandes; p text; o text; v_moi uuid; v_user uuid; v_maison uuid; v_enfant uuid; t text; c text; v_ou text;
begin
  select * into v from private.deux_avis where id = p_id and created_at > now() - interval '10 minutes';
  if v.id is null then return '[]'; end if;
  if v.quoi = 'fini' then
    v_moi := (v.dit ->> 'membre')::uuid; o := v.dit ->> 'autre'; v_maison := (v.dit ->> 'maison')::uuid; v_enfant := (v.dit ->> 'enfant')::uuid; l.id := (v.dit ->> 'lien')::uuid;
  else
    select * into e from public.deux_maisons where id = v.enfant;
    select * into l from public.deux_parents where id = e.lien;
    if l.id is null then return '[]'; end if;
    o := case v.vers when 'a' then l.b_nom else l.a_nom end;
    v_moi := case v.vers when 'a' then l.a_parent else l.b_parent end;
    v_maison := case v.vers when 'a' then l.a_family else l.b_family end;
    v_enfant := case v.vers when 'a' then e.a_enfant else e.b_enfant end;
  end if;
  select user_id into v_user from public.members where id = v_moi;
  if v_user is null or exists (select 1 from public.reglages_notifications r where r.user_id = v_user and not r.maisons) then return '[]'; end if;
  select display_name into p from public.members where id = coalesce(v_enfant, e.a_enfant);
  p := coalesce(p, 'Ton enfant');
  if v.demande is not null then
    select * into d from public.deux_maisons_demandes where id = v.demande;
    -- déjà répondue ou retirée entre-temps : il n'y a plus rien à demander
    if v.quoi in ('rythme','nouveau','autre','echange','attente') and d.etat <> 'attend' then return '[]'; end if;
    if d.genre = 'echange' then v_ou := private.deux_dit(d.contenu, v.vers, o); end if;
  end if;
  insert into private.notifications_envoyees (cle) values ('maisons:' || p_id) on conflict do nothing;
  if not found then return '[]'; end if;
  t := case v.quoi
    when 'ouvert' then 'Ton invitation a été ouverte'
    when 'relie' then p || ' a ses deux maisons'
    when 'rythme' then o || ' te propose un planning de garde'
    when 'nouveau' then o || ' te propose un nouveau planning de garde'
    when 'echange' then o || ' propose ' || case when d.contenu ->> 'rend' is null then 'un changement' else 'deux changements' end
    when 'autre' then o || ' propose ' || case when d.genre = 'rythme' then 'un autre planning' when d.contenu ->> 'rend' is null then 'une autre date' else 'd’autres dates' end
    when 'attente' then o || ' attend ta réponse'
    when 'oui' then o || ' a accepté'
    when 'non' then o || ' a décliné ta demande'
    when 'retire' then o || ' a retiré sa demande'
    when 'fini' then o || ' a arrêté le planning partagé' end;
  c := case v.quoi
    when 'ouvert' then 'Est-ce bien ' || o || ' ? Demande-lui son code, puis écris-le dans Nidoo.'
    when 'relie' then o || ' et toi partagez maintenant le même planning.'
    when 'rythme' then 'Pour ' || p || '. Prends le temps de le regarder : rien ne commence sans ta réponse.'
    when 'fini' then p || ' reste dans ta maison Nidoo.' || case when exists (select 1 from public.deux_maisons_copies k where v_user in (k.a_user, k.b_user) and k.created_at > now() - interval '10 minutes') then ' L’historique de vos demandes aussi.' else '' end
    when 'oui' then case when d.genre = 'rythme' then 'Le planning ' || private.dit_de(p) || ' est en place pour vous deux.' else p || ' dormira ' || v_ou || '. C’est noté pour vous deux.' end
    when 'non' then 'Le planning ' || private.dit_de(p) || ' ne change pas.' || case when d.motif_reponse is not null then ' ' || o || ' t’a laissé un mot.' else '' end
    when 'retire' then 'Le planning ' || private.dit_de(p) || ' ne change pas.'
    else case when v_ou is not null then p || ' dormirait ' || v_ou || '. Rien ne change sans ta réponse.' else 'Pour ' || p || '. Rien ne change sans ta réponse.' end end;
  return jsonb_build_array(jsonb_build_object(
    'titre', t, 'corps', c,
    'fil', 'maisons-' || l.id,
    -- une demande, puis « retirée » : la seconde prend la place de la première sur l'iPhone
    'remplace', case when v.quoi in ('rythme','nouveau','autre','echange','attente','retire') then 'maisons-' || l.id || '-' || coalesce(d.genre, '') end,
    'ouvrir', jsonb_build_object('ecran', 'deux', 'maison', v_maison::text, 'enfant', v_enfant::text),
    'appareils', (select coalesce(jsonb_agg(jsonb_build_object('jeton', a.jeton, 'bac_a_sable', a.bac_a_sable)), '[]'::jsonb) from public.appareils a where a.user_id = v_user)));
end; $$;
revoke all on function public.notification_maisons_a_envoyer(uuid) from public, anon, authenticated;
grant execute on function public.notification_maisons_a_envoyer(uuid) to service_role;

-- ───── Les nuits du bébé ─────
create table if not exists private.nuits_avis (
  id uuid primary key default gen_random_uuid(),
  bebe uuid not null references public.nuits (bebe_id) on delete cascade,
  a uuid not null references public.members on delete cascade,
  par uuid references public.members on delete cascade,
  quoi text not null check (quoi in ('partage','tour','heures','soir','relais')),
  avant jsonb,
  created_at timestamptz not null default now()
);
create index if not exists nuits_avis_bebe on private.nuits_avis (bebe);
create index if not exists nuits_avis_a on private.nuits_avis (a);
create index if not exists nuits_avis_par on private.nuits_avis (par);
alter table private.nuits_avis enable row level security;
revoke all on private.nuits_avis from public, anon, authenticated;

-- La nuit dont on parle : le même calcul que l'appli (src/lib/nuits.ts : reglageDuMoment, nuitConcernee, quiCommence), à l'heure de
-- là où dort le bébé. `veille` : qui veille en ce moment ; null le jour.
create or replace function private.nuit_de(n public.nuits, p_quand timestamptz default now())
returns table (soir date, en_cours boolean, debut int, releve int, fin int, premier uuid, second uuid, veille uuid, minute int)
language plpgsql stable security definer set search_path = '' as $$
declare z text := 'Europe/Paris'; loc timestamp; k int; c record; j date; d int; r int; f int; cle date; cours boolean; m int; un uuid; de uuid;
begin
  begin loc := p_quand at time zone coalesce(n.fuseau, z); z := coalesce(n.fuseau, z); exception when others then loc := p_quand at time zone z; end;
  m := extract(hour from loc)::int * 60 + extract(minute from loc)::int;
  -- une nuit commencée garde ses heures : un changement fait à 3 h du matin vaut à partir du soir suivant
  for k in 0..2 loop
    d := n.debut; r := n.releve; f := n.fin; j := loc::date - k;
    if k < 2 then
      for c in select x.at, (x.avant ->> 'debut')::int ad, (x.avant ->> 'releve')::int ar, (x.avant ->> 'fin')::int af from public.nuit_changements x where x.bebe_id = n.bebe_id order by x.at desc loop
        exit when (c.at at time zone z) <= j + make_interval(mins => c.ad);
        d := c.ad; r := c.ar; f := c.af;
      end loop;
    end if;
    cours := (m - d + 1440) % 1440 < case when (f - d + 1440) % 1440 = 0 then 1440 else (f - d + 1440) % 1440 end;
    cle := case when cours and m < d then loc::date - 1 else loc::date end;
    exit when k = 2 or (cours and cle = j);
  end loop;
  un := case when abs(cle - n.ref) % 2 = 0 then n.premier else case when n.parents[1] = n.premier then n.parents[2] else n.parents[1] end end;
  de := case when n.parents[1] = un then n.parents[2] else n.parents[1] end;
  return query select cle, cours, d, r, f, un, de, case when not cours then null when (m - d + 1440) % 1440 < (r - d + 1440) % 1440 then un else de end, m;
end; $$;
revoke all on function private.nuit_de(public.nuits, timestamptz) from public, anon, authenticated;

create or replace function private.nuits_dire(p_bebe uuid, p_a uuid, p_par uuid, p_quoi text, p_avant jsonb default null) returns void
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if not exists (select 1 from public.members m join public.appareils ap on ap.user_id = m.user_id where m.id = p_a) then return; end if;
  delete from private.nuits_avis where created_at < now() - interval '2 days';
  insert into private.nuits_avis (bebe, a, par, quoi, avant) values (p_bebe, p_a, p_par, p_quoi, p_avant) returning id into v_id;
  perform net.http_post(url := 'https://udhxnxuhyziuiwqotgle.supabase.co/functions/v1/notifier', body := jsonb_build_object('sorte', 'nuits', 'id', v_id));
exception when others then null;
end; $$;
revoke all on function private.nuits_dire(uuid, uuid, uuid, text, jsonb) from public, anon, authenticated;

-- Ce que l'autre parent doit savoir : on partage les nuits avec lui, son tour a changé, ou les heures. Ni l'allaitement, ni les
-- réveils : ils restent dans la page, jamais sur un écran verrouillé.
create or replace function private.nuits_prevenir() returns trigger language plpgsql security definer set search_path = '' as $$
declare v_par uuid := private.my_member(new.family_id); p uuid; v_avant uuid; v_apres uuid;
begin
  if v_par is null then return null; end if;
  foreach p in array new.parents loop
    continue when p = v_par;
    if tg_op = 'INSERT' then perform private.nuits_dire(new.bebe_id, p, v_par, 'partage');
    elsif not (p = any (old.parents)) then perform private.nuits_dire(new.bebe_id, p, v_par, 'partage');
    elsif (old.debut, old.releve, old.fin) is distinct from (new.debut, new.releve, new.fin) then
      perform private.nuits_dire(new.bebe_id, p, v_par, 'heures', jsonb_build_object('debut', old.debut, 'releve', old.releve, 'fin', old.fin));
    else
      select z.premier into v_avant from private.nuit_de(old) z; select z.premier into v_apres from private.nuit_de(new) z;
      if v_avant is distinct from v_apres then perform private.nuits_dire(new.bebe_id, p, v_par, 'tour'); end if;
    end if;
  end loop;
  return null;
exception when others then return null;
end; $$;
revoke all on function private.nuits_prevenir() from public, anon, authenticated;
drop trigger if exists nuits_prevenir on public.nuits;
create trigger nuits_prevenir after insert or update on public.nuits for each row execute function private.nuits_prevenir();

create or replace function public.notification_nuits_a_envoyer(p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v private.nuits_avis; n public.nuits; s record; v_user uuid; b text; o text; t text; c text; ce text; v_cle text; v_autre uuid; ch int;
begin
  select * into v from private.nuits_avis where id = p_id and created_at > now() - interval '10 minutes';
  if v.id is null then return '[]'; end if;
  select * into n from public.nuits where bebe_id = v.bebe;
  if n.bebe_id is null or not (v.a = any (n.parents)) then return '[]'; end if;
  select user_id into v_user from public.members where id = v.a;
  if v_user is null or exists (select 1 from public.reglages_notifications r where r.user_id = v_user and not r.nuits) then return '[]'; end if;
  if v.quoi = 'relais' and not exists (select 1 from public.reglages_notifications r where r.user_id = v_user and r.relais) then return '[]'; end if;
  v_autre := case when n.parents[1] = v.a then n.parents[2] else n.parents[1] end;
  select split_part(btrim(display_name), ' ', 1) into o from public.members where id = v_autre;
  -- l'autre parent n'est plus dans la maison : plus de relais à annoncer
  if o is null then return '[]'; end if;
  select * into s from private.nuit_de(n);
  -- des jumeaux, avec les mêmes heures et le même tour : une seule notification le soir
  if v.quoi in ('soir','relais') then
    select string_agg(x.nom, ' et ' order by x.nom) into b from (select split_part(btrim(m.display_name), ' ', 1) nom from public.nuits k join public.members m on m.id = k.bebe_id
      where k.family_id = n.family_id and k.parents @> n.parents and (k.debut, k.releve) = (n.debut, n.releve) and (select z.premier from private.nuit_de(k) z) = s.premier) x;
  else select split_part(btrim(display_name), ' ', 1) into b from public.members where id = v.bebe; end if;
  v_cle := case when v.quoi in ('soir','relais') then 'nuits:' || v.quoi || ':' || v.a || ':' || s.soir || ':' || n.debut || ':' || n.releve else 'nuits:' || p_id end;
  insert into private.notifications_envoyees (cle) values (v_cle) on conflict do nothing;
  if not found then return '[]'; end if;
  ce := case when s.en_cours then 'Cette nuit' else 'Ce soir' end;
  if v.quoi = 'partage' then
    t := o || ' partage les nuits ' || private.dit_de(b) || ' 🌙';
    c := 'Avec toi, à tour de rôle. ' || ce || case when s.premier = v.a then ', tu veilles en premier.' else ', ' || o || ' veille en premier.' end;
  elsif v.quoi = 'heures' then
    t := o || ' a changé vos nuits 🌙';
    ch := ((v.avant ->> 'debut')::int <> n.debut)::int + ((v.avant ->> 'releve')::int <> n.releve)::int + ((v.avant ->> 'fin')::int <> n.fin)::int;
    c := case when ch <> 1 then 'Pour ' || b || ' : de ' || private.dit_heure(n.debut) || ' à ' || private.dit_heure(n.fin) || ', avec le relais à ' || private.dit_heure(n.releve) || '.'
      when (v.avant ->> 'releve')::int <> n.releve then 'Pour ' || b || ', le relais se fait maintenant à ' || private.dit_heure(n.releve) || '.'
      when (v.avant ->> 'debut')::int <> n.debut then 'La nuit ' || private.dit_de(b) || ' commence maintenant à ' || private.dit_heure(n.debut) || '.'
      else 'La nuit ' || private.dit_de(b) || ' finit maintenant à ' || private.dit_heure(n.fin) || '.' end;
  elsif v.quoi = 'relais' then
    t := 'C’est ton tour de veiller sur ' || b || ' 🌙';
    c := o || ' te passe le relais. Tout ce qu’il faut savoir est dans Nidoo.';
  elsif s.veille = v.a then
    -- le tour a changé en pleine nuit, et c'est maintenant à lui
    t := 'C’est à toi de veiller sur ' || b || ' 🌙'; c := o || ' a inversé vos tours pour cette nuit.';
  elsif s.premier = v.a then
    t := ce || ', tu veilles en premier 🌙';
    c := case when v.quoi = 'tour' then o || ' a inversé vos tours pour ' || b || '.' else 'Sur ' || b || ', puis ' || o || ' prend le relais à ' || private.dit_heure(s.releve) || '.' end;
  else
    t := ce || ', tu dors en premier 🌙';
    c := case when v.quoi = 'tour' then o || ' a inversé vos tours et veille d’abord sur ' || b || '.' else o || ' veille sur ' || b || '. Tu prends le relais à ' || private.dit_heure(s.releve) || '.' end;
  end if;
  return jsonb_build_array(jsonb_build_object(
    'titre', t, 'corps', c, 'fil', 'nuits-' || n.bebe_id,
    'remplace', case when v.quoi in ('tour','soir') then 'nuits-' || n.bebe_id || '-tour' when v.quoi = 'heures' then 'nuits-' || n.bebe_id || '-heures' end,
    -- la nuit, on ne réveille pas celui qui dort : elle l'attend sans un bruit (sauf si c'est à lui de veiller)
    'silencieux', s.en_cours and s.veille is distinct from v.a,
    -- ses widgets et l'écran verrouillé se remettent à jour
    'rafraichir', true,
    'ouvrir', jsonb_build_object('ecran', 'nuits', 'maison', n.family_id::text, 'enfant', n.bebe_id::text),
    'appareils', (select coalesce(jsonb_agg(jsonb_build_object('jeton', ap.jeton, 'bac_a_sable', ap.bac_a_sable)), '[]'::jsonb) from public.appareils ap where ap.user_id = v_user)));
end; $$;
revoke all on function public.notification_nuits_a_envoyer(uuid) from public, anon, authenticated;
grant execute on function public.notification_nuits_a_envoyer(uuid) to service_role;

-- ───── L'horloge : ce qui part à une heure, pas après un geste ─────
-- Tous les quarts d'heure : une heure avant la nuit, qui veille en premier ; au moment du relais, celui qui l'a demandé ; et une
-- demande restée un jour sans réponse, une seule fois, en début de soirée. C'est la base qui calcule au moment d'envoyer : un tour
-- inversé dans l'après-midi est donc toujours juste le soir.
create or replace function private.horloge(p_quand timestamptz default now()) returns void
language plpgsql security definer set search_path = '' as $$
declare n public.nuits; s record; d record; p uuid; m int := (extract(hour from p_quand at time zone 'Europe/Paris') * 60 + extract(minute from p_quand at time zone 'Europe/Paris'))::int;
begin
  for n in select * from public.nuits loop
    begin
      select * into s from private.nuit_de(n, p_quand);
      if not s.en_cours and (s.minute - n.debut + 60 + 1440) % 1440 < 15 then
        foreach p in array n.parents loop perform private.nuits_dire(n.bebe_id, p, null, 'soir'); end loop;
      elsif s.en_cours and (s.minute - s.releve + 1440) % 1440 < 15 and exists (select 1 from public.members x join public.reglages_notifications r on r.user_id = x.user_id where x.id = s.second and r.relais) then
        perform private.nuits_dire(n.bebe_id, s.second, null, 'relais');
      end if;
    exception when others then null;
    end;
  end loop;
  if m >= 1110 and m < 1125 then
    for d in select x.id, x.enfant, x.par from public.deux_maisons_demandes x where x.etat = 'attend' and x.created_at < p_quand - interval '20 hours' and x.created_at >= p_quand - interval '44 hours' order by x.created_at loop
      perform private.deux_prevenir(d.enfant, case d.par when 'a' then 'b' else 'a' end, 'attente', d.id);
    end loop;
  end if;
end; $$;
revoke all on function private.horloge(timestamptz) from public, anon, authenticated;

create extension if not exists pg_cron;
select cron.schedule('nidoo-horloge', '*/15 * * * *', 'select private.horloge()');
select cron.schedule('nidoo-horloge-menage', '17 4 * * *', $$delete from cron.job_run_details where end_time < now() - interval '3 days'$$);
