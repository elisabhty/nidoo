-- Changer de monnaie convertit les montants, si on le demande (Elisa, 27 déc. : « Rien n'est converti : si on change de monnaie, 12 € deviennent
-- 12 £. Corrige »). L'appli donne le taux du jour (src/lib/taux.json) et la monnaie qu'elle quitte : si quelqu'un l'a changée entre-temps, rien
-- n'est converti deux fois. Tout se convertit ensemble, les dépenses privées des autres aussi (personne ne les lit pour autant).
drop function if exists public.regler_devise(uuid, text, boolean);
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
  end if;
  update public.families set devise = p_devise where id = p_family;
  -- (ceux qui regardent le budget le relisent)
  perform private.budget_signal(p_family);
  return p_devise;
end;
$$;
revoke all on function public.regler_devise(uuid, text, boolean, text, numeric, boolean) from public, anon;
grant execute on function public.regler_devise(uuid, text, boolean, text, numeric, boolean) to authenticated;
notify pgrst, 'reload schema';
