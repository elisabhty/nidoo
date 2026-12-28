-- Les essais du calendrier scolaire et de la garde (lot C), à lancer sur une base d'essai, jamais sur la vraie : tout est inventé, et tout
-- s'efface à la fin (rollback).   psql -v ON_ERROR_STOP=1 -f supabase/tests/calendrier_ecole.test.sql
begin;
create function pg_temp.moi(u uuid) returns void language sql as $$ select set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true) $$;
create function pg_temp.vrai(ok boolean, quoi text) returns void language plpgsql as $$ begin if ok is not true then raise exception 'RATE : %', quoi; end if; raise notice 'ok  %', quoi; end $$;
create function pg_temp.refuse(sql text, attendu text, quoi text) returns void language plpgsql as $$ begin
  begin execute sql; exception when others then perform pg_temp.vrai(sqlerrm ~ attendu, quoi || ' (' || sqlerrm || ')'); return; end;
  raise exception 'RATE : % (rien n''a été refusé)', quoi; end $$;
create temp table g(k text primary key, v uuid); grant all on g to authenticated;
create function pg_temp.g(x text) returns uuid language sql as $$ select v from g where k = x $$;
create function pg_temp.enfant(f text, nom text, cle text) returns void language sql as $$ with m as (insert into public.members(family_id, display_name, avatar, color, role) values (pg_temp.g(f), nom, 'perso:1', 'soleil', 'membre') returning id) insert into g select cle, id from m $$;
insert into g select k, gen_random_uuid() from unnest(array['julie', 'karim', 'mamie', 'ado', 'paul', 'inconnu']) k;
insert into auth.users(id, email) select v, k || '@essai.test' from g;

do $$ declare f uuid; begin
  -- chez Julie, à Montréal : Julie, sa mère, un ado qui a son téléphone, Noé et Lou
  perform pg_temp.moi(pg_temp.g('julie')); select public.create_family('Chez Julie', 'maison', 'Julie', 'perso:1', 'soleil') into f; insert into g values ('A', f);
  insert into public.members(family_id, user_id, display_name, avatar, color, role) values (f, pg_temp.g('mamie'), 'Mamie', 'perso:1', 'soleil', 'membre'), (f, pg_temp.g('ado'), 'Tom', 'perso:1', 'soleil', 'membre');
  perform pg_temp.enfant('A', 'Noé', 'noe'); perform pg_temp.enfant('A', 'Lou', 'lou');
  perform public.regler_fuseau(f, 'America/Toronto', true);
  perform pg_temp.moi(pg_temp.g('karim')); select public.create_family('Chez Karim', 'maison', 'Karim', 'perso:1', 'soleil') into f; insert into g values ('B', f);
  perform public.regler_fuseau(f, 'Europe/Paris', true);
  perform pg_temp.moi(pg_temp.g('paul')); select public.create_family('Chez Paul', 'maison', 'Paul', 'perso:1', 'soleil') into f; insert into g values ('C', f);
  insert into g select 'tom', id from public.members where user_id = pg_temp.g('ado');
end $$;

-- ───── Un calendrier par enfant ─────
do $$ declare r jsonb; r2 jsonb; qc jsonb := '{"pays":"CA","region":"QC","etablissement":"École des Érables","debut":"08-25","periodes":[{"nom":"Relâche","debut":"2027-02-27","fin":"2027-03-08","genre":"vacances","de":"moi"},{"nom":"Temps des fêtes","debut":"2026-12-24","fin":"2027-01-11","genre":"vacances","de":"moi"}]}'; begin
  perform pg_temp.moi(pg_temp.g('julie'));
  r := public.regler_calendrier_ecole(pg_temp.g('noe'), qc);
  perform pg_temp.vrai(r ->> 'region' = 'QC' and r ->> 'etablissement' = 'École des Érables' and r ->> 'debut' = '08-25', 'une mère seule écrit le calendrier de Noé (Québec)');
  r2 := public.regler_calendrier_ecole(pg_temp.g('lou'), '{"pays":"BE","region":"BE-FR","periodes":[]}');
  perform pg_temp.vrai((select count(distinct pays) = 2 from public.calendriers_ecole where family_id = pg_temp.g('A')), 'sa sœur est dans une autre école, un autre pays');
  perform pg_temp.refuse(format('select public.regler_calendrier_ecole(%L, %L)', pg_temp.g('noe'), qc), 'CHANGE', 'écrire sans avoir vu la dernière version');
  perform pg_temp.refuse(format('select public.regler_calendrier_ecole(%L, %L, now() - interval ''1 day'')', pg_temp.g('noe'), qc), 'CHANGE', 'écrire par-dessus une version plus récente');
  perform pg_temp.refuse(format('select public.regler_calendrier_ecole(%L, %L, %L)', pg_temp.g('noe'), jsonb_set(qc, '{periodes,0,fin}', '"2027-02-01"'), r ->> 'maj_at'), 'CONTENU', 'des vacances à l''envers');
  perform pg_temp.refuse(format('select public.regler_calendrier_ecole(%L, %L)', pg_temp.g('tom'), qc), 'PAS_AUTORISE', 'le calendrier de l''ado qui a son téléphone');
  perform pg_temp.moi(pg_temp.g('ado')); perform public.regler_calendrier_ecole(pg_temp.g('tom'), '{"pays":"CA","region":"QC","periodes":[]}');
  perform pg_temp.moi(pg_temp.g('mamie'));
  r := public.regler_calendrier_ecole(pg_temp.g('noe'), qc || '{"etablissement":"École du Parc"}', (r ->> 'maj_at')::timestamptz);
  perform pg_temp.vrai(r ->> 'etablissement' = 'École du Parc', 'un changement d''école, écrit par une autre adulte de la maison');
  perform pg_temp.moi(pg_temp.g('inconnu')); perform pg_temp.refuse(format('select public.regler_calendrier_ecole(%L, %L)', pg_temp.g('noe'), qc), 'PAS_MEMBRE', 'quelqu''un qui n''est pas de la maison');
end $$;
set local role authenticated;
do $$ begin
  perform pg_temp.moi(pg_temp.g('julie')); perform pg_temp.vrai((select count(*) = 2 from public.calendriers_ecole), 'Julie lit Noé et Lou, pas celui de l''ado (il est à lui)');
  perform pg_temp.moi(pg_temp.g('paul')); perform pg_temp.vrai((select count(*) = 0 from public.calendriers_ecole), 'une autre maison ne lit rien');
  perform pg_temp.refuse('insert into public.calendriers_ecole(member_id, family_id, pays) values (pg_temp.g(''noe''), pg_temp.g(''A''), ''FR'')', 'permission|policy', 'écrire dans la table sans passer par la règle');
end $$;
reset role;

-- ───── Ses deux maisons, dans deux pays ─────
create function pg_temp.relier(enfant text, parent text, autre text, maison text) returns uuid language plpgsql as $$ declare e uuid; j text; a uuid; begin
  perform pg_temp.moi(pg_temp.g(parent)); e := public.relier_enfant(pg_temp.g(enfant), 'Maman', 'Papa'); select l.jeton into j from public.deux_maisons d join public.deux_parents l on l.id = d.lien where d.id = e;
  perform pg_temp.moi(pg_temp.g(autre)); perform public.deux_rejoindre(j, pg_temp.g(maison), '{}'); perform pg_temp.moi(pg_temp.g(parent));
  select x.id into a from public.deux_maisons_appareils x join public.deux_maisons d on d.lien = x.lien where d.id = e; perform public.deux_agir(e, 'confirmer', jsonb_build_object('appareil', a, 'oui', true));
  insert into g values ('d_' || enfant, e); insert into g select enfant || '_b', d.b_enfant from public.deux_maisons d where d.id = e; return e; end $$;
create function pg_temp.etat(maison text, enfant text) returns jsonb language sql as $$ select x from jsonb_array_elements(public.mes_deux_maisons(pg_temp.g(maison))) x where x ->> 'id' = pg_temp.g('d_' || enfant)::text $$;
create function pg_temp.nuits(enfant text, du date, n int) returns text language sql as $$ select string_agg(private.deux_nuit(e, du + i), '' order by i) from public.deux_maisons e, generate_series(0, n - 1) i where e.id = pg_temp.g('d_' || enfant) $$;
do $$ declare c public.calendriers_ecole; r jsonb; begin
  perform pg_temp.relier('noe', 'julie', 'karim', 'B');
  select * into c from public.calendriers_ecole where member_id = pg_temp.g('noe_b');
  perform pg_temp.vrai(c.region = 'QC' and jsonb_array_length(c.periodes) = 2 and c.etablissement is null, 'le calendrier arrive dans l''autre maison, sans le nom de l''école');
  perform pg_temp.moi(pg_temp.g('mamie')); perform pg_temp.refuse(format('select public.regler_calendrier_ecole(%L, %L, %L)', pg_temp.g('noe'), '{"pays":"FR","periodes":[]}', c.maj_at), 'PARENT_SEUL', 'maintenant qu''il est relié, sa grand-mère ne change plus ses vacances');
  perform pg_temp.moi(pg_temp.g('karim')); r := public.regler_calendrier_ecole(pg_temp.g('noe_b'), to_jsonb(c) || '{"periodes":[{"nom":"Relâche","debut":"2027-03-06","fin":"2027-03-15","genre":"vacances"}]}', c.maj_at);
  select * into c from public.calendriers_ecole where member_id = pg_temp.g('noe');
  perform pg_temp.vrai(c.periodes -> 0 ->> 'debut' = '2027-03-06' and c.etablissement = 'École du Parc' and c.maj_at = (r ->> 'maj_at')::timestamptz, 'ce que Karim corrige se voit chez Julie, son école reste écrite');
end $$;

-- ───── La garde ─────
do $$ declare p jsonb; q jsonb; d uuid; e public.deux_maisons; avant text; t jsonb; w jsonb; begin
  p := '{"modele":"semaine","cycle":"aaaabbbbbbbaaa","ref":"2026-12-07","heure":"16:30","lieu":"ecole","vacances":"moitie","premiere":"a","annee":2026,"ecole":{"pays":"CA","region":"QC","debut":"08-25","jours":"12345","periodes":[{"nom":"Temps des fêtes","debut":"2026-12-24","fin":"2027-01-11"},{"nom":"Été","debut":"2027-06-24","fin":"2027-08-30"}]}}';
  perform pg_temp.moi(pg_temp.g('julie')); perform public.deux_agir(pg_temp.g('d_noe'), 'proposer', jsonb_build_object('genre', 'rythme', 'contenu', p));
  select id into d from public.deux_maisons_demandes where enfant = pg_temp.g('d_noe') and etat = 'attend';
  perform pg_temp.vrai((select contenu ->> 'fuseau' = 'America/Toronto' from public.deux_maisons_demandes where id = d), 'le relais se dit à l''heure de Montréal');
  perform pg_temp.vrai((select rythme is null and vacances = '[]' from public.deux_maisons where id = pg_temp.g('d_noe')), 'rien ne change tant que Karim n''a pas répondu');
  perform pg_temp.moi(pg_temp.g('karim')); perform public.deux_agir(pg_temp.g('d_noe'), 'repondre', jsonb_build_object('demande', d, 'oui', true));
  select * into e from public.deux_maisons where id = pg_temp.g('d_noe');
  perform pg_temp.vrai(jsonb_array_length(e.vacances) = 2 and e.passes = '[]', 'accepté : le planning garde ses propres dates de vacances');
  avant := pg_temp.nuits('noe', current_date - 20, 220);
  -- le calendrier de l'école change : le planning validé, lui, ne bouge pas
  perform public.regler_calendrier_ecole(pg_temp.g('noe_b'), '{"pays":"CA","region":"QC","debut":"08-25","periodes":[{"nom":"Été","debut":"2027-06-30","fin":"2027-09-06"}]}', (select maj_at from public.calendriers_ecole where member_id = pg_temp.g('noe_b')));
  perform pg_temp.vrai(pg_temp.nuits('noe', current_date - 20, 220) = avant, 'changer le calendrier de l''école ne touche aucune nuit validée');
  perform pg_temp.refuse(format('select public.deux_agir(%L, ''vacances'', %L)', pg_temp.g('d_noe'), '{"vacances":[{"nom":"Zone C","debut":"2027-02-06","fin":"2027-02-22"}]}'), 'ACCORD', 'une ancienne appli qui remplacerait les vacances sans rien demander');
  -- un nouveau planning, à l'envers : seules les nuits à partir d'aujourd'hui changent
  q := jsonb_set(p, '{cycle}', '"bbbbaaaaaaabbb"') || '{"premiere":"b"}';
  perform public.deux_agir(pg_temp.g('d_noe'), 'proposer', jsonb_build_object('genre', 'rythme', 'contenu', q)); select id into d from public.deux_maisons_demandes where enfant = pg_temp.g('d_noe') and etat = 'attend';
  perform pg_temp.vrai(pg_temp.nuits('noe', current_date - 20, 220) = avant, 'une proposition ne change rien');
  perform pg_temp.moi(pg_temp.g('julie')); perform public.deux_agir(pg_temp.g('d_noe'), 'repondre', jsonb_build_object('demande', d, 'oui', true));

  perform pg_temp.vrai((select jsonb_array_length(passes) = 1 and passes -> 0 ->> 'au' = ((now() at time zone 'America/Toronto')::date)::text and not (passes #> '{0,rythme,ecole}') ? 'periodes' from public.deux_maisons where id = pg_temp.g('d_noe')), 'l''ancien planning est gardé jusqu''à hier');
  select * into e from public.deux_maisons where id = pg_temp.g('d_noe'); e.passes := '[]';
  perform pg_temp.vrai((select bool_and(private.deux_nuit(e, ((now() at time zone 'America/Toronto')::date) - i) <> private.deux_nuit(m, ((now() at time zone 'America/Toronto')::date) - i)) from public.deux_maisons m, generate_series(1, 20) i where m.id = e.id)
    and (select bool_and(private.deux_nuit(e, ((now() at time zone 'America/Toronto')::date) + i) = private.deux_nuit(m, ((now() at time zone 'America/Toronto')::date) + i)) from public.deux_maisons m, generate_series(0, 200) i where m.id = e.id), 'jamais rétroactif : les nuits passées sont celles d''avant, les suivantes celles du nouveau');
  -- ce que chacun lit
  t := pg_temp.etat('A', 'noe'); perform pg_temp.vrai(t ->> 'fuseau' = 'America/Toronto' and t #>> '{fuseaux,b}' = 'Europe/Paris' and t #>> '{calendrier,region}' = 'QC' and not (t -> 'calendrier') ? 'etablissement' and jsonb_array_length(t -> 'passes') = 1, 'chacun sait à quelle heure et dans quel pays');
  -- le document
  t := public.deux_document(pg_temp.g('d_noe'), ((now() at time zone 'America/Toronto')::date), ((now() at time zone 'America/Toronto')::date));
  perform pg_temp.vrai(t ->> 'fuseau' = 'America/Toronto' and jsonb_array_length(t -> 'demandes') = 2 and (select contenu = t from public.deux_maisons_documents where ref = t ->> 'ref'), 'le document dit son fuseau, garde les deux demandes, et se vérifie');
  perform pg_temp.vrai((private.deux_periode('{"demandes":[{"n":1,"genre":"rythme","etat":"non","created_at":"2027-02-03T22:30:00Z","repondu_at":"2027-02-03T22:45:00Z"}],"acces":[]}', '2027-02-04', '2027-02-04') #> '{demandes}') = '[]'
    and jsonb_array_length(private.deux_periode('{"fuseau":"Asia/Tokyo","demandes":[{"n":1,"genre":"rythme","etat":"non","created_at":"2027-02-03T22:30:00Z","repondu_at":"2027-02-03T22:45:00Z"}],"acces":[]}', '2027-02-04', '2027-02-04') #> '{demandes}') = 1, 'un ancien document compte ses jours à Paris, un document japonais à Tokyo');
  -- l'agenda auquel on s'abonne, et le widget
  select public.agenda_enfant(agenda_a) into t from public.deux_maisons where id = pg_temp.g('d_noe'); perform pg_temp.vrai(t ->> 'fuseau' = 'America/Toronto' and jsonb_array_length(t -> 'passes') = 1, 'l''agenda suit l''heure du planning');
  w := private.widget_deux(pg_temp.g('A'), (select id from public.members where user_id = pg_temp.g('julie'))) #> '{enfants,0}'; perform pg_temp.vrai(not (w #> '{rythme,ecole}') ? 'periodes' and w -> 'echanges' = '[]', 'le widget reste léger');
end $$;

-- ───── Une famille recomposée, au Japon : l'année commence en avril ─────
do $$ declare p jsonb; d uuid; w jsonb; n int; begin
  perform pg_temp.relier('lou', 'julie', 'paul', 'C');
  p := jsonb_build_object('modele', 'semaine', 'cycle', 'aaaabbbbbbbaaa', 'ref', '2026-12-07', 'heure', '10:00', 'lieu', 'maison', 'vacances', 'moitie', 'premiere', 'a', 'annee', 2026, 'fuseau', 'Asia/Tokyo',
    'ecole', jsonb_build_object('pays', 'JP', 'debut', '04-01', 'jours', '12345', 'periodes', jsonb_build_array(jsonb_build_object('nom', '春休み', 'debut', (current_date + 20)::text, 'fin', (current_date + 34)::text))));
  perform pg_temp.moi(pg_temp.g('julie')); perform public.deux_agir(pg_temp.g('d_lou'), 'proposer', jsonb_build_object('genre', 'rythme', 'contenu', p));
  select id into d from public.deux_maisons_demandes where enfant = pg_temp.g('d_lou') and etat = 'attend'; perform pg_temp.moi(pg_temp.g('paul')); perform public.deux_agir(pg_temp.g('d_lou'), 'repondre', jsonb_build_object('demande', d, 'oui', true));
  perform pg_temp.vrai((select rythme ->> 'fuseau' = 'Asia/Tokyo' from public.deux_maisons where id = pg_temp.g('d_lou')) and (select rythme ->> 'fuseau' = 'America/Toronto' from public.deux_maisons where id = pg_temp.g('d_noe')), 'deux enfants, deux autres parents, deux fuseaux : rien ne se mélange');
  perform pg_temp.vrai(private.annee_ecole('2027-07-20', '04-01') = 2027 and private.annee_ecole('2027-07-20', '09-01') = 2026 and private.annee_ecole('2027-03-25', '04-01') = 2026 and private.annee_ecole('2027-01-28', '01-28') = 2027, 'l''année scolaire commence quand elle commence');
  update public.deux_maisons set vacances = '[{"nom":"été","debut":"2027-07-21","fin":"2027-09-01"}]', rythme = rythme || '{"annee":2027}' where id = pg_temp.g('d_lou');
  perform pg_temp.vrai(pg_temp.nuits('lou', '2027-07-20', 42) = repeat('a', 21) || repeat('b', 21), 'l''été japonais est dans l''année commencée en avril');
  perform pg_temp.vrai(jsonb_array_length(public.mes_deux_maisons(pg_temp.g('C'))) = 1 and pg_temp.etat('C', 'noe') is null and pg_temp.etat('C', 'lou') is not null, 'l''autre parent de Lou ne voit rien de Noé');
  update public.deux_maisons set vacances = jsonb_build_array(jsonb_build_object('nom', 'été', 'debut', (current_date + 20)::text, 'fin', (current_date + 34)::text)), rythme = jsonb_set(rythme, '{ecole,debut}', to_jsonb(to_char(current_date + 20, 'MM-DD'))) where id = pg_temp.g('d_lou');
  select jsonb_array_length(x -> 'echanges') into n from jsonb_array_elements(private.widget_deux(pg_temp.g('A'), (select id from public.members where user_id = pg_temp.g('julie'))) -> 'enfants') x where x ->> 'n' = 'Lou';
  perform pg_temp.vrai(n = case when to_char(current_date + 20, 'MM-DD') < '09-01' then 14 else 0 end, 'le widget déjà installé reçoit les nuits partagées toutes faites quand l''année ne commence pas en septembre (' || n || ')');
end $$;

-- ───── En voyage ─────
do $$ declare z text; begin
  perform pg_temp.moi(pg_temp.g('julie'));
  perform pg_temp.vrai(public.regler_fuseau(pg_temp.g('A'), 'Asia/Bangkok', true) = 'America/Toronto', 'un fuseau reconnu tout seul ne remplace jamais celui de la maison');
  perform pg_temp.refuse(format('select public.regler_fuseau(%L, ''Asia/Bangkok'')', pg_temp.g('A')), 'CONFIRMER', 'une responsable en voyage, ou une ancienne appli');
  perform pg_temp.refuse(format('select public.regler_fuseau(%L, ''Asia/Bangkok'', false, ''Europe/Paris'')', pg_temp.g('A')), 'CONFIRMER', 'un oui donné pour un autre fuseau que celui de la maison');
  update public.deux_maisons set rythme = rythme - 'fuseau' where id = pg_temp.g('d_noe');
  z := public.regler_fuseau(pg_temp.g('A'), 'Europe/Paris', false, 'America/Toronto');
  perform pg_temp.vrai(z = 'Europe/Paris' and (select rythme ->> 'fuseau' = 'America/Toronto' from public.deux_maisons where id = pg_temp.g('d_noe')), 'un vrai déménagement : la maison change d''heure, le planning validé garde la sienne');
  perform pg_temp.moi(pg_temp.g('mamie')); perform pg_temp.refuse(format('select public.regler_fuseau(%L, ''Asia/Bangkok'', false, ''Europe/Paris'')', pg_temp.g('A')), 'autoris', 'quelqu''un qui n''est pas responsable');
end $$;
rollback;
