-- Test transactionnel (20261226010000_widgets_nuits.sql), aucune famille de test ne subsiste.
-- Le widget des nuits : chacun des deux parents lit et note ; personne d'autre ne voit rien ; rejoué, un réveil ne compte
-- qu'une fois ; on ne retire que les siens.
begin;
do $test$
declare
  ua uuid := gen_random_uuid(); ub uuid := gen_random_uuid(); uc uuid := gen_random_uuid(); uz uuid := gen_random_uuid();
  f uuid; f2 uuid; ma uuid; mb uuid; mc uuid; mz uuid; bebe uuid; autre uuid;
  ka text; kb text; kc text; kz text; w jsonb; r1 uuid := gen_random_uuid(); r2 uuid := gen_random_uuid(); r3 uuid; refus text; n int;
begin
  insert into auth.users(id, email) select x, 'nuit-test-' || x || '@example.invalid' from unnest(array[ua, ub, uc, uz]) x;
  insert into public.families(name, invite_code, created_by) values ('Nuits test', left(floor(random() * 1e12)::text || '000000', 6), ua) returning id into f;
  insert into public.families(name, invite_code, created_by) values ('Autre maison', left(floor(random() * 1e12)::text || '000000', 6), uz) returning id into f2;
  insert into public.members(family_id, user_id, display_name) values (f, ua, 'Maman') returning id into ma;
  insert into public.members(family_id, user_id, display_name) values (f, ub, 'Papa') returning id into mb;
  insert into public.members(family_id, user_id, display_name) values (f, uc, 'Mamie') returning id into mc;
  insert into public.members(family_id, user_id, display_name) values (f2, uz, 'Voisin') returning id into mz;
  insert into public.members(family_id, user_id, display_name, managed_by) values (f, null, 'Bébé Lou', ma) returning id into bebe;
  insert into public.members(family_id, user_id, display_name, managed_by) values (f, null, 'Bébé Sam', ma) returning id into autre;
  insert into public.nuits(bebe_id, family_id, parents, debut, releve, fin, premier, ref, repas, allaite, fuseau)
    values (bebe, f, array[ma, mb], 1260, 120, 420, mb, current_date, 'sein', ma, 'Europe/Paris');

  -- les clés, comme l'appli les demande
  perform set_config('request.jwt.claims', json_build_object('sub', ua, 'role', 'authenticated')::text, true); perform set_config('request.jwt.claim.sub', ua::text, true);
  ka := public.widget_cle(f);
  perform set_config('request.jwt.claims', json_build_object('sub', ub, 'role', 'authenticated')::text, true); perform set_config('request.jwt.claim.sub', ub::text, true);
  kb := public.widget_cle(f);
  perform set_config('request.jwt.claims', json_build_object('sub', uc, 'role', 'authenticated')::text, true); perform set_config('request.jwt.claim.sub', uc::text, true);
  kc := public.widget_cle(f);
  perform set_config('request.jwt.claims', json_build_object('sub', uz, 'role', 'authenticated')::text, true); perform set_config('request.jwt.claim.sub', uz::text, true);
  kz := public.widget_cle(f2);
  -- le widget n'a pas de session
  perform set_config('request.jwt.claims', '', true); perform set_config('request.jwt.claim.sub', '', true);
  perform set_config('role', 'anon', true);

  w := public.widget_nuits(ka);
  if jsonb_array_length(w -> 'bebes') <> 1 or w #>> '{bebes,0,n}' <> 'Bébé Lou' or w #>> '{bebes,0,parents,1,n}' <> 'Papa' or w ->> 'moi' <> ma::text then raise exception 'Maman ne lit pas ses nuits : %', w; end if;
  if jsonb_array_length(public.widget_nuits(kc) -> 'bebes') <> 0 then raise exception 'Mamie voit les nuits'; end if;
  if jsonb_array_length(public.widget_nuits(kz) -> 'bebes') <> 0 then raise exception 'Le voisin voit les nuits'; end if;

  -- noter, deux fois le même : un seul réveil ; l'autre parent le voit
  w := public.widget_nuit_noter(ka, r1, bebe, 'tetee', 'd', now() - interval '1 minute');
  w := public.widget_nuit_noter(ka, r1, bebe, 'tetee', 'd', now() - interval '1 minute');
  if jsonb_array_length(w #> '{bebes,0,reveils}') <> 1 or w #>> '{bebes,0,reveils,0,c}' <> 'd' then raise exception 'Compté deux fois : %', w; end if;
  if public.widget_nuits(kb) #>> '{bebes,0,reveils,0,de}' <> ma::text then raise exception 'Papa ne voit pas la tétée'; end if;
  perform public.widget_nuit_noter(kb, r2, bebe, 'couche', null, now());

  -- un biberon avec sa quantité (20270101150000_biberon_siri.sql) ; une tétée n'en a pas
  r3 := gen_random_uuid();
  perform public.widget_nuit_noter(ka, r3, bebe, 'biberon', null, now(), 120);
  perform set_config('role', 'postgres', true);
  if (select v.ml from public.nuit_reveils v where v.id = r3) is distinct from 120 then raise exception 'La quantité du biberon est perdue'; end if;
  delete from public.nuit_reveils v where v.id = r3;
  perform set_config('role', 'anon', true);
  refus := null; begin perform public.widget_nuit_noter(ka, gen_random_uuid(), bebe, 'tetee', 'g', now(), 120); exception when others then refus := sqlerrm; end;
  if refus is distinct from 'REVEIL_INVALIDE' then raise exception 'Une tétée de 120 ml (%)', refus; end if;
  refus := null; begin perform public.widget_nuit_noter(ka, gen_random_uuid(), bebe, 'biberon', null, now(), 0); exception when others then refus := sqlerrm; end;
  if refus is distinct from 'REVEIL_INVALIDE' then raise exception 'Un biberon vide (%)', refus; end if;

  -- ce qui se refuse
  refus := null; begin perform public.widget_nuit_noter(kc, gen_random_uuid(), bebe, 'couche', null, now()); exception when others then refus := sqlerrm; end;
  if refus is distinct from 'NUIT_REFUSEE' then raise exception 'Mamie note (%)', refus; end if;
  refus := null; begin perform public.widget_nuit_noter(kz, gen_random_uuid(), bebe, 'couche', null, now()); exception when others then refus := sqlerrm; end;
  if refus is distinct from 'NUIT_REFUSEE' then raise exception 'Le voisin note (%)', refus; end if;
  refus := null; begin perform public.widget_nuit_noter(ka, gen_random_uuid(), autre, 'couche', null, now()); exception when others then refus := sqlerrm; end;
  if refus is distinct from 'NUIT_REFUSEE' then raise exception 'Un bébé sans nuits (%)', refus; end if;
  refus := null; begin perform public.widget_nuit_noter(ka, gen_random_uuid(), bebe, 'couche', 'g', now()); exception when others then refus := sqlerrm; end;
  if refus is distinct from 'REVEIL_INVALIDE' then raise exception 'Une couche à gauche (%)', refus; end if;
  refus := null; begin perform public.widget_nuit_noter(ka, gen_random_uuid(), bebe, 'couche', null, now() - interval '3 days'); exception when others then refus := sqlerrm; end;
  if refus is distinct from 'HEURE_REFUSEE' then raise exception 'Il y a trois jours (%)', refus; end if;
  refus := null; begin perform public.widget_nuits('nw_' || repeat('0', 64)); exception when others then refus := sqlerrm; end;
  if refus is distinct from 'CLE_INCONNUE' then raise exception 'Une fausse clé (%)', refus; end if;

  -- retirer : le mien, pas celui de l'autre
  w := public.widget_nuit_retirer(ka, r2);
  if jsonb_array_length(w #> '{bebes,0,reveils}') <> 2 then raise exception 'Maman retire la couche de Papa'; end if;
  w := public.widget_nuit_retirer(ka, r1);
  if jsonb_array_length(w #> '{bebes,0,reveils}') <> 1 then raise exception 'Annuler ne retire pas'; end if;

  -- les heures changées : celles d'avant sont là
  perform set_config('role', 'postgres', true);
  update public.nuits set releve = 180 where bebe_id = bebe;
  perform set_config('role', 'anon', true);
  w := public.widget_nuits(kb);
  if w #>> '{bebes,0,changements,0,releve}' <> '120' or w #>> '{bebes,0,releve}' <> '180' then raise exception 'Les heures d''avant : %', w; end if;

  -- Papa quitte la maison : sa clé ne dit plus rien, Maman garde tout
  perform set_config('role', 'postgres', true);
  delete from public.members where id = mb;
  perform set_config('role', 'anon', true);
  refus := null; begin perform public.widget_nuits(kb); exception when others then refus := sqlerrm; end;
  if refus is distinct from 'CLE_INCONNUE' then raise exception 'Papa parti lit encore (%)', refus; end if;
  if public.widget_nuits(ka) #>> '{bebes,0,parents,1,la}' <> 'false' then raise exception 'Papa parti est encore là'; end if;
  -- les fonctions de dedans ne s'appellent pas de dehors
  refus := null; begin perform private.widget_nuits(f, ma); exception when others then refus := 'non'; end;
  if refus is null then raise exception 'La fonction privée est ouverte'; end if;
  perform set_config('role', 'postgres', true);
  raise notice 'WIDGETS_NUITS_OK';
end $test$;
rollback;
