-- NIDOO — réagir aux restos et aux sorties de la Wishlist (Elisa, 21 déc. : « que les gens de la wishlist, ceux qui
-- peuvent voir ce qu'il y a, puissent liker les restos et sorties et mettre des réactions »). Le « j'aime » existe déjà
-- (« aussi » : les proches qui en ont envie eux aussi) ; les réactions sont celles du Fil (les cinq du panda, la feutrine,
-- n'importe quel émoji : 8 caractères au plus), une par personne, gardées avec l'adresse : { membre → réaction }.

alter table public.envies_lieux add column if not exists reactions jsonb not null default '{}'::jsonb
  check (jsonb_typeof(reactions) = 'object');

-- seulement pour soi-même (jamais au nom d'un autre), par une fonction plutôt qu'un droit sur la colonne, comme « aussi »
create or replace function public.envie_lieu_reagir(p_id uuid, p_emoji text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_famille uuid;
  v_moi uuid;
begin
  select family_id into v_famille from public.envies_lieux where id = p_id;
  if v_famille is null or not private.is_member(v_famille) then
    raise exception 'Non autorisé';
  end if;
  v_moi := private.my_member(v_famille);
  if v_moi is null then
    raise exception 'Non autorisé';
  end if;
  if p_emoji is not null and (char_length(p_emoji) < 1 or char_length(p_emoji) > 8) then
    raise exception 'REACTION_INVALIDE';
  end if;
  update public.envies_lieux
     set reactions = case when p_emoji is null then reactions - v_moi::text
                          else reactions || jsonb_build_object(v_moi::text, p_emoji) end
   where id = p_id;
end;
$$;
revoke all on function public.envie_lieu_reagir(uuid, text) from public, anon;
grant execute on function public.envie_lieu_reagir(uuid, text) to authenticated;
