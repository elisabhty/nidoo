-- Test transactionnel (20261211130000_taches_acces.sql), aucune famille de test ne subsiste.
-- Une tâche de toute la maison (comme avant), une tâche privée, une tâche partagée avec certains ; le widget ; un
-- membre qui quitte la maison.
begin;
do $test$
declare
  ua uuid := gen_random_uuid(); ub uuid := gen_random_uuid(); uc uuid := gen_random_uuid(); uz uuid := gen_random_uuid();
  f uuid; f2 uuid; ma uuid; mb uuid; mc uuid; mz uuid; tf uuid; tp uuid; ts uuid; tc uuid; k int; refuse boolean; w jsonb;
begin
  insert into auth.users(id, email) select x, 'tache-test-' || x || '@example.invalid' from unnest(array[ua, ub, uc, uz]) x;
  insert into public.families(name, invite_code, created_by) values ('Taches test', left(replace(floor(random() * 1e12)::text, '-', ''), 6), ua) returning id into f;
  insert into public.families(name, invite_code, created_by) values ('Autre maison', left(replace(floor(random() * 1e12)::text, '-', ''), 6), uz) returning id into f2;
  insert into public.members(family_id, user_id, display_name, role) values (f, ua, 'Auteur', 'responsable') returning id into ma;
  insert into public.members(family_id, user_id, display_name) values (f, ub, 'Choisi') returning id into mb;
  insert into public.members(family_id, user_id, display_name) values (f, uc, 'Autre') returning id into mc;
  insert into public.members(family_id, user_id, display_name) values (f2, uz, 'Voisin') returning id into mz;
  perform set_config('role', 'authenticated', true);

  -- L'auteur écrit une tâche de toute la maison, une privée, une partagée avec Choisi
  perform set_config('request.jwt.claims', json_build_object('sub', ua, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', ua::text, true);
  insert into public.list_items(family_id, kind, title, created_by) values (f, 'tache', 'Sortir les poubelles', ma) returning id into tf;
  insert into public.list_items(family_id, kind, title, created_by, visibilite, visible_par) values (f, 'tache', 'Cadeau surprise', ma, 'prive', array[mb]) returning id into tp;
  insert into public.list_items(family_id, kind, title, created_by, visibilite, visible_par) values (f, 'tache', 'Réserver le resto', ma, 'selection', array[mb, ma, mb]) returning id into ts;
  if (select visible_par from public.list_items where id = tp) <> '{}' then raise exception 'Privée : la liste n''est pas vidée'; end if;
  if (select visible_par from public.list_items where id = ts) <> array[mb] then raise exception 'La liste n''est pas rangée'; end if;
  refuse := false;
  begin insert into public.list_items(family_id, kind, title, created_by, visibilite) values (f, 'course', 'Lait', ma, 'prive');
  exception when check_violation then refuse := true; end;
  if not refuse then raise exception 'Une course privée'; end if;
  refuse := false;
  begin insert into public.list_items(family_id, kind, title, created_by, visibilite) values (f, 'tache', 'Au nom d''un autre', mb, 'prive');
  exception when insufficient_privilege or raise_exception then refuse := true; end;
  if not refuse then raise exception 'Une tâche privée écrite au nom d''un autre'; end if;
  refuse := false;
  begin insert into public.list_items(family_id, kind, title, created_by, visibilite, visible_par) values (f, 'tache', 'Ailleurs', ma, 'selection', array[mz]);
  exception when insufficient_privilege then refuse := true; end;
  if not refuse then raise exception 'Partagée avec une autre maison'; end if;

  -- Choisi : voit celle de la maison et la partagée, pas la privée ; coche la partagée, la prend pour lui ; ne la renomme pas
  perform set_config('request.jwt.claims', json_build_object('sub', ub, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', ub::text, true);
  if exists (select 1 from public.list_items where id = tp) then raise exception 'Choisi voit la privée'; end if;
  if not exists (select 1 from public.list_items where id = ts) then raise exception 'Choisi ne voit pas la partagée'; end if;
  update public.list_items set done = true, done_by = mb where id = ts; get diagnostics k = row_count;
  if k <> 1 then raise exception 'Choisi ne coche pas'; end if;
  update public.list_items set done = false, done_by = null, assigned_to = mb where id = ts; get diagnostics k = row_count;
  if k <> 1 then raise exception 'Choisi ne la prend pas'; end if;
  refuse := false;
  begin update public.list_items set title = 'Intrus' where id = ts; exception when raise_exception then refuse := true; end;
  if not refuse then raise exception 'Choisi renomme la partagée'; end if;
  refuse := false;
  begin update public.list_items set visibilite = 'famille' where id = ts; exception when raise_exception then refuse := true; end;
  if not refuse then raise exception 'Choisi change qui la voit'; end if;
  refuse := false;
  begin update public.list_items set assigned_to = mc where id = ts; exception when raise_exception then refuse := true; end;
  if not refuse then raise exception 'Choisi la confie à quelqu''un qui ne la voit pas'; end if;
  delete from public.list_items where id = ts; get diagnostics k = row_count;
  if k <> 0 then raise exception 'Choisi retire la partagée'; end if;
  update public.list_items set title = 'Sortir les poubelles ce soir' where id = tf; get diagnostics k = row_count;
  if k <> 1 then raise exception 'Toute la maison : Choisi ne renomme plus'; end if;
  refuse := false;
  begin update public.list_items set visibilite = 'prive' where id = tf; exception when raise_exception then refuse := true; end;
  if not refuse then raise exception 'Choisi rend privée la tâche d''un autre'; end if;

  -- Autre : ne voit ni la privée ni la partagée ; le widget non plus
  perform set_config('request.jwt.claims', json_build_object('sub', uc, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', uc::text, true);
  if exists (select 1 from public.list_items where id in (tp, ts)) then raise exception 'Autre voit'; end if;
  update public.list_items set done = true where id in (tp, ts); get diagnostics k = row_count;
  if k <> 0 then raise exception 'Autre coche ce qu''il ne voit pas'; end if;
  if not exists (select 1 from public.list_items where id = tf) then raise exception 'Autre ne voit pas la tâche de la maison'; end if;
  perform set_config('role', 'postgres', true);
  w := private.widget_etat(f, mc);
  if (select count(*) from jsonb_array_elements(w -> 'liste') x where (x ->> 'id')::uuid in (tp, ts)) > 0 then raise exception 'Le widget montre une tâche cachée'; end if;
  if (select count(*) from jsonb_array_elements(w -> 'liste') x where (x ->> 'id')::uuid = tf) <> 1 then raise exception 'Le widget perd la tâche de la maison'; end if;
  w := private.widget_etat(f, mb);
  if (select count(*) from jsonb_array_elements(w -> 'liste') x where (x ->> 'id')::uuid = ts) <> 1 then raise exception 'Le widget de Choisi perd la partagée'; end if;
  -- le bouton « fait » du widget : le serveur agit au nom d'Autre
  perform set_config('request.jwt.claims', json_build_object('sub', uc, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', uc::text, true);
  refuse := false;
  begin update public.list_items set done = true, done_by = mc where id = tp; exception when raise_exception then refuse := true; end;
  if not refuse then raise exception 'Le widget coche une tâche cachée'; end if;
  perform set_config('role', 'authenticated', true);

  -- Confiée à Autre : Autre la voit (et seulement elle)
  perform set_config('request.jwt.claims', json_build_object('sub', ua, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', ua::text, true);
  insert into public.list_items(family_id, kind, title, created_by, assigned_to, visibilite) values (f, 'tache', 'Appeler le plombier', ma, mc, 'prive') returning id into tc;
  update public.list_items set title = 'Cadeau surprise (vélo)' where id = tp; get diagnostics k = row_count;
  if k <> 1 then raise exception 'L''auteur ne renomme pas sa tâche privée'; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', uc, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', uc::text, true);
  if not exists (select 1 from public.list_items where id = tc) then raise exception 'La personne à qui on la confie ne la voit pas'; end if;
  if exists (select 1 from public.list_items where id = tp) then raise exception 'Autre voit la privée'; end if;

  -- Une autre maison ne voit rien
  perform set_config('request.jwt.claims', json_build_object('sub', uz, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', uz::text, true);
  if exists (select 1 from public.list_items where family_id = f) then raise exception 'Une autre maison voit les tâches'; end if;

  -- L'auteur rend la partagée à toute la maison, puis quitte la maison : rien ne bloque
  perform set_config('request.jwt.claims', json_build_object('sub', ua, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', ua::text, true);
  update public.list_items set visibilite = 'famille' where id = ts;
  if (select visible_par from public.list_items where id = ts) <> '{}' then raise exception 'Toute la maison : la liste reste'; end if;
  perform set_config('role', 'postgres', true);
  delete from public.members where id = mc;
  delete from public.members where id = ma;
  if (select created_by from public.list_items where id = tp) is not null then raise exception 'Auteur parti : created_by reste'; end if;
end $test$;
rollback;
