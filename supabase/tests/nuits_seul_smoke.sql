-- Test transactionnel (20261226120000_nuits_seul.sql), aucune famille de test ne subsiste.
-- Un parent seul règle, note et corrige ; le widget le sait ; l'autre arrive, tout ce qui est noté reste ; personne d'autre ne voit.
begin;
do $test$
declare
  ua uuid := gen_random_uuid(); ub uuid := gen_random_uuid(); uc uuid := gen_random_uuid(); uz uuid := gen_random_uuid();
  f uuid; f2 uuid; ma uuid; mb uuid; mc uuid; mz uuid; bebe uuid; sam uuid; ka text; kb text; kc text; w jsonb; refus text; n int; r uuid := gen_random_uuid();
begin
  insert into auth.users(id, email) select x, 'nuit-seul-' || x || '@example.invalid' from unnest(array[ua, ub, uc, uz]) x;
  insert into public.families(name, invite_code, created_by) values ('Nuits test', left(floor(random() * 1e12)::text || '000000', 6), ua) returning id into f;
  insert into public.families(name, invite_code, created_by) values ('Autre maison', left(floor(random() * 1e12)::text || '000000', 6), uz) returning id into f2;
  insert into public.members(family_id, user_id, display_name) values (f, ua, 'Maman') returning id into ma;
  insert into public.members(family_id, user_id, display_name) values (f, uc, 'Mamie') returning id into mc;
  insert into public.members(family_id, user_id, display_name) values (f2, uz, 'Voisin') returning id into mz;
  insert into public.members(family_id, user_id, display_name, managed_by) values (f, null, 'Bébé Lou', ma) returning id into bebe;
  insert into public.members(family_id, user_id, display_name, managed_by) values (f, null, 'Bébé Sam', ma) returning id into sam;

  -- Maman, seule
  perform set_config('request.jwt.claims', json_build_object('sub', ua, 'role', 'authenticated')::text, true); perform set_config('request.jwt.claim.sub', ua::text, true); perform set_config('role', 'authenticated', true);
  ka := public.widget_cle(f);
  insert into public.nuits(bebe_id, family_id, parents, debut, releve, fin, premier, ref, repas, allaite, fuseau) values (bebe, f, array[ma], 1260, 120, 420, ma, current_date, 'sein', ma, 'Europe/Paris');
  insert into public.nuit_reveils(id, family_id, bebe_id, member_id, kind, cote, at) values (r, f, bebe, ma, 'tetee', 'g', now() - interval '2 hours');
  update public.nuits set debut = 1200 where bebe_id = bebe; get diagnostics n = row_count; if n <> 1 then raise exception 'Maman ne règle pas ses heures'; end if;
  -- ce qui se refuse encore : personne, deux fois la même, quelqu'un sans téléphone, d'une autre maison, ou une nuit sans soi
  refus := null; begin insert into public.nuits(bebe_id, family_id, parents, debut, releve, fin, premier, ref) values (sam, f, '{}', 1260, 120, 420, ma, current_date); exception when others then refus := sqlstate; end; if refus is null then raise exception 'Personne'; end if;
  refus := null; begin insert into public.nuits(bebe_id, family_id, parents, debut, releve, fin, premier, ref) values (sam, f, array[ma, ma], 1260, 120, 420, ma, current_date); exception when others then refus := sqlstate; end; if refus is null then raise exception 'Deux fois la même'; end if;
  refus := null; begin insert into public.nuits(bebe_id, family_id, parents, debut, releve, fin, premier, ref) values (sam, f, array[ma, bebe], 1260, 120, 420, ma, current_date); exception when others then refus := sqlstate; end; if refus is null then raise exception 'Avec un bébé'; end if;
  refus := null; begin insert into public.nuits(bebe_id, family_id, parents, debut, releve, fin, premier, ref) values (sam, f, array[ma, mz], 1260, 120, 420, ma, current_date); exception when others then refus := sqlstate; end; if refus is null then raise exception 'Avec le voisin'; end if;
  refus := null; begin insert into public.nuits(bebe_id, family_id, parents, debut, releve, fin, premier, ref) values (sam, f, array[mc], 1260, 120, 420, mc, current_date); exception when others then refus := sqlstate; end; if refus is null then raise exception 'Pour Mamie, sans elle'; end if;

  -- Mamie ne voit rien, ne prend pas la place
  perform set_config('request.jwt.claims', json_build_object('sub', uc, 'role', 'authenticated')::text, true); perform set_config('request.jwt.claim.sub', uc::text, true);
  kc := public.widget_cle(f);
  select count(*) into n from public.nuits; if n <> 0 then raise exception 'Mamie voit les nuits'; end if;
  select count(*) into n from public.nuit_reveils; if n <> 0 then raise exception 'Mamie voit le journal'; end if;
  update public.nuits set parents = array[mc], premier = mc, allaite = null where bebe_id = bebe; get diagnostics n = row_count; if n <> 0 then raise exception 'Mamie prend la place'; end if;
  if public.nuits_prises(f) <> array[bebe] then raise exception 'La maison ne sait pas que c’est organisé'; end if;

  -- le widget de Maman : elle seule, une place vide à côté (ni tour, ni relais) ; elle note d'un toucher
  perform set_config('request.jwt.claims', '', true); perform set_config('request.jwt.claim.sub', '', true); perform set_config('role', 'anon', true);
  w := public.widget_nuit_noter(ka, gen_random_uuid(), bebe, 'couche', null, now());
  if jsonb_array_length(w #> '{bebes,0,parents}') <> 2 or w #>> '{bebes,0,parents,0,la}' <> 'true' or w #>> '{bebes,0,parents,1,la}' <> 'false' or jsonb_array_length(w #> '{bebes,0,reveils}') <> 2 then raise exception 'Le widget de Maman : %', w; end if;
  if jsonb_array_length(public.widget_nuits(kc) -> 'bebes') <> 0 then raise exception 'Le widget de Mamie voit les nuits'; end if;

  -- Papa arrive : Maman l'ajoute, tout ce qu'elle a noté reste, et il le voit
  perform set_config('role', 'postgres', true);
  insert into public.members(family_id, user_id, display_name) values (f, ub, 'Papa') returning id into mb;
  perform set_config('request.jwt.claims', json_build_object('sub', ua, 'role', 'authenticated')::text, true); perform set_config('request.jwt.claim.sub', ua::text, true); perform set_config('role', 'authenticated', true);
  update public.nuits set parents = array[ma, mb], premier = mb where bebe_id = bebe; get diagnostics n = row_count; if n <> 1 then raise exception 'Maman n’ajoute pas Papa'; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', ub, 'role', 'authenticated')::text, true); perform set_config('request.jwt.claim.sub', ub::text, true);
  kb := public.widget_cle(f);
  select count(*) into n from public.nuit_reveils; if n <> 2 then raise exception 'Papa ne voit pas le journal (%)', n; end if;
  perform set_config('request.jwt.claims', '', true); perform set_config('request.jwt.claim.sub', '', true); perform set_config('role', 'anon', true);
  w := public.widget_nuits(kb);
  if jsonb_array_length(w #> '{bebes,0,parents}') <> 2 or w #>> '{bebes,0,parents,1,n}' <> 'Papa' or w #>> '{bebes,0,parents,1,la}' <> 'true' then raise exception 'Le widget à deux : %', w; end if;

  -- « Juste moi » : Papa ne voit plus rien, le journal reste ; et si Maman part, tout s'efface
  perform set_config('request.jwt.claims', json_build_object('sub', ua, 'role', 'authenticated')::text, true); perform set_config('request.jwt.claim.sub', ua::text, true); perform set_config('role', 'authenticated', true);
  update public.nuits set parents = array[ma], premier = ma where bebe_id = bebe;
  select count(*) into n from public.nuit_reveils; if n <> 2 then raise exception 'Le journal de Maman (%)', n; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', ub, 'role', 'authenticated')::text, true); perform set_config('request.jwt.claim.sub', ub::text, true);
  select count(*) into n from public.nuits; if n <> 0 then raise exception 'Papa voit encore'; end if;
  perform set_config('role', 'postgres', true);
  delete from public.members where id = ma;
  select count(*) into n from public.nuits where family_id = f; if n <> 0 then raise exception 'Une nuit sans personne'; end if;
  select count(*) into n from public.nuit_reveils where family_id = f; if n <> 0 then raise exception 'Un journal sans personne'; end if;
  raise notice 'NUITS_SEUL_OK';
end $test$;
rollback;
