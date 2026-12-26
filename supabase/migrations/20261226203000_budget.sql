-- Le budget de la maison (Elisa, 26 déc. : « tout le monde a son budget commun ») : un seul pot par maison.
--  · un responsable l'ouvre en notant la première dépense ; il choisit ensuite qui le voit avec lui, et personne n'est coché
--    d'avance : quelqu'un qui rejoint la maison ne le voit donc pas ;
--  · les autres peuvent ajouter un ticket (un ado, une grand-mère) : ils revoient les leurs, jamais le total ni ceux des autres ;
--  · une dépense « moi uniquement » n'est rendue qu'à son auteur, et rien ne signale aux autres qu'elle existe ;
--  · une dépense « chaque mois » (loyer, cantine) se remet toute seule au début du mois, et se corrige comme les autres ;
--  · la table des dépenses n'est jamais lue directement : tout passe par les fonctions plus bas. Seul le réglage du budget se lit,
--    par ceux qui le voient : sa date change quand une dépense commune change, et leur appli relit.
-- Ni la photo du ticket, ni un nom, ni un numéro de carte ou de fidélité ne sont gardés. Le reste est dans src/lib/budget.ts.
create table public.budgets (
  family_id uuid primary key references public.families(id) on delete cascade,
  -- le montant qu'on se donne pour le mois, en centimes ; facultatif
  repere integer check (repere between 100 and 100000000),
  visibilite text not null default 'prive' check (visibilite in ('famille', 'prive', 'selection')),
  visible_par uuid[] not null default '{}',
  created_by uuid references public.members(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index budgets_auteur on public.budgets(created_by);
-- « Chaque mois » : ce qui se remet tout seul. `dernier` : le premier jour du dernier mois où elle a été posée (retirée un mois,
-- elle ne revient pas dans ce mois-là).
create table public.depenses_mensuelles (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  ou text not null default '' check (char_length(ou) <= 60),
  -- (négatif : un remboursement)
  total integer not null check (total <> 0 and abs(total) <= 100000000),
  jour integer not null check (jour between 1 and 31),
  poste text not null,
  prive boolean not null default false,
  created_by uuid references public.members(id) on delete set null,
  dernier date not null,
  created_at timestamptz not null default now()
);
create index depenses_mensuelles_famille on public.depenses_mensuelles(family_id, dernier);
create index depenses_mensuelles_auteur on public.depenses_mensuelles(created_by);
create table public.depenses (
  id uuid primary key,
  family_id uuid not null references public.families(id) on delete cascade,
  ou text not null default '' check (char_length(ou) <= 60),
  -- (négatif : un remboursement)
  total integer not null check (total <> 0 and abs(total) <= 100000000),
  jour date not null,
  poste text not null check (poste in ('courses', 'logement', 'enfants', 'transports', 'sante', 'sorties', 'cadeaux', 'autres')),
  -- ce qui était écrit sur le ticket : [{"n": "LAIT 1/2 ECREME", "p": 654}] ; "k" : il compte dans une autre catégorie que le ticket
  articles jsonb not null default '[]'::jsonb check (jsonb_typeof(articles) = 'array' and pg_column_size(articles) < 24000),
  prive boolean not null default false,
  created_by uuid references public.members(id) on delete set null,
  -- quelqu'un d'autre l'a corrigée : ça se dit sur la dépense
  modifie_par uuid references public.members(id) on delete set null,
  mensuelle uuid references public.depenses_mensuelles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index depenses_famille on public.depenses(family_id, jour desc);
create index depenses_auteur on public.depenses(created_by);
create index depenses_modif on public.depenses(modifie_par);
create index depenses_serie on public.depenses(mensuelle);
alter table public.budgets enable row level security;
alter table public.depenses enable row level security;
alter table public.depenses_mensuelles enable row level security;
revoke all on public.budgets, public.depenses, public.depenses_mensuelles from public, anon, authenticated;

create function private.voit_budget(b public.budgets, moi uuid) returns boolean
language sql immutable set search_path = '' as $$
  select b.family_id is not null and moi is not null and (b.created_by = moi or b.visibilite = 'famille' or (b.visibilite = 'selection' and moi = any(b.visible_par)));
$$;
-- Celui qui l'a ouvert règle qui le voit ; s'il a quitté la maison, ceux qui le voient encore.
create function private.regle_budget(b public.budgets, moi uuid) returns boolean
language sql immutable set search_path = '' as $$
  select coalesce(b.created_by = moi, private.voit_budget(b, moi));
$$;
revoke all on function private.voit_budget(public.budgets, uuid), private.regle_budget(public.budgets, uuid) from public, anon, authenticated;
create function private.mon_budget(fid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.budgets b where b.family_id = fid and private.voit_budget(b, private.my_member(fid)));
$$;
revoke all on function private.mon_budget(uuid) from public, anon;
grant execute on function private.mon_budget(uuid) to authenticated;
grant select on public.budgets to authenticated;
create policy "ceux qui voient le budget" on public.budgets for select to authenticated using (private.mon_budget(family_id));
alter publication supabase_realtime add table public.budgets;

-- Un nouveau mois : les dépenses « chaque mois » se remettent (au plus un an de retard, si personne n'a ouvert l'appli). Deux
-- téléphones en même temps : le second attend, puis voit que c'est fait.
create function private.reporter_mensuelles(p_family uuid, p_mois date) returns void
language plpgsql security definer set search_path = '' as $$
declare m public.depenses_mensuelles; mois date;
begin
  for m in select * from public.depenses_mensuelles x where x.family_id = p_family and x.dernier < p_mois for update loop
    mois := greatest(m.dernier + interval '1 month', p_mois - interval '11 months')::date;
    while mois <= p_mois loop
      insert into public.depenses(id, family_id, ou, total, jour, poste, prive, created_by, mensuelle)
        values (gen_random_uuid(), p_family, m.ou, m.total, least(mois + m.jour - 1, (mois + interval '1 month' - interval '1 day')::date), m.poste, m.prive, m.created_by, m.id);
      mois := (mois + interval '1 month')::date;
    end loop;
    update public.depenses_mensuelles set dernier = p_mois where id = m.id;
  end loop;
end;
$$;
revoke all on function private.reporter_mensuelles(uuid, date) from public, anon, authenticated;

create function public.lire_budget(p_family uuid, p_depuis date) returns jsonb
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
      from public.depenses d where d.family_id = p_family and d.jour >= p_depuis and (d.created_by = moi or (voit and not d.prive))), '[]'::jsonb));
end;
$$;

create function private.budget_signal(p_family uuid) returns void
language sql security definer set search_path = '' as $$
  update public.budgets set updated_at = clock_timestamp() where family_id = p_family;
$$;
revoke all on function private.budget_signal(uuid) from public, anon, authenticated;

-- Une dépense nouvelle, ou corrigée. On corrige les siennes ; une dépense commune, aussi ceux qui voient le budget.
create function public.noter_depense(p_family uuid, p_id uuid, p_ou text, p_total integer, p_jour date, p_poste text, p_articles jsonb, p_prive boolean, p_mensuel boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare moi uuid := private.my_member(p_family); b public.budgets; avant public.depenses; propre jsonb; nom text := left(btrim(coalesce(p_ou, '')), 60); serie uuid; mois date := date_trunc('month', p_jour)::date;
begin
  if moi is null then raise exception 'PAS_MEMBRE'; end if;
  if p_total is null or p_total = 0 or abs(p_total) > 100000000 then raise exception 'TOTAL_INVALIDE'; end if;
  if p_jour is null or p_jour not between current_date - 800 and current_date + 40 then raise exception 'JOUR_INVALIDE'; end if;
  if jsonb_typeof(coalesce(p_articles, '[]'::jsonb)) is distinct from 'array' or jsonb_array_length(coalesce(p_articles, '[]'::jsonb)) > 200 then raise exception 'ARTICLES_INVALIDES'; end if;
  select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object('n', left(btrim(x->>'n'), 60), 'p', (x->>'p')::integer,
      -- (« 2 x 2,00 » : deux, et `p` reste ce qu'on a payé pour les deux)
      'q', case when x->>'q' ~ '^[1-9][0-9]?$' and x->>'q' <> '1' then (x->>'q')::integer end,
      'k', case when x->>'k' in ('courses', 'logement', 'enfants', 'transports', 'sante', 'sorties', 'cadeaux', 'autres') and x->>'k' <> p_poste then x->>'k' end))), '[]'::jsonb) into propre
    from jsonb_array_elements(coalesce(p_articles, '[]'::jsonb)) x
    where jsonb_typeof(x) = 'object' and btrim(coalesce(x->>'n', '')) <> '' and coalesce(x->>'p', '') ~ '^-?[0-9]{1,8}$';
  select * into b from public.budgets x where x.family_id = p_family;
  select * into avant from public.depenses d where d.id = p_id for update;
  if avant.id is null then
    if (select count(*) from public.depenses d where d.family_id = p_family) >= 20000 then raise exception 'TROP'; end if;
    -- la première dépense commune d'un responsable ouvre le budget, pour lui seul
    if b.family_id is null and not coalesce(p_prive, false) and private.is_admin(p_family) then
      insert into public.budgets(family_id, created_by) values (p_family, moi) on conflict (family_id) do nothing;
    end if;
    if coalesce(p_mensuel, false) then
      if (select count(*) from public.depenses_mensuelles x where x.family_id = p_family) >= 200 then raise exception 'TROP'; end if;
      insert into public.depenses_mensuelles(family_id, ou, total, jour, poste, prive, created_by, dernier)
        values (p_family, nom, p_total, extract(day from p_jour), p_poste, coalesce(p_prive, false), moi, mois) returning id into serie;
    end if;
    insert into public.depenses(id, family_id, ou, total, jour, poste, articles, prive, created_by, mensuelle)
      values (p_id, p_family, nom, p_total, p_jour, p_poste, propre, coalesce(p_prive, false), moi, serie);
  else
    if avant.family_id <> p_family or not (avant.created_by is not distinct from moi or (not avant.prive and coalesce(private.voit_budget(b, moi), false))) then raise exception 'Non autorisé'; end if;
    -- (la rendre privée : son auteur seulement ; quelqu'un d'autre la ferait disparaître)
    if coalesce(p_prive, false) and avant.created_by is distinct from moi then raise exception 'Non autorisé'; end if;
    serie := avant.mensuelle;
    if not coalesce(p_mensuel, false) then
      delete from public.depenses_mensuelles x where x.id = serie;
      serie := null;
    elsif serie is null then
      insert into public.depenses_mensuelles(family_id, ou, total, jour, poste, prive, created_by, dernier)
        values (p_family, nom, p_total, extract(day from p_jour), p_poste, coalesce(p_prive, false), avant.created_by, mois) returning id into serie;
    else
      -- corriger le dernier mois vaut pour les suivants ; corriger un mois passé, non
      update public.depenses_mensuelles x set ou = nom, total = p_total, jour = extract(day from p_jour), poste = p_poste, prive = coalesce(p_prive, false), dernier = greatest(x.dernier, mois)
        where x.id = serie and avant.jour >= x.dernier;
    end if;
    update public.depenses set ou = nom, total = p_total, jour = p_jour, poste = p_poste, articles = propre, prive = coalesce(p_prive, false), mensuelle = serie,
      modifie_par = case when avant.created_by is distinct from moi then moi end, updated_at = now() where id = p_id;
  end if;
  if not coalesce(p_prive, false) or (avant.id is not null and not avant.prive) then perform private.budget_signal(p_family); end if;
end;
$$;

-- On retire les siennes ; une dépense commune, aussi celui qui règle le budget. `p_suite` : elle ne revient plus les mois suivants.
create function public.retirer_depense(p_id uuid, p_suite boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare d public.depenses; moi uuid; b public.budgets;
begin
  select * into d from public.depenses x where x.id = p_id;
  if d.id is null then return; end if;
  moi := private.my_member(d.family_id);
  select * into b from public.budgets x where x.family_id = d.family_id;
  if moi is null or not (d.created_by is not distinct from moi or (not d.prive and coalesce(private.regle_budget(b, moi), false))) then raise exception 'Non autorisé'; end if;
  if coalesce(p_suite, false) then delete from public.depenses_mensuelles x where x.id = d.mensuelle; end if;
  delete from public.depenses x where x.id = p_id;
  if not d.prive then perform private.budget_signal(d.family_id); end if;
end;
$$;

create function public.regler_repere(p_family uuid, p_repere integer) returns void
language plpgsql security definer set search_path = '' as $$
declare moi uuid := private.my_member(p_family); b public.budgets;
begin
  if moi is null then raise exception 'PAS_MEMBRE'; end if;
  select * into b from public.budgets x where x.family_id = p_family;
  if not coalesce(private.voit_budget(b, moi), false) then raise exception 'Non autorisé'; end if;
  if p_repere is not null and p_repere not between 100 and 100000000 then raise exception 'TOTAL_INVALIDE'; end if;
  update public.budgets set repere = p_repere, updated_at = clock_timestamp() where family_id = p_family;
end;
$$;

create function public.regler_acces_budget(p_family uuid, p_visibilite text, p_visible_par uuid[]) returns void
language plpgsql security definer set search_path = '' as $$
declare moi uuid := private.my_member(p_family); b public.budgets; voient uuid[]; acces text := p_visibilite;
begin
  if moi is null then raise exception 'PAS_MEMBRE'; end if;
  select * into b from public.budgets x where x.family_id = p_family for update;
  if not coalesce(private.regle_budget(b, moi), false) then raise exception 'Non autorisé'; end if;
  if acces is null or acces not in ('famille', 'prive', 'selection') then raise exception 'ACCES_INVALIDE'; end if;
  voient := case when acces = 'selection' then coalesce((select array_agg(m.id) from public.members m where m.family_id = p_family and m.user_id is not null and m.id <> moi and m.id = any(p_visible_par)), '{}') else '{}' end;
  -- une sélection vide ne rouvre jamais le budget à toute la maison
  if acces = 'selection' and voient = '{}' then acces := 'prive'; end if;
  update public.budgets set visibilite = acces, visible_par = voient, created_by = coalesce(created_by, moi), updated_at = clock_timestamp() where family_id = p_family;
end;
$$;

-- Quelqu'un quitte la maison : ses dépenses privées partent avec lui ; un budget qu'il était seul à voir aussi, avec les siennes.
-- Sinon les dépenses communes restent, sans son nom.
create function private.budget_depart() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.depenses d where d.created_by = old.id and d.prive;
  delete from public.depenses_mensuelles d where d.created_by = old.id and d.prive;
  if exists (select 1 from public.budgets b where b.family_id = old.family_id and b.created_by = old.id
      and (b.visibilite = 'prive' or (b.visibilite = 'selection' and not exists (select 1 from public.members m where m.id = any(b.visible_par) and m.id <> old.id)))) then
    delete from public.depenses d where d.family_id = old.family_id and d.created_by = old.id;
    delete from public.depenses_mensuelles d where d.family_id = old.family_id and d.created_by = old.id;
    delete from public.budgets b where b.family_id = old.family_id;
  end if;
  update public.budgets b set visible_par = array_remove(b.visible_par, old.id) where b.family_id = old.family_id and old.id = any(b.visible_par);
  return old;
end;
$$;
create trigger budget_depart before delete on public.members for each row execute function private.budget_depart();
revoke all on function private.budget_depart() from public, anon, authenticated;

revoke all on function public.lire_budget(uuid, date), public.noter_depense(uuid, uuid, text, integer, date, text, jsonb, boolean, boolean), public.retirer_depense(uuid, boolean), public.regler_repere(uuid, integer), public.regler_acces_budget(uuid, text, uuid[]) from public, anon;
grant execute on function public.lire_budget(uuid, date), public.noter_depense(uuid, uuid, text, integer, date, text, jsonb, boolean, boolean), public.retirer_depense(uuid, boolean), public.regler_repere(uuid, integer), public.regler_acces_budget(uuid, text, uuid[]) to authenticated;
