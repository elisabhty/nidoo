-- Confier la fiche « En cas d'urgence » à quelqu'un qui n'est pas sur Nidoo (Elisa, 25 déc.), à part de la garde alternée.
--  · le lien seul ne montre rien : il faut un code à six chiffres, donné autrement ;
--  · cinq essais, puis le lien se bloque ; le premier appareil qui réussit est le seul à pouvoir l'ouvrir ;
--  · une fin obligatoire (un an au plus) ; interrompu, l'accès est effacé de la base ; fini, il reste trente jours dans
--    « Gérer les partages » (qui, jusqu'à quand : rien de la fiche), pour le prolonger, puis il est effacé ;
--  · un nouveau code remplace l'ancien, et délie le téléphone : le lien déjà envoyé, lui, ne change pas ;
--  · la base ne garde que des empreintes : ni le lien ni le code ne peuvent y être relus ;
--  · la personne peut proposer une correction (un mot, au parent) : une suggestion, qui ne change jamais la fiche ;
--  · on peut n'y mettre que ses petites habitudes (20261225191500_habitudes.sql), même sans fiche « En cas d'urgence » ;
--  · lecture seule, et seulement ce qui a été coché, relu dans la fiche au moment où l'on regarde.
create table public.fiche_partages (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members(id) on delete cascade,
  family_id uuid not null references public.families(id) on delete cascade,
  par uuid not null references public.members(id) on delete cascade,
  nom text not null check (char_length(nom) between 1 and 30),
  genre text not null check (genre in ('parent', 'proche', 'garde', 'ecole', 'autre')),
  quoi text[] not null default '{}' check (quoi <@ array['allergies', 'savoir', 'habitudes']),
  contacts text[] not null default '{}' check (cardinality(contacts) <= 6),
  fin timestamptz not null,
  jeton bytea not null unique,
  code bytea not null,
  essais int not null default 0,
  appareil bytea,
  ouvert_le timestamptz,
  vu_le timestamptz,
  -- « Papa a ouvert la fiche de Noé » : pas encore dit au parent
  annonce boolean not null default false,
  signale text check (char_length(signale) between 1 and 300),
  signale_le timestamptz,
  cree timestamptz not null default now(),
  check (cardinality(quoi) + cardinality(contacts) > 0)
);
create index fiche_partages_membre on public.fiche_partages(member_id);
create index fiche_partages_famille on public.fiche_partages(family_id);
create index fiche_partages_par on public.fiche_partages(par);
alter table public.fiche_partages enable row level security;
revoke all on public.fiche_partages from public, anon, authenticated;

create function private.empreinte(t text) returns bytea
language sql immutable set search_path = '' as $$ select sha256(convert_to(t, 'UTF8')) $$;
revoke all on function private.empreinte(text) from public, anon, authenticated;

-- La fiche « En cas d'urgence » supprimée : les accès qui la montraient s'arrêtent ; celui qui donnait aussi ses habitudes
-- n'a plus qu'elles. Plus d'habitudes : l'accès qui ne montrait que ça s'arrête.
create function private.partages_sans_fiche() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name = 'allergies' then
    delete from public.fiche_partages p where p.member_id = old.member_id and not 'habitudes' = any(p.quoi);
    update public.fiche_partages p set quoi = array['habitudes'], contacts = '{}' where p.member_id = old.member_id;
  else
    delete from public.fiche_partages p where p.member_id = old.member_id and p.quoi = array['habitudes'] and cardinality(p.contacts) = 0;
  end if;
  return null;
end;
$$;
revoke all on function private.partages_sans_fiche() from public, anon, authenticated;
create trigger partages_sans_fiche after delete on public.allergies for each row execute function private.partages_sans_fiche();
create trigger partages_sans_habitudes after delete on public.habitudes for each row execute function private.partages_sans_fiche();

-- Un accès montre-t-il quelque chose de « En cas d'urgence » ? (sinon, seulement ses petites habitudes)
create function private.partage_sante(q text[], c text[]) returns boolean
language sql immutable set search_path = '' as $$ select q && array['allergies', 'savoir'] or cardinality(c) > 0 $$;
revoke all on function private.partage_sante(text[], text[]) from public, anon, authenticated;

-- Créer un accès (p_id nul) ou le modifier. Le lien et le code ne sont rendus qu'ici, une seule fois.
create function public.partager_fiche(p_id uuid, p_membre uuid, p_x jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  moi uuid := private.gere_allergies(p_membre);
  fid uuid := (select m.family_id from public.members m where m.id = p_membre);
  a public.allergies;
  v_quoi text[]; v_contacts text[]; v_fin timestamptz; v_nom text := btrim(coalesce(p_x->>'nom', ''));
  v_jeton text; v_empreinte bytea; v_code text; v_id uuid := p_id; v_neuf text := p_x->>'nouveau';
begin
  select * into a from public.allergies x where x.member_id = p_membre for update;
  delete from public.fiche_partages p where p.family_id = fid and p.fin <= now() - interval '30 days';
  if p_id is not null and not exists (select 1 from public.fiche_partages p where p.id = p_id and p.member_id = p_membre) then raise exception 'Non autorisé'; end if;

  v_quoi := coalesce((select array_agg(distinct q) from jsonb_array_elements_text(p_x->'quoi') q where q in ('allergies', 'savoir', 'habitudes')), '{}');
  -- seulement des contacts de cette fiche
  v_contacts := coalesce((select array_agg(distinct k) from jsonb_array_elements_text(p_x->'contacts') k
    where exists (select 1 from jsonb_array_elements(a.prevenir) c where coalesce(c->>'m', c->>'numero') = k)), '{}');
  if not exists (select 1 from public.habitudes h where h.member_id = p_membre) then v_quoi := array_remove(v_quoi, 'habitudes'); end if;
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

create function public.mes_partages(p_family uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare moi uuid := private.my_member(p_family);
begin
  if moi is null then raise exception 'PAS_MEMBRE'; end if;
  delete from public.fiche_partages p where p.family_id = p_family and p.fin <= now() - interval '30 days';
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', p.id, 'membre', p.member_id, 'par', p.par, 'nom', p.nom, 'genre', p.genre, 'quoi', to_jsonb(p.quoi), 'contacts', to_jsonb(p.contacts),
      'fin', p.fin, 'cree', p.cree, 'ouvert_le', p.ouvert_le, 'vu_le', p.vu_le, 'bloque', p.appareil is null and p.essais >= 5, 'annonce', p.annonce, 'signale', p.signale, 'signale_le', p.signale_le) order by p.cree)
    from public.fiche_partages p left join public.allergies a on a.member_id = p.member_id join public.members m on m.id = p.member_id
    where p.family_id = p_family and (not private.partage_sante(p.quoi, p.contacts) or private.voit_allergies(a, moi))
      and (m.id = moi or (m.user_id is null and (m.managed_by = moi or private.is_admin(p_family))))), '[]'::jsonb);
end;
$$;

create function public.retirer_partage(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_membre uuid := (select p.member_id from public.fiche_partages p where p.id = p_id);
begin
  if v_membre is null then return; end if;
  perform private.gere_allergies(v_membre);
  delete from public.fiche_partages p where p.id = p_id;
end;
$$;

-- « Papa a ouvert la fiche de Noé » a été lu ; une suggestion a été vérifiée (la fiche enregistrée, ou « Ne rien changer »).
create function public.partages_vus(p_membre uuid, p_correction uuid default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.gere_allergies(p_membre);
  if p_correction is null then update public.fiche_partages p set annonce = false where p.member_id = p_membre and p.annonce;
  else update public.fiche_partages p set signale = null, signale_le = null where p.id = p_correction and p.member_id = p_membre; end if;
end;
$$;

-- La page de la personne (sans compte). Rien n'est dit de l'enfant avant le bon code, sur le bon appareil.
create function public.fiche_partagee(p_jeton text, p_appareil text, p_code text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare p public.fiche_partages; a public.allergies; h public.habitudes; e public.members; sante boolean;
begin
  if p_jeton is null or p_jeton !~ '^[0-9a-f]{64}$' or p_appareil is null or p_appareil !~ '^[0-9a-f]{48}$' then return jsonb_build_object('etat', 'ferme'); end if;
  select * into p from public.fiche_partages x where x.jeton = private.empreinte(p_jeton) for update;
  -- interrompu (il n'en reste rien), ou jamais existé : la même réponse
  if p.id is null then return jsonb_build_object('etat', 'ferme'); end if;
  if p.fin <= now() then return jsonb_build_object('etat', 'fini'); end if;
  select * into a from public.allergies x where x.member_id = p.member_id;
  sante := private.partage_sante(p.quoi, p.contacts);
  -- la personne qui l'a confiée ne voit plus cette fiche elle-même : l'accès qu'elle a donné ne vaut plus
  if sante and (a.member_id is null or not private.voit_allergies(a, p.par)) then return jsonb_build_object('etat', 'ferme'); end if;
  if p.appareil is not null and p.appareil <> private.empreinte(p_appareil) then return jsonb_build_object('etat', 'pris'); end if;
  if p.appareil is null then
    if p.essais >= 5 then return jsonb_build_object('etat', 'bloque'); end if;
    if p_code is null then return jsonb_build_object('etat', 'code'); end if;
    if private.empreinte(encode(p.jeton, 'hex') || ':' || p_code) <> p.code then
      update public.fiche_partages x set essais = x.essais + 1 where x.id = p.id;
      return case when p.essais + 1 >= 5 then jsonb_build_object('etat', 'bloque') else jsonb_build_object('etat', 'faux', 'reste', 4 - p.essais) end;
    end if;
    update public.fiche_partages x set appareil = private.empreinte(p_appareil), ouvert_le = now(), annonce = true where x.id = p.id;
  end if;
  update public.fiche_partages x set vu_le = now() where x.id = p.id;
  select * into e from public.members m where m.id = p.member_id;
  if 'habitudes' = any(p.quoi) then select * into h from public.habitudes x where x.member_id = p.member_id; end if;
  return jsonb_build_object('etat', 'oui',
    'enfant', jsonb_build_object('prenom', e.display_name, 'avatar', e.avatar, 'color', e.color),
    'de', (select m.display_name from public.members m where m.id = p.par), 'fin', p.fin, 'maj_le', coalesce(greatest(case when sante then a.updated_at end, h.updated_at), p.cree),
    'allergies', case when 'allergies' = any(p.quoi) then jsonb_build_object('statut', a.statut, 'liste', a.liste) end,
    'savoir', case when 'savoir' = any(p.quoi) then a.consigne else '' end,
    'habitudes', coalesce(h.liste, '[]'::jsonb),
    'contacts', coalesce((select jsonb_agg(jsonb_build_object('nom', coalesce(m.display_name, c.v->>'nom'), 'numero', coalesce(m.telephone, c.v->>'numero')) order by c.o)
      from jsonb_array_elements(a.prevenir) with ordinality c(v, o) left join public.members m on m.id::text = c.v->>'m'
      where coalesce(c.v->>'m', c.v->>'numero') = any(p.contacts) and (c.v ? 'numero' or m.id is not null)), '[]'::jsonb));
end;
$$;

-- « Signaler une information à corriger » : une suggestion au parent, depuis le téléphone où la fiche est ouverte. Le dernier
-- remplace le précédent ; une minute entre deux.
create function public.signaler_fiche(p_jeton text, p_appareil text, p_texte text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v text := left(btrim(coalesce(p_texte, '')), 300);
begin
  if v = '' or p_jeton is null or p_appareil is null then return false; end if;
  update public.fiche_partages p set signale = v, signale_le = now()
    where p.jeton = private.empreinte(p_jeton) and p.appareil = private.empreinte(p_appareil) and p.fin > now()
      and (p.signale_le is null or p.signale_le < now() - interval '1 minute');
  return found;
end;
$$;

-- ───── Prévenir le parent sur son iPhone ─────
create function private.fiche_prevenir() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_sorte text := case when new.annonce and not old.annonce then 'fiche' when new.signale is not null and new.signale_le is distinct from old.signale_le then 'correction' end;
begin
  if v_sorte is not null then
    begin
      perform net.http_post(url := 'https://udhxnxuhyziuiwqotgle.supabase.co/functions/v1/notifier', body := jsonb_build_object('sorte', v_sorte, 'id', new.id));
    exception when others then null;
    end;
  end if;
  return null;
end;
$$;
create trigger fiche_prevenir after update of annonce, signale_le on public.fiche_partages for each row execute function private.fiche_prevenir();
revoke all on function private.fiche_prevenir() from public, anon, authenticated;

-- Ce qu'elle dit : qui, et quelle fiche ; jamais ce qu'il y a dedans (un écran verrouillé se lit par-dessus l'épaule).
create function public.notification_fiche_a_envoyer(p_sorte text, p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare p public.fiche_partages; v_quand timestamptz; v_enfant text;
begin
  select * into p from public.fiche_partages x where x.id = p_id;
  v_quand := case p_sorte when 'fiche' then p.ouvert_le when 'correction' then p.signale_le end;
  if p.id is null or v_quand is null or v_quand < now() - interval '10 minutes' then return '[]'::jsonb; end if;
  insert into private.notifications_envoyees (cle) values (p_sorte || ':' || p_id || ':' || floor(extract(epoch from v_quand))::bigint) on conflict do nothing;
  if not found then return '[]'::jsonb; end if;
  v_enfant := (select m.display_name from public.members m where m.id = p.member_id);
  return jsonb_build_array(jsonb_build_object(
    'titre', case p_sorte when 'fiche' then p.nom || ' a ouvert la fiche' else p.nom || ' propose une modification' end,
    'corps', case p_sorte when 'fiche' then 'La fiche de ' || v_enfant || ' vient d’être consultée.' else 'Sur la fiche de ' || v_enfant || '. Appuie pour la vérifier.' end,
    'fil', 'fiche-' || p.member_id,
    'ouvrir', jsonb_build_object('ecran', 'partages', 'maison', p.family_id::text, 'enfant', p.member_id::text),
    'appareils', (select coalesce(jsonb_agg(jsonb_build_object('jeton', a.jeton, 'bac_a_sable', a.bac_a_sable)), '[]'::jsonb) from public.appareils a join public.members m on m.user_id = a.user_id where m.id = p.par)));
end;
$$;
revoke all on function public.notification_fiche_a_envoyer(text, uuid) from public, anon, authenticated;
grant execute on function public.notification_fiche_a_envoyer(text, uuid) to service_role;

revoke all on function public.partager_fiche(uuid, uuid, jsonb), public.mes_partages(uuid), public.retirer_partage(uuid), public.partages_vus(uuid, uuid), public.fiche_partagee(text, text, text), public.signaler_fiche(text, text, text) from public, anon, authenticated;
grant execute on function public.partager_fiche(uuid, uuid, jsonb), public.mes_partages(uuid), public.retirer_partage(uuid), public.partages_vus(uuid, uuid) to authenticated;
grant execute on function public.fiche_partagee(text, text, text), public.signaler_fiche(text, text, text) to anon, authenticated;
