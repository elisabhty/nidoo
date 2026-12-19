-- NIDOO — Moitié-moitié (Elisa, 19 déc., d'après halfandhalf.art).
-- Une partie à deux, trois sujets. Pour chaque sujet, l'un dessine la moitié gauche de la feuille, l'autre la droite
-- (on alterne : au premier, celui qui a lancé prend la gauche), chacun sans voir la moitié de l'autre.
-- state : sujets (les trois), faits (combien de moitiés chacun a dessinées), reveles (les dessins recollés, dans l'ordre,
-- dès que les deux moitiés sont faites). Les moitiés pas encore recollées restent dans private.partie_secrets (m[k][côté]) :
-- chacun ne reçoit que les siennes (secret_partie → moities).

alter table public.parties drop constraint parties_kind_check;
alter table public.parties add constraint parties_kind_check
  check (kind in ('bataille', 'quidenous', 'dessin', 'annee', 'telephone', 'tour', 'moitie'));

/** Les sujets (la même liste que SUJETS_MOITIE dans src/lib/parties.ts). */
create or replace function private.sujets_moitie() returns text[]
language sql immutable set search_path = '' as $$
  select array[
    'une sirène',
    'un dinosaure',
    'un robot',
    'une licorne',
    'un chat astronaute',
    'un bonhomme de neige',
    'une fusée',
    'un chevalier',
    'un monstre',
    'un super-héros',
    'un dragon',
    'un pirate',
    'une reine',
    'un extraterrestre',
    'un éléphant',
    'une girafe',
    'un hibou',
    'un camion de pompiers',
    'un château',
    'un clown',
    'une voiture de course',
    'un sapin de Noël',
    'un gâteau d’anniversaire',
    'une sorcière',
    'un lapin',
    'un cowboy',
    'une pieuvre',
    'un papillon',
    'un panda roux',
    'un cactus',
    'une baleine',
    'un magicien',
    'une fée',
    'un ours en pyjama',
    'une vache',
    'un pingouin',
    'une citrouille',
    'un roi',
    'un hamburger',
    'un vampire',
    'un escargot',
    'une maison hantée',
    'un footballeur',
    'une danseuse',
    'un crocodile',
    'un mouton',
    'un hérisson',
    'un bateau pirate',
    'une tortue',
    'un lion'
  ]::text[]
$$;

/** Une moitié : un dessin valable dont chaque point reste de son côté de la ligne du milieu (x = 500), à 20 près pour
 *  l'épaisseur du trait. côté 0 : la gauche, 1 : la droite. */
create or replace function private.moitie_ok(d jsonb, cote int) returns boolean
language plpgsql immutable set search_path = '' as $$
declare
  t jsonb;
  i int;
  x numeric;
begin
  if not private.dessin_ok(d) then return false; end if;
  for t in select v from jsonb_array_elements(d) v loop
    if jsonb_typeof(t) <> 'object' or jsonb_typeof(t -> 'p') is distinct from 'array' or jsonb_array_length(t -> 'p') < 2 then return false; end if;
    for i in 0 .. jsonb_array_length(t -> 'p') - 1 by 2 loop
      if jsonb_typeof(t -> 'p' -> i) <> 'number' or jsonb_typeof(t -> 'p' -> (i + 1)) is distinct from 'number' then return false; end if;
      x := (t -> 'p' ->> i)::numeric;
      if (cote = 0 and x > 520) or (cote = 1 and x < 480) then return false; end if;
    end loop;
  end loop;
  return true;
end;
$$;

create or replace function private.act_moitie(pa public.parties, sec jsonb, me uuid, side int, a jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  st jsonb := pa.state;
  n int := jsonb_array_length(pa.state -> 'sujets');
  k int := (pa.state -> 'faits' ->> (side - 1))::int;
  cote int;
  autre int;
  revele boolean;
  p uuid;
begin
  if a ->> 't' is distinct from 'moitie' then raise exception 'COUP_INTERDIT'; end if;
  -- k envoyé par le téléphone : une moitié envoyée deux fois (deux touchers) ne devient pas la suivante
  if k >= n or (a ? 'k' and (a ->> 'k') is distinct from k::text) then raise exception 'DEJA_FAIT'; end if;
  cote := (k + side - 1) % 2;
  if not private.moitie_ok(a -> 'd', cote) then raise exception 'DESSIN_VIDE'; end if;
  sec := jsonb_set(sec, array['m', k::text, cote::text], a -> 'd');
  st := jsonb_set(st, array['faits', (side - 1)::text], to_jsonb(k + 1));
  autre := (st -> 'faits' ->> (2 - side))::int;
  revele := autre > k;
  if revele then
    st := jsonb_set(st, '{reveles}', (st -> 'reveles') || jsonb_build_array(jsonb_build_object('g', sec -> 'm' -> k -> 0, 'd', sec -> 'm' -> k -> 1)));
  end if;
  update private.partie_secrets set data = sec where partie_id = pa.id;
  if (st -> 'faits' ->> 0)::int >= n and (st -> 'faits' ->> 1)::int >= n then
    update public.parties set state = st, status = 'fini', turn = null, updated_at = now() where id = pa.id;
    foreach p in array pa.players loop
      perform private.award(pa.family_id, p, 'moitie', 1, 5);
    end loop;
    return jsonb_build_object('fini', true, 'revele', revele);
  end if;
  update public.parties set state = st, updated_at = now() where id = pa.id;
  return jsonb_build_object('fini', false, 'revele', revele);
end;
$$;
revoke all on function private.act_moitie(public.parties, jsonb, uuid, int, jsonb), private.moitie_ok(jsonb, int), private.sujets_moitie()
  from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.start_partie(p_family uuid, p_kind text, p_players uuid[], p_setup jsonb DEFAULT '{}'::jsonb)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  me uuid := private.my_member(p_family);
  pl uuid[];
  x uuid;
  n int;
  pid uuid;
  st jsonb;
  sec jsonb := '{}';
  tour uuid;
  photos text[];
  an int := extract(year from now())::int;
begin
  if me is null then raise exception 'PAS_MEMBRE'; end if;
  if p_kind not in ('bataille', 'quidenous', 'dessin', 'annee', 'telephone', 'tour', 'moitie') then raise exception 'JEU_INCONNU'; end if;
  pl := array[me];
  foreach x in array coalesce(p_players, '{}') loop
    if x is not null and not x = any (pl) then pl := pl || x; end if;
  end loop;
  if exists (
    select 1 from unnest(pl) y
    where not (p_kind = 'tour' and y = '00000000-0000-4000-8000-00000000da7a'::uuid)
      and not exists (select 1 from public.members m where m.id = y and m.family_id = p_family and m.user_id is not null)
  ) then
    raise exception 'ADVERSAIRE_INCONNU';
  end if;
  n := cardinality(pl);
  if (p_kind in ('bataille', 'dessin', 'tour', 'moitie') and n <> 2)
     or (p_kind in ('quidenous', 'annee') and n not between 2 and 8)
     or (p_kind = 'telephone' and n not between 3 and 8) then
    raise exception 'JOUEURS';
  end if;
  if (select count(*) from public.parties p where p.family_id = p_family and p.status = 'en_cours') >= 40 then
    raise exception 'TROP_DE_PARTIES';
  end if;

  if p_kind = 'bataille' then
    st := jsonb_build_object('phase', 'placement', 'pret', '[false, false]'::jsonb,
      'b1', (select jsonb_agg(0) from generate_series(1, 64)), 'b2', (select jsonb_agg(0) from generate_series(1, 64)),
      's1', '[]'::jsonb, 's2', '[]'::jsonb);
    sec := jsonb_build_object('f1', private.bataille_flotte(), 'f2', private.bataille_flotte());
  elsif p_kind = 'quidenous' then
    if jsonb_typeof(p_setup -> 'q') is distinct from 'array' or jsonb_array_length(p_setup -> 'q') not between 3 and 15
       or exists (select 1 from jsonb_array_elements(p_setup -> 'q') q
                  where not ((jsonb_typeof(q) = 'number' and q::int between 0 and 299)
                          or (jsonb_typeof(q) = 'string' and char_length(btrim(q #>> '{}')) between 3 and 80)))
       or (select count(*) from jsonb_array_elements(p_setup -> 'q') q where jsonb_typeof(q) = 'string') > 3 then
      raise exception 'COUP_INTERDIT';
    end if;
    st := jsonb_build_object('q', (select jsonb_agg(case when jsonb_typeof(q) = 'string' then to_jsonb(btrim(q #>> '{}')) else q end order by o)
                                   from jsonb_array_elements(p_setup -> 'q') with ordinality t(q, o)),
      'i', 0, 'votes', '[]'::jsonb, 'rondes', '[]'::jsonb, 'accords', 0);
    sec := jsonb_build_object('votes', '{}'::jsonb);
  elsif p_kind = 'dessin' then
    st := jsonb_build_object('n', 4, 'i', 0, 'phase', 'dessin', 'dessin', null, 'essais', '[]'::jsonb, 'rondes', '[]'::jsonb, 'trouves', 0);
    sec := jsonb_build_object('mot', private.mot_au_hasard());
    tour := me;
  elsif p_kind = 'annee' then
    select array_agg(v order by o) into photos from jsonb_array_elements_text(p_setup -> 'photos') with ordinality t(v, o);
    if coalesce(cardinality(photos), 0) not between 1 and 5
       or jsonb_typeof(p_setup -> 'annees') <> 'array' or jsonb_array_length(p_setup -> 'annees') <> cardinality(photos)
       or exists (select 1 from jsonb_array_elements(p_setup -> 'annees') y where jsonb_typeof(y) <> 'number' or y::int not between 1850 and an) then
      raise exception 'ANNEE_INVALIDE';
    end if;
    if (select count(*) from storage.objects o
        where o.bucket_id = 'jeux' and o.name = any (photos) and o.name like p_family::text || '/%') <> cardinality(photos) then
      raise exception 'PHOTO_INCONNUE';
    end if;
    st := jsonb_build_object('photos', to_jsonb(photos), 'fait', '[]'::jsonb);
    sec := jsonb_build_object('annees', p_setup -> 'annees', 'reponses', '{}'::jsonb);
  elsif p_kind = 'tour' then
    st := jsonb_build_object('pieces', '[]'::jsonb, 'prochaine', floor(random() * 9)::int);
    tour := me;
  elsif p_kind = 'moitie' then
    st := jsonb_build_object('sujets', (select jsonb_agg(t.sujet) from (select u.sujet from unnest(private.sujets_moitie()) as u(sujet) order by random() limit 3) t),
      'faits', '[0, 0]'::jsonb, 'reveles', '[]'::jsonb);
    sec := jsonb_build_object('m', '[[null, null], [null, null], [null, null]]'::jsonb);
  else
    st := jsonb_build_object('avance', (select jsonb_agg(0) from generate_series(1, n)));
    sec := jsonb_build_object('carnets', (select jsonb_agg('[]'::jsonb) from generate_series(1, n)));
  end if;

  insert into public.parties (family_id, kind, players, turn, state) values (p_family, p_kind, pl, tour, st) returning id into pid;
  insert into private.partie_secrets (partie_id, data) values (pid, sec);
  return pid;
end;
$function$;

CREATE OR REPLACE FUNCTION public.act_partie(p_partie uuid, p_action jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  pa public.parties%rowtype;
  sec jsonb;
  me uuid;
  side int;
begin
  select * into pa from public.parties where id = p_partie for update;
  if not found then raise exception 'PARTIE_INCONNUE'; end if;
  me := private.my_member(pa.family_id);
  side := array_position(pa.players, me);
  if me is null or side is null then raise exception 'PAS_JOUEUR'; end if;
  if pa.status <> 'en_cours' then raise exception 'PARTIE_FINIE'; end if;
  select data into sec from private.partie_secrets where partie_id = pa.id for update;
  -- à la tour, le panda joue par le téléphone d'un joueur (c'est là que tourne la physique)
  if pa.kind = 'tour' and p_action ->> 'pour' = 'panda' then
    if pa.turn is distinct from '00000000-0000-4000-8000-00000000da7a'::uuid then raise exception 'PAS_TON_TOUR'; end if;
    return private.act_tour(pa, '00000000-0000-4000-8000-00000000da7a'::uuid, array_position(pa.players, '00000000-0000-4000-8000-00000000da7a'::uuid), p_action);
  end if;
  return case pa.kind
    when 'bataille' then private.act_bataille(pa, sec, me, side, p_action)
    when 'quidenous' then private.act_quidenous(pa, sec, me, p_action)
    when 'dessin' then private.act_dessin(pa, sec, me, side, p_action)
    when 'annee' then private.act_annee(pa, sec, me, side, p_action)
    when 'tour' then private.act_tour(pa, me, side, p_action)
    when 'moitie' then private.act_moitie(pa, sec, me, side, p_action)
    else private.act_telephone(pa, sec, me, side, p_action)
  end;
end;
$function$;

CREATE OR REPLACE FUNCTION public.secret_partie(p_partie uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  pa public.parties%rowtype;
  sec jsonb;
  me uuid;
  side int;
  n int;
  k int;
  j int;
  etapes jsonb := '[]';
begin
  select * into pa from public.parties where id = p_partie;
  if not found then raise exception 'PARTIE_INCONNUE'; end if;
  me := private.my_member(pa.family_id);
  side := array_position(pa.players, me);
  if me is null or side is null then return '{}'; end if;
  select data into sec from private.partie_secrets where partie_id = pa.id;
  n := cardinality(pa.players);
  if pa.kind = 'bataille' then
    return jsonb_build_object('flotte', sec -> ('f' || side));
  elsif pa.kind = 'quidenous' then
    return jsonb_build_object('vote', sec -> 'votes' -> me::text);
  elsif pa.kind = 'dessin' then
    if pa.status = 'en_cours' and pa.state ->> 'phase' = 'dessin' and pa.turn = me then
      return jsonb_build_object('mot', sec ->> 'mot');
    end if;
    return '{}';
  elsif pa.kind = 'tour' then
    return '{}';
  elsif pa.kind = 'moitie' then
    -- mes moitiés pas encore recollées (celles des dessins que l'autre n'a pas encore faits)
    for k in jsonb_array_length(pa.state -> 'reveles') .. (pa.state -> 'faits' ->> (side - 1))::int - 1 loop
      etapes := etapes || jsonb_build_array(jsonb_build_object('k', k, 'd', sec -> 'm' -> k -> ((k + side - 1) % 2)));
    end loop;
    return jsonb_build_object('moities', etapes);
  elsif pa.kind = 'annee' then
    if side = 1 then return jsonb_build_object('annees', sec -> 'annees'); end if;
    return jsonb_build_object('mes', sec -> 'reponses' -> me::text);
  end if;
  if pa.status <> 'en_cours' then return '{}'; end if;
  for k in 0..n - 1 loop
    j := (pa.state -> 'avance' ->> k)::int;
    if j < n and pa.players[((k + j) % n) + 1] = me then
      etapes := etapes || jsonb_build_array(jsonb_build_object('k', k, 'j', j, 'avant', case when j > 0 then sec -> 'carnets' -> k -> (j - 1) -> 'v' end));
    end if;
  end loop;
  return jsonb_build_object('etapes', etapes);
end;
$function$;
