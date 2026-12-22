-- L'invitation s'ouvre (Elisa, 22 déc. : « améliorer les pages […] pour que ce soit immersif intelligent »).
-- Avec un code, on sait tout de suite l'essentiel : la maison, combien de personnes y vivent, leur compagnon ; et ce qui
-- bloquerait plus loin (code expiré, maison complète, déjà membre), au lieu de l'apprendre après avoir rempli son profil.
-- Aucun prénom ni visage de la famille : un code peut se perdre. preview_family reste pour les versions déjà installées.
create or replace function public.apercu_invitation(p_code text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  fam public.families%rowtype;
  comp public.pets%rowtype;
begin
  if uid is null then raise exception 'NON_CONNECTE'; end if;
  perform private.count_attempt();
  select * into fam from public.families f where f.invite_code = upper(trim(p_code));
  if not found then return jsonb_build_object('etat', 'inconnu'); end if;
  if exists (select 1 from public.members m where m.family_id = fam.id and m.user_id = uid) then
    return jsonb_build_object('etat', 'dedans', 'id', fam.id, 'nom', fam.name, 'maison', fam.house_type);
  end if;
  if fam.invite_expires_at < now() then return jsonb_build_object('etat', 'expire'); end if;
  select * into comp from public.pets p where p.family_id = fam.id;
  return jsonb_build_object(
    'etat', case when (select count(*) from public.members m where m.family_id = fam.id and m.user_id is not null) >= (case when fam.plan = 'plus' then 15 else 5 end) then 'pleine' else 'ouverte' end,
    'nom', fam.name,
    'maison', fam.house_type,
    'personnes', (select count(*) from public.members m where m.family_id = fam.id),
    'compagnon', case when comp.family_id is null then null else jsonb_build_object('espece', comp.species, 'nom', comp.name) end
  );
end;
$$;
revoke execute on function public.apercu_invitation(text) from public, anon;
grant execute on function public.apercu_invitation(text) to authenticated;
