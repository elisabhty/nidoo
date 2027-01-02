-- « Qui veut quoi ? » : un cappuccino ET un croissant (Elisa, 2 janv.). Un sondage ordinaire garde une seule réponse.
-- Toujours une ligne par personne : `choix` porte toutes ses réponses (vide : elle les a retirées), `option_index` la première.
-- Un téléphone ou un widget d'avant ne connaît que `option_index` et continue de voter sans erreur.
alter table public.poll_votes add column choix smallint[];
alter table public.poll_votes add constraint poll_votes_choix_valide
  check (choix is null or (cardinality(choix) <= 6 and choix <@ '{0,1,2,3,4,5}'::smallint[]));

create function private.poll_votes_choix() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.choix is null then return new; end if;
  -- une version d'avant change `option_index` sans connaître la liste : cette réponse remplace les autres
  if tg_op = 'UPDATE' and new.choix is not distinct from old.choix and new.option_index is distinct from old.option_index then
    new.choix := null;
    return new;
  end if;
  new.choix := array(select distinct c from unnest(new.choix) c order by c);
  if cardinality(new.choix) = 0 then return new; end if;
  if not exists (
    select 1 from public.moments m
    where m.id = new.moment_id and new.choix[cardinality(new.choix)] < cardinality(m.poll_options)
  ) then
    raise exception 'SONDAGE_INVALIDE';
  end if;
  new.option_index := new.choix[1];
  return new;
end;
$$;
revoke all on function private.poll_votes_choix() from public, anon, authenticated;
create trigger poll_votes_choix before insert or update on public.poll_votes for each row execute function private.poll_votes_choix();

-- « 🌅 Petit-déjeuner · Qui veut quoi ? », dans chaque langue : les mêmes titres que src/lib/tourneeIdees.ts (tests/tournee.test.mjs)
create function private.qui_veut_quoi(p_body text) returns boolean
language sql immutable set search_path = '' as $$
  select coalesce(
    split_part(p_body, ' · ', 2) = any (array['Qui veut quoi ?', 'Who wants what?', '¿Quién quiere qué?', 'Quem quer o quê?', 'Chi vuole cosa?', 'Wer möchte was?'])
    and split_part(p_body, ' · ', 1) = any (array[
      '🍽️ Repas', '🍽️ Meal', '🍽️ Comida', '🍽️ Refeição', '🍽️ Pasto', '🍽️ Essen',
      '🥤 Boissons', '🥤 Drinks', '🥤 Bebidas', '🥤 Bevande', '🥤 Getränke',
      '🍪 Goûter', '🍪 Snack', '🍪 Merienda', '🍪 Lanche', '🍪 Merenda',
      '🌅 Petit-déjeuner', '🌅 Breakfast', '🌅 Desayuno', '🌅 Café da manhã', '🌅 Colazione', '🌅 Frühstück', '🌅 Pequeno-almoço'])
    and split_part(p_body, ' · ', 3) = '', false)
$$;
revoke all on function private.qui_veut_quoi(text) from public, anon, authenticated;

-- Le widget : `mes`, toutes mes réponses ; `gens`, combien de personnes ont répondu (un widget d'avant lit encore `moi`).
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
  ), reponses as (
    select v.member_id, v.created_at, c.i
    from choisi mo
    join public.poll_votes v on v.moment_id = mo.id and v.family_id = p_family
    join public.members m on m.id = v.member_id and m.family_id = p_family
    cross join lateral unnest(coalesce(v.choix, array[v.option_index])) as c(i)
    where c.i between 0 and cardinality(mo.poll_options) - 1
  )
  select jsonb_build_object(
    'id', mo.id, 'q', mo.body, 'de', mo.member_id, 'choix', to_jsonb(mo.poll_options),
    'voix', r.voix, 'votants', r.votants,
    'moi', (select min(x.i) from reponses x where x.member_id = p_me),
    'mes', (select coalesce(jsonb_agg(x.i order by x.i), '[]'::jsonb) from reponses x where x.member_id = p_me),
    'gens', (select count(distinct x.member_id) from reponses x),
    'plusieurs', private.qui_veut_quoi(mo.body)
  )
  from choisi mo
  cross join lateral (
    select coalesce(jsonb_agg(jsonb_array_length(g.ids) order by o.i), '[]'::jsonb) as voix,
           coalesce(jsonb_agg(g.ids order by o.i), '[]'::jsonb) as votants
    from generate_subscripts(mo.poll_options, 1) as o(i)
    cross join lateral (
      select coalesce(jsonb_agg(x.member_id order by x.created_at desc, x.member_id), '[]'::jsonb) as ids
      from reponses x where x.i = o.i - 1
    ) g
  ) r;
$$;
revoke all on function private.widget_sondage(uuid, uuid) from public, anon, authenticated;

-- Voter depuis le widget : pour « Qui veut quoi ? », un toucher ajoute ou retire. `v` : ce que le widget veut voir après le toucher
-- (deux envois du même geste ne s'annulent pas) ; sans `v` (un widget d'avant), on inverse. Le reste de widget_agir ne change pas.
do $migration$
declare
  definition text := pg_get_functiondef('public.widget_agir(text,text,jsonb)'::regprocedure);
  avant text := $s$    insert into public.poll_votes (moment_id, family_id, member_id, option_index) values (v_id, k.family_id, k.member_id, v_n)
      on conflict (moment_id, member_id) do update set option_index = excluded.option_index;
$s$;
  apres text := $s$    if not private.qui_veut_quoi((select mo.body from public.moments mo where mo.id = v_id)) then
      insert into public.poll_votes (moment_id, family_id, member_id, option_index) values (v_id, k.family_id, k.member_id, v_n)
        on conflict (moment_id, member_id) do update set option_index = excluded.option_index;
    elsif a ->> 'v' = 'false' then
      update public.poll_votes p set choix = array_remove(coalesce(p.choix, array[p.option_index]), v_n::smallint)
        where p.moment_id = v_id and p.member_id = k.member_id;
    else
      insert into public.poll_votes as p (moment_id, family_id, member_id, option_index, choix) values (v_id, k.family_id, k.member_id, v_n, array[v_n::smallint])
        on conflict (moment_id, member_id) do update set choix = case
          when a ->> 'v' is null and v_n = any (coalesce(p.choix, array[p.option_index])) then array_remove(coalesce(p.choix, array[p.option_index]), v_n::smallint)
          else coalesce(p.choix, array[p.option_index]) || v_n::smallint end;
    end if;
$s$;
begin
  if position('private.qui_veut_quoi' in definition) > 0 then return; end if;
  if position(avant in definition) = 0 then raise exception 'widget_agir : je ne trouve pas le vote'; end if;
  execute replace(definition, avant, apres);
end
$migration$;
