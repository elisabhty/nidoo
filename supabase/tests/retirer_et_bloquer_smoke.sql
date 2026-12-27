-- Retirer et bloquer : test transactionnel, rien ne subsiste. a crée la maison, b en est aussi responsable, c y habite ; y est le
-- deuxième compte Nidoo de c, avec le même compte Apple ; d une autre personne, retirée sans être bloquée.
begin;
do $test$
declare
  a uuid := gen_random_uuid(); b uuid := gen_random_uuid(); c uuid := gen_random_uuid(); y uuid := gen_random_uuid(); d uuid := gen_random_uuid();
  f uuid; ma uuid; mb uuid; mc uuid; md uuid; bebe uuid; bl uuid; t text; neuf text; vieux text := 'ZQ' || upper(substr(md5(random()::text), 1, 4));
begin
  insert into auth.users(id, email) select u, 'bloquer-' || u || '@example.invalid' from unnest(array[a,b,c,y,d]) u;
  insert into auth.identities(id, user_id, provider, provider_id, identity_data) values
    (gen_random_uuid(), c, 'apple', 'sub-' || c, '{}'::jsonb);
  insert into public.families(name, invite_code, created_by) values ('Bloquer test', vieux, a) returning id into f;
  insert into public.members(family_id, user_id, display_name, role) values (f,a,'Alma','responsable') returning id into ma;
  insert into public.members(family_id, user_id, display_name, role) values (f,b,'Bruno','responsable') returning id into mb;
  insert into public.members(family_id, user_id, display_name) values (f,c,'Chloé') returning id into mc;
  insert into public.members(family_id, user_id, display_name) values (f,d,'Dina') returning id into md;
  insert into public.members(family_id, user_id, display_name) values (f,null,'Bébé') returning id into bebe;

  -- un membre ne bloque personne
  perform set_config('request.jwt.claim.sub', c::text, true); perform set_config('request.jwt.claims', json_build_object('sub',c,'role','authenticated')::text, true);
  t := null; begin perform public.retirer_et_bloquer(md, true); exception when others then t := sqlerrm; end; if t is distinct from 'PAS_RESPONSABLE' then raise exception 'Un membre bloque : %', t; end if;
  -- ni soi-même, ni un bébé sans compte, ni la personne qui a créé la maison
  perform set_config('request.jwt.claim.sub', b::text, true); perform set_config('request.jwt.claims', json_build_object('sub',b,'role','authenticated')::text, true);
  t := null; begin perform public.retirer_et_bloquer(mb, true); exception when others then t := sqlerrm; end; if t is distinct from 'UTILISE_QUITTER' then raise exception 'Soi-même : %', t; end if;
  t := null; begin perform public.retirer_et_bloquer(bebe, true); exception when others then t := sqlerrm; end; if t is distinct from 'BLOCAGE_SANS_COMPTE' then raise exception 'Un bébé : %', t; end if;
  t := null; begin perform public.retirer_et_bloquer(ma, true); exception when others then t := sqlerrm; end; if t is distinct from 'BLOCAGE_CREATEUR' then raise exception 'La créatrice : %', t; end if;
  -- les demandes réservées à la créatrice : l'autre responsable ne bloque plus
  update public.families set qui_accepte = 'createur' where id = f;
  t := null; begin perform public.retirer_et_bloquer(mc, true); exception when others then t := sqlerrm; end; if t is distinct from 'PAS_RESPONSABLE' then raise exception 'Réservé : %', t; end if;
  update public.families set qui_accepte = 'responsables' where id = f;
  if (select count(*) from public.members where family_id = f) <> 5 or exists (select 1 from public.personnes_bloquees where family_id = f) then raise exception 'Un refus a changé quelque chose'; end if;

  -- retirée et bloquée, le code change
  neuf := public.retirer_et_bloquer(mc, true);
  if neuf is null or neuf = vieux or (select invite_code from public.families where id = f) <> neuf then raise exception 'Le code n''a pas changé'; end if;
  if exists (select 1 from public.members where id = mc) then raise exception 'Toujours dans la maison'; end if;
  select id into bl from public.personnes_bloquees where family_id = f and user_id = c and bloque_par = 'Bruno' and display_name = 'Chloé';
  if bl is null then raise exception 'Pas dans les personnes bloquées'; end if;
  -- une deuxième fois : elle n'est plus là
  t := null; begin perform public.retirer_et_bloquer(mc, true); exception when others then t := sqlerrm; end; if t is distinct from 'MEMBRE_INCONNU' then raise exception 'Deux fois : %', t; end if;
  -- même avec le nouveau code, un autre pseudo, ou un nouveau compte Nidoo fait avec le même compte Apple
  perform set_config('request.jwt.claim.sub', c::text, true); perform set_config('request.jwt.claims', json_build_object('sub',c,'role','authenticated')::text, true);
  if public.apercu_invitation(neuf)->>'etat' <> 'inconnu' or public.join_family(neuf, 'Mamie Jo', 'lapin', 'rose') is not null then raise exception 'Bloquée, elle redemande'; end if;
  delete from auth.identities where user_id = c;
  insert into auth.identities(id, user_id, provider, provider_id, identity_data) values (gen_random_uuid(), y, 'apple', 'sub-' || c, '{}'::jsonb);
  perform set_config('request.jwt.claim.sub', y::text, true); perform set_config('request.jwt.claims', json_build_object('sub',y,'role','authenticated')::text, true);
  if public.join_family(neuf, 'Quelqu''un', 'panda', 'ciel') is not null then raise exception 'Son deuxième compte redemande'; end if;

  -- bloquée sans changer le code
  perform set_config('request.jwt.claim.sub', a::text, true); perform set_config('request.jwt.claims', json_build_object('sub',a,'role','authenticated')::text, true);
  if public.retirer_et_bloquer(md, false) is not null or (select invite_code from public.families where id = f) <> neuf then raise exception 'Le code a changé'; end if;
  -- débloquée, elle peut redemander
  perform public.debloquer_personne(bl);
  perform set_config('request.jwt.claim.sub', c::text, true); perform set_config('request.jwt.claims', json_build_object('sub',c,'role','authenticated')::text, true);
  if public.join_family(neuf, 'Chloé', 'panda', 'ciel') is distinct from f then raise exception 'Débloquée, elle reste dehors'; end if;
end;
$test$;
rollback;
