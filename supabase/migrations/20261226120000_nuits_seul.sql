-- Les nuits d'un bébé, pour un parent seul (Elisa, 26 déc. : une maman dont l'autre parent n'est pas dans Nidoo lisait « Il faut
-- être deux », et ne pouvait rien noter à 3 h du matin).
--   1. `parents` accepte une seule personne. Le reste ne change pas : seuls ceux qui y sont écrits lisent, règlent et notent, et
--      chacun a son téléphone ;
--   2. le widget reçoit ces nuits-là aussi.
-- Des règles assouplies : aucune ligne déjà enregistrée n'est touchée. Les notifications n'ont rien à changer : sans autre parent,
-- il n'y a personne à prévenir ; quand il arrive, « partage les nuits » part comme avant (20261226100800_notifications_maisons_nuits.sql).

do $$
declare c text;
begin
  for c in select conname from pg_constraint where conrelid = 'public.nuits'::regclass and contype = 'c' and pg_get_constraintdef(oid) ilike '%cardinality(parents)%' loop
    execute format('alter table public.nuits drop constraint %I', c);
  end loop;
end $$;
alter table public.nuits add constraint nuits_parents_check check (
  cardinality(parents) between 1 and 2 and array_position(parents, null) is null and (cardinality(parents) = 1 or parents[1] <> parents[2])
);

drop policy nuits_poser on public.nuits;
create policy nuits_poser on public.nuits for insert to authenticated with check (
  private.my_member(family_id) = any(parents)
  and exists (select 1 from public.members b where b.id = bebe_id and b.family_id = nuits.family_id and b.user_id is null)
  and (select count(*) from public.members m where m.id = any(parents) and m.family_id = nuits.family_id and m.user_id is not null) = cardinality(parents)
);
drop policy nuits_changer on public.nuits;
create policy nuits_changer on public.nuits for update to authenticated using (private.my_member(family_id) = any(parents)) with check (
  private.my_member(family_id) = any(parents)
  and exists (select 1 from public.members b where b.id = bebe_id and b.family_id = nuits.family_id and b.user_id is null)
  and (select count(*) from public.members m where m.id = any(parents) and m.family_id = nuits.family_id and m.user_id is not null) = cardinality(parents)
);

create or replace function private.widget_nuits(p_family uuid, p_me uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'v', 1,
    'moi', p_me,
    'bebes', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', b.id, 'n', b.display_name, 'c', b.color,
        'debut', n.debut, 'releve', n.releve, 'fin', n.fin,
        'premier', n.premier, 'ref', n.ref, 'repas', n.repas, 'fuseau', n.fuseau,
        -- les parents, dans l'ordre ; « la » : encore dans la maison. Un parent seul : une place vide à côté de lui, comme quand
        -- l'autre a quitté la maison ; les widgets déjà installés savent alors qu'il n'y a ni tour ni relais
        'parents', (
          select jsonb_agg(jsonb_build_object('id', p.id, 'n', coalesce(m.display_name, ''), 'c', coalesce(m.color, 'lavande'), 'la', m.id is not null) order by p.rang)
          from unnest(n.parents) with ordinality p(id, rang)
          left join public.members m on m.id = p.id and m.family_id = n.family_id
        ) || case when cardinality(n.parents) = 1 then jsonb_build_array(jsonb_build_object('id', '', 'n', '', 'c', 'lavande', 'la', false)) else '[]'::jsonb end,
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
