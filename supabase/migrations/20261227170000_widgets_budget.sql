-- Les widgets du budget (Elisa, 27 déc. : « Création de widget pour budget ? Propose 4 », puis « Parfait les 4 »). Avec la clé widget de ce
-- téléphone (20261120200000_widgets.sql) :
--   1. ce qu'il reste ce mois-ci, par catégorie, seulement à ceux qui voient déjà le budget (20261226203000_budget.sql) ; des sommes, jamais
--      la liste des dépenses ni un nom ; les dépenses privées n'y comptent pas ;
--   2. mes dépenses habituelles : le même endroit, le même montant, au moins deux fois ; les miennes seulement ;
--   3. en noter une d'un toucher (commune, comme dans l'appli), rejouée elle ne compte qu'une fois ; et l'annuler dans l'heure.
-- Une clé perdue ne permet donc pas d'inventer une dépense : on ne peut remettre que celles qu'on a déjà notées soi-même.

create function private.widget_habitudes(p_family uuid, p_me uuid, p_jour date) returns table(ou text, total bigint, poste text)
language sql stable security definer set search_path = '' as $$
  select x.ou, x.total, x.poste from (
    select distinct on (g.cle) g.* from (
      select lower(btrim(d.ou)) as cle, (array_agg(d.ou order by d.created_at desc))[1] as ou, d.total, (array_agg(d.poste order by d.created_at desc))[1] as poste, count(*) as fois, max(d.jour) as dernier
      from public.depenses d
      where d.family_id = p_family and d.created_by = p_me and not d.prive and d.mensuelle is null and d.total > 0 and btrim(d.ou) <> '' and d.jour > p_jour - 150
      group by 1, d.total having count(*) >= 2) g
    order by g.cle, g.fois desc, g.dernier desc) x
  order by x.fois desc, x.dernier desc, x.cle limit 3;
$$;

create function private.widget_budget(p_family uuid, p_me uuid, p_jour date) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  b public.budgets; debut date := date_trunc('month', p_jour)::date; fin date := (date_trunc('month', p_jour) + interval '1 month - 1 day')::date;
  tout bigint; fixe bigint; postes jsonb; reste bigint; part numeric; moment text;
begin
  perform private.reporter_mensuelles(p_family, date_trunc('month', now() at time zone 'Europe/Paris')::date);
  select * into b from public.budgets x where x.family_id = p_family;
  if coalesce(private.voit_budget(b, p_me), false) then
    select coalesce(sum(d.total), 0), coalesce(sum(d.total) filter (where d.mensuelle is not null and d.total > 0), 0) into tout, fixe
      from public.depenses d where d.family_id = p_family and not d.prive and d.jour between debut and fin;
    -- un ticket réparti (`parts`, src/lib/budget.ts) : ce qui va ailleurs d'abord, sans dépasser le total ; le reste dans sa catégorie
    with d as (select x.id, x.total, x.poste, x.articles from public.depenses x where x.family_id = p_family and not x.prive and x.jour between debut and fin),
    a as (select d.id, d.total, l.x ->> 'k' as k, sum((l.x ->> 'p')::bigint) as t, min(l.n) as rang
      from d cross join lateral jsonb_array_elements(d.articles) with ordinality as l(x, n)
      where l.x ->> 'k' is not null and l.x ->> 'k' <> d.poste and (l.x ->> 'p')::bigint > 0 group by d.id, d.total, l.x ->> 'k'),
    s as (select a.id, a.k, greatest(0, least(sum(a.t) over w, a.total)) - greatest(0, least(sum(a.t) over w - a.t, a.total)) as pris from a window w as (partition by a.id order by a.rang)),
    p as (select s.k, s.pris as t from s union all select d.poste, d.total - coalesce((select sum(s.pris) from s where s.id = d.id), 0) from d),
    c as (select p.k, sum(p.t)::bigint as t from p group by p.k having sum(p.t) <> 0)
    select coalesce(jsonb_agg(jsonb_build_object('k', c.k, 't', c.t) order by c.k = 'autres', c.t desc), '[]'::jsonb) into postes from c;
    if b.repere is not null then
      reste := b.repere - tout;
      -- (le loyer est payé d'un coup, le 1er : on ne regarde que ce qui se dépense au fil du mois)
      part := case when b.repere > fixe then (tout - fixe)::numeric / (b.repere - fixe) else 1 end;
      moment := case when reste < 0 then 'depasse' when part <= greatest(0.25, extract(day from p_jour) / extract(day from fin) + 0.12) then 'bien' else 'doucement' end;
    end if;
  end if;
  return jsonb_build_object('v', 1, 'jour', p_jour, 'devise', (select f.devise from public.families f where f.id = p_family), 'ouvert', b.family_id is not null,
    'budget', case when tout is not null then jsonb_build_object('repere', b.repere, 'total', tout, 'moment', moment, 'postes', postes) end,
    'habitudes', coalesce((select jsonb_agg(jsonb_build_object('ou', h.ou, 't', h.total, 'k', h.poste)) from private.widget_habitudes(p_family, p_me, p_jour) h), '[]'::jsonb));
end;
$$;

-- Le jour du téléphone, à un jour près de celui du serveur (un autre fuseau).
create function private.widget_jour(p_jour date) returns date
language sql stable set search_path = '' as $$ select case when p_jour between current_date - 1 and current_date + 1 then p_jour else current_date end; $$;

create function public.widget_budget(p_key text, p_jour date) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare k private.widget_keys := private.widget_nuits_qui(p_key);
begin
  return private.widget_budget(k.family_id, k.member_id, private.widget_jour(p_jour));
end;
$$;

create function public.widget_depense(p_key text, p_id uuid, p_ou text, p_total bigint, p_poste text, p_jour date) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare k private.widget_keys := private.widget_nuits_qui(p_key); auj date := private.widget_jour(p_jour);
begin
  if p_id is null then raise exception 'DEPENSE_REFUSEE'; end if;
  -- (rejouée : la première a compté)
  if not exists (select 1 from public.depenses d where d.id = p_id) then
    if not exists (select 1 from private.widget_habitudes(k.family_id, k.member_id, auj) h where h.ou = p_ou and h.total = p_total and h.poste = p_poste)
      or (select count(*) from public.depenses d where d.family_id = k.family_id) >= 20000 then raise exception 'DEPENSE_REFUSEE'; end if;
    insert into public.depenses(id, family_id, ou, total, jour, poste, created_by) values (p_id, k.family_id, p_ou, p_total, auj, p_poste, k.member_id) on conflict (id) do nothing;
    perform private.budget_signal(k.family_id);
  end if;
  return private.widget_budget(k.family_id, k.member_id, auj);
end;
$$;

create function public.widget_depense_retirer(p_key text, p_id uuid, p_jour date) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare k private.widget_keys := private.widget_nuits_qui(p_key);
begin
  delete from public.depenses d where d.id = p_id and d.family_id = k.family_id and d.created_by = k.member_id and d.mensuelle is null and d.created_at > now() - interval '1 hour';
  if found then perform private.budget_signal(k.family_id); end if;
  return private.widget_budget(k.family_id, k.member_id, private.widget_jour(p_jour));
end;
$$;

revoke all on function private.widget_habitudes(uuid, uuid, date), private.widget_budget(uuid, uuid, date), private.widget_jour(date) from public, anon, authenticated;
revoke all on function public.widget_budget(text, date), public.widget_depense(text, uuid, text, bigint, text, date), public.widget_depense_retirer(text, uuid, date) from public, anon, authenticated;
-- (le widget n'a pas de session : il se présente avec sa clé)
grant execute on function public.widget_budget(text, date), public.widget_depense(text, uuid, text, bigint, text, date), public.widget_depense_retirer(text, uuid, date) to anon, authenticated;
