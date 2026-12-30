-- En base de test, vérifier le partage deux jours de suite avec le même choix.
begin;
do $test$
declare
  u uuid := gen_random_uuid();
  f uuid;
  m uuid := gen_random_uuid();
  hier timestamptz := now() - interval '1 day';
  date_partage timestamptz;
begin
  insert into auth.users(id, email) values (u, 'humeur-' || u || '@example.invalid');
  insert into public.families(name, invite_code, created_by)
    values ('Humeur test', upper(left(gen_random_uuid()::text,6)), u) returning id into f;
  insert into public.members(id, family_id, user_id, display_name, role, mood, mood_at)
    values (m, f, u, 'Test', 'responsable', 'serein', hier);

  update public.members set display_name = 'Test 2' where id = m returning mood_at into date_partage;
  if date_partage is distinct from hier then raise exception 'Le profil a renouvelé une ancienne humeur'; end if;

  update public.members set mood = 'serein', mood_note = null where id = m returning mood_at into date_partage;
  if date_partage is distinct from now() then raise exception 'Humeur identique restée à hier'; end if;

  update public.members set mood = 'serein', mood_note = null where id = m;
  update public.members set mood = 'heureux' where id = m;
  if (select count(*) from public.star_log where member_id = m and reason = 'humeur') <> 1 then
    raise exception 'Une seule étoile par jour attendue';
  end if;
  update public.members set mood = null, mood_note = null where id = m;
  if exists (select 1 from public.members where id = m and mood is not null) then
    raise exception 'Humeur non effacée';
  end if;
end;
$test$;
rollback;
