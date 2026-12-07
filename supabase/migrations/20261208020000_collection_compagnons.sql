-- Un seul compagnon actif ; les autres gardent leur prénom, amour et équipement.
alter table public.families add column if not exists pet_adopted_once boolean not null default false;
alter table public.pets add column if not exists collection jsonb not null default '{}'::jsonb;
update public.families f set pet_adopted_once = true
where exists (select 1 from public.pets p where p.family_id = f.id)
   or exists (select 1 from public.star_log l where l.family_id = f.id and l.reason = 'adoption');

-- La ligne famille sérialise les achats, y compris le premier cadeau.
-- Même contrôle de membre que les autres RPC de soins ; aucun accès direct en écriture.
create or replace function public.adopt_pet_confirmed(p_family uuid, p_species text, p_name text, p_prix int) returns void
language plpgsql security definer set search_path = '' as $$
declare
  mid uuid := private.my_member(p_family);
  f public.families%rowtype;
  actif public.pets%rowtype;
  archives jsonb;
  ancien jsonb;
  prix int;
begin
  if mid is null then raise exception 'PAS_MEMBRE'; end if;
  if p_species is null or p_species not in ('chat','chien','lapin','renard','panda','koala','pingouin','hibou') then
    raise exception 'COMPAGNON_INCONNU';
  end if;
  select * into f from public.families where id = p_family for update;
  if not found then raise exception 'PAS_MEMBRE'; end if;
  select * into actif from public.pets where family_id = p_family for update;
  if actif.species = p_species then return; end if;
  archives := coalesce(actif.collection, '{}'::jsonb);
  ancien := archives -> p_species;
  prix := case when ancien is not null or (actif.species is null and not f.pet_adopted_once) then 0 else 30 end;
  if p_prix is not null and prix <> p_prix then raise exception 'PRIX_COMPAGNON_CHANGE'; end if;
  if ancien is null and char_length(trim(coalesce(p_name,''))) = 0 then raise exception 'PRENOM_VIDE'; end if;
  if f.stars < prix then raise exception 'PAS_ASSEZ_ETOILES'; end if;

  if actif.species is not null then
    archives := archives || jsonb_build_object(actif.species,
      jsonb_build_object('species',actif.species,'name',actif.name,'love',actif.love,'outfit',actif.outfit,
        'bed',actif.bed,'adopted_at',actif.adopted_at,'adopted_by',actif.adopted_by));
  end if;
  archives := archives - p_species;
  update public.families set stars = stars - prix, pet_adopted_once = true where id = p_family;
  insert into public.pets(family_id,species,name,love,outfit,bed,adopted_at,adopted_by,collection)
  values(p_family,p_species,coalesce(ancien->>'name',left(trim(p_name),24)),coalesce((ancien->>'love')::int,0),
    ancien->>'outfit',ancien->>'bed',coalesce((ancien->>'adopted_at')::timestamptz,now()),
    case when ancien is not null then (select m.id from public.members m where m.id = (ancien->>'adopted_by')::uuid and m.family_id = p_family) else mid end,archives)
  on conflict(family_id) do update set species=excluded.species,name=excluded.name,love=excluded.love,
    outfit=excluded.outfit,bed=excluded.bed,adopted_at=excluded.adopted_at,adopted_by=excluded.adopted_by,collection=excluded.collection;
  if prix > 0 then
    insert into public.star_log(family_id,member_id,reason,amount) values(p_family,mid,'adoption',-prix);
  end if;
end;
$$;
revoke all on function public.adopt_pet_confirmed(uuid,text,text,int) from public, anon;
grant execute on function public.adopt_pet_confirmed(uuid,text,text,int) to authenticated;

-- Signature historique conservée pour les versions mobiles précédentes.
create or replace function public.adopt_pet(p_family uuid, p_species text, p_name text) returns void
language sql security invoker set search_path = '' as $$
  select public.adopt_pet_confirmed(p_family,p_species,p_name,null);
$$;
revoke all on function public.adopt_pet(uuid,text,text) from public, anon;
grant execute on function public.adopt_pet(uuid,text,text) to authenticated;

-- La maison et son premier compagnon sont créés dans la même transaction.
create or replace function public.create_family_with_pet(p_name text,p_house_type text,p_display_name text,p_avatar text,p_color text,p_species text,p_pet_name text)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare fid uuid;
begin
  fid := public.create_family(p_name,p_house_type,p_display_name,p_avatar,p_color);
  perform public.adopt_pet_confirmed(fid,p_species,p_pet_name,0);
  return fid;
end;
$$;
revoke all on function public.create_family_with_pet(text,text,text,text,text,text,text) from public, anon;
grant execute on function public.create_family_with_pet(text,text,text,text,text,text,text) to authenticated;
