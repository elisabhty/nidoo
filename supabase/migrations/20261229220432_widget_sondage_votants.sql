-- Le sondage du widget : mêmes votes nominatifs que dans le fil de la maison.
-- Les clés widget vérifient déjà l'identité du membre ; ce helper privé, invoker, vérifie aussi la maison.
create or replace function private.widget_sondage(p_family uuid, p_me uuid) returns jsonb
language sql stable set search_path to '' as $$
  with choisi as (
    select mo.id, mo.body, mo.member_id, mo.poll_options
    from public.moments mo
    where mo.family_id = p_family
      and exists (select 1 from public.members m where m.id = p_me and m.family_id = p_family)
      and mo.poll_options is not null and mo.created_at > now() - interval '7 days'
      and mo.deleted_at is null and not coalesce(mo.hors_fil, false) and mo.reply_to is null
    order by mo.created_at desc limit 1
  )
  select jsonb_build_object(
    'id', mo.id, 'q', mo.body, 'de', mo.member_id, 'choix', to_jsonb(mo.poll_options),
    'voix', r.voix, 'votants', r.votants,
    'moi', (select v.option_index from public.poll_votes v
      where v.moment_id = mo.id and v.family_id = p_family and v.member_id = p_me
        and v.option_index between 0 and cardinality(mo.poll_options) - 1)
  )
  from choisi mo
  cross join lateral (
    select coalesce(jsonb_agg(jsonb_array_length(g.ids) order by o.i), '[]'::jsonb) as voix,
           coalesce(jsonb_agg(g.ids order by o.i), '[]'::jsonb) as votants
    from generate_subscripts(mo.poll_options, 1) as o(i)
    cross join lateral (
      select coalesce(jsonb_agg(v.member_id order by v.created_at desc, v.member_id), '[]'::jsonb) as ids
      from public.poll_votes v
      join public.members m on m.id = v.member_id and m.family_id = p_family
      where v.moment_id = mo.id and v.family_id = p_family and v.option_index = o.i - 1
    ) g
  ) r;
$$;
revoke all on function private.widget_sondage(uuid, uuid) from public, anon, authenticated;

-- Remplacer uniquement le bloc sondage (le reste des widgets garde sa définition et ses droits).
do $migration$
declare
  definition text := pg_get_functiondef('private.widget_etat_base(uuid,uuid)'::regprocedure);
  avant text := $s$    'sondage', (
      select jsonb_build_object(
        'id', mo.id, 'q', mo.body, 'de', mo.member_id, 'choix', to_jsonb(mo.poll_options),
        'voix', (
          select coalesce(jsonb_agg((select count(*) from public.poll_votes v where v.moment_id = mo.id and v.option_index = o.i - 1) order by o.i), '[]'::jsonb)
          from generate_subscripts(mo.poll_options, 1) as o(i)
        ),
        'moi', (select v.option_index from public.poll_votes v where v.moment_id = mo.id and v.member_id = p_me)
      )
      from public.moments mo
      where mo.family_id = p_family and mo.poll_options is not null and mo.created_at > now() - interval '7 days'
      order by mo.created_at desc limit 1
    )$s$;
  apres text := $s$    'sondage', private.widget_sondage(p_family, p_me)$s$;
begin
  if position(apres in definition) > 0 then return; end if;
  if position(avant in definition) = 0 then raise exception 'widget_etat_base : sondage incompatible'; end if;
  execute replace(definition, avant, apres);
end
$migration$;
