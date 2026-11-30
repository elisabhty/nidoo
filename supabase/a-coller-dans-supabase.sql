-- NIDOO — À coller dans Supabase : SQL Editor › New query › coller tout › Run.
-- Cinq changements (les six d'avant sont déjà en place), sans rien effacer ; on peut le relancer sans risque.
-- ✅ Appliqué sur la base de production le 30 novembre 2026 (migration nidoo_parties_7_a_11_…) : rien à coller.

-- ═══════════ 7. L'agenda en 8 catégories, et son anniversaire avec son accord ═══════════
-- L'agenda en 8 catégories (Elisa, 29 et 30 novembre) : anniversaire, rendez-vous, activité, repas en famille,
-- sortie, vacances, événement, autre. Les anciennes versions de l'appli lisent les nouvelles comme un « événement ».
alter table public.events drop constraint if exists events_kind_check;
alter table public.events add constraint events_kind_check
  check (kind in ('anniversaire', 'rdv', 'activite', 'repas', 'sortie', 'vacances', 'evenement', 'autre'));

-- Son anniversaire, avec son accord : la personne concernée peut changer sa date ou le retirer de l'agenda,
-- même quand un proche l'a ajouté pour elle (avant, seul l'auteur d'un événement pouvait y toucher).
drop policy if exists events_update on public.events;
create policy events_update on public.events for update
  using (private.is_member(family_id) and (created_by is null or created_by = private.my_member(family_id)
    or (kind = 'anniversaire' and members = array[private.my_member(family_id)])))
  with check (private.is_member(family_id) and (created_by is null or created_by = private.my_member(family_id)
    or (kind = 'anniversaire' and members = array[private.my_member(family_id)])));
drop policy if exists events_delete on public.events;
create policy events_delete on public.events for delete
  using (private.is_member(family_id) and (created_by is null or created_by = private.my_member(family_id)
    or (kind = 'anniversaire' and members = array[private.my_member(family_id)])));

-- ═══════════ 8. Dessine et devine en direct, sans mots en double ═══════════
-- Dessine et devine, en direct (Elisa, 29 novembre : « il peut faire les propositions en même temps que je fais le
-- dessin »). Celui qui dessine envoie sa feuille trait par trait (« trace ») : l'autre la voit se faire et propose
-- pendant ce temps, avec ses 3 essais. « Envoyer le dessin » reste possible (l'autre devine plus tard, s'il n'est pas là).
-- Un autre mot efface la feuille et les propositions. Les mots ne reviennent plus dans une même partie : ni celui
-- qu'on vient de dessiner, ni un mot déjà passé (Elisa, 29 nov. : « ne pas avoir les mêmes mots nous deux »).
-- Le reste ne change pas (manches, étoiles, mot secret).

-- un mot jamais tiré dans cette partie (s'il n'en reste plus, n'importe lequel sauf l'actuel)
create or replace function private.mot_nouveau(sec jsonb) returns text
language sql volatile set search_path = '' as $$
  select coalesce(
    (select m.mot from private.mots_dessin m
      where m.mot is distinct from sec ->> 'mot'
        and not (coalesce(sec -> 'vus', '[]'::jsonb) ? m.mot)
      order by random() limit 1),
    private.mot_au_hasard(sec ->> 'mot'))
$$;

create or replace function private.act_dessin(pa public.parties, sec jsonb, me uuid, side int, a jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  st jsonb := pa.state;
  t text := a ->> 't';
  i int := (pa.state ->> 'i')::int;
  dessinateur int := (i % 2) + 1;
  mot text := sec ->> 'mot';
  essai text;
  trouve boolean;
  fin boolean := false;
begin
  if st ->> 'phase' = 'dessin' then
    if t = 'devine' and side <> dessinateur then
      -- on devine pendant que l'autre dessine : il faut au moins un trait à regarder
      if jsonb_typeof(st -> 'dessin') is distinct from 'array' or jsonb_array_length(st -> 'dessin') = 0 then raise exception 'PAS_ENCORE'; end if;
    else
      if pa.turn is distinct from me or side <> dessinateur then raise exception 'PAS_TON_TOUR'; end if;
      if t = 'autre' then
        sec := jsonb_set(jsonb_set(sec, '{vus}', coalesce(sec -> 'vus', '[]') || to_jsonb(mot)), '{mot}', to_jsonb(private.mot_nouveau(sec)));
        update private.partie_secrets set data = sec where partie_id = pa.id;
        st := jsonb_set(jsonb_set(st, '{dessin}', 'null'), '{essais}', '[]');
        update public.parties set state = st, updated_at = now() where id = pa.id;
        return jsonb_build_object('mot', sec ->> 'mot');
      elsif t = 'trace' then
        -- la feuille en cours (vide si on a tout effacé)
        if jsonb_typeof(a -> 'd') is distinct from 'array' or jsonb_array_length(a -> 'd') > 400 or octet_length((a -> 'd')::text) >= 90000 then
          raise exception 'DESSIN_VIDE';
        end if;
        st := jsonb_set(st, '{dessin}', a -> 'd');
        update public.parties set state = st, updated_at = now() where id = pa.id;
        return '{}';
      elsif t = 'dessin' then
        if not private.dessin_ok(a -> 'd') then raise exception 'DESSIN_VIDE'; end if;
        -- les propositions déjà faites pendant le dessin comptent
        st := jsonb_set(jsonb_set(st, '{dessin}', a -> 'd'), '{phase}', '"devine"');
        update public.parties set state = st, turn = pa.players[3 - dessinateur], updated_at = now() where id = pa.id;
        return '{}';
      end if;
      raise exception 'COUP_INTERDIT';
    end if;
  else
    if pa.turn is distinct from me then raise exception 'PAS_TON_TOUR'; end if;
    if t is distinct from 'devine' or side = dessinateur then raise exception 'COUP_INTERDIT'; end if;
  end if;

  -- On devine (3 essais).
  essai := left(btrim(coalesce(a ->> 'mot', '')), 40);
  if private.norm(essai) = '' then raise exception 'REPONSE_VIDE'; end if;
  trouve := private.norm(essai) in (private.norm(mot), private.norm(mot) || 's', private.norm(mot) || 'x')
    or private.norm(mot) = private.norm(essai) || 's';
  st := jsonb_set(st, '{essais}', coalesce(st -> 'essais', '[]') || jsonb_build_array(essai));
  if not trouve and jsonb_array_length(st -> 'essais') < 3 then
    update public.parties set state = st, updated_at = now() where id = pa.id;
    return jsonb_build_object('trouve', false, 'reste', 3 - jsonb_array_length(st -> 'essais'));
  end if;
  -- Fin de la manche : le mot se dévoile, on garde le dessin dans l'album de la partie.
  st := jsonb_set(st, '{rondes}', (st -> 'rondes') || jsonb_build_array(jsonb_build_object(
    'mot', mot, 'dessin', coalesce(st -> 'dessin', '[]'), 'essais', st -> 'essais', 'trouve', trouve, 'par', pa.players[dessinateur])));
  if trouve then
    st := jsonb_set(st, '{trouves}', to_jsonb((st ->> 'trouves')::int + 1));
    perform private.award(pa.family_id, me, 'trouve', 1, 10);
  end if;
  i := i + 1;
  st := jsonb_set(jsonb_set(jsonb_set(jsonb_set(st, '{i}', to_jsonb(i)), '{phase}', '"dessin"'), '{dessin}', 'null'), '{essais}', '[]');
  fin := i >= (st ->> 'n')::int;
  if fin then
    update public.parties set state = st, status = 'fini', turn = null, updated_at = now() where id = pa.id;
  else
    sec := jsonb_set(jsonb_set(sec, '{vus}', coalesce(sec -> 'vus', '[]') || to_jsonb(mot)), '{mot}', to_jsonb(private.mot_nouveau(sec)));
    update private.partie_secrets set data = sec where partie_id = pa.id;
    -- celui qui devinait dessine à son tour
    update public.parties set state = st, turn = me, updated_at = now() where id = pa.id;
  end if;
  return jsonb_build_object('trouve', trouve, 'mot', mot, 'fini', fin);
end;
$$;

-- ═══════════ 9. Qui de nous ? avec ses questions, et la tour à deux ═══════════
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

-- ═══════════ 10. Répondre à un commentaire ═══════════
-- NIDOO — Répondre à un commentaire (Elisa, 29 novembre : « pouvoir répondre aux commentaires également »).
-- Une réponse est un moment dont reply_to désigne un commentaire ; un seul étage, comme Instagram ou Facebook :
-- on répond à une publication, ou à un commentaire d'une publication, jamais à une réponse. Le tout dans la même maison.
-- Supprimer un commentaire supprime ses réponses (la clé étrangère est déjà en cascade).

create or replace function private.verifier_commentaire() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.reply_to is not null and not exists (
    select 1
    from public.moments p
    left join public.moments pp on pp.id = p.reply_to
    where p.id = new.reply_to
      and p.family_id = new.family_id
      and (p.reply_to is null or (pp.reply_to is null and pp.family_id = new.family_id))
  ) then
    raise exception 'COMMENTAIRE_INVALIDE';
  end if;
  return new;
end; $$;

-- ═══════════ 11. Qui peut modifier et supprimer ═══════════
-- NIDOO — Qui peut modifier et supprimer (Elisa, 29 novembre) : toute la famille lit ; une note, seule la personne qui
-- l'a écrite la modifie ; une publication, un commentaire ou un souvenir d'album, son auteur le supprime, ou la
-- personne qui a créé la maison. On peut relancer ce fichier sans risque.

-- la personne qui a créé la maison
create or replace function private.cree_la_maison(fid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.families f where f.id = fid and f.created_by = (select auth.uid()));
$$;

-- une note : seulement son auteur la modifie
drop policy if exists folder_items_update on public.folder_items;
create policy folder_items_update on public.folder_items for update
  using (private.in_folder(root_id) and kind = 'note' and author_id = private.my_member(family_id))
  with check (private.in_folder(root_id) and kind = 'note' and author_id = private.my_member(family_id));

-- un souvenir d'album : son auteur, ou la personne qui a créé la maison
drop policy if exists folder_items_delete on public.folder_items;
create policy folder_items_delete on public.folder_items for delete
  using (private.in_folder(root_id) and (author_id = private.my_member(family_id) or private.cree_la_maison(family_id)));

-- une publication ou un commentaire : son auteur, ou la personne qui a créé la maison
drop policy if exists moments_delete on public.moments;
create policy moments_delete on public.moments for delete
  using (member_id = private.my_member(family_id) or (private.is_member(family_id) and private.cree_la_maison(family_id)));

-- la corbeille suit les mêmes règles ; ce qu'on y met, on le retrouve dans ses « Supprimés récemment »
create or replace function public.corbeille_jeter(p_table text, p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_table = 'moments' then
    update public.moments m set deleted_at = now(), deleted_by = private.my_member(m.family_id)
     where m.id = p_id and m.deleted_at is null and private.is_member(m.family_id)
       and (m.member_id = private.my_member(m.family_id) or private.cree_la_maison(m.family_id));
  elsif p_table = 'folder_items' then
    update public.folder_items i set deleted_at = now(), deleted_by = private.my_member(i.family_id)
     where i.id = p_id and i.deleted_at is null and private.in_folder(i.root_id)
       and (i.author_id = private.my_member(i.family_id) or private.cree_la_maison(i.family_id));
  elsif p_table = 'folders' then
    update public.folders f set deleted_at = now(), deleted_by = private.my_member(f.family_id)
     where f.id = p_id and f.deleted_at is null and private.folder_admin(f.id);
  else
    raise exception 'CORBEILLE_INVALIDE';
  end if;
  if not found then raise exception 'CORBEILLE_REFUSEE'; end if;
end; $$;
