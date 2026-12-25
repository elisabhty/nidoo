-- Le widget « Les nuits », l'île dynamique et l'écran verrouillé (Elisa, 25 déc. : « faire en fonction des widgets. Un ou
-- deux widgets, en petit, en moyen. Et une Dynamic Island »). Avec la clé widget de ce téléphone (20261120200000_widgets.sql) :
--   1. lire les nuits que je partage, et elles seules : l'allaitement et le journal d'un bébé ne sont que pour ses deux
--      parents (20261224010000_nuits_parents.sql) ; les autres reçoivent une liste vide ;
--   2. noter un réveil d'un toucher, avec les mêmes règles que l'appli ; rejoué (le réseau revient), il ne compte qu'une fois ;
--   3. le retirer (« Annuler »), seulement si c'est le mien.
-- Des fonctions à part : widget_etat et widget_agir ne changent pas.

create function private.widget_nuits(p_family uuid, p_me uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'v', 1,
    'moi', p_me,
    'bebes', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', b.id, 'n', b.display_name, 'c', b.color,
        'debut', n.debut, 'releve', n.releve, 'fin', n.fin,
        'premier', n.premier, 'ref', n.ref, 'repas', n.repas, 'fuseau', n.fuseau,
        -- les deux parents, dans l'ordre ; « la » : encore dans la maison
        'parents', (
          select jsonb_agg(jsonb_build_object('id', p.id, 'n', coalesce(m.display_name, ''), 'c', coalesce(m.color, 'lavande'), 'la', m.id is not null) order by p.rang)
          from unnest(n.parents) with ordinality p(id, rang)
          left join public.members m on m.id = p.id and m.family_id = n.family_id
        ),
        -- les heures d'avant, changées depuis deux jours : la nuit en cours garde les siennes (src/lib/nuits.ts)
        'changements', coalesce((
          select jsonb_agg(jsonb_build_object('at', c.at, 'debut', (c.avant ->> 'debut')::int, 'releve', (c.avant ->> 'releve')::int, 'fin', (c.avant ->> 'fin')::int) order by c.at desc)
          from public.nuit_changements c where c.bebe_id = n.bebe_id and c.family_id = n.family_id and c.at > now() - interval '48 hours'
        ), '[]'::jsonb),
        'reveils', coalesce((
          select jsonb_agg(jsonb_build_object('id', r.id, 'k', r.kind, 'c', r.cote, 'at', r.at, 'de', r.member_id) order by r.at desc)
          from (select * from public.nuit_reveils v where v.bebe_id = n.bebe_id and v.family_id = n.family_id and v.at > now() - interval '40 hours' order by v.at desc limit 80) r
        ), '[]'::jsonb)
      ) order by b.joined_at, b.id)
      from public.nuits n
      join public.members b on b.id = n.bebe_id and b.family_id = n.family_id
      where n.family_id = p_family and p_me = any(n.parents)
    ), '[]'::jsonb)
  )
$$;

-- La clé, et la personne toujours dans cette maison avec ce compte.
create function private.widget_nuits_qui(p_key text)
returns private.widget_keys language plpgsql security definer set search_path = '' as $$
declare
  k private.widget_keys := private.widget_qui(p_key);
begin
  if not exists (select 1 from public.members m where m.id = k.member_id and m.family_id = k.family_id and m.user_id = k.user_id) then
    raise exception 'CLE_INCONNUE';
  end if;
  return k;
end; $$;

create function public.widget_nuits(p_key text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  k private.widget_keys := private.widget_nuits_qui(p_key);
begin
  return private.widget_nuits(k.family_id, k.member_id);
end; $$;

create function public.widget_nuit_noter(p_key text, p_id uuid, p_bebe uuid, p_kind text, p_cote text, p_at timestamptz)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  k private.widget_keys := private.widget_nuits_qui(p_key);
begin
  if not exists (select 1 from public.nuits n where n.bebe_id = p_bebe and n.family_id = k.family_id and k.member_id = any(n.parents)) then
    raise exception 'NUIT_REFUSEE';
  end if;
  if p_id is null or p_kind is null or p_kind not in ('tetee', 'biberon', 'couche', 'calin')
     or (p_cote is not null and (p_kind <> 'tetee' or p_cote not in ('g', 'd'))) then
    raise exception 'REVEIL_INVALIDE';
  end if;
  if p_at is null or p_at < now() - interval '36 hours' or p_at > now() + interval '10 minutes' then
    raise exception 'HEURE_REFUSEE';
  end if;
  insert into public.nuit_reveils(id, family_id, bebe_id, member_id, kind, cote, at)
    values (p_id, k.family_id, p_bebe, k.member_id, p_kind, p_cote, p_at)
  on conflict (id) do nothing;
  return private.widget_nuits(k.family_id, k.member_id);
end; $$;

create function public.widget_nuit_retirer(p_key text, p_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  k private.widget_keys := private.widget_nuits_qui(p_key);
begin
  delete from public.nuit_reveils r where r.id = p_id and r.member_id = k.member_id and r.family_id = k.family_id;
  return private.widget_nuits(k.family_id, k.member_id);
end; $$;

revoke all on function private.widget_nuits(uuid, uuid), private.widget_nuits_qui(text) from public, anon, authenticated;
revoke all on function public.widget_nuits(text), public.widget_nuit_noter(text, uuid, uuid, text, text, timestamptz), public.widget_nuit_retirer(text, uuid) from public, anon, authenticated;
-- (le widget n'a pas de session : il se présente avec sa clé)
grant execute on function public.widget_nuits(text), public.widget_nuit_noter(text, uuid, uuid, text, text, timestamptz), public.widget_nuit_retirer(text, uuid) to anon, authenticated;
