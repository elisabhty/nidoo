-- Le budget de la maison : qui voit quoi. À lancer dans une transaction annulée, sur une base qui a la migration.
begin;
do $$
declare fa uuid := gen_random_uuid(); fb uuid := gen_random_uuid(); e uuid := gen_random_uuid(); t uuid := gen_random_uuid(); l uuid := gen_random_uuid(); x uuid := gen_random_uuid();
  me uuid := gen_random_uuid(); mt uuid := gen_random_uuid(); ml uuid := gen_random_uuid(); mx uuid := gen_random_uuid(); d1 uuid := gen_random_uuid(); d2 uuid := gen_random_uuid(); d3 uuid := gen_random_uuid(); d4 uuid := gen_random_uuid(); d5 uuid := gen_random_uuid(); r jsonb; n int; av timestamptz;
begin
  insert into auth.users(id) values (e), (t), (l), (x);
  insert into public.families(id, name, created_by) values (fa, 'A', e), (fb, 'B', x);
  insert into public.members(id, family_id, user_id, display_name, role) values (me, fa, e, 'Elisa', 'responsable'), (mt, fa, t, 'Thomas', 'membre'), (ml, fa, l, 'Léa', 'membre'), (mx, fb, x, 'X', 'responsable');
  -- Léa ajoute un ticket avant que le budget soit ouvert : elle ne l'ouvre pas
  perform set_config('request.jwt.claims', json_build_object('sub', l)::text, true); perform set_config('request.jwt.claim.sub', l::text, true);
  perform public.noter_depense(fa, d1, ' Boulangerie ', 1240, current_date, 'courses', null, false);
  r := public.lire_budget(fa, current_date - 60);
  assert (r->>'ouvert')::boolean = false and r->'budget' = 'null'::jsonb and jsonb_array_length(r->'depenses') = 1 and r->'depenses'->0->>'ou' = 'Boulangerie', 'Léa : son ticket, pas de budget';
  -- Elisa l'ouvre avec une dépense commune, et note un cadeau
  perform set_config('request.jwt.claims', json_build_object('sub', e)::text, true); perform set_config('request.jwt.claim.sub', e::text, true);
  perform public.noter_depense(fa, d3, 'Jouets', 3490, current_date, 'cadeaux', null, true);
  assert (public.lire_budget(fa, current_date - 60)->>'ouvert')::boolean = false, 'un cadeau n''ouvre pas le budget';
  perform public.noter_depense(fa, d2, 'Le Grand Panier', 8420, current_date, 'courses', '[{"n":"Lait","p":654,"carte":"4417"},{"n":"","p":3},{"n":"Pain","p":"abc"}]', false);
  r := public.lire_budget(fa, current_date - 60);
  assert r->'budget'->'acces'->>'visibilite' = 'prive' and (r->'budget'->>'regle')::boolean and jsonb_array_length(r->'depenses') = 3, 'Elisa voit tout, seule';
  assert (select z->'articles' from jsonb_array_elements(r->'depenses') z where z->>'id' = d2::text) = '[{"n":"Lait","p":654}]'::jsonb, 'rien d''autre que le nom et le prix';
  -- Thomas n'est pas choisi
  perform set_config('request.jwt.claims', json_build_object('sub', t)::text, true); perform set_config('request.jwt.claim.sub', t::text, true);
  r := public.lire_budget(fa, current_date - 60);
  assert (r->>'ouvert')::boolean and r->'budget' = 'null'::jsonb and r->'depenses' = '[]'::jsonb, 'Thomas ne voit rien';
  begin perform public.regler_acces_budget(fa, 'famille', null); raise exception 'raté'; exception when others then assert sqlerrm = 'Non autorisé', sqlerrm; end;
  begin perform public.regler_repere(fa, 60000); raise exception 'raté'; exception when others then assert sqlerrm = 'Non autorisé', sqlerrm; end;
  begin perform public.retirer_depense(d2); raise exception 'raté'; exception when others then assert sqlerrm = 'Non autorisé', sqlerrm; end;
  begin perform public.noter_depense(fa, d2, 'x', 1, current_date, 'courses', null, false); raise exception 'raté'; exception when others then assert sqlerrm = 'Non autorisé', sqlerrm; end;
  begin perform public.noter_depense(fa, d3, 'x', 1, current_date, 'courses', null, false); raise exception 'raté'; exception when others then assert sqlerrm = 'Non autorisé', sqlerrm; end;
  -- Elisa le choisit (et quelqu'un d'une autre maison est ignoré)
  perform set_config('request.jwt.claims', json_build_object('sub', e)::text, true); perform set_config('request.jwt.claim.sub', e::text, true);
  perform public.regler_acces_budget(fa, 'selection', array[mx]); assert (select visibilite from public.budgets where family_id = fa) = 'prive', 'une sélection vide reste privée';
  perform public.regler_acces_budget(fa, 'selection', array[mt, mx]); perform public.regler_repere(fa, 60000);
  perform set_config('request.jwt.claims', json_build_object('sub', t)::text, true); perform set_config('request.jwt.claim.sub', t::text, true);
  r := public.lire_budget(fa, current_date - 60);
  assert r->'budget'->>'repere' = '60000' and not (r->'budget'->>'regle')::boolean and jsonb_array_length(r->'depenses') = 2 and r::text not like '%Jouets%', 'Thomas voit le commun, pas le cadeau';
  perform public.noter_depense(fa, d1, 'Boulangerie des Lilas', 1250, current_date, 'courses', null, false);
  assert (select created_by from public.depenses where id = d1) = ml, 'corrigée, mais toujours à Léa';
  begin perform public.noter_depense(fa, d1, 'x', 1, current_date, 'courses', null, true); raise exception 'raté'; exception when others then assert sqlerrm = 'Non autorisé', sqlerrm; end;
  begin perform public.retirer_depense(d3); raise exception 'raté'; exception when others then assert sqlerrm = 'Non autorisé', sqlerrm; end;
  -- une dépense privée ne prévient personne
  av := (select updated_at from public.budgets where family_id = fa);
  perform public.noter_depense(fa, d4, 'Surprise', 500, current_date, 'cadeaux', null, true); assert (select updated_at from public.budgets where family_id = fa) = av, 'le cadeau de Thomas ne se signale pas';
  perform public.noter_depense(fa, d5, 'Cinéma', 2400, current_date, 'sorties', null, false); assert (select updated_at from public.budgets where family_id = fa) > av, 'le commun se signale';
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
  begin perform public.noter_depense(fb, d2, 'x', 1, current_date, 'courses', null, false); raise exception 'raté'; exception when others then assert sqlerrm = 'Non autorisé', sqlerrm; end;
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
