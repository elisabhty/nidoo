-- « Notre photo » (Elisa, 12 déc. : « pouvoir partager dans le widget ») : une photo du défi ou une photo surprise
-- peut aller sur les widgets de la famille. La dernière ainsi partagée (et pas effacée) s'y affiche, avec qui l'a prise.
-- Le fichier reste privé : les widgets le demandent à la fonction « widget-photo » avec leur clé widget, jamais en lien
-- public.
alter table public.moments add column if not exists widget boolean not null default false;
create index if not exists moments_widget_idx on public.moments (family_id, created_at desc) where widget;

-- la photo des widgets d'une maison (le chemin du fichier ne sort pas : seulement de quoi la reconnaître)
create or replace function private.widget_photo_de(p_family uuid) returns public.moments
language sql stable security definer set search_path = '' as $$
  select m.* from public.moments m
  where m.family_id = p_family and m.widget and m.image_path is not null and m.deleted_at is null
  order by m.created_at desc limit 1;
$$;
revoke all on function private.widget_photo_de(uuid) from public, anon, authenticated;

-- l'état des widgets gagne « photo » : { id, de, q, d (le défi), l (la légende) }
do $$
declare
  d text;
  avant text;
begin
  d := pg_get_functiondef('private.widget_etat(uuid, uuid)'::regprocedure);
  avant := d;
  d := replace(d, '  select private.widget_etat_lieux(p_family, p_me) || jsonb_build_object(',
    '  select private.widget_etat_lieux(p_family, p_me) || jsonb_build_object(''photo'', (
    select jsonb_build_object(''id'', ph.id, ''de'', ph.member_id, ''q'', ph.created_at, ''d'', ph.challenge, ''l'', ph.body)
    from private.widget_photo_de(p_family) ph where ph.id is not null
  )) || jsonb_build_object(');
  if d = avant then raise exception 'widget_etat : motif introuvable'; end if;
  execute d;
end;
$$;

-- pour la fonction « widget-photo » (rôle service seulement) : la clé dit la maison, la maison dit le fichier
create or replace function public.widget_photo_chemin(p_key text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  k private.widget_keys := private.widget_qui(p_key);
  ph public.moments := private.widget_photo_de(k.family_id);
begin
  if ph.id is null then return null; end if;
  return jsonb_build_object('id', ph.id, 'chemin', ph.image_path);
end;
$$;
revoke all on function public.widget_photo_chemin(text) from public, anon, authenticated;
grant execute on function public.widget_photo_chemin(text) to service_role;
