-- Offrir un cadeau à plusieurs : test transactionnel, aucune famille de test ne subsiste.
begin;
do $test$
declare u uuid:=gen_random_uuid(); v uuid:=gen_random_uuid(); x uuid:=gen_random_uuid(); z uuid:=gen_random_uuid();
  f uuid; m uuid; n uuid; o uuid; w uuid; k int; refus text;
begin
  insert into auth.users(id,email) values(u,'envie-test-'||u||'@example.invalid'),(v,'envie-test-'||v||'@example.invalid'),(x,'envie-test-'||x||'@example.invalid'),(z,'envie-test-'||z||'@example.invalid');
  insert into public.families(name,invite_code,created_by) values('Envies test',left(replace(floor(random()*1e12)::text,'-',''),6),u) returning id into f;
  insert into public.members(family_id,user_id,display_name) values(f,u,'Destinataire') returning id into m;
  insert into public.members(family_id,user_id,display_name) values(f,v,'Proche') returning id into n;
  insert into public.members(family_id,user_id,display_name) values(f,x,'Autre proche') returning id into o;
  perform set_config('role','authenticated',true);
  perform set_config('request.jwt.claims',json_build_object('sub',u,'role','authenticated')::text,true); perform set_config('request.jwt.claim.sub',u::text,true);
  insert into public.gift_wishes(family_id,owner_id,occasion,title) values(f,m,'noel','Vélo') returning id into w;

  -- un proche le prend seul (comme les applis pas encore à jour) : personne d'autre, ni seul ni à plusieurs
  perform set_config('request.jwt.claims',json_build_object('sub',v,'role','authenticated')::text,true); perform set_config('request.jwt.claim.sub',v::text,true);
  insert into public.gift_reservations(wish_id,family_id,member_id) values(w,f,n);
  perform set_config('request.jwt.claims',json_build_object('sub',x,'role','authenticated')::text,true); perform set_config('request.jwt.claim.sub',x::text,true);
  refus:=null; begin insert into public.gift_reservations(wish_id,family_id,member_id) values(w,f,o); exception when unique_violation then refus:='pris'; end;
  if refus is null then raise exception 'Deux personnes seules sur le même cadeau'; end if;
  refus:=null; begin insert into public.gift_reservations(wish_id,family_id,member_id,a_plusieurs) values(w,f,o,true); exception when unique_violation then refus:='pris'; end;
  if refus is null then raise exception 'On s''invite sur un cadeau offert seul'; end if;
  -- l'autre ne peut pas l'ouvrir à sa place
  update public.gift_reservations set a_plusieurs=true where wish_id=w; get diagnostics k=row_count;
  if k<>0 then raise exception 'On ouvre la réservation d''un autre'; end if;

  -- il l'ouvre aux autres : on s'y joint, mais seulement à plusieurs
  perform set_config('request.jwt.claims',json_build_object('sub',v,'role','authenticated')::text,true); perform set_config('request.jwt.claim.sub',v::text,true);
  update public.gift_reservations set a_plusieurs=true where wish_id=w and member_id=n; get diagnostics k=row_count;
  if k<>1 then raise exception 'Impossible d''ouvrir sa réservation'; end if;
  perform set_config('request.jwt.claims',json_build_object('sub',x,'role','authenticated')::text,true); perform set_config('request.jwt.claim.sub',x::text,true);
  refus:=null; begin insert into public.gift_reservations(wish_id,family_id,member_id) values(w,f,o); exception when unique_violation then refus:='pris'; end;
  if refus is null then raise exception 'Seul sur un cadeau offert à plusieurs'; end if;
  insert into public.gift_reservations(wish_id,family_id,member_id,a_plusieurs) values(w,f,o,true);
  if (select count(*) from public.gift_reservations where wish_id=w)<>2 then raise exception 'Les deux ne se voient pas'; end if;
  -- à deux dessus, le premier ne le reprend pas pour lui seul
  perform set_config('request.jwt.claims',json_build_object('sub',v,'role','authenticated')::text,true); perform set_config('request.jwt.claim.sub',v::text,true);
  refus:=null; begin update public.gift_reservations set a_plusieurs=false where wish_id=w and member_id=n; exception when unique_violation then refus:='pris'; end;
  if refus is null then raise exception 'Repris seul alors qu''on est deux'; end if;

  -- la personne à qui on l'offre : ne lit rien, n'écrit rien, et le refus est le même que le cadeau soit pris ou non
  perform set_config('request.jwt.claims',json_build_object('sub',u,'role','authenticated')::text,true); perform set_config('request.jwt.claim.sub',u::text,true);
  if exists(select 1 from public.gift_reservations where wish_id=w) then raise exception 'Surprise dévoilée'; end if;
  refus:=null; begin insert into public.gift_reservations(wish_id,family_id,member_id,a_plusieurs) values(w,f,m,true); exception when others then refus:=sqlstate; end;
  if refus is distinct from '42501' then raise exception 'Le refus dévoile la surprise : %',refus; end if;
  refus:=null; begin insert into public.gift_reservations(wish_id,family_id,member_id) values(w,f,n); exception when others then refus:=sqlstate; end;
  if refus is distinct from '42501' then raise exception 'Le refus dévoile la surprise (bis) : %',refus; end if;
  update public.gift_reservations set a_plusieurs=false where wish_id=w; get diagnostics k=row_count;
  if k<>0 then raise exception 'Destinataire modifie'; end if;
  delete from public.gift_reservations where wish_id=w; get diagnostics k=row_count;
  if k<>0 then raise exception 'Destinataire annule'; end if;
  -- quelqu'un d'une autre famille
  perform set_config('request.jwt.claims',json_build_object('sub',z,'role','authenticated')::text,true); perform set_config('request.jwt.claim.sub',z::text,true);
  if exists(select 1 from public.gift_reservations where wish_id=w) then raise exception 'Intrus lit la famille'; end if;

  -- chacun ne retire que sa part ; le dernier parti, le cadeau est libre
  perform set_config('request.jwt.claims',json_build_object('sub',v,'role','authenticated')::text,true); perform set_config('request.jwt.claim.sub',v::text,true);
  delete from public.gift_reservations where wish_id=w; get diagnostics k=row_count;
  if k<>1 then raise exception 'Retire la part des autres : %',k; end if;
  perform set_config('request.jwt.claims',json_build_object('sub',x,'role','authenticated')::text,true); perform set_config('request.jwt.claim.sub',x::text,true);
  if (select count(*) from public.gift_reservations where wish_id=w)<>1 then raise exception 'La part de l''autre a disparu'; end if;
  delete from public.gift_reservations where wish_id=w;
  perform set_config('request.jwt.claims',json_build_object('sub',v,'role','authenticated')::text,true); perform set_config('request.jwt.claim.sub',v::text,true);
  insert into public.gift_reservations(wish_id,family_id,member_id) values(w,f,n);
end $test$;
rollback;
