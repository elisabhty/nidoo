-- Test transactionnel (20270101120000_essai_international.sql), aucune famille de test ne subsiste.
-- Une famille entre la Californie et Manille : l'anniversaire reste au bon jour dans les deux widgets ; deux enfants, la même tâche et le
-- même dentiste dits à Siri : les deux se notent ; une tâche cochée par deux personnes : une fois, et c'est la première.
begin;
do $test$
declare
  ua uuid := gen_random_uuid(); ub uuid := gen_random_uuid(); f uuid; ma uuid; mb uuid; lea uuid; tom uuid; ka text; kb text; w jsonb; t uuid; r uuid; j text; an int := extract(year from now())::int + 1;
  demain timestamptz := date_trunc('day', now()) + interval '30 hours'; nb int; qui uuid;
begin
  insert into auth.users(id, email) select x, 'monde-test-' || x || '@example.invalid' from unnest(array[ua, ub]) x;
  insert into public.families(name, invite_code, created_by, fuseau) values ('Monde test', left(floor(random() * 1e12)::text || '000000', 6), ua, 'America/Los_Angeles') returning id into f;
  insert into public.members(family_id, user_id, display_name, role) values (f, ua, 'Ana', 'responsable') returning id into ma;
  insert into public.members(family_id, user_id, display_name, role) values (f, ub, 'Lola', 'membre') returning id into mb;
  insert into public.members(family_id, display_name, role) values (f, 'Léa', 'membre') returning id into lea;
  insert into public.members(family_id, display_name, role) values (f, 'Tom', 'membre') returning id into tom;
  perform set_config('request.jwt.claims', json_build_object('sub', ua, 'role', 'authenticated')::text, true); perform set_config('request.jwt.claim.sub', ua::text, true);
  ka := public.widget_cle(f); perform public.widget_fuseau(f, 'America/Los_Angeles');
  perform set_config('request.jwt.claims', json_build_object('sub', ub, 'role', 'authenticated')::text, true); perform set_config('request.jwt.claim.sub', ub::text, true);
  kb := public.widget_cle(f); perform public.widget_fuseau(f, 'Asia/Manila');
  perform set_config('request.jwt.claims', '', true); perform set_config('request.jwt.claim.sub', '', true);

  -- noté à 9 h en Californie, l'été : minuit à Manille, le lendemain
  insert into public.events(family_id, title, kind, starts_at, all_day, yearly, repete, created_by)
    values (f, 'Léa', 'anniversaire', (make_date(an, 7, 15) + time '09:00') at time zone 'America/Los_Angeles', true, true, 'annee', ma);
  foreach j in array array[ka, kb] loop
    w := public.widget_etat(j);
    if (select d ->> 'j' from jsonb_array_elements(w -> 'dates') d where d ->> 't' = 'Léa') not like '%-07-15' then raise exception 'L''anniversaire change de jour : %', w -> 'dates'; end if;
  end loop;

  -- deux enfants, la même phrase
  perform public.widget_noter(ka, jsonb_build_array(jsonb_build_object('genre', 'tache', 'titre', 'Ranger sa chambre', 'qui', jsonb_build_array(lea))));
  w := public.widget_noter(ka, jsonb_build_array(jsonb_build_object('genre', 'tache', 'titre', 'Ranger sa chambre', 'qui', jsonb_build_array(tom))));
  if w -> 'ajoutes' <> '["Ranger sa chambre"]'::jsonb then raise exception 'La tâche de Tom se perd : %', w; end if;
  w := public.widget_noter(ka, jsonb_build_array(jsonb_build_object('genre', 'tache', 'titre', 'ranger sa chambre', 'qui', jsonb_build_array(tom)), jsonb_build_object('genre', 'tache', 'titre', 'Ranger sa chambre')));
  if jsonb_array_length(w -> 'deja') <> 2 then raise exception 'Redite, elle se double : %', w; end if;
  perform public.widget_noter(ka, jsonb_build_array(jsonb_build_object('genre', 'evenement', 'titre', 'Dentiste', 'kind', 'rdv', 'starts_at', demain, 'members', jsonb_build_array(lea))));
  w := public.widget_noter(ka, jsonb_build_array(jsonb_build_object('genre', 'evenement', 'titre', 'Dentiste', 'kind', 'rdv', 'starts_at', demain, 'members', jsonb_build_array(tom))));
  if w -> 'ajoutes' <> '["Dentiste"]'::jsonb then raise exception 'Le dentiste de Tom se perd : %', w; end if;
  w := public.widget_noter(ka, jsonb_build_array(jsonb_build_object('genre', 'evenement', 'titre', 'Dentiste', 'kind', 'rdv', 'starts_at', demain, 'members', jsonb_build_array(tom)), jsonb_build_object('genre', 'evenement', 'titre', 'Dentiste', 'kind', 'rdv', 'starts_at', demain)));
  if jsonb_array_length(w -> 'deja') <> 2 then raise exception 'Redit, il se double : %', w; end if;
  -- dans toutes les écritures
  w := public.widget_noter(ka, '[{"genre":"course","titre":"حليب"},{"genre":"course","titre":"خبز"},{"genre":"course","titre":"Молоко"},{"genre":"course","titre":"牛奶"}]'::jsonb);
  if jsonb_array_length(w -> 'ajoutes') <> 4 then raise exception 'Des articles se confondent : %', w; end if;

  -- une tâche de tous les jours, cochée à Los Angeles, puis par le widget de Manille qui ne le savait pas encore
  insert into public.list_items(family_id, kind, title, created_by, echeance, repete) values (f, 'tache', 'Nourrir le chat', ma, private.jour_de(f), 'jour') returning id into t;
  perform public.widget_agir(ka, 'tache', jsonb_build_object('id', t, 'fait', true));
  perform public.widget_agir(kb, 'tache', jsonb_build_object('id', t, 'fait', true));
  select done_by into qui from public.list_items where id = t;
  if qui is distinct from ma then raise exception 'Elle change de mains'; end if;
  select count(*) into nb from public.list_items where serie = t and not done;
  if nb <> 1 then raise exception 'Elle revient % fois', nb; end if;
  select count(*) into nb from public.star_log where ref = t;
  if nb <> 1 then raise exception '% étoiles', nb; end if;
  -- une tâche qui n'existe plus : refusée, comme avant
  j := ''; begin perform public.widget_agir(kb, 'tache', jsonb_build_object('id', gen_random_uuid(), 'fait', true)); exception when others then j := sqlerrm; end;
  if j <> 'TACHE_INCONNUE' then raise exception 'Une tâche inventée : %', j; end if;
  -- décochée, son étoile et la suivante repartent
  perform public.widget_agir(kb, 'tache', jsonb_build_object('id', t, 'fait', false));
  select count(*) into nb from public.list_items where serie = t and not done;
  if nb <> 0 then raise exception 'La suivante reste'; end if;
  raise notice 'ESSAI INTERNATIONAL : TOUT EST BON';
end;
$test$;
rollback;
