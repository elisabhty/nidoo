-- Entrer, refuser, bloquer : test transactionnel, rien ne subsiste. a crée la maison, b en est aussi responsable, c y habite ;
-- x est l'inconnu, y son deuxième compte Nidoo avec le même compte Apple, z quelqu'un d'autre.
begin;
do $test$
declare
  a uuid := gen_random_uuid(); b uuid := gen_random_uuid(); c uuid := gen_random_uuid();
  x uuid := gen_random_uuid(); y uuid := gen_random_uuid(); z uuid := gen_random_uuid();
  f uuid; r uuid; bl uuid; v jsonb; t text; neuf text; vieux text := 'ZQ' || upper(substr(md5(random()::text), 1, 4)); k int; quand timestamptz;
begin
  insert into auth.users(id, email) select u, 'demande-' || u || '@example.invalid' from unnest(array[a,b,c,x,y,z]) u;
  insert into auth.identities(id, user_id, provider, provider_id, identity_data)
    select gen_random_uuid(), u, 'apple', 'sub-' || u, '{}'::jsonb from unnest(array[x,z]) u;
  insert into public.families(name, invite_code, created_by) values ('Demandes test', vieux, a) returning id into f;
  insert into public.members(family_id, user_id, display_name, role) values (f,a,'Alma','responsable'),(f,b,'Bruno','responsable'),(f,c,'Chloé','membre');
  insert into public.members(family_id, user_id, display_name) values (f,null,'Bébé');

  -- l'invitation : les personnages de ceux qui ont un compte, sans prénom ; la maison peut les cacher
  perform set_config('request.jwt.claim.sub', x::text, true); perform set_config('request.jwt.claims', json_build_object('sub',x,'role','authenticated')::text, true);
  v := public.apercu_invitation(vieux);
  if v->>'etat' <> 'ouverte' or (v->>'personnes')::int <> 4 or jsonb_array_length(v->'proches') <> 3 or v::text like '%Alma%' then raise exception 'Aperçu : %', v; end if;

  -- la demande ; refaite avant la réponse, elle garde sa date
  if public.join_family(vieux, 'Cousin Hugo', 'panda', 'ciel') <> f then raise exception 'Demande refusée d''entrée'; end if;
  select id, created_at into r, quand from public.join_requests where family_id = f and user_id = x;
  update public.join_requests set created_at = quand - interval '5 minutes' where id = r;
  perform public.join_family(vieux, 'Hugo', 'panda', 'ciel');
  if (select created_at from public.join_requests where id = r) <> quand - interval '5 minutes' then raise exception 'La demande refaite sonne une deuxième fois'; end if;

  -- un membre ne répond pas, ne règle rien, ne change pas le code
  perform set_config('request.jwt.claim.sub', c::text, true); perform set_config('request.jwt.claims', json_build_object('sub',c,'role','authenticated')::text, true);
  t := null; begin perform public.answer_request(r, true); exception when others then t := sqlerrm; end; if t is distinct from 'PAS_RESPONSABLE' then raise exception 'Un membre accepte : %', t; end if;
  t := null; begin perform public.refuser_et_proteger(r, true, true); exception when others then t := sqlerrm; end; if t is distinct from 'PAS_RESPONSABLE' then raise exception 'Un membre bloque : %', t; end if;
  t := null; begin perform public.regler_acces(f, 'tous'); exception when others then t := sqlerrm; end; if t is distinct from 'PAS_RESPONSABLE' then raise exception 'Un membre règle : %', t; end if;
  t := null; begin perform public.renew_invite(f); exception when others then t := sqlerrm; end; if t is distinct from 'PAS_RESPONSABLE' then raise exception 'Un membre change le code : %', t; end if;

  -- seulement la personne qui a créé la maison : l'autre responsable ne répond plus, et ne se le rend pas
  perform set_config('request.jwt.claim.sub', b::text, true); perform set_config('request.jwt.claims', json_build_object('sub',b,'role','authenticated')::text, true);
  t := null; begin perform public.regler_acces(f, null, 'createur'); exception when others then t := sqlerrm; end; if t is distinct from 'PAS_CREATEUR' then raise exception 'Réservé par un autre : %', t; end if;
  perform set_config('request.jwt.claim.sub', a::text, true); perform set_config('request.jwt.claims', json_build_object('sub',a,'role','authenticated')::text, true);
  perform public.regler_acces(f, 'tous', 'createur', false);
  if private.accepte_demandes(f, b) or not private.accepte_demandes(f, a) then raise exception 'Qui accepte'; end if;
  if (select count(*) from private.a_prevenir_demande(f, x)) <> 1 then raise exception 'Qui est prévenu'; end if;
  insert into public.reglages_notifications(user_id, demandes) values (a, false);
  if exists (select 1 from private.a_prevenir_demande(f, x)) then raise exception 'Prévenu alors que c''est coupé'; end if;
  perform set_config('request.jwt.claim.sub', b::text, true); perform set_config('request.jwt.claims', json_build_object('sub',b,'role','authenticated')::text, true);
  t := null; begin perform public.answer_request(r, true); exception when others then t := sqlerrm; end; if t is distinct from 'PAS_RESPONSABLE' then raise exception 'L''autre responsable accepte : %', t; end if;
  -- la personne qui l'a créée n'en est plus responsable : les autres reprennent la main
  update public.members set role = 'membre' where family_id = f and user_id = a;
  if not private.accepte_demandes(f, b) then raise exception 'Maison fermée pour toujours'; end if;
  update public.members set role = 'responsable' where family_id = f and user_id = a;

  -- tout le monde invite : un membre renouvelle le code, mais seulement quand il a expiré
  perform set_config('request.jwt.claim.sub', c::text, true); perform set_config('request.jwt.claims', json_build_object('sub',c,'role','authenticated')::text, true);
  t := null; begin perform public.renew_invite(f); exception when others then t := sqlerrm; end; if t is distinct from 'PAS_RESPONSABLE' then raise exception 'Un membre change un code valable'; end if;

  -- refuser : la personne le voit, et peut redemander ; au troisième refus en un mois, plus maintenant
  for k in 1..3 loop
    perform set_config('request.jwt.claim.sub', a::text, true); perform set_config('request.jwt.claims', json_build_object('sub',a,'role','authenticated')::text, true);
    perform public.answer_request(r, false);
    t := null; begin perform public.answer_request(r, true); exception when others then t := sqlerrm; end; if t is distinct from 'DEMANDE_INCONNUE' then raise exception 'Une demande déjà traitée : %', t; end if;
    perform set_config('request.jwt.claim.sub', x::text, true); perform set_config('request.jwt.claims', json_build_object('sub',x,'role','authenticated')::text, true);
    if (select status from public.my_requests() where family_id = f) <> 'refusee' then raise exception 'Le refus ne se voit pas'; end if;
    delete from public.join_requests where family_id = f and user_id = x;
    t := null; begin perform public.join_family(vieux, 'Pseudo ' || k, 'renard', 'miel'); exception when others then t := sqlerrm; end;
    if (k < 3 and t is not null) or (k = 3 and t is distinct from 'TROP_DE_REFUS') then raise exception 'Refus % : %', k, t; end if;
    select id into r from public.join_requests where family_id = f and user_id = x;
  end loop;

  -- bloquer : un autre inconnu (z), et le code change
  perform set_config('request.jwt.claim.sub', z::text, true); perform set_config('request.jwt.claims', json_build_object('sub',z,'role','authenticated')::text, true);
  perform public.join_family(vieux, 'Zoé', 'panda', 'ciel');
  select id into r from public.join_requests where family_id = f and user_id = z;
  perform set_config('request.jwt.claim.sub', a::text, true); perform set_config('request.jwt.claims', json_build_object('sub',a,'role','authenticated')::text, true);
  neuf := public.refuser_et_proteger(r, true, true);
  if neuf is null or neuf = vieux or (select invite_code from public.families where id = f) <> neuf then raise exception 'Le code n''a pas changé'; end if;
  -- il voit un refus comme un autre ; ni l'ancien code, ni le nouveau, ni un autre pseudo ne marchent
  perform set_config('request.jwt.claim.sub', z::text, true); perform set_config('request.jwt.claims', json_build_object('sub',z,'role','authenticated')::text, true);
  if (select status from public.my_requests() where family_id = f) <> 'refusee' then raise exception 'Le blocage se voit'; end if;
  if public.apercu_invitation(neuf)->>'etat' <> 'inconnu' or public.apercu_invitation(vieux)->>'etat' <> 'inconnu' then raise exception 'Bloqué, il voit la maison'; end if;
  if public.join_family(neuf, 'Mamie Jo', 'lapin', 'rose') is not null then raise exception 'Bloqué, il redemande'; end if;
  -- un nouveau compte Nidoo avec le même compte Apple : bloqué aussi
  delete from auth.identities where user_id = z;
  insert into auth.identities(id, user_id, provider, provider_id, identity_data) values (gen_random_uuid(), y, 'apple', 'sub-' || z, '{}'::jsonb);
  perform set_config('request.jwt.claim.sub', y::text, true); perform set_config('request.jwt.claims', json_build_object('sub',y,'role','authenticated')::text, true);
  if public.apercu_invitation(neuf)->>'etat' <> 'inconnu' then raise exception 'Le même compte Apple repasse'; end if;

  -- qui lit quoi (avec les vrais droits de l'appli)
  perform set_config('request.jwt.claim.sub', a::text, true); perform set_config('request.jwt.claims', json_build_object('sub',a,'role','authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
  if (select count(*) from (select id, display_name, avatar, color, bloque_par, created_at from public.personnes_bloquees where family_id = f) q) <> 1 then raise exception 'Personnes bloquées illisibles'; end if;
  if (select count(*) from (select issue from public.demandes_historique where family_id = f) q) <> 4 then raise exception 'Historique incomplet'; end if;
  t := null; begin perform user_id from public.personnes_bloquees; exception when insufficient_privilege then t := 'non'; end; if t is null then raise exception 'Le compte bloqué se lit'; end if;
  t := null; begin insert into public.personnes_bloquees(family_id, display_name, avatar, color) values (f,'x','x','x'); exception when insufficient_privilege then t := 'non'; end; if t is null then raise exception 'On bloque sans la fonction'; end if;
  t := null; begin update public.families set qui_accepte = 'responsables' where id = f; exception when insufficient_privilege then t := 'non'; end; if t is null then raise exception 'On règle sans la fonction'; end if;
  perform set_config('request.jwt.claim.sub', c::text, true); perform set_config('request.jwt.claims', json_build_object('sub',c,'role','authenticated')::text, true);
  if exists (select id from public.personnes_bloquees) or exists (select id from public.demandes_historique where family_id = f) then raise exception 'Un membre lit les blocages'; end if;

  -- débloquer
  perform set_config('request.jwt.claim.sub', a::text, true); perform set_config('request.jwt.claims', json_build_object('sub',a,'role','authenticated')::text, true);
  select id into bl from public.personnes_bloquees where family_id = f;
  perform public.debloquer_personne(bl);
  perform set_config('request.jwt.claim.sub', z::text, true); perform set_config('request.jwt.claims', json_build_object('sub',z,'role','authenticated')::text, true);
  if public.apercu_invitation(neuf)->>'etat' <> 'ouverte' or jsonb_array_length(public.apercu_invitation(neuf)->'proches') <> 0 then raise exception 'Débloqué, il ne voit rien (ou les personnages cachés)'; end if;
  -- et accepté
  if public.join_family(neuf, 'Zoé', 'panda', 'ciel') <> f then raise exception 'Débloqué, il ne peut pas demander'; end if;
  perform set_config('role', 'postgres', true);
  select id into r from public.join_requests where family_id = f and user_id = z;
  perform set_config('request.jwt.claim.sub', a::text, true); perform set_config('request.jwt.claims', json_build_object('sub',a,'role','authenticated')::text, true);
  perform public.answer_request(r, true);
  if not exists (select 1 from public.members where family_id = f and user_id = z) or exists (select 1 from public.join_requests where id = r) then raise exception 'Accepté, il n''est pas là'; end if;
  if (select issue from public.demandes_historique where family_id = f and display_name = 'Zoé' order by repondu_le desc, issue limit 1) is null then raise exception 'Accepté, pas dans l''historique'; end if;
end $test$;
rollback;
