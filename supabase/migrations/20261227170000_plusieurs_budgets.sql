-- Plusieurs budgets (Elisa, 27 déc. : « est-ce qu'il y aurait pas plusieurs budgets, genre budget vacances… on pourra créer des budgets en fait »).
--  · le budget de la maison reste ce qu'il était (table budgets, un par maison, au mois) ;
--  · à côté, chacun peut en créer d'autres : un nom, une image, un montant facultatif, en tout ou chaque mois, et ceux qui le voient ;
--  · une dépense est dans un seul budget : `enveloppe` (null : la maison). Ce qui est dans « Vacances » ne compte pas dans le mois de la maison ;
--  · les mêmes droits partout : voir par le choix de celui qui l'a créé ; « moi uniquement » ne se voit que de son auteur ;
--  · fini : on le range (range_le), ses dépenses restent ; ou on le supprime, avec elles.
-- L'appli d'avant continue de marcher : lire_budget ne rend que la maison, noter_depense sans p_enveloppe note dans la maison.
create table public.enveloppes (
  id uuid primary key,
  family_id uuid not null references public.families(id) on delete cascade,
  nom text not null check (char_length(btrim(nom)) between 1 and 30),
  -- le nom d'une image de l'appli (src/lib/enveloppes.ts) ; inconnue, elle montre la tirelire
  image text not null default 'tirelire' check (image ~ '^[a-z0-9-]{1,30}$'),
  -- ce qu'on se donne, en centièmes ; facultatif
  montant bigint check (montant between 100 and 100000000000),
  -- vrai : il repart de zéro chaque mois ; faux : en tout, pour un projet
  mensuel boolean not null default false,
  visibilite text not null default 'prive' check (visibilite in ('famille', 'prive', 'selection')),
  visible_par uuid[] not null default '{}',
  created_by uuid references public.members(id) on delete set null,
  range_le timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index enveloppes_famille on public.enveloppes(family_id, created_at);
create index enveloppes_auteur on public.enveloppes(created_by);
alter table public.depenses add column enveloppe uuid references public.enveloppes(id) on delete cascade;
alter table public.depenses_mensuelles add column enveloppe uuid references public.enveloppes(id) on delete cascade;
create index depenses_enveloppe on public.depenses(enveloppe, jour desc) where enveloppe is not null;
create index depenses_mensuelles_enveloppe on public.depenses_mensuelles(enveloppe) where enveloppe is not null;
alter table public.enveloppes enable row level security;
revoke all on public.enveloppes from public, anon, authenticated;

create function private.voit_enveloppe(e public.enveloppes, moi uuid) returns boolean
language sql immutable set search_path = '' as $$
  select e.id is not null and moi is not null and (e.created_by = moi or e.visibilite = 'famille' or (e.visibilite = 'selection' and moi = any(e.visible_par)));
$$;
create function private.regle_enveloppe(e public.enveloppes, moi uuid) returns boolean
language sql immutable set search_path = '' as $$
  select coalesce(e.created_by = moi, private.voit_enveloppe(e, moi));
$$;
create function private.mon_enveloppe(eid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.enveloppes e where e.id = eid and private.voit_enveloppe(e, private.my_member(e.family_id)));
$$;
revoke all on function private.voit_enveloppe(public.enveloppes, uuid), private.regle_enveloppe(public.enveloppes, uuid) from public, anon, authenticated;
revoke all on function private.mon_enveloppe(uuid) from public, anon;
grant execute on function private.mon_enveloppe(uuid) to authenticated;
grant select on public.enveloppes to authenticated;
create policy "ceux qui voient ce budget" on public.enveloppes for select to authenticated using (private.mon_enveloppe(id));
alter publication supabase_realtime add table public.enveloppes;

-- Avant de supprimer un budget : ce que les autres y ont noté « moi uniquement » leur reste (dans la maison, toujours à eux seuls) ;
-- `tout` : ce qu'ils y ont noté en commun aussi, sans que personne d'autre le voie.
create function private.vider_enveloppe(p_id uuid, p_moi uuid, p_tout boolean) returns void
language sql security definer set search_path = '' as $$
  update public.depenses_mensuelles x set enveloppe = null, prive = true where x.enveloppe = p_id and x.created_by <> p_moi and (x.prive or p_tout);
  update public.depenses x set enveloppe = null, prive = true where x.enveloppe = p_id and x.created_by <> p_moi and (x.prive or p_tout);
$$;
revoke all on function private.vider_enveloppe(uuid, uuid, boolean) from public, anon, authenticated;

-- Le créer, ou le changer. Ceux qui le voient changent son nom, son image, son montant ; celui qui l'a créé, aussi qui le voit.
-- p_visibilite null : on n'y touche pas (à la création : pour soi seul).
create function public.garder_enveloppe(p_family uuid, p_id uuid, p_nom text, p_image text, p_montant bigint, p_mensuel boolean, p_visibilite text, p_visible_par uuid[]) returns void
language plpgsql security definer set search_path = '' as $$
declare moi uuid := private.my_member(p_family); e public.enveloppes; voient uuid[]; acces text := p_visibilite; propre text := left(btrim(coalesce(p_nom, '')), 30);
begin
  if moi is null then raise exception 'PAS_MEMBRE'; end if;
  if propre = '' then raise exception 'NOM_INVALIDE'; end if;
  if p_montant is not null and p_montant not between 100 and 100000000000 then raise exception 'TOTAL_INVALIDE'; end if;
  if acces is not null and acces not in ('famille', 'prive', 'selection') then raise exception 'ACCES_INVALIDE'; end if;
  select * into e from public.enveloppes x where x.id = p_id for update;
  voient := case when acces = 'selection' then coalesce((select array_agg(m.id) from public.members m where m.family_id = p_family and m.user_id is not null and m.id <> coalesce(e.created_by, moi) and m.id = any(p_visible_par)), '{}') else '{}' end;
  -- une sélection vide n'ouvre jamais le budget à toute la maison
  if acces = 'selection' and voient = '{}' then acces := 'prive'; end if;
  if e.id is null then
    if (select count(*) from public.enveloppes x where x.family_id = p_family) >= 100 then raise exception 'TROP'; end if;
    insert into public.enveloppes(id, family_id, nom, image, montant, mensuel, visibilite, visible_par, created_by)
      values (p_id, p_family, propre, coalesce(p_image, 'tirelire'), p_montant, coalesce(p_mensuel, false), coalesce(acces, 'prive'), voient, moi);
    return;
  end if;
  if e.family_id <> p_family or not coalesce(private.voit_enveloppe(e, moi), false) then raise exception 'Non autorisé'; end if;
  if acces is not null and not coalesce(private.regle_enveloppe(e, moi), false) then raise exception 'Non autorisé'; end if;
  update public.enveloppes set nom = propre, image = coalesce(p_image, image), montant = p_montant, mensuel = coalesce(p_mensuel, mensuel),
    visibilite = coalesce(acces, visibilite), visible_par = case when acces is null then visible_par else voient end,
    created_by = case when acces is null then created_by else coalesce(created_by, moi) end, updated_at = clock_timestamp() where id = p_id;
  -- (celui qui ne le voit plus n'est pas prévenu par sa ligne : il relit avec la maison)
  if acces is not null then perform private.budget_signal(p_family); end if;
end;
$$;

-- Fini (ou ressorti). Rangé, ce qui s'y remettait chaque mois s'arrête.
create function public.ranger_enveloppe(p_id uuid, p_ranger boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare e public.enveloppes;
begin
  select * into e from public.enveloppes x where x.id = p_id for update;
  if e.id is null then return; end if;
  if not coalesce(private.voit_enveloppe(e, private.my_member(e.family_id)), false) then raise exception 'Non autorisé'; end if;
  if p_ranger then delete from public.depenses_mensuelles x where x.enveloppe = p_id; end if;
  update public.enveloppes set range_le = case when p_ranger then coalesce(range_le, now()) end, updated_at = clock_timestamp() where id = p_id;
end;
$$;

-- Le supprimer, avec ses dépenses. Seulement celui qui l'a créé.
create function public.supprimer_enveloppe(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare e public.enveloppes; moi uuid;
begin
  select * into e from public.enveloppes x where x.id = p_id for update;
  if e.id is null then return; end if;
  moi := private.my_member(e.family_id);
  if not coalesce(private.regle_enveloppe(e, moi), false) then raise exception 'Non autorisé'; end if;
  perform private.vider_enveloppe(p_id, moi, false);
  delete from public.enveloppes where id = p_id;
  -- (une ligne partie ne se signale pas toute seule à ceux qui la voyaient : ils relisent avec la maison)
  perform private.budget_signal(e.family_id);
end;
$$;

-- ───── Les fonctions d'avant, qui connaissent maintenant les budgets à part ─────
create or replace function private.reporter_mensuelles(p_family uuid, p_mois date) returns void
language plpgsql security definer set search_path = '' as $$
declare m public.depenses_mensuelles; mois date;
begin
  for m in select * from public.depenses_mensuelles x where x.family_id = p_family and x.dernier < p_mois for update loop
    mois := greatest(m.dernier + interval '1 month', p_mois - interval '11 months')::date;
    while mois <= p_mois loop
      insert into public.depenses(id, family_id, ou, total, jour, poste, prive, created_by, mensuelle, enveloppe)
        values (gen_random_uuid(), p_family, m.ou, m.total, least(mois + m.jour - 1, (mois + interval '1 month' - interval '1 day')::date), m.poste, m.prive, m.created_by, m.id, m.enveloppe);
      mois := (mois + interval '1 month')::date;
    end loop;
    update public.depenses_mensuelles set dernier = p_mois where id = m.id;
  end loop;
end;
$$;

-- (la maison seulement : l'appli d'avant ne sait pas qu'il y en a d'autres)
create or replace function public.lire_budget(p_family uuid, p_depuis date) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare moi uuid := private.my_member(p_family); b public.budgets; voit boolean;
begin
  if moi is null then raise exception 'PAS_MEMBRE'; end if;
  perform private.reporter_mensuelles(p_family, date_trunc('month', now() at time zone 'Europe/Paris')::date);
  select * into b from public.budgets x where x.family_id = p_family;
  voit := coalesce(private.voit_budget(b, moi), false);
  return jsonb_build_object(
    'ouvert', b.family_id is not null,
    -- (ceux qui ajoutent sans voir le total savent au moins qui verra leur dépense)
    'voient', coalesce((select jsonb_agg(m.id order by m.joined_at, m.id) from public.members m where m.family_id = p_family and m.user_id is not null and private.voit_budget(b, m.id)), '[]'::jsonb),
    'budget', case when voit then jsonb_build_object('repere', b.repere, 'par', b.created_by, 'regle', private.regle_budget(b, moi),
      'acces', jsonb_build_object('visibilite', b.visibilite, 'visible_par', to_jsonb(b.visible_par))) end,
    'depenses', coalesce((select jsonb_agg(jsonb_build_object('id', d.id, 'ou', d.ou, 'total', d.total, 'jour', d.jour, 'poste', d.poste, 'articles', d.articles,
        'prive', d.prive, 'par', d.created_by, 'modif', d.modifie_par, 'mensuel', d.mensuelle is not null, 'le', d.created_at) order by d.jour desc, d.created_at desc)
      from public.depenses d where d.family_id = p_family and d.enveloppe is null and d.jour >= p_depuis and (d.created_by = moi or (voit and not d.prive))), '[]'::jsonb));
end;
$$;

-- Tous les budgets que je vois. Un budget « en tout » rend toutes ses dépenses, quelle que soit leur date ; rangé, ou au mois, depuis p_depuis
-- (`total` dit alors ce qu'il y a eu en tout).
create function public.lire_budgets(p_family uuid, p_depuis date) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare moi uuid := private.my_member(p_family); r jsonb := public.lire_budget(p_family, p_depuis);
begin
  return r || jsonb_build_object(
    'autres', coalesce((select jsonb_agg(jsonb_build_object('id', e.id, 'nom', e.nom, 'image', e.image, 'montant', e.montant, 'mensuel', e.mensuel, 'par', e.created_by, 'range', e.range_le,
        'regle', private.regle_enveloppe(e, moi), 'acces', jsonb_build_object('visibilite', e.visibilite, 'visible_par', to_jsonb(e.visible_par)),
        'voient', (select coalesce(jsonb_agg(m.id order by m.joined_at, m.id), '[]'::jsonb) from public.members m where m.family_id = p_family and m.user_id is not null and private.voit_enveloppe(e, m.id)),
        'total', (select coalesce(sum(d.total), 0) from public.depenses d where d.enveloppe = e.id and not d.prive)) order by e.created_at, e.id)
      from public.enveloppes e where e.family_id = p_family and private.voit_enveloppe(e, moi)), '[]'::jsonb),
    'depenses', (r->'depenses') || coalesce((select jsonb_agg(jsonb_build_object('id', d.id, 'ou', d.ou, 'total', d.total, 'jour', d.jour, 'poste', d.poste, 'articles', d.articles,
        'prive', d.prive, 'par', d.created_by, 'modif', d.modifie_par, 'mensuel', d.mensuelle is not null, 'le', d.created_at, 'enveloppe', d.enveloppe) order by d.jour desc, d.created_at desc)
      from public.depenses d join public.enveloppes e on e.id = d.enveloppe
      where e.family_id = p_family and private.voit_enveloppe(e, moi) and (d.jour >= p_depuis or (not e.mensuel and e.range_le is null)) and (d.created_by = moi or not d.prive)), '[]'::jsonb));
end;
$$;

drop function if exists public.noter_depense(uuid, uuid, text, bigint, date, text, jsonb, boolean, boolean);
create or replace function public.noter_depense(p_family uuid, p_id uuid, p_ou text, p_total bigint, p_jour date, p_poste text, p_articles jsonb, p_prive boolean, p_mensuel boolean, p_enveloppe uuid default null) returns void
language plpgsql security definer set search_path = '' as $$
declare moi uuid := private.my_member(p_family); b public.budgets; avant public.depenses; propre jsonb; nom text := left(btrim(coalesce(p_ou, '')), 60); serie uuid; mois date := date_trunc('month', p_jour)::date; env public.enveloppes; source public.enveloppes; voit boolean; regle boolean;
begin
  if moi is null then raise exception 'PAS_MEMBRE'; end if;
  if p_total is null or p_total = 0 or abs(p_total) > 100000000000 then raise exception 'TOTAL_INVALIDE'; end if;
  if p_jour is null or p_jour not between current_date - 800 and current_date + 40 then raise exception 'JOUR_INVALIDE'; end if;
  if jsonb_typeof(coalesce(p_articles, '[]'::jsonb)) is distinct from 'array' or jsonb_array_length(coalesce(p_articles, '[]'::jsonb)) > 200 then raise exception 'ARTICLES_INVALIDES'; end if;
  select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object('n', left(btrim(x->>'n'), 60), 'p', (x->>'p')::bigint,
      -- (« 2 x 2,00 » : deux, et `p` reste ce qu'on a payé pour les deux)
      'q', case when x->>'q' ~ '^[1-9][0-9]?$' and x->>'q' <> '1' then (x->>'q')::integer end,
      'k', case when x->>'k' in ('courses', 'logement', 'enfants', 'transports', 'sante', 'sorties', 'cadeaux', 'autres') and x->>'k' <> p_poste then x->>'k' end))), '[]'::jsonb) into propre
    from jsonb_array_elements(coalesce(p_articles, '[]'::jsonb)) x
    where jsonb_typeof(x) = 'object' and btrim(coalesce(x->>'n', '')) <> '' and coalesce(x->>'p', '') ~ '^-?[0-9]{1,11}$';
  select * into b from public.budgets x where x.family_id = p_family;
  -- (dans un budget à part : il faut le voir pour y noter quelque chose)
  if p_enveloppe is not null then
    select * into env from public.enveloppes x where x.id = p_enveloppe and x.family_id = p_family;
    if not coalesce(private.voit_enveloppe(env, moi), false) then raise exception 'Non autorisé'; end if;
  end if;
  select * into avant from public.depenses d where d.id = p_id for update;
  if avant.id is null then
    if (select count(*) from public.depenses d where d.family_id = p_family) >= 20000 then raise exception 'TROP'; end if;
    -- la première dépense commune d'un responsable ouvre le budget, pour lui seul
    if b.family_id is null and p_enveloppe is null and not coalesce(p_prive, false) and private.is_admin(p_family) then
      insert into public.budgets(family_id, created_by) values (p_family, moi) on conflict (family_id) do nothing;
    end if;
    if coalesce(p_mensuel, false) then
      if (select count(*) from public.depenses_mensuelles x where x.family_id = p_family) >= 200 then raise exception 'TROP'; end if;
      insert into public.depenses_mensuelles(family_id, ou, total, jour, poste, prive, created_by, dernier, enveloppe)
        values (p_family, nom, p_total, extract(day from p_jour), p_poste, coalesce(p_prive, false), moi, mois, p_enveloppe) returning id into serie;
    end if;
    insert into public.depenses(id, family_id, ou, total, jour, poste, articles, prive, created_by, mensuelle, enveloppe)
      values (p_id, p_family, nom, p_total, p_jour, p_poste, propre, coalesce(p_prive, false), moi, serie, p_enveloppe);
  else
    if avant.enveloppe is not null then
      select * into source from public.enveloppes x where x.id = avant.enveloppe;
      voit := coalesce(private.voit_enveloppe(source, moi), false); regle := coalesce(private.regle_enveloppe(source, moi), false);
    else
      voit := coalesce(private.voit_budget(b, moi), false); regle := coalesce(private.regle_budget(b, moi), false);
    end if;
    if avant.family_id <> p_family or not (avant.created_by is not distinct from moi or (not avant.prive and voit)) then raise exception 'Non autorisé'; end if;
    -- (la changer de budget, c'est l'enlever du premier : le même droit que la retirer)
    if avant.enveloppe is distinct from p_enveloppe and avant.created_by is distinct from moi and not regle then raise exception 'Non autorisé'; end if;
    -- (la rendre privée : son auteur seulement ; quelqu'un d'autre la ferait disparaître)
    if coalesce(p_prive, false) and avant.created_by is distinct from moi then raise exception 'Non autorisé'; end if;
    serie := avant.mensuelle;
    if not coalesce(p_mensuel, false) then
      delete from public.depenses_mensuelles x where x.id = serie;
      serie := null;
    elsif serie is null then
      insert into public.depenses_mensuelles(family_id, ou, total, jour, poste, prive, created_by, dernier, enveloppe)
        values (p_family, nom, p_total, extract(day from p_jour), p_poste, coalesce(p_prive, false), avant.created_by, mois, p_enveloppe) returning id into serie;
    else
      -- corriger le dernier mois vaut pour les suivants ; corriger un mois passé, non
      update public.depenses_mensuelles x set ou = nom, total = p_total, jour = extract(day from p_jour), poste = p_poste, prive = coalesce(p_prive, false), dernier = greatest(x.dernier, mois), enveloppe = p_enveloppe
        where x.id = serie and avant.jour >= x.dernier;
    end if;
    update public.depenses set ou = nom, total = p_total, jour = p_jour, poste = p_poste, articles = propre, prive = coalesce(p_prive, false), mensuelle = serie, enveloppe = p_enveloppe,
      modifie_par = case when avant.created_by is distinct from moi then moi end, updated_at = now() where id = p_id;
  end if;
  if not coalesce(p_prive, false) or (avant.id is not null and not avant.prive) then
    if p_enveloppe is null or (avant.id is not null and avant.enveloppe is null) then perform private.budget_signal(p_family); end if;
    update public.enveloppes x set updated_at = clock_timestamp() where x.id = p_enveloppe or x.id = avant.enveloppe;
  end if;
end;
$$;

create or replace function public.retirer_depense(p_id uuid, p_suite boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare d public.depenses; moi uuid; b public.budgets; e public.enveloppes; regle boolean;
begin
  select * into d from public.depenses x where x.id = p_id;
  if d.id is null then return; end if;
  moi := private.my_member(d.family_id);
  select * into b from public.budgets x where x.family_id = d.family_id;
  select * into e from public.enveloppes x where x.id = d.enveloppe;
  regle := coalesce(case when d.enveloppe is null then private.regle_budget(b, moi) else private.regle_enveloppe(e, moi) end, false);
  if moi is null or not (d.created_by is not distinct from moi or (not d.prive and regle)) then raise exception 'Non autorisé'; end if;
  if coalesce(p_suite, false) then delete from public.depenses_mensuelles x where x.id = d.mensuelle; end if;
  delete from public.depenses x where x.id = p_id;
  if not d.prive and d.enveloppe is null then perform private.budget_signal(d.family_id); end if;
  if not d.prive then update public.enveloppes x set updated_at = clock_timestamp() where x.id = d.enveloppe; end if;
end;
$$;

create or replace function private.budget_depart() returns trigger
language plpgsql security definer set search_path = '' as $$
declare e public.enveloppes;
begin
  delete from public.depenses d where d.created_by = old.id and d.prive;
  delete from public.depenses_mensuelles d where d.created_by = old.id and d.prive;
  if exists (select 1 from public.budgets b where b.family_id = old.family_id and b.created_by = old.id
      and (b.visibilite = 'prive' or (b.visibilite = 'selection' and not exists (select 1 from public.members m where m.id = any(b.visible_par) and m.id <> old.id)))) then
    delete from public.depenses d where d.family_id = old.family_id and d.created_by = old.id and d.enveloppe is null;
    delete from public.depenses_mensuelles d where d.family_id = old.family_id and d.created_by = old.id and d.enveloppe is null;
    delete from public.budgets b where b.family_id = old.family_id;
  end if;
  update public.budgets b set visible_par = array_remove(b.visible_par, old.id) where b.family_id = old.family_id and old.id = any(b.visible_par);
  -- ses budgets à part : la même règle ; ce que d'autres y avaient noté leur reste, à eux seuls
  for e in select * from public.enveloppes x where x.created_by = old.id
      and (x.visibilite = 'prive' or (x.visibilite = 'selection' and not exists (select 1 from public.members m where m.id = any(x.visible_par) and m.id <> old.id))) loop
    perform private.vider_enveloppe(e.id, old.id, true);
    delete from public.enveloppes x where x.id = e.id;
  end loop;
  update public.enveloppes x set visible_par = array_remove(x.visible_par, old.id) where x.family_id = old.family_id and old.id = any(x.visible_par);
  return old;
end;
$$;

create or replace function public.regler_devise(p_family uuid, p_devise text, p_detectee boolean default false, p_de text default null, p_taux numeric default null, p_rond boolean default false) returns text
language plpgsql security definer set search_path = '' as $$
declare avant text; u bigint := case when coalesce(p_rond, false) then 100 else 1 end;
begin
  if private.my_member(p_family) is null then raise exception 'PAS_MEMBRE'; end if;
  if p_devise is null or p_devise !~ '^[A-Z]{3}$' then raise exception 'DEVISE_INVALIDE'; end if;
  select f.devise into avant from public.families f where f.id = p_family for update;
  if not private.is_admin(p_family) then
    if coalesce(p_detectee, false) then return avant; end if;
    raise exception 'Non autorisé';
  end if;
  -- (trouvée par le téléphone : jamais à la place d'une monnaie déjà donnée ; déjà la bonne : rien à faire, et surtout rien à reconvertir)
  if avant is not distinct from p_devise or (coalesce(p_detectee, false) and avant is not null) then return avant; end if;
  if p_taux is not null then
    if p_taux <= 0.0000001 or p_taux >= 10000000 then raise exception 'TAUX_INVALIDE'; end if;
    if avant is not null and avant is distinct from p_de then raise exception 'DEVISE_CHANGEE'; end if;
    -- (une dépense ne devient jamais zéro ; une monnaie sans centimes n'a que des montants ronds)
    update public.depenses d set total = sign(d.total)::bigint * greatest(u, (round(abs(d.total) * p_taux / u) * u)::bigint),
      articles = coalesce((select jsonb_agg(case when coalesce(x->>'p', '') ~ '^-?[0-9]{1,13}$' then jsonb_set(x, '{p}', to_jsonb((round((x->>'p')::numeric * p_taux / u) * u)::bigint)) else x end order by n) from jsonb_array_elements(d.articles) with ordinality as l(x, n)), '[]'::jsonb),
      updated_at = now()
      where d.family_id = p_family;
    update public.depenses_mensuelles m set total = sign(m.total)::bigint * greatest(u, (round(abs(m.total) * p_taux / u) * u)::bigint) where m.family_id = p_family;
    -- (le budget du mois reste un nombre rond)
    update public.budgets b set repere = greatest(100, (round(b.repere * p_taux / 100) * 100)::bigint), updated_at = clock_timestamp() where b.family_id = p_family and b.repere is not null;
    update public.enveloppes e set montant = greatest(100, (round(e.montant * p_taux / 100) * 100)::bigint), updated_at = clock_timestamp() where e.family_id = p_family and e.montant is not null;
  end if;
  update public.families set devise = p_devise where id = p_family;
  -- (ceux qui regardent le budget le relisent)
  perform private.budget_signal(p_family);
  return p_devise;
end;
$$;

revoke all on function public.garder_enveloppe(uuid, uuid, text, text, bigint, boolean, text, uuid[]), public.ranger_enveloppe(uuid, boolean), public.supprimer_enveloppe(uuid), public.lire_budgets(uuid, date), public.noter_depense(uuid, uuid, text, bigint, date, text, jsonb, boolean, boolean, uuid) from public, anon;
grant execute on function public.garder_enveloppe(uuid, uuid, text, text, bigint, boolean, text, uuid[]), public.ranger_enveloppe(uuid, boolean), public.supprimer_enveloppe(uuid), public.lire_budgets(uuid, date), public.noter_depense(uuid, uuid, text, bigint, date, text, jsonb, boolean, boolean, uuid) to authenticated;
notify pgrst, 'reload schema';
