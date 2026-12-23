-- « Dis Siri, ajoute une mangue dans NIDOO » (Elisa, 23 déc.) : Siri n'ouvre pas l'appli, il n'a donc pas de session. Comme
-- les widgets, il se présente avec la clé de ce téléphone, et la liste de toute la maison reçoit l'article tout de suite.
-- Sans cette fonction, l'article attend dans l'iPhone et l'appli l'ajoute à son ouverture (src/lib/siri.ts).
--
-- Les titres arrivent déjà bien écrits (« Mangue », « Pommes · 2 kg » : ios/App/Partage/DitSiri.swift). Ce qui est déjà dans
-- la liste n'y entre pas deux fois : la réponse le dit, et Siri aussi.
create or replace function public.widget_ajouter(p_key text, p_titres text[], p_genre text default 'course')
 returns jsonb
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare
  k private.widget_keys := private.widget_qui(p_key);
  v_titre text;
  v_nom text;
  v_ajoutes text[] := '{}';
  v_deja text[] := '{}';
begin
  if p_genre is null or p_genre not in ('course', 'tache') then raise exception 'GENRE_INCONNU'; end if;
  if coalesce(cardinality(p_titres), 0) not between 1 and 20 then raise exception 'RIEN_A_AJOUTER'; end if;
  -- les déclencheurs de la liste reconnaissent la personne à son compte : le temps de cet appel, on est cette personne
  perform set_config('request.jwt.claims', jsonb_build_object('sub', k.user_id, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', k.user_id::text, true);
  -- pas plus de 60 lignes en dix minutes
  if (select count(*) from public.list_items i
      where i.family_id = k.family_id and i.created_by = k.member_id and i.created_at > now() - interval '10 minutes')
     + cardinality(p_titres) > 60 then
    raise exception 'DOUCEMENT';
  end if;

  foreach v_titre in array p_titres loop
    v_titre := left(btrim(regexp_replace(coalesce(v_titre, ''), '\s+', ' ', 'g')), 80);
    continue when v_titre = '';
    -- le nom seul, sans sa quantité ni son pluriel : « Mangues · 3 » et « mangue », c'est le même article
    v_nom := regexp_replace(lower(split_part(v_titre, ' · ', 1)), '[sx]\M', '', 'g');
    if exists (
      select 1 from public.list_items i
      where i.family_id = k.family_id and i.kind = p_genre and not i.done
        and (i.visibilite = 'famille' or k.member_id in (i.created_by, i.assigned_to))
        and regexp_replace(lower(split_part(i.title, ' · ', 1)), '[sx]\M', '', 'g') = v_nom
    ) then
      v_deja := v_deja || v_titre;
    else
      insert into public.list_items (family_id, kind, title, created_by) values (k.family_id, p_genre, v_titre, k.member_id);
      v_ajoutes := v_ajoutes || v_titre;
    end if;
  end loop;
  if cardinality(v_ajoutes) + cardinality(v_deja) = 0 then raise exception 'RIEN_A_AJOUTER'; end if;
  return jsonb_build_object('ajoutes', to_jsonb(v_ajoutes), 'deja', to_jsonb(v_deja));
end;
$function$;

revoke execute on function public.widget_ajouter(text, text[], text) from public, anon, authenticated;
-- Siri n'a pas de session : il se présente avec sa clé, comme les widgets
grant execute on function public.widget_ajouter(text, text[], text) to anon, authenticated;
