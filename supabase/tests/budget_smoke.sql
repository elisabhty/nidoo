-- Le budget de la maison : qui voit quoi. À lancer dans une transaction annulée, sur une base qui a la migration.
begin;
do $$
declare fa uuid := gen_random_uuid(); fb uuid := gen_random_uuid(); e uuid := gen_random_uuid(); t uuid := gen_random_uuid(); l uuid := gen_random_uuid(); x uuid := gen_random_uuid();
  me uuid := gen_random_uuid(); mt uuid := gen_random_uuid(); ml uuid := gen_random_uuid(); mx uuid := gen_random_uuid(); d1 uuid := gen_random_uuid(); d2 uuid := gen_random_uuid(); d3 uuid := gen_random_uuid(); d4 uuid := gen_random_uuid(); d5 uuid := gen_random_uuid(); d6 uuid; d7 uuid; d8 uuid := gen_random_uuid(); m0 date; j date; r jsonb; n int; av timestamptz;
begin
  insert into auth.users(id) values (e), (t), (l), (x);
  insert into public.families(id, name, created_by) values (fa, 'A', e), (fb, 'B', x);
  insert into public.members(id, family_id, user_id, display_name, role) values (me, fa, e, 'Elisa', 'responsable'), (mt, fa, t, 'Thomas', 'membre'), (ml, fa, l, 'Léa', 'membre'), (mx, fb, x, 'X', 'responsable');
  -- Léa ajoute un ticket avant que le budget soit ouvert : elle ne l'ouvre pas
  perform set_config('request.jwt.claims', json_build_object('sub', l)::text, true); perform set_config('request.jwt.claim.sub', l::text, true);
  perform public.noter_depense(fa, d1, ' Boulangerie ', 1240, current_date, 'courses', null, false, false);
  r := public.lire_budget(fa, current_date - 60);
  assert (r->>'ouvert')::boolean = false and r->'budget' = 'null'::jsonb and jsonb_array_length(r->'depenses') = 1 and r->'depenses'->0->>'ou' = 'Boulangerie', 'Léa : son ticket, pas de budget';
  -- Elisa l'ouvre avec une dépense commune, et note un cadeau
  perform set_config('request.jwt.claims', json_build_object('sub', e)::text, true); perform set_config('request.jwt.claim.sub', e::text, true);
  perform public.noter_depense(fa, d3, 'Jouets', 3490, current_date, 'cadeaux', null, true, false);
  assert (public.lire_budget(fa, current_date - 60)->>'ouvert')::boolean = false, 'un cadeau n''ouvre pas le budget';
  perform public.noter_depense(fa, d2, 'Le Grand Panier', 8420, current_date, 'courses', '[{"n":"Lait","p":654,"carte":"4417","k":"courses"},{"n":"Couches","p":1890,"k":"enfants"},{"n":"Pile","p":200,"k":"inconnu","q":"2"},{"n":"Riz","p":300,"q":1},{"n":"Sel","p":90,"q":"cent"},{"n":"","p":3},{"n":"Pain","p":"abc"}]', false, false);
  r := public.lire_budget(fa, current_date - 60);
  assert r->'budget'->'acces'->>'visibilite' = 'prive' and (r->'budget'->>'regle')::boolean and jsonb_array_length(r->'depenses') = 3, 'Elisa voit tout, seule';
  assert (select z->'articles' from jsonb_array_elements(r->'depenses') z where z->>'id' = d2::text) = '[{"n":"Lait","p":654},{"n":"Couches","p":1890,"k":"enfants"},{"n":"Pile","p":200,"q":2},{"n":"Riz","p":300},{"n":"Sel","p":90}]'::jsonb, 'le nom, le prix, la quantité, et la catégorie quand ce n''est pas celle du ticket';
  -- Thomas n'est pas choisi
  perform set_config('request.jwt.claims', json_build_object('sub', t)::text, true); perform set_config('request.jwt.claim.sub', t::text, true);
  r := public.lire_budget(fa, current_date - 60);
  assert (r->>'ouvert')::boolean and r->'budget' = 'null'::jsonb and r->'depenses' = '[]'::jsonb, 'Thomas ne voit rien';
  begin perform public.regler_acces_budget(fa, 'famille', null); raise exception 'raté'; exception when others then assert sqlerrm = 'Non autorisé', sqlerrm; end;
  begin perform public.regler_repere(fa, 60000); raise exception 'raté'; exception when others then assert sqlerrm = 'Non autorisé', sqlerrm; end;
  begin perform public.retirer_depense(d2, false); raise exception 'raté'; exception when others then assert sqlerrm = 'Non autorisé', sqlerrm; end;
  begin perform public.noter_depense(fa, d2, 'x', 1, current_date, 'courses', null, false, false); raise exception 'raté'; exception when others then assert sqlerrm = 'Non autorisé', sqlerrm; end;
  begin perform public.noter_depense(fa, d3, 'x', 1, current_date, 'courses', null, false, false); raise exception 'raté'; exception when others then assert sqlerrm = 'Non autorisé', sqlerrm; end;
  -- Elisa le choisit (et quelqu'un d'une autre maison est ignoré)
  perform set_config('request.jwt.claims', json_build_object('sub', e)::text, true); perform set_config('request.jwt.claim.sub', e::text, true);
  perform public.regler_acces_budget(fa, 'selection', array[mx]); assert (select visibilite from public.budgets where family_id = fa) = 'prive', 'une sélection vide reste privée';
  perform public.regler_acces_budget(fa, 'selection', array[mt, mx]); perform public.regler_repere(fa, 60000);
  perform set_config('request.jwt.claims', json_build_object('sub', t)::text, true); perform set_config('request.jwt.claim.sub', t::text, true);
  r := public.lire_budget(fa, current_date - 60);
  assert r->'budget'->>'repere' = '60000' and not (r->'budget'->>'regle')::boolean and jsonb_array_length(r->'depenses') = 2 and r::text not like '%Jouets%', 'Thomas voit le commun, pas le cadeau';
  perform public.noter_depense(fa, d1, 'Boulangerie des Lilas', 1250, current_date, 'courses', null, false, false);
  assert (select created_by from public.depenses where id = d1) = ml, 'corrigée, mais toujours à Léa';
  begin perform public.noter_depense(fa, d1, 'x', 1, current_date, 'courses', null, true, false); raise exception 'raté'; exception when others then assert sqlerrm = 'Non autorisé', sqlerrm; end;
  begin perform public.retirer_depense(d3, false); raise exception 'raté'; exception when others then assert sqlerrm = 'Non autorisé', sqlerrm; end;
  -- un remboursement est négatif ; zéro n'est rien
  perform public.noter_depense(fa, d8, 'Mutuelle', -2500, current_date, 'sante', null, false, false); assert (select total from public.depenses where id = d8) = -2500, 'remboursement';
  begin perform public.noter_depense(fa, gen_random_uuid(), 'x', 0, current_date, 'sante', null, false, false); raise exception 'raté'; exception when others then assert sqlerrm = 'TOTAL_INVALIDE', sqlerrm; end;
  perform public.retirer_depense(d8, false);
  -- une dépense privée ne prévient personne
  av := (select updated_at from public.budgets where family_id = fa);
  perform public.noter_depense(fa, d4, 'Surprise', 500, current_date, 'cadeaux', null, true, false); assert (select updated_at from public.budgets where family_id = fa) = av, 'le cadeau de Thomas ne se signale pas';
  perform public.noter_depense(fa, d5, 'Cinéma', 2400, current_date, 'sorties', null, false, false); assert (select updated_at from public.budgets where family_id = fa) > av, 'le commun se signale';
  -- Léa ne voit toujours que les siens
  perform set_config('request.jwt.claims', json_build_object('sub', l)::text, true); perform set_config('request.jwt.claim.sub', l::text, true);
  r := public.lire_budget(fa, current_date - 60); assert r->'budget' = 'null'::jsonb and jsonb_array_length(r->'depenses') = 1, 'Léa : les siens';
  -- et en lisant les tables directement, comme l'appli pourrait le faire
  set local role authenticated; select count(*) into n from public.budgets; assert n = 0, 'Léa ne lit pas le réglage du budget';
  begin select count(*) into n from public.depenses; raise exception 'raté'; exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claims', json_build_object('sub', t)::text, true); perform set_config('request.jwt.claim.sub', t::text, true); select count(*) into n from public.budgets; assert n = 1, 'Thomas, si';
  begin update public.budgets set repere = 1000; raise exception 'raté'; exception when insufficient_privilege then null; end; reset role;
  -- une autre maison ne lit rien
  perform set_config('request.jwt.claims', json_build_object('sub', x)::text, true); perform set_config('request.jwt.claim.sub', x::text, true);
  begin perform public.lire_budget(fa, current_date - 60); raise exception 'raté'; exception when others then assert sqlerrm = 'PAS_MEMBRE', sqlerrm; end;
  begin perform public.noter_depense(fb, d2, 'x', 1, current_date, 'courses', null, false, false); raise exception 'raté'; exception when others then assert sqlerrm = 'Non autorisé', sqlerrm; end;
  -- « chaque mois » : posé il y a deux mois, il se remet ; corrigé, retiré, arrêté
  perform set_config('request.jwt.claims', json_build_object('sub', t)::text, true); perform set_config('request.jwt.claim.sub', t::text, true);
  d6 := gen_random_uuid(); m0 := (date_trunc('month', now() at time zone 'Europe/Paris') - interval '2 months')::date;
  perform public.noter_depense(fa, d6, 'Loyer', 78000, m0 + 30, 'logement', null, false, true);
  r := public.lire_budget(fa, m0); r := public.lire_budget(fa, m0);
  select count(*), max(d.jour) into n, j from public.depenses d where d.family_id = fa and d.ou = 'Loyer'; assert n = 3 and date_trunc('month', j) = m0 + interval '2 months', 'loyer : trois mois, une seule fois chacun';
  assert (select count(*) from jsonb_array_elements(r->'depenses') z where z->>'ou' = 'Loyer' and (z->>'mensuel')::boolean and z->>'par' = mt::text) = 3, 'dit « chaque mois », à Thomas';
  -- corriger un mois passé ne change pas les suivants ; corriger le dernier, si
  perform public.noter_depense(fa, d6, 'Loyer', 70000, m0 + 30, 'logement', null, false, true); assert (select total from public.depenses_mensuelles where family_id = fa) = 78000, 'un mois passé';
  select id into d7 from public.depenses where family_id = fa and ou = 'Loyer' order by jour desc limit 1;
  perform public.noter_depense(fa, d7, 'Loyer', 80000, m0 + 65, 'logement', null, false, true); assert (select total from public.depenses_mensuelles where family_id = fa) = 80000, 'le dernier';
  perform private.reporter_mensuelles(fa, (m0 + interval '3 months')::date); assert (select total from public.depenses where family_id = fa and ou = 'Loyer' order by jour desc limit 1) = 80000, 'le mois prochain : le nouveau montant';
  -- retiré ce mois-ci : il ne revient pas dans ce mois ; retiré avec la suite : plus rien
  select id into d7 from public.depenses where family_id = fa and ou = 'Loyer' order by jour desc limit 1;
  perform public.retirer_depense(d7, false); perform private.reporter_mensuelles(fa, (m0 + interval '3 months')::date); select count(*) into n from public.depenses where family_id = fa and ou = 'Loyer'; assert n = 3, 'retiré un mois';
  perform public.retirer_depense(d6, true); perform private.reporter_mensuelles(fa, (m0 + interval '9 months')::date); select count(*) into n from public.depenses where family_id = fa and ou = 'Loyer'; assert n = 2, 'arrêté';
  assert not exists (select 1 from public.depenses where family_id = fa and mensuelle is not null), 'plus « chaque mois »';
  -- et arrêté en décochant ; un secret chaque mois ne se voit pas
  perform public.noter_depense(fa, d6, 'Judo', 2500, m0 + 40, 'enfants', null, true, true);
  perform set_config('request.jwt.claims', json_build_object('sub', e)::text, true); perform set_config('request.jwt.claim.sub', e::text, true);
  assert public.lire_budget(fa, m0)::text not like '%Judo%', 'le judo secret de Thomas';
  assert (select z->>'modif' from jsonb_array_elements(public.lire_budget(fa, m0)->'depenses') z where z->>'id' = d1::text) = mt::text, 'corrigée par Thomas';
  assert public.lire_budget(fa, m0)->'voient' = to_jsonb(array[me, mt]) or public.lire_budget(fa, m0)->'voient' = to_jsonb(array[mt, me]), 'qui le voit';
  perform set_config('request.jwt.claims', json_build_object('sub', t)::text, true); perform set_config('request.jwt.claim.sub', t::text, true);
  perform public.noter_depense(fa, d6, 'Judo', 2500, m0 + 40, 'enfants', null, true, false); assert not exists (select 1 from public.depenses_mensuelles where family_id = fa), 'décoché';
  delete from public.depenses where family_id = fa and ou in ('Judo', 'Loyer');
  perform set_config('request.jwt.claims', json_build_object('sub', e)::text, true); perform set_config('request.jwt.claim.sub', e::text, true);
  -- Elisa part : son cadeau part avec elle, le commun reste à Thomas, qui le règle
  delete from public.members where id = me;
  assert not exists (select 1 from public.depenses where id = d3) and exists (select 1 from public.depenses where id = d2 and created_by is null), 'départ';
  perform set_config('request.jwt.claims', json_build_object('sub', t)::text, true); perform set_config('request.jwt.claim.sub', t::text, true);
  r := public.lire_budget(fa, current_date - 60); assert (r->'budget'->>'regle')::boolean, 'Thomas règle le budget';
  perform public.regler_acces_budget(fa, 'prive', null); assert (select created_by from public.budgets where family_id = fa) = mt, 'il est à lui';
  -- Thomas, seul à le voir, part : son budget aussi ; le ticket de Léa lui reste
  delete from public.members where id = mt; select count(*) into n from public.budgets where family_id = fa; assert n = 0, 'plus de budget';
  assert exists (select 1 from public.depenses where id = d1), 'le ticket de Léa reste à Léa';
  raise notice 'BUDGET OK';
end $$;
rollback;
