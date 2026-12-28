-- Le calendrier scolaire de chaque enfant (Elisa, 28 déc., lot C : « il ne faut surtout pas que le système scolaire français soit la
-- référence obligatoire »). Un par enfant : son pays, sa région, son école, le début de son année, ses vacances et ses jours de fermeture.
-- C'est la seule source : l'emploi du temps, l'agenda, les rappels et la garde alternée le lisent. Un planning de garde validé, lui, garde les
-- dates sur lesquelles les deux parents se sont mis d'accord : les changer passe par une demande, et ne touche jamais les nuits passées.

create table if not exists public.calendriers_ecole (
  member_id uuid primary key references public.members(id) on delete cascade,
  family_id uuid not null references public.families(id) on delete cascade,
  pays text not null check (pays ~ '^[A-Z]{2}$'),
  region text check (char_length(region) between 1 and 60),
  etablissement text check (char_length(etablissement) between 1 and 80),
  -- le mois et le jour où commence l'année scolaire (09-01 en France, 04-01 au Japon), et les jours d'école (1 lundi … 7 dimanche)
  debut text not null default '09-01' check (debut ~ '^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$'),
  jours text not null default '12345' check (jours ~ '^[1-7]{1,7}$'),
  periodes jsonb not null default '[]',
  -- les dates officielles que le parent a retirées ou récrites : la prochaine lecture ne les remet pas
  ecartes text[] not null default '{}' check (cardinality(ecartes) <= 80),
  lu_at timestamptz, maj_at timestamptz not null default now(), maj_par uuid references public.members(id) on delete set null
);
create index if not exists calendriers_ecole_family on public.calendriers_ecole (family_id);
create index if not exists calendriers_ecole_par on public.calendriers_ecole (maj_par);
alter table public.calendriers_ecole enable row level security;
revoke all on public.calendriers_ecole from public, anon, authenticated;
grant select on public.calendriers_ecole to authenticated;
drop policy if exists calendriers_ecole_lire on public.calendriers_ecole;
-- les mêmes yeux que l'emploi du temps ; on n'y écrit que par regler_calendrier_ecole
create policy calendriers_ecole_lire on public.calendriers_ecole for select to authenticated
  using (private.is_member(family_id) and member_id = any (coalesce((select private.cours_visibles()), '{}'::uuid[])));

-- des vacances (« vacances ») ou un jour sans école (« ferme ») : le premier jour sans classe, et celui de la reprise
create or replace function private.periodes_valables(p jsonb, p_max int default 80) returns boolean language plpgsql immutable set search_path = '' as $$
begin
  if jsonb_typeof(p) is distinct from 'array' or jsonb_array_length(p) > p_max or pg_column_size(p) > 16000 then return false; end if;
  return not exists (select 1 from jsonb_array_elements(p) v where not coalesce(jsonb_typeof(v) = 'object' and private.deux_jour(v ->> 'debut') and private.deux_jour(v ->> 'fin')
    and v ->> 'fin' > v ->> 'debut' and v ->> 'debut' >= '2020-01-01' and v ->> 'fin' < '2045-01-01' and (v ->> 'fin')::date - (v ->> 'debut')::date <= 150
    and char_length(coalesce(v ->> 'nom', '')) <= 80 and coalesce(v ->> 'genre', 'vacances') in ('vacances', 'ferme') and coalesce(v ->> 'de', 'moi') in ('officiel', 'moi', 'import'), false));
exception when others then return false;
end $$;
create or replace function private.fuseau_valable(p text) returns boolean language sql stable set search_path = '' as $$
  select p ~ '^[A-Z][A-Za-z]+/[A-Za-z0-9_+/-]+$' and exists (select 1 from pg_catalog.pg_timezone_names z where z.name = p)
$$;
create or replace function private.annee_ecole(p_jour date, p_debut text) returns int language sql immutable set search_path = '' as $$
  select extract(year from p_jour)::int - (to_char(p_jour, 'MM-DD') < coalesce(p_debut, '09-01'))::int
$$;

-- ───── Une seule fiche pour ses deux maisons ─────
-- L'autre maison reçoit les dates, le pays et la région ; le nom de l'école reste dans la maison qui l'a écrit.
create or replace function private.calendrier_copier(p_de uuid, p_vers uuid) returns void language sql security definer set search_path = '' as $$
  insert into public.calendriers_ecole as c (member_id, family_id, pays, region, debut, jours, periodes, ecartes, lu_at, maj_at)
    select m.id, m.family_id, s.pays, s.region, s.debut, s.jours, s.periodes, s.ecartes, s.lu_at, s.maj_at from public.calendriers_ecole s, public.members m where s.member_id = p_de and m.id = p_vers
  on conflict (member_id) do update set pays = excluded.pays, region = excluded.region, debut = excluded.debut, jours = excluded.jours, periodes = excluded.periodes, ecartes = excluded.ecartes, lu_at = excluded.lu_at, maj_at = excluded.maj_at, maj_par = null
$$;
-- ses deux maisons viennent d'être reliées : la fiche la plus récente vaut pour les deux
create or replace function private.calendrier_relier() returns trigger language plpgsql security definer set search_path = '' as $$
declare a timestamptz; b timestamptz;
begin
  if new.b_enfant is null or (tg_op = 'UPDATE' and new.b_enfant is not distinct from old.b_enfant) then return null; end if;
  select maj_at into a from public.calendriers_ecole where member_id = new.a_enfant;
  select maj_at into b from public.calendriers_ecole where member_id = new.b_enfant;
  if a is not null and (b is null or a >= b) then perform private.calendrier_copier(new.a_enfant, new.b_enfant);
  elsif b is not null then perform private.calendrier_copier(new.b_enfant, new.a_enfant); end if;
  return null;
end $$;
drop trigger if exists calendrier_relier on public.deux_maisons;
create trigger calendrier_relier after insert or update of b_enfant on public.deux_maisons for each row execute function private.calendrier_relier();

-- p_x : la fiche entière (null : on l'efface) ; p_vu : la version que j'avais sous les yeux
create or replace function public.regler_calendrier_ecole(p_membre uuid, p_x jsonb, p_vu timestamptz default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare m public.members; v public.calendriers_ecole; e public.deux_maisons; l public.deux_parents; v_double uuid;
begin
  select * into m from public.members where id = p_membre;
  if m.id is null or private.my_member(m.family_id) is null then raise exception 'PAS_MEMBRE'; end if;
  if not (p_membre = any (private.cours_modifiables())) then raise exception 'PAS_AUTORISE'; end if;
  -- relié à son autre maison : ces dates comptent pour la garde, seul le parent qui la partage les change
  select * into e from public.deux_maisons where p_membre in (a_enfant, b_enfant);
  if e.id is not null then
    select * into l from public.deux_parents where id = e.lien;
    if private.deux_cote(l) is distinct from (case p_membre when e.a_enfant then 'a' else 'b' end) then raise exception 'PARENT_SEUL'; end if;
    v_double := case p_membre when e.a_enfant then e.b_enfant else e.a_enfant end;
  end if;
  perform pg_advisory_xact_lock(hashtextextended('calendrier' || least(p_membre, coalesce(v_double, p_membre))::text, 0));
  select * into v from public.calendriers_ecole where member_id = p_membre;
  if v.member_id is not null and v.maj_at is distinct from p_vu then raise exception 'CHANGE'; end if;
  if p_x is null then delete from public.calendriers_ecole where member_id in (p_membre, v_double); return null; end if;
  if jsonb_typeof(p_x) <> 'object' or not private.periodes_valables(p_x -> 'periodes') or jsonb_typeof(coalesce(p_x -> 'ecartes', '[]')) <> 'array' or pg_column_size(p_x) > 24000 then raise exception 'CONTENU'; end if;
  insert into public.calendriers_ecole as c (member_id, family_id, pays, region, etablissement, debut, jours, periodes, ecartes, lu_at, maj_par)
    values (p_membre, m.family_id, p_x ->> 'pays', nullif(btrim(p_x ->> 'region'), ''), nullif(btrim(p_x ->> 'etablissement'), ''), coalesce(p_x ->> 'debut', '09-01'), coalesce(p_x ->> 'jours', '12345'),
      p_x -> 'periodes', coalesce((select array_agg(left(j, 40)) from jsonb_array_elements_text(coalesce(p_x -> 'ecartes', '[]')) j), '{}'), least((p_x ->> 'lu_at')::timestamptz, now()), private.my_member(m.family_id))
  on conflict (member_id) do update set pays = excluded.pays, region = excluded.region, etablissement = excluded.etablissement, debut = excluded.debut, jours = excluded.jours, periodes = excluded.periodes,
    ecartes = excluded.ecartes, lu_at = excluded.lu_at, maj_par = excluded.maj_par, maj_at = clock_timestamp() returning * into v;
  if v_double is not null then perform private.calendrier_copier(p_membre, v_double); end if;
  return to_jsonb(v);
end $$;
revoke all on function public.regler_calendrier_ecole(uuid, jsonb, timestamptz) from public, anon;
grant execute on function public.regler_calendrier_ecole(uuid, jsonb, timestamptz) to authenticated, service_role;

-- ───── La garde : rien de rétroactif, rien sans l'accord de l'autre ─────
-- les plannings remplacés : jusqu'à quel jour chacun a valu (`au` : le premier jour du suivant)
alter table public.deux_maisons add column if not exists passes jsonb not null default '[]';

create or replace function private.deux_sans_periodes(r jsonb) returns jsonb language sql immutable set search_path = '' as $$
  select case when r ? 'ecole' then jsonb_set(r, '{ecole}', (r -> 'ecole') - 'periodes') else r end
$$;
-- ce que l'enfant a de scolaire, pour proposer un planning (sans le nom de l'école) ; à défaut, l'ancienne zone de la maison
create or replace function private.deux_calendrier(p_enfant uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce((select jsonb_build_object('pays', c.pays, 'region', c.region, 'debut', c.debut, 'jours', c.jours, 'periodes', c.periodes) from public.calendriers_ecole c where c.member_id = p_enfant),
    (select jsonb_build_object('pays', 'FR', 'region', r.zone) from public.members m join public.cours_reglages r on r.family_id = m.family_id where m.id = p_enfant and r.zone is not null))
$$;
revoke all on function private.periodes_valables(jsonb, int), private.fuseau_valable(text), private.annee_ecole(date, text), private.calendrier_copier(uuid, uuid), private.calendrier_relier(), private.deux_sans_periodes(jsonb), private.deux_calendrier(uuid) from public, anon, authenticated;

-- (Seuls quelques morceaux changent dans des fonctions qui tournent : chacune est relue d'abord, et une fonction qui n'a plus la forme
-- attendue arrête tout, sans rien changer.)
do $migration$
declare x record; d text; n int;
begin
  for x in select * from (values
    -- un planning porte maintenant les dates de l'école et l'heure du pays où se fait le relais
    (1, 'private.deux_contenu(text,jsonb)', $q$when 'rythme' then 4000$q$, $q$when 'rythme' then 20000$q$),
    (2, 'private.deux_contenu(text,jsonb)', $q$private.deux_dates_valables(c -> 'dates'), false);$q$, $q$private.deux_dates_valables(c -> 'dates')
      and (not c ? 'fuseau' or private.fuseau_valable(c ->> 'fuseau'))
      and (not c ? 'ecole' or (c #>> '{ecole,pays}' ~ '^[A-Z]{2}$' and coalesce(c #>> '{ecole,debut}', '09-01') ~ '^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$' and coalesce(c #>> '{ecole,jours}', '12345') ~ '^[1-7]{1,7}$'
        and char_length(coalesce(c #>> '{ecole,region}', '')) <= 60 and not (c -> 'ecole') ? 'etablissement' and private.periodes_valables(c #> '{ecole,periodes}', 60))), false);$q$),
    -- le fuseau du passage : celui du planning en place, sinon celui de la maison qui a relié l'enfant
    (3, 'private.deux_proposer(uuid,text,text,jsonb)', $q$  if p_genre = 'echange' and$q$, $q$  if p_genre = 'rythme' and not v_contenu ? 'fuseau' then
    select v_contenu || jsonb_strip_nulls(jsonb_build_object('fuseau', coalesce(e.rythme ->> 'fuseau', f.fuseau))) into v_contenu from public.deux_maisons e join public.deux_parents l on l.id = e.lien join public.families f on f.id = l.a_family where e.id = p_enfant;
  end if;
  if p_genre = 'echange' and$q$),
    (4, 'private.deux_repondre(uuid,text,uuid,boolean)', $q$then update public.deux_maisons set rythme = v.contenu where id = p_enfant; end if;$q$, $q$then
    -- l'ancien planning reste vrai jusqu'à hier : les nuits déjà passées ne changent pas
    update public.deux_maisons e set rythme = v.contenu, vacances = coalesce(v.contenu #> '{ecole,periodes}', e.vacances),
      passes = case when e.rythme is null or e.passes -> -1 ->> 'au' >= j.auj then e.passes
        else (case when jsonb_array_length(e.passes) >= 12 then e.passes - 0 else e.passes end) || jsonb_build_object('au', j.auj, 'rythme', private.deux_sans_periodes(e.rythme), 'vacances', e.vacances) end
      from public.deux_parents l, lateral (select ((now() at time zone coalesce(v.contenu ->> 'fuseau', private.fuseau_de(l.a_family)))::date)::text auj) j where e.id = p_enfant and l.id = e.lien;
    -- l'enfant n'avait pas encore de calendrier scolaire : celui que les parents viennent d'accepter
    if v.contenu ? 'ecole' then
      insert into public.calendriers_ecole (member_id, family_id, pays, region, debut, jours, periodes)
        select m.id, m.family_id, v.contenu #>> '{ecole,pays}', nullif(v.contenu #>> '{ecole,region}', ''), coalesce(v.contenu #>> '{ecole,debut}', '09-01'), coalesce(v.contenu #>> '{ecole,jours}', '12345'), v.contenu #> '{ecole,periodes}'
        from public.deux_maisons e join public.members m on m.id in (e.a_enfant, e.b_enfant) where e.id = p_enfant on conflict (member_id) do nothing;
    end if;
  end if;$q$),
    -- une ancienne version de l'appli remplaçait les vacances sans rien demander : plus sur un planning validé
    (5, 'public.deux_agir(uuid,text,jsonb)', $q$    update public.deux_maisons set vacances = p_x -> 'vacances' where id = p_enfant;$q$, $q$    if e.rythme is not null and e.vacances <> '[]' and e.vacances is distinct from p_x -> 'vacances' then raise exception 'ACCORD'; end if;
    update public.deux_maisons set vacances = p_x -> 'vacances' where id = p_enfant;$q$),
    (6, 'private.deux_etat(public.deux_parents,public.deux_maisons,text,boolean)', $q$'rythme', e.rythme, 'vacances', e.vacances,$q$, $q$'rythme', e.rythme, 'vacances', e.vacances, 'passes', e.passes,
    'fuseau', coalesce(e.rythme ->> 'fuseau', (select f.fuseau from public.families f where f.id = l.a_family)), 'fuseaux', jsonb_strip_nulls(jsonb_build_object('a', (select f.fuseau from public.families f where f.id = l.a_family), 'b', (select f.fuseau from public.families f where f.id = l.b_family))),
    'calendrier', case when p_decide then private.deux_calendrier(e.a_enfant) end,$q$),
    -- la nuit d'un jour passé, avec le planning d'alors ; et l'année scolaire du pays de l'enfant
    (7, 'private.deux_nuit(public.deux_maisons,date)', $q$  if r is null then return null; end if;$q$, $q$  if r is null then return null; end if;
  for v in select z from jsonb_array_elements(e.passes) z loop
    if j < (v ->> 'au')::date then r := v -> 'rythme'; e.vacances := v -> 'vacances'; exit; end if;
  end loop;$q$),
    (8, 'private.deux_nuit(public.deux_maisons,date)', $q$(extract(year from (v ->> 'debut')::date - interval '8 months')::int - (r ->> 'annee')::int)$q$, $q$(private.annee_ecole((v ->> 'debut')::date, r #>> '{ecole,debut}') - (r ->> 'annee')::int)$q$),
    -- le document : les jours d'une période sont ceux du pays du planning (Paris pour les anciens)
    (9, 'private.deux_tout(uuid)', $q$'cree', e.created_at, 'rythme', e.rythme,$q$, $q$'cree', e.created_at, 'rythme', e.rythme, 'fuseau', coalesce(e.rythme ->> 'fuseau', (select f.fuseau from public.families f where f.id = l.a_family)),$q$),
    (10, 'private.deux_periode(jsonb,date,date)', $q$p_du::timestamp at time zone 'Europe/Paris'$q$, $q$p_du::timestamp at time zone coalesce(p ->> 'fuseau', 'Europe/Paris')$q$),
    (11, 'private.deux_periode(jsonb,date,date)', $q$(p_au + 1)::timestamp at time zone 'Europe/Paris'$q$, $q$(p_au + 1)::timestamp at time zone coalesce(p ->> 'fuseau', 'Europe/Paris')$q$),
    (12, 'public.agenda_enfant(text)', $q$'fuseau', private.fuseau_de(l.a_family),$q$, $q$'fuseau', coalesce(e.rythme ->> 'fuseau', private.fuseau_de(l.a_family)), 'passes', e.passes,$q$),
    -- le widget déjà sur les téléphones compte l'année à partir de septembre : ailleurs, on lui donne les nuits partagées toutes faites
    (13, 'private.widget_deux(uuid,uuid)', $q$'rythme', e.rythme,$q$, $q$'rythme', private.deux_sans_periodes(e.rythme),$q$),
    (14, 'private.widget_deux(uuid,uuid)', $q$'echanges', private.deux_echanges(e),$q$, $q$'echanges', case when e.rythme ->> 'vacances' = 'moitie' and exists (select 1 from jsonb_array_elements(e.vacances) z where private.annee_ecole((z ->> 'debut')::date, e.rythme #>> '{ecole,debut}') <> private.annee_ecole((z ->> 'debut')::date, null))
          then coalesce((select jsonb_agg(jsonb_build_object('pour', private.deux_nuit(e, s.j), 'prend', s.j, 'rend', null) order by s.j) from (select distinct g::date j from jsonb_array_elements(e.vacances) z, generate_series(greatest((z ->> 'debut')::date - 1, current_date - 2), least((z ->> 'fin')::date - 2, current_date + 150), interval '1 day') g where (z ->> 'fin')::date - (z ->> 'debut')::date >= 10) s), '[]'::jsonb) else '[]'::jsonb end || private.deux_echanges(e),$q$)
  ) t(n, f, avant, apres) order by n loop
    d := pg_get_functiondef(x.f::regprocedure);
    n := (length(d) - length(replace(d, x.avant, ''))) / length(x.avant);
    if n <> 1 then raise exception 'FORME % % %', x.n, x.f, n; end if;
    execute replace(d, x.avant, x.apres);
  end loop;
end $migration$;

-- ───── Le fuseau d'une maison : jamais changé sans qu'on l'ait voulu ─────
-- p_avant : le fuseau que la personne a vu et accepté de remplacer. Sans lui (ou s'il a changé entre-temps), la maison garde le sien : un
-- responsable en voyage, un ancien téléphone, une adresse « Maison » posée en vacances n'y peuvent rien.
drop function if exists public.regler_fuseau(uuid, text, boolean);
create or replace function public.regler_fuseau(p_family uuid, p_fuseau text, p_detecte boolean default false, p_avant text default null) returns text
language plpgsql security definer set search_path = '' as $$
declare avant text;
begin
  if private.my_member(p_family) is null then raise exception 'PAS_MEMBRE'; end if;
  select f.fuseau into avant from public.families f where f.id = p_family for update;
  if not private.is_admin(p_family) then
    if coalesce(p_detecte, false) then return avant; end if;
    raise exception 'Non autorisé';
  end if;
  if avant is not distinct from p_fuseau or (coalesce(p_detecte, false) and avant is not null) or not coalesce(private.fuseau_valable(p_fuseau), false) then return avant; end if;
  if avant is not null and p_avant is distinct from avant then raise exception 'CONFIRMER'; end if;
  -- les plannings de garde validés gardent l'heure sur laquelle les parents se sont mis d'accord
  if avant is not null then update public.deux_maisons e set rythme = e.rythme || jsonb_build_object('fuseau', avant) from public.deux_parents l where l.id = e.lien and l.a_family = p_family and e.rythme is not null and not e.rythme ? 'fuseau'; end if;
  update public.families set fuseau = p_fuseau where id = p_family;
  return p_fuseau;
end $$;
revoke all on function public.regler_fuseau(uuid, text, boolean, text) from public, anon;
grant execute on function public.regler_fuseau(uuid, text, boolean, text) to authenticated, service_role;
