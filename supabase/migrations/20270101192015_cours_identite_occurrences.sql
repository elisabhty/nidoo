-- Conserver l'heure originale d'une occurrence récurrente (RFC 5545 RECURRENCE-ID).
-- Sans elle, déplacer plusieurs cours d'une même série en une fois pouvait mettre à jour le planning sans prévenir.
-- Nullable : impossible de déduire l'origine d'un cours déjà déplacé dans une ancienne lecture.
-- À déployer AVANT les deux Edge Functions. Les anciennes lectures demeurent compatibles.
alter table public.cours_seances add column origine timestamptz;
comment on column public.cours_seances.origine is 'Début originel de l’occurrence récurrente, en UTC ; NULL si inconnu.';

create or replace function public.cours_terminer(p_bail uuid, p_lignes jsonb default null, p_avis jsonb default '[]', p_erreur text default null)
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
  insert into public.cours_seances as s(family_id,member_id,uid,debut,fin,titre,salle,annule,motif,genre,journee,fuseau,origine)
  select l.family_id,l.member_id,x.uid,x.debut,x.fin,x.titre,x.salle,x.annule,x.motif,x.genre,x.journee,x.fuseau,x.origine
  from jsonb_populate_recordset(null::public.cours_seances,p_lignes) x
  on conflict(member_id,uid,debut) do update set fin=excluded.fin,titre=excluded.titre,salle=excluded.salle,
    annule=excluded.annule,motif=excluded.motif,genre=excluded.genre,journee=excluded.journee,fuseau=excluded.fuseau,origine=excluded.origine
  where (s.fin,s.titre,s.salle,s.annule,s.motif,s.genre,s.journee,s.fuseau,s.origine) is distinct from
        (excluded.fin,excluded.titre,excluded.salle,excluded.annule,excluded.motif,excluded.genre,excluded.journee,excluded.fuseau,excluded.origine);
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

-- Même accès qu'avant : jamais de nouvelle permission côté client.
revoke all on function public.cours_terminer(uuid,jsonb,jsonb,text) from public,anon,authenticated;
grant execute on function public.cours_terminer(uuid,jsonb,jsonb,text) to service_role;
