-- Le premier import, le remplacement d'un lien/fichier et le retrait doivent être atomiques.
-- Si une insertion échoue, l'ancien lien, ses cours et le dernier état de synchronisation restent intacts.
-- Aucun accès direct depuis le client : l'Edge Function fournit l'utilisateur vérifié par auth.getUser.
create function public.cours_remplacer(p_famille uuid, p_membre uuid, p_user uuid, p_url text, p_nom text,
  p_lignes jsonb, p_fichier boolean, p_oublier boolean) returns jsonb
language plpgsql security definer set search_path='' as $$
declare proprietaire uuid; nb integer := 0;
begin
  if p_user is null or p_famille is null or p_membre is null or p_fichier is null or p_oublier is null then
    return jsonb_build_object('erreur','maison');
  end if;
  -- Deux imports simultanés (y compris deux enfants d'une même maison) ne peuvent pas prendre le même lien.
  perform 1 from public.families where id=p_famille for no key update;
  if not found or not exists(select 1 from public.members where family_id=p_famille and user_id=p_user) then
    return jsonb_build_object('erreur','maison');
  end if;
  select user_id into proprietaire from public.members where id=p_membre and family_id=p_famille for no key update;
  if not found then return jsonb_build_object('erreur','maison'); end if;
  if proprietaire is not null and proprietaire<>p_user then return jsonb_build_object('erreur','proprietaire'); end if;
  -- Même verrou que la relecture planifiée. Si un ancien bail est déjà réservé, la modification du lien l'invalide.
  perform 1 from public.cours_liens where member_id=p_membre for update;
  if not p_oublier then
    if jsonb_typeof(p_lignes) is distinct from 'array' or jsonb_array_length(p_lignes)=0
      or jsonb_array_length(p_lignes)>5000 or p_nom is null or length(p_nom)>40
      or (p_fichier and p_url is not null) or (not p_fichier and coalesce(p_url,'')='') then
      raise exception 'Calendrier invalide';
    end if;
    if not p_fichier and exists(select 1 from public.cours_liens
      where family_id=p_famille and url=p_url and member_id<>p_membre) then
      return jsonb_build_object('erreur','autre-enfant');
    end if;
  end if;
  if p_oublier or p_fichier then
    delete from public.cours_liens where member_id=p_membre;
  else
    insert into public.cours_liens(member_id,family_id,url) values(p_membre,p_famille,p_url)
      on conflict(member_id) do update set url=excluded.url;
  end if;
  delete from public.cours_seances where member_id=p_membre;
  if not p_oublier then
    insert into public.cours_seances(family_id,member_id,uid,debut,fin,titre,salle,annule,motif,genre,journee,fuseau,origine)
    select p_famille,p_membre,x.uid,x.debut,x.fin,x.titre,x.salle,x.annule,x.motif,x.genre,x.journee,x.fuseau,x.origine
      from jsonb_populate_recordset(null::public.cours_seances,p_lignes) x;
    get diagnostics nb = row_count;
  end if;
  insert into public.cours_enfants(member_id,family_id,ical_nom,ical_sync,ical_erreur,ical_fichier)
    values(p_membre,p_famille,case when p_oublier then null else p_nom end,
      case when p_oublier then null else now() end,null,not p_oublier and p_fichier)
    on conflict(member_id) do update set ical_nom=excluded.ical_nom,ical_sync=excluded.ical_sync,
      ical_erreur=excluded.ical_erreur,ical_fichier=excluded.ical_fichier;
  if p_oublier then return jsonb_build_object('ok',true); end if;
  return jsonb_build_object('ok',true,'nb',nb);
end $$;
revoke all on function public.cours_remplacer(uuid,uuid,uuid,text,text,jsonb,boolean,boolean) from public,anon,authenticated;
grant execute on function public.cours_remplacer(uuid,uuid,uuid,text,text,jsonb,boolean,boolean) to service_role;
