-- Les petites habitudes, privées au départ (Elisa, 25 déc. au soir : « privées jusqu'à ce qu'on les rende publiques à une ou
-- plusieurs personnes, aussi dans la maison »).
--  · par défaut, seule la personne qui les note les voit ; elle choisit ensuite une personne, plusieurs, ou toute la maison ;
--  · la personne dont ce sont les habitudes les voit toujours ;
--  · quelqu'un d'autre qui s'occupe de l'enfant sait seulement qu'elles existent (sinon il les réécrirait par-dessus) ; le
--    reste de la maison n'en sait rien ;
--  · confiées à quelqu'un sans Nidoo : seulement par qui les voit.
alter table public.habitudes add column visibilite text not null default 'prive' check (visibilite in ('famille', 'prive', 'selection')),
  add column visible_par uuid[] not null default '{}';

create function private.voit_habitudes(h public.habitudes, moi uuid) returns boolean
language sql immutable set search_path = '' as $$
  select h.member_id is not null and moi is not null and (h.visibilite = 'famille' or h.par = moi or h.member_id = moi or (h.visibilite = 'selection' and moi = any(h.visible_par)));
$$;
revoke all on function private.voit_habitudes(public.habitudes, uuid) from public, anon, authenticated;

create or replace function public.lire_habitudes(p_family uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare moi uuid := private.my_member(p_family);
begin
  if moi is null then raise exception 'PAS_MEMBRE'; end if;
  return coalesce((
    select jsonb_agg(case when private.voit_habitudes(h, moi)
      then jsonb_build_object('membre', h.member_id, 'liste', h.liste, 'par', h.par, 'acces', jsonb_build_object('visibilite', h.visibilite, 'visible_par', to_jsonb(h.visible_par)), 'maj_le', h.updated_at)
      else jsonb_build_object('membre', h.member_id, 'liste', '[]'::jsonb, 'par', h.par, 'acces', jsonb_build_object('visibilite', 'prive', 'visible_par', '[]'::jsonb), 'maj_le', h.updated_at, 'masquee', true) end)
    from public.habitudes h join public.members m on m.id = h.member_id
    where h.family_id = p_family and (private.voit_habitudes(h, moi) or (m.user_id is null and (m.managed_by = moi or private.is_admin(p_family))))), '[]'::jsonb);
end;
$$;

-- (la première version ne disait pas qui les voit ; rien ne l'a encore appelée)
drop function public.garder_habitudes(uuid, jsonb);
create function public.garder_habitudes(p_membre uuid, p_liste jsonb, p_visibilite text, p_visible_par uuid[]) returns void
language plpgsql security definer set search_path = '' as $$
declare
  moi uuid := private.gere_allergies(p_membre);
  fid uuid := (select m.family_id from public.members m where m.id = p_membre);
  avant public.habitudes; propre jsonb; voient uuid[]; auteur uuid := moi; acces text := coalesce(p_visibilite, 'prive');
begin
  select * into avant from public.habitudes h where h.member_id = p_membre for update;
  if avant.member_id is not null and not private.voit_habitudes(avant, moi) then raise exception 'HABITUDES_PRIVEES'; end if;
  if jsonb_typeof(p_liste) is distinct from 'array' or jsonb_array_length(p_liste) > 8 then raise exception 'HABITUDES_INVALIDES'; end if;
  if exists (select 1 from jsonb_array_elements(p_liste) x where jsonb_typeof(x) <> 'object' or coalesce(x->>'k', '') not in ('coucher', 'matin', 'doudou', 'calme', 'bonheur', 'table', 'embete', 'autre')
    or coalesce(char_length(btrim(x->>'t')), 0) not between 1 and 160)
    or (select count(distinct x->>'k') from jsonb_array_elements(p_liste) x) <> jsonb_array_length(p_liste) then raise exception 'HABITUDES_INVALIDES'; end if;
  if jsonb_array_length(p_liste) = 0 then delete from public.habitudes h where h.member_id = p_membre; return; end if;
  select jsonb_agg(jsonb_build_object('k', x.v->>'k', 't', btrim(x.v->>'t')) order by x.o) into propre from jsonb_array_elements(p_liste) with ordinality x(v, o);
  voient := case when acces = 'selection' then coalesce((select array_agg(m.id) from public.members m where m.family_id = fid and m.user_id is not null and m.id = any(p_visible_par)), '{}') else '{}' end;
  -- seule la personne qui les a notées règle qui les voit (sauf si elle a quitté la maison)
  if avant.par is not null and avant.par <> moi then auteur := avant.par; acces := avant.visibilite; voient := avant.visible_par; end if;
  insert into public.habitudes(member_id, family_id, liste, par, visibilite, visible_par) values (p_membre, fid, propre, auteur, acces, voient)
  on conflict (member_id) do update set liste = excluded.liste, par = excluded.par, visibilite = excluded.visibilite, visible_par = excluded.visible_par, updated_at = now();
end;
$$;
revoke all on function public.garder_habitudes(uuid, jsonb, text, uuid[]) from public, anon;
grant execute on function public.garder_habitudes(uuid, jsonb, text, uuid[]) to authenticated;

-- La personne qui les gardait pour elle s'en va : elles ne restent pas dans la base, où plus personne ne pourrait les lire.
create function private.habitudes_depart() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.habitudes h where h.par = old.id and h.member_id <> old.id
    and (h.visibilite = 'prive' or (h.visibilite = 'selection' and not exists (select 1 from public.members m where m.id = any(h.visible_par) and m.id <> old.id)));
  update public.habitudes h set visible_par = array_remove(h.visible_par, old.id) where h.family_id = old.family_id and old.id = any(h.visible_par);
  return old;
end;
$$;
revoke all on function private.habitudes_depart() from public, anon, authenticated;
create trigger habitudes_depart before delete on public.members for each row execute function private.habitudes_depart();

-- Confier la fiche : les habitudes n'y vont que si on les voit soi-même (ou si elles y étaient déjà, mises par qui les voit).
create or replace function public.partager_fiche(p_id uuid, p_membre uuid, p_x jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  moi uuid := private.gere_allergies(p_membre);
  fid uuid := (select m.family_id from public.members m where m.id = p_membre);
  a public.allergies; h public.habitudes;
  v_quoi text[]; v_contacts text[]; v_fin timestamptz; v_nom text := btrim(coalesce(p_x->>'nom', ''));
  v_jeton text; v_empreinte bytea; v_code text; v_id uuid := p_id; v_neuf text := p_x->>'nouveau';
begin
  select * into a from public.allergies x where x.member_id = p_membre for update;
  select * into h from public.habitudes x where x.member_id = p_membre;
  delete from public.fiche_partages p where p.family_id = fid and p.fin <= now() - interval '30 days';
  if p_id is not null and not exists (select 1 from public.fiche_partages p where p.id = p_id and p.member_id = p_membre) then raise exception 'Non autorisé'; end if;

  v_quoi := coalesce((select array_agg(distinct q) from jsonb_array_elements_text(p_x->'quoi') q where q in ('allergies', 'savoir', 'habitudes')), '{}');
  -- seulement des contacts de cette fiche
  v_contacts := coalesce((select array_agg(distinct k) from jsonb_array_elements_text(p_x->'contacts') k
    where exists (select 1 from jsonb_array_elements(a.prevenir) c where coalesce(c->>'m', c->>'numero') = k)), '{}');
  if h.member_id is null or not (private.voit_habitudes(h, moi) or exists (select 1 from public.fiche_partages p where p.id = p_id and 'habitudes' = any(p.quoi))) then v_quoi := array_remove(v_quoi, 'habitudes'); end if;
  if a.member_id is null and not 'habitudes' = any(v_quoi) then raise exception 'FICHE_VIDE'; end if;
  if a.member_id is null then v_quoi := array['habitudes']; end if;
  if private.partage_sante(v_quoi, v_contacts) and not private.voit_allergies(a, moi) then raise exception 'ALLERGIES_PRIVEES'; end if;
  if cardinality(v_quoi) + cardinality(v_contacts) = 0 or char_length(v_nom) not between 1 and 30 then raise exception 'PARTAGE_VIDE'; end if;
  v_fin := (p_x->>'fin')::timestamptz;
  if v_fin is null or v_fin < now() + interval '5 minutes' or v_fin > now() + interval '367 days' then raise exception 'PARTAGE_DATE'; end if;

  if p_id is null or v_neuf = 'lien' then v_jeton := private.deux_jeton(); v_empreinte := private.empreinte(v_jeton);
  else select p.jeton into v_empreinte from public.fiche_partages p where p.id = p_id; end if;
  if p_id is null or v_neuf in ('code', 'lien') then
    v_code := lpad((('x' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))::bit(32)::bigint % 1000000)::text, 6, '0');
  end if;
  if p_id is null then
    if (select count(*) from public.fiche_partages p where p.member_id = p_membre and p.fin > now()) >= 12 then raise exception 'PARTAGE_COMPLET'; end if;
    insert into public.fiche_partages(member_id, family_id, par, nom, genre, quoi, contacts, fin, jeton, code)
      values (p_membre, fid, moi, v_nom, p_x->>'genre', v_quoi, v_contacts, v_fin, v_empreinte, private.empreinte(encode(v_empreinte, 'hex') || ':' || v_code)) returning id into v_id;
  else
    update public.fiche_partages p set nom = v_nom, genre = p_x->>'genre', quoi = v_quoi, contacts = v_contacts, fin = v_fin where p.id = p_id;
    if v_code is not null then
      update public.fiche_partages p set jeton = v_empreinte, code = private.empreinte(encode(v_empreinte, 'hex') || ':' || v_code), essais = 0, appareil = null, ouvert_le = null, vu_le = null, annonce = false where p.id = p_id;
    end if;
  end if;
  return jsonb_strip_nulls(jsonb_build_object('id', v_id, 'jeton', v_jeton, 'code', v_code));
end;
$$;

-- Ce que je peux voir et gérer d'un accès : tout ce qu'il montre, je dois le voir moi-même ; ou c'est moi qui l'ai donné et il ne
-- montre que des habitudes.
create function private.voit_partage(p public.fiche_partages, moi uuid) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare a public.allergies; h public.habitudes;
begin
  if private.partage_sante(p.quoi, p.contacts) then
    select * into a from public.allergies x where x.member_id = p.member_id;
    return coalesce(private.voit_allergies(a, moi), false);
  end if;
  select * into h from public.habitudes x where x.member_id = p.member_id;
  return p.par = moi or coalesce(private.voit_habitudes(h, moi), false);
end;
$$;
revoke all on function private.voit_partage(public.fiche_partages, uuid) from public, anon, authenticated;
