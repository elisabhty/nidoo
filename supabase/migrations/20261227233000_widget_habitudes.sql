-- « Budget du mois », « Mochi et le budget », « Noter une dépense » (Elisa, 27 déc. : « Création de widget pour budget ? Propose 4 », puis
-- « Parfait les 4 »). Les montants viennent de `widget_budgets` (20261227200000_widget_budgets.sql), les mêmes que le widget « Budget ».
-- Avec la clé widget de ce téléphone, on ajoute ici :
--   1. comment se passe le mois de la maison (bien, doucement, depasse), à ceux qui voient son budget seulement ;
--   2. mes dépenses habituelles : le même endroit, le même montant, au moins deux fois ; les miennes, jamais celles « moi uniquement » ;
--   3. en noter une d'un toucher, dans le budget de la maison (rejouée, elle ne compte qu'une fois), et l'annuler dans l'heure.
-- Une clé perdue ne permet donc pas d'inventer une dépense : on ne peut remettre que celles qu'on a déjà notées soi-même.

create function private.widget_habitudes(p_family uuid, p_me uuid, p_jour date) returns table(ou text, total bigint, poste text)
language sql stable security definer set search_path = '' as $$
  select x.ou, x.total, x.poste from (
    select distinct on (g.cle) g.* from (
      select lower(btrim(d.ou)) as cle, (array_agg(d.ou order by d.created_at desc))[1] as ou, d.total::bigint as total, (array_agg(d.poste order by d.created_at desc))[1] as poste, count(*) as fois, max(d.jour) as dernier
      from public.depenses d
      where d.family_id = p_family and d.created_by = p_me and d.enveloppe is null and not d.prive and d.mensuelle is null and d.total > 0 and btrim(d.ou) <> '' and d.jour > p_jour - 150
      group by 1, d.total having count(*) >= 2) g
    order by g.cle, g.fois desc, g.dernier desc) x
  order by x.fois desc, x.dernier desc, x.cle limit 3;
$$;

create function private.widget_mois(p_family uuid, p_me uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  auj date := (now() at time zone private.widget_fuseau_de(p_me))::date; debut date := date_trunc('month', auj)::date; fin date := (date_trunc('month', auj) + interval '1 month - 1 day')::date;
  b public.budgets; tout bigint; fixe bigint; part numeric; moment text;
begin
  select * into b from public.budgets x where x.family_id = p_family;
  if b.repere is not null and coalesce(private.voit_budget(b, p_me), false) then
    select coalesce(sum(d.total), 0), coalesce(sum(d.total) filter (where d.mensuelle is not null and d.total > 0), 0) into tout, fixe
      from public.depenses d where d.family_id = p_family and d.enveloppe is null and not d.prive and d.jour between debut and fin;
    -- (le loyer est payé d'un coup, le 1er : on ne regarde que ce qui se dépense au fil du mois)
    part := case when b.repere > fixe then (tout - fixe)::numeric / (b.repere - fixe) else 1 end;
    moment := case when tout > b.repere then 'depasse' when part <= greatest(0.25, extract(day from auj) / extract(day from fin) + 0.12) then 'bien' else 'doucement' end;
  end if;
  return jsonb_build_object('v', 1, 'jour', auj, 'ouvert', b.family_id is not null, 'moment', moment,
    'habitudes', coalesce((select jsonb_agg(jsonb_build_object('ou', h.ou, 't', h.total, 'k', h.poste)) from private.widget_habitudes(p_family, p_me, auj) h), '[]'::jsonb));
end;
$$;

create function public.widget_mois(p_key text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare k private.widget_keys := private.widget_nuits_qui(p_key);
begin
  return private.widget_mois(k.family_id, k.member_id);
end;
$$;

create function public.widget_depense(p_key text, p_id uuid, p_ou text, p_total bigint, p_poste text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare k private.widget_keys := private.widget_nuits_qui(p_key); auj date := (now() at time zone private.widget_fuseau_de(k.member_id))::date;
begin
  if p_id is null then raise exception 'DEPENSE_REFUSEE'; end if;
  -- (rejouée : la première a compté)
  if not exists (select 1 from public.depenses d where d.id = p_id) then
    if not exists (select 1 from private.widget_habitudes(k.family_id, k.member_id, auj) h where h.ou = p_ou and h.total = p_total and h.poste = p_poste)
      or (select count(*) from public.depenses d where d.family_id = k.family_id) >= 20000 then raise exception 'DEPENSE_REFUSEE'; end if;
    insert into public.depenses(id, family_id, ou, total, jour, poste, created_by) values (p_id, k.family_id, p_ou, p_total, auj, p_poste, k.member_id) on conflict (id) do nothing;
    perform private.budget_signal(k.family_id);
  end if;
  return private.widget_mois(k.family_id, k.member_id);
end;
$$;

create function public.widget_depense_retirer(p_key text, p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare k private.widget_keys := private.widget_nuits_qui(p_key);
begin
  delete from public.depenses d where d.id = p_id and d.family_id = k.family_id and d.created_by = k.member_id and d.mensuelle is null and d.created_at > now() - interval '1 hour';
  if found then perform private.budget_signal(k.family_id); end if;
  return private.widget_mois(k.family_id, k.member_id);
end;
$$;

revoke all on function private.widget_habitudes(uuid, uuid, date), private.widget_mois(uuid, uuid) from public, anon, authenticated;
revoke all on function public.widget_mois(text), public.widget_depense(text, uuid, text, bigint, text), public.widget_depense_retirer(text, uuid) from public, anon, authenticated;
-- (le widget n'a pas de session : il se présente avec sa clé)
grant execute on function public.widget_mois(text), public.widget_depense(text, uuid, text, bigint, text), public.widget_depense_retirer(text, uuid) to anon, authenticated;
