-- Test transactionnel (20261226150000_notifications_textes.sql), rien ne subsiste.
-- Où dort un enfant qui a deux maisons (cycle, vacances partagées, date changée), et les deux réglages des jeux.
begin;
do $test$
declare e public.deux_maisons; v_m uuid := gen_random_uuid();
begin
  e.id := gen_random_uuid(); e.a_enfant := v_m;
  e.rythme := '{"cycle":"aaaabbbbbbbaaa","ref":"2026-12-21","vacances":"moitie","premiere":"a","annee":2026}'; e.vacances := '[{"nom":"Vacances d’hiver","debut":"2027-02-06","fin":"2027-02-22"}]';
  if private.deux_nuit(e, '2027-01-07') <> 'a' or private.deux_nuit(e, '2027-01-08') <> 'b' then raise exception 'Le cycle'; end if;
  if private.deux_nuit(e, '2027-02-12') <> 'a' or private.deux_nuit(e, '2027-02-13') <> 'b' then raise exception 'Les vacances, moitié chacun'; end if;
  e.rythme := null;
  if private.deux_nuit(e, '2027-01-08') is not null then raise exception 'Sans planning'; end if;
  if not private.deux_ici(v_m, '2027-01-08') then raise exception 'Sans deux maisons, il dort ici'; end if;
  if (select count(*) from information_schema.columns where table_schema = 'public' and table_name = 'reglages_notifications' and column_name in ('jeux', 'mot')) <> 2 then raise exception 'Les réglages des jeux'; end if;
end $test$;
rollback;
