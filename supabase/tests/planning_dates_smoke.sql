-- Test transactionnel (20261227190000_planning_dates.sql), rien ne subsiste.
-- Des nuits choisies une par une dans un planning : proposées et acceptées avec lui, elles changent la nuit pour tout le monde
-- (les rappels, le widget, l'agenda, la page de l'autre parent) ; un changement accepté ensuite garde le dernier mot.
begin;
do $test$
declare
  ua uuid := gen_random_uuid(); f uuid; ma uuid; noe uuid; lien uuid; e1 uuid; e public.deux_maisons; l public.deux_parents; x jsonb; j text := to_char(current_date + 20, 'YYYY-MM-DD'); k text := to_char(current_date + 21, 'YYYY-MM-DD');
  lundi text := to_char(date_trunc('week', now()), 'YYYY-MM-DD'); ry jsonb; avant text; autre text; mauvais jsonb;
begin
  ry := jsonb_build_object('modele', 'semaine', 'cycle', 'aaaaaaabbbbbbb', 'ref', lundi, 'heure', '18:00', 'lieu', 'maison', 'vacances', 'rythme', 'premiere', 'a', 'annee', 2026);

  insert into auth.users(id, email) values (ua, 'dates-' || ua || '@example.invalid');
  insert into public.families(name, invite_code, created_by) values ('Dates test', left(floor(random() * 1e12)::text || '000000', 6), ua) returning id into f;
  insert into public.members(family_id, user_id, display_name) values (f, ua, 'Maman') returning id into ma;
  insert into public.members(family_id, user_id, display_name) values (f, null, 'Noé') returning id into noe;
  insert into public.deux_parents(a_family, a_parent, a_nom, b_nom, jeton) values (f, ma, 'Maman', 'Papa', repeat('c', 64)) returning id into lien;
  insert into public.deux_maisons(lien, a_enfant, rythme, agenda_a, agenda_b) values (lien, noe, ry, repeat('d', 64), repeat('e', 64)) returning id into e1;
  select * into e from public.deux_maisons where id = e1; select * into l from public.deux_parents where id = lien;
  avant := private.deux_nuit(e, j::date); autre := case avant when 'a' then 'b' else 'a' end;
  if private.deux_echanges(e) <> '[]'::jsonb then raise exception 'Sans date, rien à ajouter : %', private.deux_echanges(e); end if;

  -- un planning avec une date : valable, et refusé s'il est mal écrit
  x := ry || jsonb_build_object('dates', jsonb_build_object(autre, jsonb_build_array(j)));
  if not private.deux_contenu('rythme', x) or not private.deux_contenu('rythme', ry) then raise exception 'Un bon planning est refusé'; end if;
  foreach mauvais in array array['{"c":["2027-01-01"]}', '{"a":"2027-01-01"}', '{"a":["demain"]}', '["a"]', '{"a":["1999-01-01"]}', format('{"a":["%s"],"b":["%s"]}', j, j)]::jsonb[] loop
    if private.deux_contenu('rythme', ry || jsonb_build_object('dates', mauvais)) then raise exception 'Accepté à tort : %', mauvais; end if;
  end loop;
  if private.deux_contenu('rythme', ry || jsonb_build_object('dates', jsonb_build_object('a', (select jsonb_agg(to_char(current_date + i, 'YYYY-MM-DD')) from generate_series(1, 61) i)))) then raise exception 'Plus de 60 dates'; end if;
  if not private.deux_contenu('rythme', ry || jsonb_build_object('dates', jsonb_build_object('a', (select jsonb_agg(to_char(current_date + i, 'YYYY-MM-DD')) from generate_series(1, 60) i)))) then raise exception '60 dates sont refusées'; end if;

  -- proposé, puis accepté : la nuit change, celle d'après non
  perform private.deux_proposer(e1, 'a', 'rythme', x);
  update public.deux_maisons set rythme = x where id = e1; select * into e from public.deux_maisons where id = e1;
  if private.deux_nuit(e, j::date) <> autre then raise exception 'La date choisie ne compte pas'; end if;
  if private.deux_echanges(e) #>> '{0,prend}' <> j or private.deux_echanges(e) #>> '{0,pour}' <> autre or private.deux_echanges(e) #>> '{0,planning}' <> 'true' then raise exception 'Mal ajoutée : %', private.deux_echanges(e); end if;
  if private.deux_etat(l, e, 'a', true) #>> '{dates}' <> 'true' or private.deux_etat(l, e, 'a', true) #>> '{echanges,0,prend}' <> j then raise exception 'La page ne la voit pas'; end if;
  if public.agenda_enfant(repeat('d', 64)) #>> '{echanges,0,prend}' <> j then raise exception 'L’agenda ne la voit pas'; end if;
  if private.widget_deux(f, ma) #>> '{enfants,0,echanges,0,prend}' <> j then raise exception 'Le widget ne la voit pas'; end if;

  -- un changement accepté sur la même nuit : c'est lui qui compte, et il arrive après
  insert into public.deux_maisons_demandes(enfant, par, genre, contenu, etat, repondu_at) values (e1, 'a', 'echange', jsonb_build_object('pour', avant, 'prend', j, 'rend', null), 'oui', now());
  if private.deux_nuit(e, j::date) <> avant then raise exception 'Le changement accepté ne l’emporte pas'; end if;
  if jsonb_array_length(private.deux_echanges(e)) <> 2 or private.deux_echanges(e) #>> '{1,pour}' <> avant then raise exception 'L’ordre : %', private.deux_echanges(e); end if;
  if has_function_privilege('authenticated', 'private.deux_echanges(public.deux_maisons)', 'execute') then raise exception 'La fonction privée est ouverte'; end if;
  raise notice 'PLANNING_DATES_OK';
end $test$;
rollback;
