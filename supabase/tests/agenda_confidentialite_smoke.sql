-- Test transactionnel en environnement de test. Six comptes, deux participants sans accès,
-- un compte dans une autre maison. Les utilisateurs et fichiers simulés ne sont pas conservés.
begin;
do $test$
declare
  f uuid; autre uuid; u uuid[] := '{}'; m uuid[] := '{}'; e uuid[] := '{}';
  j int; k int; nb int; attendu boolean; chemin_test text;
begin
  for j in 1..7 loop
    u[j] := gen_random_uuid();
    m[j] := gen_random_uuid();
    insert into auth.users(id, email) values (u[j], 'agenda-' || u[j] || '@example.invalid');
  end loop;
  insert into public.families(name, invite_code, created_by)
    values ('Agenda test', upper(left(gen_random_uuid()::text,6)), u[1]) returning id into f;
  insert into public.families(name, invite_code, created_by)
    values ('Autre maison', upper(left(gen_random_uuid()::text,6)), u[7]) returning id into autre;
  for j in 1..7 loop
    insert into public.members(id, family_id, user_id, display_name, role)
      values (m[j], case when j=7 then autre else f end, u[j], 'Profil ' || j,
              case when j in (1,7) then 'responsable' else 'membre' end);
  end loop;

  perform set_config('role','authenticated',true);
  perform set_config('request.jwt.claim.sub',u[1]::text,true);
  perform set_config('request.jwt.claims',json_build_object('sub',u[1],'role','authenticated')::text,true);
  for k in 1..3 loop
    e[k] := gen_random_uuid();
    insert into public.events(id,family_id,created_by,title,kind,starts_at,members,visibilite,visible_par)
      values (e[k],f,m[1],'Exemple','rdv',now(),array[m[4],m[5]],
              (array['prive','selection','famille'])[k],case when k=2 then array[m[2],m[3]] else '{}'::uuid[] end);
    chemin_test := f::text || '/' || e[k]::text || '/billet.pdf';
    insert into storage.objects(bucket_id,name,owner_id) values ('billets',chemin_test,u[1]::text);
    insert into public.evenement_billets(family_id,event_id,chemin,ajoute_par,type)
      values (f,e[k],chemin_test,m[1],'application/pdf');
  end loop;
  insert into public.list_items(family_id,kind,title,event_id,created_by,visibilite,visible_par)
    values (f,'tache','Préparatif',e[2],m[1],'selection',array[m[2],m[3]]);
  begin
    update public.events set visibilite='famille' where id=e[1];
    raise exception 'Modification de la visibilité acceptée';
  exception when raise_exception then if sqlerrm <> 'ACCES_EVENEMENT' then raise; end if; end;
  begin
    insert into public.events(family_id,title,starts_at,created_by,visibilite,visible_par)
      values (f,'Autre maison',now(),m[1],'selection',array[m[7]]);
    raise exception 'Destinataire extérieur accepté';
  exception when insufficient_privilege then null; end;
  begin
    update public.list_items set assigned_to=m[4] where event_id=e[2];
    raise exception 'Attribution à un participant sans accès acceptée';
  exception when raise_exception then if sqlerrm <> 'ACCES_PREPARATIFS' then raise; end if; end;
  for j in 1..7 loop
    perform set_config('request.jwt.claim.sub',u[j]::text,true);
    perform set_config('request.jwt.claims',json_build_object('sub',u[j],'role','authenticated')::text,true);
    for k in 1..3 loop
      attendu := j<>7 and (k=3 or j=1 or (k=2 and j in (2,3)));
      chemin_test := f::text || '/' || e[k]::text || '/billet.pdf';
      if (exists(select from public.events where id=e[k])) <> attendu
         or (exists(select from public.evenement_billets where event_id=e[k])) <> attendu
         or (exists(select from storage.objects where bucket_id='billets' and name=chemin_test)) <> attendu
         or (k=2 and (exists(select from public.list_items where event_id=e[k])) <> attendu) then
        raise exception 'Visibilité incorrecte, profil %, événement %', j, k;
      end if;
    end loop;
    update public.events set title='Essai' where id=any(e);
    get diagnostics nb=row_count;
    if nb <> (case when j=1 then 3 else 0 end) then raise exception 'Modification par le profil %',j; end if;
  end loop;
end
$test$;
rollback;
