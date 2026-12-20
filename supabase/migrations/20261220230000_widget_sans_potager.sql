-- NIDOO — le potager est retiré de l'appli et des widgets (Elisa, 20 déc. : « je ne veux plus de potager dans mon appli »).
-- L'état des widgets ne le calcule plus. Les données du potager restent dans la base, rien n'est effacé.
create or replace function private.widget_etat(p_family uuid, p_me uuid)
 returns jsonb
 language sql
 stable security definer
 set search_path to ''
as $function$
  select private.widget_etat_lieux(p_family, p_me) || jsonb_build_object('photo', (
    select jsonb_build_object('id', ph.id, 'de', ph.member_id, 'q', ph.created_at, 'd', ph.challenge, 'l', ph.body)
    from private.widget_photo_de(p_family) ph where ph.id is not null
  )) || jsonb_build_object('liste', (
    select coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'k', i.kind, 't', i.title, 'p', i.assigned_to) order by i.created_at), '[]'::jsonb)
    from (
      select * from public.list_items i
      where i.family_id = p_family and not i.done
        and (i.visibilite = 'famille' or (p_me in (i.created_by, i.assigned_to) or p_me = any (i.aussi_a)) or (i.visibilite = 'selection' and p_me = any (i.visible_par)))
      order by i.created_at limit 40
    ) i
  )) || jsonb_build_object('serie', private.widget_serie(p_me))
     || jsonb_build_object('menus', private.widget_menus(p_family));
$function$;
