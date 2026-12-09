-- La boîte à envies, suite (Elisa, 9 déc.) : l'adresse retrouvée sur la carte (lat, lon, pour les épingles de la Carte),
-- le verdict après y être allé (« Pépite », « Sympa », « Bof ») et un mot à retenir, et « Moi aussi » : les proches
-- qui en ont envie eux aussi (deux envies ou plus : « À deux », en tête de liste).
alter table public.envies_lieux
  add column lat double precision check (lat is null or lat between -90 and 90),
  add column lon double precision check (lon is null or lon between -180 and 180),
  add column verdict text check (verdict is null or verdict in ('pepite', 'sympa', 'bof')),
  add column avis text not null default '' check (char_length(avis) <= 200),
  add column aussi uuid[] not null default '{}' check (cardinality(aussi) <= 40);
grant update(verdict, avis, lat, lon) on public.envies_lieux to authenticated;

-- « Moi aussi » : seulement pour soi-même (jamais au nom d'un autre), par une fonction plutôt qu'un droit sur la colonne
create or replace function public.envie_lieu_aussi(p_id uuid, p_oui boolean) returns void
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
  update public.envies_lieux
     set aussi = case when p_oui then array_append(array_remove(aussi, v_moi), v_moi) else array_remove(aussi, v_moi) end
   where id = p_id;
end;
$$;
revoke all on function public.envie_lieu_aussi(uuid, boolean) from public, anon;
grant execute on function public.envie_lieu_aussi(uuid, boolean) to authenticated;
