-- La monnaie de la maison (Elisa, 27 déc. : « Touche à la base pour la monnaie en fonction du pays détecté »).
--  · une seule par maison : tout le monde y lit les mêmes montants, où que soit son téléphone ;
--  · la première fois, l'appli d'un responsable donne celle de son pays (p_detectee) ; elle ne remplace jamais une monnaie déjà donnée ;
--  · ensuite, un responsable peut la changer. Rien ne se convertit : 12 € notés restent 12, dans la nouvelle monnaie ;
--  · les montants restent en centièmes, même pour le franc CFA ou le yen, qui n'ont pas de centimes. Ils peuvent maintenant être plus grands :
--    un budget du mois en francs CFA ou en dongs dépassait l'ancienne limite (un million). L'appli garde ses propres limites, par monnaie.
-- L'appli d'avant continue de marcher : elle ne connaît pas la monnaie, et montre des euros comme avant.
alter table public.families add column if not exists devise text;
alter table public.families drop constraint if exists families_devise_check;
alter table public.families add constraint families_devise_check check (devise ~ '^[A-Z]{3}$');
comment on column public.families.devise is 'La monnaie de la maison (EUR, GBP, BRL…) ; null : pas encore donnée. Se change par regler_devise seulement.';

-- ───── Des montants plus grands ─────
alter table public.depenses drop constraint if exists depenses_total_check;
alter table public.depenses alter column total type bigint;
alter table public.depenses add constraint depenses_total_check check (total <> 0 and abs(total) <= 100000000000);
alter table public.depenses_mensuelles drop constraint if exists depenses_mensuelles_total_check;
alter table public.depenses_mensuelles alter column total type bigint;
alter table public.depenses_mensuelles add constraint depenses_mensuelles_total_check check (total <> 0 and abs(total) <= 100000000000);
alter table public.budgets drop constraint if exists budgets_repere_check;
alter table public.budgets alter column repere type bigint;
alter table public.budgets add constraint budgets_repere_check check (repere between 100 and 100000000000);

-- ───── La donner, la changer ─────
create or replace function public.regler_devise(p_family uuid, p_devise text, p_detectee boolean default false) returns text
language plpgsql security definer set search_path = '' as $$
declare actuelle text;
begin
  if private.my_member(p_family) is null then raise exception 'PAS_MEMBRE'; end if;
  if p_devise is null or p_devise !~ '^[A-Z]{3}$' then raise exception 'DEVISE_INVALIDE'; end if;
  if private.is_admin(p_family) then
    update public.families set devise = p_devise where id = p_family and devise is distinct from p_devise and (devise is null or not coalesce(p_detectee, false));
    -- (ceux qui regardent le budget le relisent)
    if found then perform private.budget_signal(p_family); end if;
  elsif not coalesce(p_detectee, false) then
    raise exception 'Non autorisé';
  end if;
  select f.devise into actuelle from public.families f where f.id = p_family;
  return actuelle;
end;
$$;
revoke all on function public.regler_devise(uuid, text, boolean) from public, anon;
grant execute on function public.regler_devise(uuid, text, boolean) to authenticated;

-- ───── Les mêmes fonctions qu'avant (20261226203000_budget.sql), avec de plus grands montants ─────
-- (une fonction dont un paramètre change de type est une autre fonction : l'ancienne part, sinon l'appli ne saurait pas laquelle appeler)
drop function if exists public.noter_depense(uuid, uuid, text, integer, date, text, jsonb, boolean, boolean);
create or replace function public.noter_depense(p_family uuid, p_id uuid, p_ou text, p_total bigint, p_jour date, p_poste text, p_articles jsonb, p_prive boolean, p_mensuel boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare moi uuid := private.my_member(p_family); b public.budgets; avant public.depenses; propre jsonb; nom text := left(btrim(coalesce(p_ou, '')), 60); serie uuid; mois date := date_trunc('month', p_jour)::date;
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
drop function if exists public.regler_repere(uuid, integer);
create or replace function public.regler_repere(p_family uuid, p_repere bigint) returns void
language plpgsql security definer set search_path = '' as $$
declare moi uuid := private.my_member(p_family); b public.budgets;
begin
  if moi is null then raise exception 'PAS_MEMBRE'; end if;
  select * into b from public.budgets x where x.family_id = p_family;
  if not coalesce(private.voit_budget(b, moi), false) then raise exception 'Non autorisé'; end if;
  if p_repere is not null and p_repere not between 100 and 100000000000 then raise exception 'TOTAL_INVALIDE'; end if;
  update public.budgets set repere = p_repere, updated_at = clock_timestamp() where family_id = p_family;
end;
$$;
revoke all on function public.noter_depense(uuid, uuid, text, bigint, date, text, jsonb, boolean, boolean), public.regler_repere(uuid, bigint) from public, anon;
grant execute on function public.noter_depense(uuid, uuid, text, bigint, date, text, jsonb, boolean, boolean), public.regler_repere(uuid, bigint) to authenticated;
notify pgrst, 'reload schema';
