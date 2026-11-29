-- NIDOO — À coller dans Supabase : SQL Editor › New query › coller tout › Run.
-- Deux changements (les six d'avant sont déjà en place), sans rien effacer ; on peut le relancer sans risque.

-- ═══════════ 7. L'agenda en 7 catégories, et son anniversaire avec son accord ═══════════
-- L'agenda en 7 catégories (Elisa, 29 novembre) : anniversaire, rendez-vous, repas en famille, sortie, vacances,
-- événement, autre. Les anciennes versions de l'appli lisent les nouvelles comme un « événement ».
alter table public.events drop constraint if exists events_kind_check;
alter table public.events add constraint events_kind_check
  check (kind in ('anniversaire', 'rdv', 'repas', 'sortie', 'vacances', 'evenement', 'autre'));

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
