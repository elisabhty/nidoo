-- Beaucoup plus de catégories pour les dépenses (Elisa, 2 janv. : « il en faudrait beaucoup plus […] là c'est shopping »).
-- Les huit d'avant gardent leur clé : rien à changer dans ce qui est déjà noté. La liste : LISTE, src/lib/budget.ts.
-- Un téléphone pas encore à jour montre « Autres » pour une catégorie qu'il ne connaît pas.

create or replace function private.poste_connu(p text) returns boolean language sql immutable set search_path = '' as $$
  select p in ('courses', 'resto', 'shopping', 'sante', 'beaute', 'animaux', 'logement', 'energie', 'telephone', 'deco', 'travaux', 'jardin', 'menage', 'enfants', 'bebe', 'ecole', 'sport', 'cadeaux', 'fetes', 'voiture', 'carburant', 'transports', 'vacances', 'sorties', 'loisirs', 'livres', 'abonnements', 'hightech', 'assurances', 'banque', 'impots', 'epargne', 'dons', 'travail', 'autres')
$$;
revoke all on function private.poste_connu(text) from public, anon;

alter table public.depenses drop constraint if exists depenses_poste_check;
alter table public.depenses add constraint depenses_poste_check check (poste in ('courses', 'resto', 'shopping', 'sante', 'beaute', 'animaux', 'logement', 'energie', 'telephone', 'deco', 'travaux', 'jardin', 'menage', 'enfants', 'bebe', 'ecole', 'sport', 'cadeaux', 'fetes', 'voiture', 'carburant', 'transports', 'vacances', 'sorties', 'loisirs', 'livres', 'abonnements', 'hightech', 'assurances', 'banque', 'impots', 'epargne', 'dons', 'travail', 'autres'));

-- la même qu'avant (20261227170000_plusieurs_budgets.sql), sauf la liste des catégories d'un article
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
      'k', case when private.poste_connu(x->>'k') and x->>'k' <> p_poste then x->>'k' end))), '[]'::jsonb) into propre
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
