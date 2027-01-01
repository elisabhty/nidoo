-- Seuls les abonnements ont une ligne ici. Le lien et les tickets restent côté serveur.
alter table public.cours_liens
  add column tentative timestamptz,
  add column bail uuid unique,
  add column ticket uuid unique,
  add column emis timestamptz,
  add column zone text;
alter table public.reglages_notifications add column cours boolean not null default true;

create function private.cours_nouveau_lien() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if tg_op='UPDATE' then delete from private.avis_cours where membre=new.member_id; end if;
  new.bail := null; new.ticket := null; new.tentative := now(); new.zone := null;
  return new;
end $$;
create trigger cours_nouveau_lien before insert or update of url on public.cours_liens
  for each row execute function private.cours_nouveau_lien();

create table private.avis_cours (
  id uuid primary key default gen_random_uuid(), membre uuid not null references public.cours_liens(member_id) on delete cascade,
  cree timestamptz not null default now(), changements jsonb not null
);
revoke all on private.avis_cours from public, anon, authenticated;

-- Un seul bail par élève, commun à la tâche planifiée, à l'ouverture et au bouton.
create function public.cours_reserver(p_ticket uuid default null, p_famille uuid default null, p_membre uuid default null,
  p_auto boolean default true) returns jsonb language plpgsql security definer set search_path='' as $$
declare l public.cours_liens; dernier timestamptz; cle uuid := gen_random_uuid(); precedent jsonb;
begin
  if p_ticket is not null then
    select * into l from public.cours_liens where ticket=p_ticket and emis>now()-interval '2 min' for update;
    if not found then return null; end if;
  else
    select * into l from public.cours_liens where member_id=p_membre and family_id=p_famille for update;
    if not found then return jsonb_build_object('erreur','pas-de-lien'); end if;
  end if;
  if l.bail is not null and l.tentative>now()-interval '2 min' then
    return jsonb_build_object('erreur','en-cours');
  end if;
  select ical_sync into dernier from public.cours_enfants where member_id=l.member_id;
  if p_auto or p_ticket is not null then
    if date_trunc('minute',greatest(dernier,l.tentative))>now()-interval '15 min' then return null; end if;
  elsif greatest(dernier,l.tentative)>now()-interval '1 min' then
    if exists(select from public.cours_enfants where member_id=l.member_id and ical_erreur is not null) then
      return jsonb_build_object('erreur','patiente');
    end if;
    return null;
  end if;
  update public.cours_liens set ticket=null, bail=cle, tentative=now() where member_id=l.member_id;
  select coalesce(jsonb_agg(to_jsonb(s)),'[]') into precedent from public.cours_seances s where member_id=l.member_id;
  return jsonb_build_object('bail',cle,'url',l.url,'fuseau',private.fuseau_de(l.family_id),'avant',precedent);
end $$;

-- Une réponse périmée ne peut pas écraser un autre lien, ni un fichier importé entre-temps.
create function public.cours_terminer(p_bail uuid, p_lignes jsonb default null, p_avis jsonb default '[]', p_erreur text default null)
returns boolean language plpgsql security definer set search_path='' as $$
declare l public.cours_liens; avis uuid; tz text;
begin
  select * into l from public.cours_liens where bail=p_bail for update;
  if not found then return false; end if;
  update public.cours_liens set bail=null where member_id=l.member_id;
  if p_erreur is not null then
    update public.cours_enfants set ical_erreur=p_erreur where member_id=l.member_id;
    return true;
  end if;
  if jsonb_typeof(p_lignes) is distinct from 'array' then raise exception 'Calendrier invalide'; end if;
  insert into public.cours_seances as s(family_id,member_id,uid,debut,fin,titre,salle,annule,motif,genre,journee,fuseau)
  select l.family_id,l.member_id,x.uid,x.debut,x.fin,x.titre,x.salle,x.annule,x.motif,x.genre,x.journee,x.fuseau
  from jsonb_populate_recordset(null::public.cours_seances,p_lignes) x
  on conflict(member_id,uid,debut) do update set fin=excluded.fin,titre=excluded.titre,salle=excluded.salle,
    annule=excluded.annule,motif=excluded.motif,genre=excluded.genre,journee=excluded.journee,fuseau=excluded.fuseau
  where (s.fin,s.titre,s.salle,s.annule,s.motif,s.genre,s.journee,s.fuseau) is distinct from
        (excluded.fin,excluded.titre,excluded.salle,excluded.annule,excluded.motif,excluded.genre,excluded.journee,excluded.fuseau);
  delete from public.cours_seances s where s.member_id=l.member_id and not exists
    (select from jsonb_to_recordset(p_lignes) x(uid text,debut timestamptz) where x.uid=s.uid and x.debut=s.debut);
  select fuseau into tz from public.cours_seances where member_id=l.member_id and not journee order by debut limit 1;
  update public.cours_liens set zone=coalesce(tz,zone) where member_id=l.member_id;
  update public.cours_enfants set ical_sync=now(), ical_erreur=null where member_id=l.member_id;
  if jsonb_array_length(p_avis)>0 then
    insert into private.avis_cours(membre,changements) values(l.member_id,p_avis) returning id into avis;
    perform net.http_post(url:='https://udhxnxuhyziuiwqotgle.supabase.co/functions/v1/notifier',
      body:=jsonb_build_object('sorte','cours','id',avis));
  end if;
  return true;
end $$;

-- Une alerte groupée par lecture, sans lien d'abonnement. Vérifier le partage au moment de l'envoi.
create function public.notification_cours_a_envoyer(p_id uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare a private.avis_cours; eleve public.members; seance public.cours_seances; titre text; corps text;
begin
  delete from private.avis_cours where id=p_id and cree>now()-interval '10 min' returning * into a;
  if not found then return '[]'; end if;
  select * into eleve from public.members where id=a.membre;
  select * into seance from public.cours_seances where member_id=a.membre and uid=a.changements->0->>'uid'
    and debut=(a.changements->0->>'debut')::timestamptz;
  if not found then return '[]'; end if;
  titre := case when jsonb_array_length(a.changements)>1 then 'Emploi du temps modifié'
    when a.changements->0->>'type'='annule' then 'Cours annulé'
    when a.changements->0->>'type'='deplace' then 'Cours déplacé' else 'Changement de salle' end;
  corps := split_part(trim(eleve.display_name),' ',1) || ' · ' ||
    case when jsonb_array_length(a.changements)>1 then jsonb_array_length(a.changements)::text || ' modifications'
    else seance.titre || ' · ' || to_char(seance.debut at time zone coalesce(seance.fuseau,private.fuseau_de(eleve.family_id)), 'DD/MM HH24:MI')
      || case when seance.annule or seance.salle is null then '' else ' · ' || seance.salle end end;
  return jsonb_build_array(jsonb_build_object('titre',titre,'corps',corps,'fil','cours-'||a.membre::text,
    'ouvrir',jsonb_build_object('ecran','cours','maison',eleve.family_id,'enfant',a.membre),
    'appareils',coalesce((select jsonb_agg(jsonb_build_object('jeton',ap.jeton,'bac_a_sable',ap.bac_a_sable))
      from public.appareils ap join public.members m on m.user_id=ap.user_id and m.family_id=eleve.family_id
      left join public.cours_partages p on p.member_id=a.membre and p.family_id=m.family_id
      left join public.reglages_notifications r on r.user_id=m.user_id
      where coalesce(r.cours,true) and (eleve.user_id is null or m.user_id=eleve.user_id or p.mode='famille'
         or (p.mode='selection' and m.id=any(p.avec)))), '[]'::jsonb)));
end $$;

create function private.horloge_cours() returns void language plpgsql security definer set search_path='' as $$
declare t uuid;
begin
  delete from private.avis_cours where cree<now()-interval '10 min';
  for t in
    with prets as (
      select l.member_id from public.cours_liens l join public.cours_enfants e on e.member_id=l.member_id
      where coalesce(date_trunc('minute',greatest(l.tentative,e.ical_sync)),'-infinity') <= now()-interval '15 min'
      and (l.ticket is null or l.emis<=now()-interval '2 min')
      and extract(hour from now() at time zone coalesce(l.zone,
        (select s.fuseau from public.cours_seances s where s.member_id=l.member_id and not s.journee order by debut limit 1),
        private.fuseau_de(l.family_id))) >= 6
      and extract(hour from now() at time zone coalesce(l.zone,
        (select s.fuseau from public.cours_seances s where s.member_id=l.member_id and not s.journee order by debut limit 1),
        private.fuseau_de(l.family_id))) < 22
      order by l.tentative nulls first limit 100 for update of l skip locked
    )
    update public.cours_liens l set ticket=gen_random_uuid(),emis=now() from prets where l.member_id=prets.member_id returning l.ticket
  loop
    perform net.http_post(url:='https://udhxnxuhyziuiwqotgle.supabase.co/functions/v1/actualiser-cours',
      body:=jsonb_build_object('ticket',t),timeout_milliseconds:=60000);
  end loop;
end $$;
revoke all on function private.horloge_cours(), public.cours_reserver(uuid,uuid,uuid,boolean),
  public.cours_terminer(uuid,jsonb,jsonb,text), public.notification_cours_a_envoyer(uuid) from public,anon,authenticated;
grant execute on function public.cours_reserver(uuid,uuid,uuid,boolean),public.cours_terminer(uuid,jsonb,jsonb,text),
  public.notification_cours_a_envoyer(uuid) to service_role;
select cron.schedule('nidoo-cours','* * * * *','select private.horloge_cours()');
