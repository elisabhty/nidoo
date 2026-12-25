-- Le widget « Ses deux maisons » (Elisa, 25 déc. : « pareil, tester la garde alternée pour construire les widgets qui vont
-- parfaitement »). Avec la clé widget de ce téléphone (20261120200000_widgets.sql), il lit de quoi savoir tout seul, jour après
-- jour, chez qui l'enfant dort : son planning, ses vacances, les changements acceptés.
--   1. le planning est privé (20261224230000_deux_historique.sql) : le parent qui décide le lit ; les autres de sa maison
--      seulement s'il l'a montré à tous. Sinon rien, pas même qu'il existe ;
--   2. ce qui attend une réponse n'est donné qu'au parent qui décide ;
--   3. ni le lien privé, ni les codes, ni les agendas, ni les motifs ne passent par ici, et le widget ne change rien : répondre
--      se fait dans l'appli.

create function private.widget_deux(p_family uuid, p_me uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'v', 1,
    'maison', (select f.house_type from public.families f where f.id = p_family),
    'enfants', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', m.id, 'n', m.display_name, 'c', m.color,
        'lien', l.id, 'cote', c.cote, 'decide', c.moi, 'prive', c.moi and not c.montre,
        'autre', case c.cote when 'a' then l.b_nom else l.a_nom end,
        'rythme', e.rythme,
        'vacances', e.vacances,
        'echanges', coalesce((select jsonb_agg(d.contenu order by d.repondu_at) from public.deux_maisons_demandes d where d.enfant = e.id and d.genre = 'echange' and d.etat = 'oui'), '[]'::jsonb),
        'relie', l.b_family is not null or exists (select 1 from public.deux_maisons_appareils x where x.lien = l.id and x.etat = 'oui'),
        'expire', c.moi and c.cote = 'a' and l.jeton_fin is not null and l.jeton_fin < now(),
        -- quelqu'un a ouvert le lien : à confirmer, une fois
        'ouvert', c.moi and c.cote = 'a' and exists (select 1 from public.deux_maisons_appareils x where x.lien = l.id and x.etat = 'attend'),
        -- ce qui attend : de l'autre (`mien` faux), ou ma proposition à lui
        'demandes', case when c.moi then coalesce((
          select jsonb_agg(jsonb_build_object('genre', d.genre, 'mien', d.par = c.cote)
            || case d.genre when 'echange' then jsonb_build_object('prend', d.contenu -> 'prend', 'rend', d.contenu -> 'rend') else '{}'::jsonb end order by d.created_at desc)
          from public.deux_maisons_demandes d where d.enfant = e.id and d.etat = 'attend'), '[]'::jsonb) else '[]'::jsonb end
      ) order by e.created_at, e.id)
      from public.deux_parents l
      join public.deux_maisons e on e.lien = l.id
      cross join lateral (select case when l.a_family = p_family then 'a' else 'b' end as cote) k
      cross join lateral (select k.cote, coalesce(p_me = case k.cote when 'a' then l.a_parent else l.b_parent end, false) as moi, case k.cote when 'a' then l.a_partage else l.b_partage end as montre) c
      join public.members m on m.id = case c.cote when 'a' then e.a_enfant else e.b_enfant end and m.family_id = p_family
      where (l.a_family = p_family or l.b_family = p_family) and (c.moi or (c.montre and e.rythme is not null))
    ), '[]'::jsonb)
  )
$$;

create function public.widget_deux(p_key text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  -- (la clé, et la personne toujours dans cette maison avec ce compte : 20261226010000_widgets_nuits.sql)
  k private.widget_keys := private.widget_nuits_qui(p_key);
begin
  return private.widget_deux(k.family_id, k.member_id);
end; $$;

revoke all on function private.widget_deux(uuid, uuid) from public, anon, authenticated;
revoke all on function public.widget_deux(text) from public, anon, authenticated;
grant execute on function public.widget_deux(text) to anon, authenticated;
