-- Test transactionnel (20261211120000_cours_partage.sql), aucune famille de test ne subsiste.
-- L'emploi du temps d'un élève qui a son compte : privé au départ, montré à qui il choisit, modifié par lui seul ;
-- celui d'un enfant sans téléphone reste à toute la maison.
begin;
do $test$
declare
  up uuid := gen_random_uuid(); ut uuid := gen_random_uuid(); ug uuid := gen_random_uuid(); uz uuid := gen_random_uuid();
  f uuid; f2 uuid; mp uuid; mt uuid; mg uuid; mn uuid; mz uuid; c uuid; k int; refuse boolean;
begin
  insert into auth.users(id, email) select x, 'cours-test-' || x || '@example.invalid' from unnest(array[up, ut, ug, uz]) x;
  insert into public.families(name, invite_code, created_by) values ('Cours test', left(replace(floor(random() * 1e12)::text, '-', ''), 6), up) returning id into f;
  insert into public.families(name, invite_code, created_by) values ('Autre maison', left(replace(floor(random() * 1e12)::text, '-', ''), 6), uz) returning id into f2;
  insert into public.members(family_id, user_id, display_name, role) values (f, up, 'Parent', 'responsable') returning id into mp;
  insert into public.members(family_id, user_id, display_name) values (f, ut, 'Lycéenne') returning id into mt;
  insert into public.members(family_id, user_id, display_name) values (f, ug, 'Mamie') returning id into mg;
  insert into public.members(family_id, user_id, display_name, managed_by) values (f, null, 'Petit', mp) returning id into mn;
  insert into public.members(family_id, user_id, display_name) values (f2, uz, 'Voisin') returning id into mz;
  -- une séance lue dans Pronote (écrite par le serveur)
  insert into public.cours_seances(family_id, member_id, uid, debut, fin, titre) values (f, mt, 'x1', now() + interval '1 day', now() + interval '1 day 1 hour', 'Maths');
  perform set_config('role', 'authenticated', true);

  -- L'élève remplit le sien
  perform set_config('request.jwt.claims', json_build_object('sub', ut, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', ut::text, true);
  insert into public.cours(family_id, member_id, jour, debut, fin, titre, preparatifs) values (f, mt, 1, '08:00', '09:00', 'Maths', '{Calculatrice}') returning id into c;
  insert into public.cours_enfants(member_id, family_id, semaine_a) values (mt, f, '2026-09-07');
  if not exists (select 1 from public.cours where id = c) then raise exception 'L''élève ne voit pas son cours'; end if;

  -- Privé au départ : le parent ne voit rien, ne change rien
  perform set_config('request.jwt.claims', json_build_object('sub', up, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', up::text, true);
  if exists (select 1 from public.cours where member_id = mt) then raise exception 'Privé : le parent voit le cours'; end if;
  if exists (select 1 from public.cours_seances where member_id = mt) then raise exception 'Privé : le parent voit Pronote'; end if;
  if exists (select 1 from public.cours_enfants where member_id = mt) then raise exception 'Privé : le parent voit la semaine A'; end if;
  refuse := false;
  begin insert into public.cours(family_id, member_id, jour, debut, fin, titre) values (f, mt, 2, '10:00', '11:00', 'Intrus');
  exception when insufficient_privilege then refuse := true; end;
  if not refuse then raise exception 'Le parent ajoute un cours à l''élève'; end if;
  update public.cours set titre = 'Intrus' where id = c; get diagnostics k = row_count;
  if k <> 0 then raise exception 'Le parent modifie le cours de l''élève'; end if;
  delete from public.cours where id = c; get diagnostics k = row_count;
  if k <> 0 then raise exception 'Le parent retire le cours de l''élève'; end if;
  refuse := false;
  begin insert into public.cours_prets(family_id, member_id, jour, libelle, par) values (f, mt, current_date, 'Calculatrice', mp);
  exception when insufficient_privilege then refuse := true; end;
  if not refuse then raise exception 'Privé : le parent coche le sac'; end if;
  refuse := false;
  begin insert into public.cours_partages(member_id, family_id, mode) values (mt, f, 'famille');
  exception when insufficient_privilege then refuse := true; end;
  if not refuse then raise exception 'Le parent partage l''emploi du temps de l''élève'; end if;

  -- L'enfant sans téléphone : la maison le tient, l'élève le voit aussi
  insert into public.cours(family_id, member_id, jour, debut, fin, titre) values (f, mn, 1, '08:30', '11:30', 'Classe');
  insert into public.cours_enfants(member_id, family_id, semaine_a) values (mn, f, '2026-09-07');
  update public.cours set salle = 'CP' where member_id = mn; get diagnostics k = row_count;
  if k <> 1 then raise exception 'Le parent ne modifie pas le cours du petit'; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', ut, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', ut::text, true);
  if not exists (select 1 from public.cours where member_id = mn) then raise exception 'L''élève ne voit pas le cours du petit'; end if;

  -- Partagé avec le parent seulement
  insert into public.cours_partages(member_id, family_id, mode, avec) values (mt, f, 'selection', array[mp]);
  refuse := false;
  begin update public.cours_partages set avec = array[mp, mz] where member_id = mt;
  exception when insufficient_privilege then refuse := true; end;
  if not refuse then raise exception 'Partage avec une autre maison'; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', up, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', up::text, true);
  if not exists (select 1 from public.cours where id = c) then raise exception 'Partagé : le parent ne voit pas le cours'; end if;
  if not exists (select 1 from public.cours_seances where member_id = mt) then raise exception 'Partagé : le parent ne voit pas Pronote'; end if;
  if exists (select 1 from public.cours_partages) then raise exception 'Le parent lit le réglage du partage'; end if;
  update public.cours set titre = 'Intrus' where id = c; get diagnostics k = row_count;
  if k <> 0 then raise exception 'Partagé : le parent modifie le cours'; end if;
  update public.cours_enfants set semaine_a = '2026-09-14' where member_id = mt; get diagnostics k = row_count;
  if k <> 0 then raise exception 'Partagé : le parent inverse A et B'; end if;
  update public.cours_partages set mode = 'famille' where member_id = mt; get diagnostics k = row_count;
  if k <> 0 then raise exception 'Le parent change le partage'; end if;
  insert into public.cours_prets(family_id, member_id, jour, libelle, par) values (f, mt, current_date, 'Calculatrice', mp);
  delete from public.cours_prets where member_id = mt; get diagnostics k = row_count;
  if k <> 1 then raise exception 'Partagé : le parent ne décoche pas le sac'; end if;
  insert into public.cours_prets(family_id, member_id, jour, libelle, par) values (f, mt, current_date, 'Calculatrice', mp);

  -- Mamie n'est pas dans la liste
  perform set_config('request.jwt.claims', json_build_object('sub', ug, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', ug::text, true);
  if exists (select 1 from public.cours where member_id = mt) or exists (select 1 from public.cours_prets where member_id = mt) then raise exception 'Mamie voit sans être choisie'; end if;
  if not exists (select 1 from public.cours where member_id = mn) then raise exception 'Mamie ne voit pas le petit'; end if;

  -- Toute la maison
  perform set_config('request.jwt.claims', json_build_object('sub', ut, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', ut::text, true);
  update public.cours_partages set mode = 'famille', avec = '{}' where member_id = mt; get diagnostics k = row_count;
  if k <> 1 then raise exception 'L''élève ne change pas son partage'; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', ug, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', ug::text, true);
  if not exists (select 1 from public.cours where id = c) or not exists (select 1 from public.cours_prets where member_id = mt) then raise exception 'Toute la maison : Mamie ne voit pas'; end if;

  -- Une autre maison ne voit rien
  perform set_config('request.jwt.claims', json_build_object('sub', uz, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', uz::text, true);
  if exists (select 1 from public.cours where family_id = f) or exists (select 1 from public.cours_seances where family_id = f) then raise exception 'Une autre maison voit les cours'; end if;

  -- De nouveau privé : plus rien pour le parent ; l'élève garde tout
  perform set_config('request.jwt.claims', json_build_object('sub', ut, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', ut::text, true);
  update public.cours_partages set mode = 'prive' where member_id = mt;
  update public.cours_enfants set semaine_a = '2026-09-14' where member_id = mt; get diagnostics k = row_count;
  if k <> 1 then raise exception 'L''élève n''inverse pas A et B'; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', up, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', up::text, true);
  if exists (select 1 from public.cours where member_id = mt) or exists (select 1 from public.cours_prets where member_id = mt) then raise exception 'Redevenu privé : le parent voit encore'; end if;
end $test$;
rollback;
