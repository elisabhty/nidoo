-- « Note un biberon de 4 onces » (Elisa, 1er janv. : « pouvoir choisir les unités pour les biberons ») : Siri donne maintenant la
-- quantité, que l'appli garde depuis 20261231164500_nuit_rendormi.sql. Toujours en millilitres. Les appels d'avant, sans p_ml,
-- marchent comme avant.
drop function public.widget_nuit_noter(text, uuid, uuid, text, text, timestamptz);
create function public.widget_nuit_noter(p_key text, p_id uuid, p_bebe uuid, p_kind text, p_cote text, p_at timestamptz, p_ml integer default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  k private.widget_keys := private.widget_nuits_qui(p_key);
begin
  if not exists (select 1 from public.nuits n where n.bebe_id = p_bebe and n.family_id = k.family_id and k.member_id = any(n.parents)) then
    raise exception 'NUIT_REFUSEE';
  end if;
  if p_id is null or p_kind is null or p_kind not in ('tetee', 'biberon', 'couche', 'calin')
     or (p_cote is not null and (p_kind <> 'tetee' or p_cote not in ('g', 'd')))
     or (p_ml is not null and (p_kind <> 'biberon' or p_ml not between 1 and 9999)) then
    raise exception 'REVEIL_INVALIDE';
  end if;
  if p_at is null or p_at < now() - interval '36 hours' or p_at > now() + interval '10 minutes' then
    raise exception 'HEURE_REFUSEE';
  end if;
  insert into public.nuit_reveils(id, family_id, bebe_id, member_id, kind, cote, at, ml)
    values (p_id, k.family_id, p_bebe, k.member_id, p_kind, p_cote, p_at, p_ml)
  on conflict (id) do nothing;
  return private.widget_nuits(k.family_id, k.member_id);
end; $$;
revoke all on function public.widget_nuit_noter(text, uuid, uuid, text, text, timestamptz, integer) from public, anon, authenticated;
-- (le widget n'a pas de session : il se présente avec sa clé)
grant execute on function public.widget_nuit_noter(text, uuid, uuid, text, text, timestamptz, integer) to anon, authenticated;
