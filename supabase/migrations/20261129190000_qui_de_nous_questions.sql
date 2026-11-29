-- Qui de nous ? avec ses propres questions (Elisa, 29 novembre : « avoir la possibilité au début de créer des
-- questions, max 3 par personne ») : la liste des questions mêle nos numéros (0 à 299) et au plus trois textes écrits
-- en lançant la partie (3 à 80 lettres). Et la tour se joue à deux, toujours (« la tour max 2 joueurs »).
-- Le reste de start_partie est inchangé.
create or replace function public.start_partie(p_family uuid, p_kind text, p_players uuid[], p_setup jsonb default '{}')
returns uuid language plpgsql security definer set search_path = '' as $$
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
  if p_kind not in ('bataille', 'quidenous', 'dessin', 'annee', 'telephone', 'tour') then raise exception 'JEU_INCONNU'; end if;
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
  if (p_kind in ('bataille', 'dessin', 'tour') and n <> 2)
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
    -- la tour est vide ; celui qui lance commence, avec une forme tirée au hasard
    st := jsonb_build_object('pieces', '[]'::jsonb, 'prochaine', floor(random() * 9)::int);
    tour := me;
  else
    st := jsonb_build_object('avance', (select jsonb_agg(0) from generate_series(1, n)));
    sec := jsonb_build_object('carnets', (select jsonb_agg('[]'::jsonb) from generate_series(1, n)));
  end if;

  insert into public.parties (family_id, kind, players, turn, state) values (p_family, p_kind, pl, tour, st) returning id into pid;
  insert into private.partie_secrets (partie_id, data) values (pid, sec);
  return pid;
end;
$$;
