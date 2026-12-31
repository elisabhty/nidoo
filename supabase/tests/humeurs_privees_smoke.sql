begin;
do $test$
declare
  a uuid := gen_random_uuid(); b uuid := gen_random_uuid(); f uuid; moi uuid; autre uuid;
begin
  insert into auth.users(id,email) select x, 'humeur-'||x||'@example.invalid' from unnest(array[a,b]) x;
  insert into public.families(name,invite_code,created_by) values ('Humeurs test',left(floor(random()*1e12)::text||'000000',6),a) returning id into f;
  insert into public.members(family_id,user_id,display_name) values (f,a,'A') returning id into moi;
  insert into public.members(family_id,user_id,display_name) values (f,b,'B') returning id into autre;
  perform set_config('request.jwt.claim.sub',a::text,true);
  perform set_config('role','authenticated',true);
  perform public.partager_mon_humeur(moi,current_date,'heureux','OK');
  perform public.partager_mon_humeur(moi,current_date,'serein','Zen');
  insert into public.humeurs_privees values (moi,current_date-1,'fatigue','Hier');
  if (select count(*) from public.humeurs_privees where membre=moi) <> 2 then raise exception 'Historique incomplet'; end if;
  if not exists (select from public.members where id=moi and mood='serein') then raise exception 'Humeur du jour'; end if;
  perform set_config('request.jwt.claim.sub',b::text,true);
  if exists (select from public.humeurs_privees where membre=moi) then raise exception 'Lecture par un proche'; end if;
  delete from public.humeurs_privees where membre=moi;
  if found then raise exception 'Suppression par un proche'; end if;
  begin
    insert into public.humeurs_privees values (moi,current_date-2,'bof',null);
    raise exception 'Écriture par un proche';
  exception when insufficient_privilege then null;
  end;
  perform set_config('request.jwt.claim.sub',a::text,true);
  perform public.partager_mon_humeur(moi,current_date,null,null);
  if (select count(*) from public.humeurs_privees where membre=moi) <> 1 or not exists (select from public.humeurs_privees where membre=moi and note='Hier') then raise exception 'Effacement incorrect'; end if;
end;
$test$;
rollback;
