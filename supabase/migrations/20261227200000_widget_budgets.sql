-- Le widget « Budget » (Elisa, 27 déc. : « il n'y a pas de widgets pour les budgets… les plus lisibles, plusieurs budgets, des flèches
-- s'il y en a beaucoup »). Avec la clé widget de ce téléphone (20261120200000_widgets.sql), il lit ce qu'il reste dans chaque budget :
--   1. les mêmes droits que la page : celui de la maison si on le voit, les siens et ceux qu'on lui montre ; pas les budgets rangés ;
--   2. ce qui est noté « moi uniquement » n'entre dans aucun total, et n'est jamais donné ici, même à son auteur : un écran d'accueil se voit ;
--   3. le mois d'après est déjà compté (`s`) : le 1er à minuit, le widget repart tout seul, même sans réseau.
-- Le widget ne change rien, à part ce que la page fait aussi en s'ouvrant : remettre les dépenses « chaque mois ».

/** Le ticket réparti : ce qui va dans chaque catégorie. Le même calcul que `parts` (src/lib/budget.ts). */
create function private.parts_depense(p_total bigint, p_poste text, p_articles jsonb) returns table(k text, t bigint)
language plpgsql immutable set search_path = '' as $$
declare reste bigint := p_total; x record; v bigint; rien boolean := true;
begin
  for x in
    select a.poste, sum(a.p)::bigint as somme
    from (select e ->> 'k' as poste, (e ->> 'p')::bigint as p, n from jsonb_array_elements(coalesce(p_articles, '[]'::jsonb)) with ordinality as l(e, n)) a
    where a.poste is not null and a.poste <> p_poste and a.p > 0
    group by a.poste order by min(a.n)
  loop
    -- (une remise sur le ticket : les articles peuvent faire plus que ce qu'on a payé)
    v := least(x.somme, greatest(0, reste));
    if v > 0 then
      k := x.poste; t := v; reste := reste - v; rien := false;
      return next;
    end if;
  end loop;
  if reste <> 0 or rien then
    k := p_poste; t := reste;
    return next;
  end if;
end; $$;

/** Un budget (null : la maison). `d` : dépensé, ce mois-ci s'il est au mois, en tout sinon ; `s` : déjà compté pour le mois d'après ;
 *  `p` : où c'est parti, les quatre premières catégories ; `l` : la dernière dépense passée. */
create function private.widget_budget(p_family uuid, p_enveloppe uuid, p_mensuel boolean, p_jour date) returns jsonb
language sql stable security definer set search_path = '' as $$
  with bornes as (select date_trunc('month', p_jour)::date as debut, (date_trunc('month', p_jour) + interval '1 month')::date as suite, (date_trunc('month', p_jour) + interval '2 months')::date as fin),
  toutes as (
    select d.id, d.ou, d.total::bigint as total, d.jour, d.poste, d.articles, d.created_at
    from public.depenses d where d.family_id = p_family and d.enveloppe is not distinct from p_enveloppe and not d.prive
  ),
  ici as (select t.* from toutes t, bornes b where not p_mensuel or (t.jour >= b.debut and t.jour < b.suite)),
  postes as (select x.k, sum(x.t)::bigint as t from ici i cross join lateral private.parts_depense(i.total, i.poste, i.articles) x group by x.k having sum(x.t) > 0)
  select jsonb_build_object(
    'd', coalesce((select sum(i.total) from ici i), 0),
    's', case when p_mensuel then
      coalesce((select sum(t.total) from toutes t, bornes b where t.jour >= b.suite and t.jour < b.fin), 0)
      + coalesce((select sum(m.total) from public.depenses_mensuelles m, bornes b where m.family_id = p_family and m.enveloppe is not distinct from p_enveloppe and not m.prive and m.dernier < b.suite), 0) end,
    'p', coalesce((select jsonb_agg(jsonb_build_object('k', q.k, 't', q.t) order by q.k = 'autres', q.t desc, q.k) from (select * from postes order by k = 'autres', t desc, k limit 4) q), '[]'::jsonb),
    'l', (select jsonb_build_object('ou', i.ou, 'k', i.poste, 't', i.total, 'j', i.jour) from ici i where i.jour <= p_jour order by i.jour desc, i.created_at desc limit 1))
$$;

create function private.widget_budgets(p_family uuid, p_me uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  with ici as (select (now() at time zone private.widget_fuseau_de(p_me))::date as jour),
  tous as (
    -- celui de la maison d'abord, comme sur la page
    select 0 as rang, b.created_at, null::uuid as id, null::text as nom, null::text as image, b.repere::bigint as montant, true as mensuel
      from public.budgets b where b.family_id = p_family and private.voit_budget(b, p_me)
    union all
    select 1, e.created_at, e.id, e.nom, e.image, e.montant, e.mensuel
      from public.enveloppes e where e.family_id = p_family and e.range_le is null and private.voit_enveloppe(e, p_me)
  )
  select jsonb_build_object(
    'v', 1,
    'jour', i.jour,
    'devise', coalesce((select f.devise from public.families f where f.id = p_family), 'EUR'),
    'budgets', coalesce((
      select jsonb_agg(jsonb_build_object('id', coalesce(t.id::text, 'maison'), 'n', t.nom, 'i', t.image, 'm', t.montant, 'mois', t.mensuel) || private.widget_budget(p_family, t.id, t.mensuel, i.jour) order by t.rang, t.created_at, t.id)
      from tous t), '[]'::jsonb))
  from ici i
$$;

create function public.widget_budgets(p_key text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  -- (la clé, et la personne toujours dans cette maison avec ce compte : 20261226010000_widgets_nuits.sql)
  k private.widget_keys := private.widget_nuits_qui(p_key);
begin
  -- personne n'a ouvert l'appli depuis le 1er : le loyer du mois compte quand même
  perform private.reporter_mensuelles(k.family_id, date_trunc('month', now() at time zone 'Europe/Paris')::date);
  return private.widget_budgets(k.family_id, k.member_id);
end; $$;

revoke all on function private.parts_depense(bigint, text, jsonb), private.widget_budget(uuid, uuid, boolean, date), private.widget_budgets(uuid, uuid) from public, anon, authenticated;
revoke all on function public.widget_budgets(text) from public, anon, authenticated;
grant execute on function public.widget_budgets(text) to anon, authenticated;
