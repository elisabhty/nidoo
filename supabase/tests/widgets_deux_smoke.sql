-- Test transactionnel (20261226020000_widgets_deux.sql), aucune famille de test ne subsiste.
-- Le widget « Ses deux maisons » : chaque parent lit le planning, de son côté ; personne d'autre n'en sait rien, sauf si le
-- parent l'a montré à sa maison ; ni lien, ni code, ni motif ne sortent.
begin;
do $test$
declare
  ua uuid := gen_random_uuid(); ub uuid := gen_random_uuid(); uc uuid := gen_random_uuid(); uz uuid := gen_random_uuid();
  f uuid; f2 uuid; f3 uuid; ma uuid; mb uuid; mc uuid; mz uuid; noe uuid; noe2 uuid; lea uuid; lien uuid; e1 uuid; e2 uuid;
  ka text; kb text; kc text; kz text; w jsonb; refus text;
  ry jsonb := '{"modele":"semaine","cycle":"aaaabbbbbbbaaa","ref":"2027-01-04","heure":"16:30","lieu":"ecole","vacances":"moitie","premiere":"b","annee":2026}';
begin
  insert into auth.users(id, email) select x, 'deux-test-' || x || '@example.invalid' from unnest(array[ua, ub, uc, uz]) x;
  insert into public.families(name, invite_code, created_by) values ('Deux test', left(floor(random() * 1e12)::text || '000000', 6), ua) returning id into f;
  insert into public.families(name, invite_code, created_by) values ('Chez Papa', left(floor(random() * 1e12)::text || '000000', 6), ub) returning id into f2;
  insert into public.families(name, invite_code, created_by) values ('Voisins', left(floor(random() * 1e12)::text || '000000', 6), uz) returning id into f3;
  insert into public.members(family_id, user_id, display_name) values (f, ua, 'Maman') returning id into ma;
  insert into public.members(family_id, user_id, display_name) values (f2, ub, 'Papa') returning id into mb;
  insert into public.members(family_id, user_id, display_name) values (f, uc, 'Papy') returning id into mc;
  insert into public.members(family_id, user_id, display_name) values (f3, uz, 'Voisin') returning id into mz;
  insert into public.members(family_id, user_id, display_name, managed_by) values (f, null, 'Noé', ma) returning id into noe;
  insert into public.members(family_id, user_id, display_name, managed_by) values (f, null, 'Léa', ma) returning id into lea;
  insert into public.members(family_id, user_id, display_name, managed_by) values (f2, null, 'Noé', mb) returning id into noe2;
  insert into public.deux_parents(a_family, a_parent, b_family, b_parent, a_nom, b_nom, jeton) values (f, ma, f2, mb, 'Maman', 'Papa', repeat('c', 64)) returning id into lien;
  insert into public.deux_maisons(lien, a_enfant, b_enfant, rythme, agenda_a, agenda_b) values (lien, noe, noe2, ry, repeat('d', 64), repeat('e', 64)) returning id into e1;
  -- Léa n'est pas encore dans la maison de Papa
  insert into public.deux_maisons(lien, a_enfant, agenda_a, agenda_b, created_at) values (lien, lea, repeat('1', 64), repeat('2', 64), now() + interval '1 second') returning id into e2;
  insert into public.deux_maisons_demandes(enfant, par, genre, contenu, etat, repondu_at) values (e1, 'a', 'echange', '{"pour":"a","prend":"2027-01-20","rend":"2027-01-27"}', 'oui', now());
  insert into public.deux_maisons_demandes(enfant, par, genre, contenu, etat, motif) values (e1, 'b', 'echange', '{"pour":"b","prend":"2027-02-03","rend":null}', 'attend', 'un secret');

  perform set_config('request.jwt.claims', json_build_object('sub', ua, 'role', 'authenticated')::text, true); perform set_config('request.jwt.claim.sub', ua::text, true);
  ka := public.widget_cle(f);
  perform set_config('request.jwt.claims', json_build_object('sub', ub, 'role', 'authenticated')::text, true); perform set_config('request.jwt.claim.sub', ub::text, true);
  kb := public.widget_cle(f2);
  perform set_config('request.jwt.claims', json_build_object('sub', uc, 'role', 'authenticated')::text, true); perform set_config('request.jwt.claim.sub', uc::text, true);
  kc := public.widget_cle(f);
  perform set_config('request.jwt.claims', json_build_object('sub', uz, 'role', 'authenticated')::text, true); perform set_config('request.jwt.claim.sub', uz::text, true);
  kz := public.widget_cle(f3);
  perform set_config('request.jwt.claims', '', true); perform set_config('request.jwt.claim.sub', '', true);
  perform set_config('role', 'anon', true);

  -- Maman : les deux enfants, de son côté ; la demande de Papa l'attend
  w := public.widget_deux(ka);
  if jsonb_array_length(w -> 'enfants') <> 2 or w #>> '{enfants,0,id}' <> noe::text or w #>> '{enfants,0,cote}' <> 'a' or w #>> '{enfants,0,autre}' <> 'Papa' or w #>> '{enfants,0,prive}' <> 'true' then raise exception 'Maman ne lit pas : %', w; end if;
  if w #>> '{enfants,0,rythme,heure}' <> '16:30' or w #>> '{enfants,0,echanges,0,prend}' <> '2027-01-20' then raise exception 'Le planning : %', w; end if;
  if w #>> '{enfants,0,demandes,0,mien}' <> 'false' or w #>> '{enfants,0,demandes,0,prend}' <> '2027-02-03' then raise exception 'La demande : %', w; end if;
  -- rien de ce qui doit rester dans l'appli
  if w::text ~ (repeat('c', 64) || '|' || repeat('d', 64) || '|' || repeat('e', 64) || '|secret|motif|jeton|agenda|code') then raise exception 'Le widget en dit trop : %', w; end if;
  -- Papa : Noé seulement, de l'autre côté ; sa propre demande n'attend pas sa réponse
  w := public.widget_deux(kb);
  if jsonb_array_length(w -> 'enfants') <> 1 or w #>> '{enfants,0,id}' <> noe2::text or w #>> '{enfants,0,cote}' <> 'b' or w #>> '{enfants,0,autre}' <> 'Maman' or w #>> '{enfants,0,demandes,0,mien}' <> 'true' then raise exception 'Papa ne lit pas : %', w; end if;
  -- Papy ne sait pas que le planning existe ; le voisin non plus
  if jsonb_array_length(public.widget_deux(kc) -> 'enfants') <> 0 then raise exception 'Papy voit le planning'; end if;
  if jsonb_array_length(public.widget_deux(kz) -> 'enfants') <> 0 then raise exception 'Le voisin voit le planning'; end if;

  -- Maman le montre à sa maison : Papy voit où dort Noé, jamais les demandes, ni Léa qui n'a pas de planning
  perform set_config('role', 'postgres', true);
  update public.deux_parents set a_partage = true where id = lien;
  perform set_config('role', 'anon', true);
  w := public.widget_deux(kc);
  if jsonb_array_length(w -> 'enfants') <> 1 or w #>> '{enfants,0,decide}' <> 'false' or w #>> '{enfants,0,prive}' <> 'false' or jsonb_array_length(w #> '{enfants,0,demandes}') <> 0 then raise exception 'Montré à la maison : %', w; end if;

  -- le parent d'en face parti, son planning montré à sa maison : ceux qui restent le lisent encore, sans décider
  perform set_config('role', 'postgres', true);
  update public.deux_parents set b_partage = true, b_parent = null where id = lien;
  perform set_config('role', 'anon', true);
  w := public.widget_deux(kb);
  if w #>> '{enfants,0,decide}' <> 'false' or w #>> '{enfants,0,prive}' <> 'false' or w #>> '{enfants,0,expire}' <> 'false' or w #>> '{enfants,0,decide}' is null then raise exception 'Le parent parti : %', w; end if;

  -- coupé : plus rien, chez les deux
  perform set_config('role', 'postgres', true);
  delete from public.deux_maisons where id = e1;
  perform set_config('role', 'anon', true);
  if jsonb_array_length(public.widget_deux(kb) -> 'enfants') <> 0 then raise exception 'Coupé, Papa lit encore'; end if;
  refus := null; begin perform public.widget_deux('nw_' || repeat('0', 64)); exception when others then refus := sqlerrm; end;
  if refus is distinct from 'CLE_INCONNUE' then raise exception 'Une fausse clé (%)', refus; end if;
  refus := null; begin perform private.widget_deux(f, ma); exception when others then refus := 'non'; end;
  if refus is null then raise exception 'La fonction privée est ouverte'; end if;
  perform set_config('role', 'postgres', true);
  raise notice 'WIDGETS_DEUX_OK';
end $test$;
rollback;
