-- PAS ENCORE APPLIQUÉ (à valider par Elisa). Le panier du potager (sa maquette du 15 déc.) : ce qu'on récolte se garde,
-- en plus des étoiles de la récolte. Les carottes et les fraises s'offrent au compagnon (+3 d'amour) ; la salade, les
-- tomates et la citrouille se cuisinent (+5 étoiles). Le tournesol donne ses étoiles, il ne va pas au panier.
-- Le panier est rangé avec le reste du placard (family_stock, « panier:carotte »).
-- Une fois appliqué : déplacer ce fichier dans supabase/migrations et passer PANIER_ACTIF à true (src/lib/data.ts).
create or replace function public.harvest(p_family uuid, p_plot integer) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  mid uuid := private.my_member(p_family);
  g record;
  info record;
begin
  if mid is null then raise exception 'PAS_MEMBRE'; end if;
  select * into g from public.garden_plots p where p.family_id = p_family and p.plot = p_plot;
  if not found then raise exception 'PARCELLE_VIDE'; end if;
  select * into info from private.plant_info(g.plant);
  if g.growth < info.ripe then raise exception 'PAS_ENCORE_MUR'; end if;
  delete from public.garden_plots where family_id = p_family and plot = p_plot;
  -- deux téléphones qui récoltent en même temps : le second ne gagne rien
  if not found then raise exception 'PARCELLE_VIDE'; end if;
  if g.plant <> 'tournesol' then
    insert into public.family_stock as s (family_id, item_key, qty) values (p_family, 'panier:' || g.plant, 1)
    on conflict (family_id, item_key) do update set qty = least(99, s.qty + 1);
  end if;
  perform private.award(p_family, mid, 'recolte:' || g.plant, info.reward);
  return info.reward;
end;
$$;

-- Utiliser un légume du panier : rend les étoiles gagnées (0 quand il est offert au compagnon).
create function public.utiliser_recolte(p_family uuid, p_plant text) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  mid uuid := private.my_member(p_family);
begin
  if mid is null then raise exception 'PAS_MEMBRE'; end if;
  if p_plant not in ('carotte', 'fraise', 'salade', 'tomate', 'citrouille') then raise exception 'PLANTE_INCONNUE'; end if;
  if p_plant in ('carotte', 'fraise') and not exists (select 1 from public.pets p where p.family_id = p_family) then raise exception 'PAS_DE_COMPAGNON'; end if;
  if not private.take(p_family, 'panier:' || p_plant) then raise exception 'PANIER_VIDE'; end if;
  if p_plant in ('carotte', 'fraise') then
    update public.pets set love = love + 3 where family_id = p_family;
    return 0;
  end if;
  perform private.award(p_family, mid, 'cuisine:' || p_plant, 5);
  return 5;
end;
$$;
revoke execute on function public.utiliser_recolte(uuid, text) from public, anon;
grant execute on function public.utiliser_recolte(uuid, text) to authenticated;
