-- Les widgets (22 déc.) : pour chaque tâche, qui la voit (« v » : famille, prive, selection) et à qui d'autre elle est
-- confiée (« a »), pour dessiner la maison (toute la maison) ou le cadenas (moi seul), comme dans l'appli.
CREATE OR REPLACE FUNCTION private.widget_etat(p_family uuid, p_me uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select private.widget_etat_lieux(p_family, p_me) || jsonb_build_object('photo', (
    select jsonb_build_object('id', ph.id, 'de', ph.member_id, 'q', ph.created_at, 'd', ph.challenge, 'l', ph.body,
      'aime', exists (
        select 1 from public.reactions r where r.moment_id = ph.id
          and r.member_id = p_me and r.family_id = p_family and r.emoji in ('coeur', '❤️', '❤')
      ))
    from private.widget_photo_de(p_family) ph where ph.id is not null
  )) || jsonb_build_object('liste', (
    select coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'k', i.kind, 't', i.title, 'p', i.assigned_to,
      'v', coalesce(i.visibilite, 'famille'),
      'a', case when cardinality(i.aussi_a) > 0 then to_jsonb(i.aussi_a) end) order by i.created_at), '[]'::jsonb)
    from (
      select * from public.list_items i
      where i.family_id = p_family and not i.done
        and (i.visibilite = 'famille' or (p_me in (i.created_by, i.assigned_to) or p_me = any (i.aussi_a)) or (i.visibilite = 'selection' and p_me = any (i.visible_par)))
      order by i.created_at limit 40
    ) i
  )) || jsonb_build_object('serie', private.widget_serie(p_me))
     || jsonb_build_object('menus', private.widget_menus(p_family));
$function$;
