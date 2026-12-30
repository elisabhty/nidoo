-- RPC distincte pour que les anciennes versions de notifier ne traitent jamais
-- un réveil silencieux comme une alerte. Une alerte par minute et par paire.
create or replace function public.notification_geste_widget(p_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
    t public.thoughts%rowtype;
    auteur public.members%rowtype;
    dest record;
    alerter boolean;
    v jsonb := '[]'::jsonb;
begin
    select * into t from public.thoughts where id = p_id;
    if not found or t.created_at < now() - interval '10 minutes' or t.seen_at is not null then return v; end if;
    -- Un même appel rejoué ne doit pas réveiller deux fois le même appareil.
    insert into private.notifications_envoyees (cle) values ('widget-geste:' || t.id)
      on conflict do nothing;
    if not found then return v; end if;
    select * into auteur from public.members where id = t.from_member;
    insert into private.notifications_envoyees (cle)
      values ('geste:' || t.from_member || ':' || t.to_member || ':' || floor(extract(epoch from t.created_at) / 60)::bigint)
      on conflict do nothing;
    alerter := found;
    for dest in
      select mb.id, mb.user_id, mb.display_name from public.members mb
      where mb.id = t.to_member and mb.family_id = t.family_id and mb.user_id is not null and mb.user_id is distinct from auteur.user_id
        and not exists (select 1 from public.reglages_notifications r where r.user_id = mb.user_id and not r.gestes)
    loop
      if not alerter then
        return jsonb_build_array(jsonb_build_object('widgets_seuls', true,
          'appareils', (select coalesce(jsonb_agg(jsonb_build_object('jeton', a.jeton, 'bac_a_sable', a.bac_a_sable)), '[]'::jsonb)
                        from public.appareils a where a.user_id = dest.user_id)));
      end if;
      v := v || jsonb_build_array(jsonb_build_object(
        'titre', auteur.display_name || case t.kind
          when 'calin' then ' te fait un câlin' when 'bisou' then ' te fait un bisou'
          when 'courage' then ' croit en toi' when 'coeur' then ' pense à toi' else ' t’a laissé un mot' end,
        'corps', case t.kind
          when 'calin' then E'Un câlin en retour\u00a0?' when 'bisou' then E'Un bisou en retour\u00a0?'
          when 'courage' then 'Tu vas y arriver, ' || split_part(btrim(dest.display_name), ' ', 1) || '.'
          when 'coeur' then ''
          else left(coalesce(nullif(btrim(t.message), ''), 'Un petit mot t’attend dans Nidoo.'), 160) end,
        'fil', 'gestes-' || t.family_id,
        'ouvrir', jsonb_build_object('ecran', 'recus', 'maison', t.family_id, 'geste', t.id),
        'rafraichir', true,
        'direct', jsonb_build_object(
          'type', 'GesteDirect',
          'attributs', jsonb_build_object('id', t.id, 'de', t.from_member, 'nom', auteur.display_name, 'moi', dest.id, 'monNom', dest.display_name),
          -- (la scène : les mêmes noms que GesteDirect, ios/App/Partage/GesteDirect.swift)
          'etat', jsonb_strip_nulls(jsonb_build_object('k', t.kind, 'mot', left(t.message, 140), 's', t.scene))),
        'appareils', (select coalesce(jsonb_agg(jsonb_build_object('jeton', a.jeton, 'bac_a_sable', a.bac_a_sable, 'direct', a.direct)), '[]'::jsonb)
                      from public.appareils a where a.user_id = dest.user_id)));
    end loop;
    return v;
end;
$$;
revoke all on function public.notification_geste_widget(uuid) from public, anon, authenticated;
grant execute on function public.notification_geste_widget(uuid) to service_role;
