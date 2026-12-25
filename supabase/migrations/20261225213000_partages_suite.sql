-- « Gérer les partages », la suite (Elisa, 25 déc. au soir) : suspendre un accès sans l'effacer, et son historique.
--  · suspendu : la page ne montre plus rien et n'accepte ni code ni suggestion, tout de suite ; rétabli, le même lien, le même
--    code et le même téléphone remarchent ;
--  · l'historique : ouvertures, visites (une ligne par demi-heure au plus) et ce que le parent a changé. Il est écrit par la
--    base, jamais par l'appli ; il ne dit rien du contenu, et il part avec le partage (arrêté, ou fini depuis 30 jours).
alter table public.fiche_partages add column suspendu_le timestamptz;

create table public.fiche_journal (
  id bigint generated always as identity primary key,
  partage_id uuid not null references public.fiche_partages(id) on delete cascade,
  quoi text not null check (quoi in ('cree', 'ouverte', 'lue', 'code', 'lien', 'prolonge', 'modifie', 'pause', 'reprise', 'bloque', 'suggestion')),
  le timestamptz not null default now()
);
create index fiche_journal_partage on public.fiche_journal(partage_id, id desc);
alter table public.fiche_journal enable row level security;
revoke all on public.fiche_journal from public, anon, authenticated;

create function private.fiche_journal_noter() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v text[] := '{}';
begin
  if tg_op = 'INSERT' then v := array['cree'];
  else
    if new.jeton <> old.jeton then v := v || 'lien'::text; elsif new.code <> old.code then v := v || 'code'::text; end if;
    if new.fin > old.fin then v := v || 'prolonge'::text; end if;
    if new.fin < old.fin or not (new.quoi @> old.quoi and new.quoi <@ old.quoi and new.contacts @> old.contacts and new.contacts <@ old.contacts) then v := v || 'modifie'::text; end if;
    if old.suspendu_le is null and new.suspendu_le is not null then v := v || 'pause'::text; end if;
    if old.suspendu_le is not null and new.suspendu_le is null then v := v || 'reprise'::text; end if;
    if old.essais < 5 and new.essais >= 5 then v := v || 'bloque'::text; end if;
    if new.signale is not null and new.signale_le is distinct from old.signale_le then v := v || 'suggestion'::text; end if;
    if old.appareil is null and new.appareil is not null then v := v || 'ouverte'::text;
    elsif new.vu_le is not null and new.vu_le is distinct from old.vu_le
      and not exists (select 1 from public.fiche_journal j where j.partage_id = new.id and j.quoi in ('ouverte', 'lue') and j.le > now() - interval '30 minutes') then v := v || 'lue'::text; end if;
  end if;
  if cardinality(v) = 0 then return null; end if;
  insert into public.fiche_journal(partage_id, quoi) select new.id, q from unnest(v) q;
  delete from public.fiche_journal j where j.partage_id = new.id and j.id not in (select k.id from public.fiche_journal k where k.partage_id = new.id order by k.id desc limit 100);
  return null;
end;
$$;
revoke all on function private.fiche_journal_noter() from public, anon, authenticated;
create trigger fiche_journal_noter after insert or update on public.fiche_partages for each row execute function private.fiche_journal_noter();

create function public.suspendre_partage(p_id uuid, p_oui boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare v_membre uuid := (select p.member_id from public.fiche_partages p where p.id = p_id);
begin
  if v_membre is null then raise exception 'Non autorisé'; end if;
  perform private.gere_allergies(v_membre);
  update public.fiche_partages p set suspendu_le = case when p_oui then coalesce(p.suspendu_le, now()) end where p.id = p_id;
end;
$$;

create function public.historique_partage(p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare p public.fiche_partages; moi uuid;
begin
  select * into p from public.fiche_partages x where x.id = p_id;
  if p.id is null then raise exception 'Non autorisé'; end if;
  moi := private.gere_allergies(p.member_id);
  if not private.voit_partage(p, moi) then raise exception 'Non autorisé'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('quoi', j.quoi, 'le', j.le) order by j.id desc) from public.fiche_journal j where j.partage_id = p_id), '[]'::jsonb);
end;
$$;

-- La liste dit aussi ce qui est suspendu, et ne montre que les accès dont on voit le contenu (20261225212000_habitudes_privees.sql).
create or replace function public.mes_partages(p_family uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare moi uuid := private.my_member(p_family);
begin
  if moi is null then raise exception 'PAS_MEMBRE'; end if;
  delete from public.fiche_partages p where p.family_id = p_family and p.fin <= now() - interval '30 days';
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', p.id, 'membre', p.member_id, 'par', p.par, 'nom', p.nom, 'genre', p.genre, 'quoi', to_jsonb(p.quoi), 'contacts', to_jsonb(p.contacts),
      'fin', p.fin, 'cree', p.cree, 'ouvert_le', p.ouvert_le, 'vu_le', p.vu_le, 'bloque', p.appareil is null and p.essais >= 5, 'pause', p.suspendu_le is not null, 'annonce', p.annonce, 'signale', p.signale, 'signale_le', p.signale_le) order by p.cree)
    from public.fiche_partages p join public.members m on m.id = p.member_id
    where p.family_id = p_family and private.voit_partage(p, moi)
      and (m.id = moi or (m.user_id is null and (m.managed_by = moi or private.is_admin(p_family))))), '[]'::jsonb);
end;
$$;

-- La page : la même qu'avant, avec l'accès suspendu (dit avant tout le reste : ni code essayé, ni visite notée).
create or replace function public.fiche_partagee(p_jeton text, p_appareil text, p_code text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare p public.fiche_partages; a public.allergies; h public.habitudes; e public.members; sante boolean;
begin
  if p_jeton is null or p_jeton !~ '^[0-9a-f]{64}$' or p_appareil is null or p_appareil !~ '^[0-9a-f]{48}$' then return jsonb_build_object('etat', 'ferme'); end if;
  select * into p from public.fiche_partages x where x.jeton = private.empreinte(p_jeton) for update;
  -- arrêté (il n'en reste rien), ou jamais existé : la même réponse
  if p.id is null then return jsonb_build_object('etat', 'ferme'); end if;
  if p.fin <= now() then return jsonb_build_object('etat', 'fini'); end if;
  if p.suspendu_le is not null then return jsonb_build_object('etat', 'pause'); end if;
  select * into a from public.allergies x where x.member_id = p.member_id;
  sante := private.partage_sante(p.quoi, p.contacts);
  -- ses habitudes : tant que la personne qui les a confiées les voit elle-même
  if 'habitudes' = any(p.quoi) then select * into h from public.habitudes x where x.member_id = p.member_id and private.voit_habitudes(x, p.par); end if;
  -- la personne qui l'a confiée ne voit plus cette fiche elle-même : l'accès qu'elle a donné ne vaut plus
  if (sante and (a.member_id is null or not private.voit_allergies(a, p.par))) or (not sante and h.member_id is null) then return jsonb_build_object('etat', 'ferme'); end if;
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

create or replace function public.signaler_fiche(p_jeton text, p_appareil text, p_texte text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v text := left(btrim(coalesce(p_texte, '')), 300);
begin
  if v = '' or p_jeton is null or p_appareil is null then return false; end if;
  update public.fiche_partages p set signale = v, signale_le = now()
    where p.jeton = private.empreinte(p_jeton) and p.appareil = private.empreinte(p_appareil) and p.fin > now() and p.suspendu_le is null
      and (p.signale_le is null or p.signale_le < now() - interval '1 minute');
  return found;
end;
$$;

revoke all on function public.suspendre_partage(uuid, boolean), public.historique_partage(uuid) from public, anon;
grant execute on function public.suspendre_partage(uuid, boolean), public.historique_partage(uuid) to authenticated;
