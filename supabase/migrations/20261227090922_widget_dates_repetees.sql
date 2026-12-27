-- Le widget « Prochaines dates » compte comme l'appli (Elisa, 27 déc. : « vérifie tous les calculs, dates, widget »).
-- Il ne connaissait que « chaque semaine » et « chaque année » : un événement « chaque jour », « toutes les 2 semaines » ou « chaque
-- mois » en disparaissait dès sa première date passée. Le même calcul que src/lib/util.ts (nextOccurrence) : tous les rythmes, le 31
-- des mois plus courts, le 29 février, ce qui passe le Nouvel An, l'heure de là où il a été noté, le vrai jour des journées entières.
-- le jour de p_jour dans le mois de p_mois (le 31 : le dernier jour des mois plus courts)
create or replace function private.meme_jour(p_mois date, p_jour date)
returns date language sql immutable set search_path to '' as $$
  select p_mois + least(extract(day from p_jour)::int, extract(day from (p_mois + interval '1 month' - interval '1 day'))::int) - 1;
$$;

-- la fois en cours, ou la prochaine, sur une horloge donnée
create or replace function private.evenement_fois(p_debut timestamp, p_duree integer, p_rythme text, p_jour date)
returns timestamp language plpgsql immutable set search_path to '' as $$
declare
  d date := p_debut::date;
  h time := p_debut::time;
  a integer := extract(year from p_jour)::int;
  m date := date_trunc('month', p_jour)::date;
  pas integer := case p_rythme when 'jour' then 1 when 'semaine' then 7 when '2semaines' then 14 end;
  n date;
begin
  if p_rythme = 'annee' then
    n := private.meme_jour(make_date(a - 1, extract(month from d)::int, 1), d);
    if p_duree = 0 or n < d or n + p_duree < p_jour then n := private.meme_jour(make_date(a, extract(month from d)::int, 1), d); end if;
    if n + p_duree < p_jour then n := private.meme_jour(make_date(a + 1, extract(month from d)::int, 1), d); end if;
  elsif p_rythme is null or d >= p_jour then
    n := d;
  elsif p_rythme = 'mois' then
    n := private.meme_jour(m, d);
    if n > p_jour and private.meme_jour((m - interval '1 month')::date, d) + p_duree >= p_jour then
      n := private.meme_jour((m - interval '1 month')::date, d);
    elsif n + p_duree < p_jour then
      n := private.meme_jour((m + interval '1 month')::date, d);
    end if;
  else
    n := p_jour - (p_jour - d) % coalesce(pas, 7);
    if n + p_duree < p_jour then n := n + coalesce(pas, 7); end if;
  end if;
  return n + h;
end;
$$;

-- la même, lue à l'heure de p_ici : { le jour et l'heure ici }
create or replace function private.evenement_prochain(p_starts timestamptz, p_ends_on date, p_all_day boolean, p_rythme text, p_fuseau text, p_ici text, p_jour date)
returns table (debut timestamp, duree integer) language plpgsql stable set search_path to '' as $$
declare
  z text := p_ici;
  l timestamp := p_starts at time zone p_ici;
  u timestamp := p_starts at time zone 'UTC';
  n timestamp;
begin
  if p_all_day then
    -- une journée entière est rangée à 9 h (ou minuit) de là où on l'a notée : lue de très loin, elle changerait de jour
    if not (extract(minute from l) = 0 and extract(hour from l) in (9, 0)) then
      l := (u::date + case when extract(hour from u) >= 20 then 1 else 0 end) + time '09:00';
    end if;
  elsif p_rythme is not null and p_fuseau is not null and p_fuseau <> p_ici then
    -- ce qui revient garde son heure de là-bas toute l'année ; un fuseau inconnu ne doit pas casser le widget
    begin
      l := p_starts at time zone p_fuseau;
      z := p_fuseau;
    exception when others then null;
    end;
  end if;
  duree := greatest(0, coalesce(p_ends_on - l::date, 0));
  n := private.evenement_fois(l, duree, p_rythme, case when z = p_ici then p_jour else ((p_jour::timestamp at time zone p_ici) at time zone z)::date - 1 end);
  for i in 1..4 loop
    debut := case when z = p_ici then n else (n at time zone z) at time zone p_ici end;
    exit when z = p_ici or debut::date + duree >= p_jour;
    n := private.evenement_fois(l, duree, p_rythme, n::date + duree + 1);
  end loop;
  return next;
end;
$$;
revoke all on function private.meme_jour(date, date), private.evenement_fois(timestamp, integer, text, date), private.evenement_prochain(timestamptz, date, boolean, text, text, text, date) from public, anon, authenticated;

-- la liste du widget, avec ce calcul-là (le reste de la fonction ne bouge pas)
do $migration$
declare
  definition text := pg_get_functiondef('private.widget_etat_base(uuid,uuid)'::regprocedure);
  a integer := position('  ev as (' in definition);
  b integer := position('  select jsonb_build_object(' in definition);
  avant text := definition;
begin
  if a = 0 or b < a then raise exception 'widget_etat_base a changé'; end if;
  definition := left(definition, a - 1) || $b$  ev as (
    select e.id, e.title, e.kind, e.sticker, e.all_day, e.lieu, e.visio, e.starts_at, e.ends_on, e.fuseau,
      coalesce(e.repete, case when e.yearly then 'annee' when e.weekly then 'semaine' end) as rythme
    from public.events e
    where e.family_id = p_family
      and (e.visibilite = 'famille' or e.created_by = p_me or (e.visibilite = 'selection' and p_me = any(e.visible_par)))
  ),
  -- la fois en cours, ou la prochaine : le même calcul que l'appli
  ev3 as (
    select ev.*, coalesce(ev.rythme = 'annee', false) as yearly, f.debut, f.duree, f.debut::date as n
    from ev, jour j, ici, lateral private.evenement_prochain(ev.starts_at, ev.ends_on, ev.all_day, ev.rythme, ev.fuseau, ici.z, j.d) f
  )
$b$ || substr(definition, b);
  if definition = avant then raise exception 'rien à changer'; end if;
  execute definition;
end;
$migration$;

-- « À faire » et « Courses » : 40 lignes en tout, les plus anciennes d'abord. Avec quarante articles sur la liste, les tâches
-- disparaissaient du widget (« Tout est fait ! ») et le compte s'arrêtait à 40. Maintenant 80 de chaque, et les tâches dans l'ordre
-- de « La semaine de la famille » et de Siri : ce qui a une date d'abord, puis les dernières ajoutées. « Aujourd'hui » est celui du
-- téléphone, pas toujours celui de Paris.
do $migration$
declare
  definition text := pg_get_functiondef('private.widget_etat(uuid,uuid)'::regprocedure);
  a integer := position('|| jsonb_build_object(''liste'', (' in definition);
  b integer := position('|| jsonb_build_object(''serie''' in definition);
begin
  if a = 0 or b < a then raise exception 'widget_etat a changé'; end if;
  execute left(definition, a - 1) || $b$|| jsonb_build_object('liste', (
    select coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'k', i.kind, 't', i.title, 'p', i.assigned_to,
      'v', coalesce(i.visibilite, 'famille'),
      'a', case when cardinality(i.aussi_a) > 0 then to_jsonb(i.aussi_a) end) order by i.rang, i.kind desc), '[]'::jsonb)
    from (
      select i.*, row_number() over (partition by i.kind order by
        case when i.kind = 'tache' then i.echeance end nulls last, case when i.kind = 'tache' then i.heure end nulls last,
        case when i.kind = 'tache' then i.created_at end desc, i.created_at) as rang
      from public.list_items i
      where i.family_id = p_family and not i.done
        and (i.visibilite = 'famille' or (p_me in (i.created_by, i.assigned_to) or p_me = any (i.aussi_a)) or (i.visibilite = 'selection' and p_me = any (i.visible_par)))
        and not (i.serie is not null and i.repete is not null and i.echeance > (now() at time zone private.widget_fuseau_de(p_me))::date)
    ) i where i.rang <= 80
  ))
     $b$ || substr(definition, b);
end;
$migration$;
