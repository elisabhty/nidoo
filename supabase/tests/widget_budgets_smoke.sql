-- Le widget « Budget » : qui voit quoi, et les bons chiffres. À lancer dans une transaction annulée, sur une base qui a la migration.
begin;
do $$
declare fa uuid := gen_random_uuid(); e uuid := gen_random_uuid(); t uuid := gen_random_uuid(); me uuid := gen_random_uuid(); mt uuid := gen_random_uuid(); r jsonb; b jsonb; ski uuid := gen_random_uuid(); noel uuid := gen_random_uuid(); poche uuid := gen_random_uuid(); fini uuid := gen_random_uuid();
  j date := (now() at time zone 'Europe/Paris')::date; m0 date; suite date;
begin
  m0 := date_trunc('month', j)::date; suite := (m0 + interval '1 month')::date;
  insert into auth.users(id) values (e), (t);
  insert into public.families(id, name, created_by) values (fa, 'A', e);
  insert into public.members(id, family_id, user_id, display_name, role) values (me, fa, e, 'Elisa', 'responsable'), (mt, fa, t, 'Thomas', 'membre');
  assert private.widget_budgets(fa, me) -> 'budgets' = '[]'::jsonb, 'rien encore';
  insert into public.budgets(family_id, repere, created_by) values (fa, 60000, me);
  insert into public.enveloppes(id, family_id, nom, image, montant, mensuel, visibilite, visible_par, created_by, range_le, created_at) values
    (ski, fa, 'Vacances au ski', 'montagne', 120000, false, 'selection', array[mt], me, null, now() - interval '3 days'),
    (noel, fa, 'Noël', 'sapin', null, false, 'prive', '{}', me, null, now() - interval '2 days'),
    (poche, fa, 'Argent de poche', 'tirelire', 4000, true, 'prive', '{}', mt, null, now() - interval '1 day'),
    (fini, fa, 'Été', 'plage', 100000, false, 'famille', '{}', me, now(), now() - interval '9 days');
  insert into public.depenses(id, family_id, ou, total, jour, poste, articles, prive, created_by, enveloppe) values
    -- 84,20 € au magasin, dont 18,90 € pour les enfants
    (gen_random_uuid(), fa, 'Le Grand Panier', 8420, m0, 'courses', '[{"n":"Lait","p":654},{"n":"Couches","p":1890,"k":"enfants"}]', false, me, null),
    (gen_random_uuid(), fa, 'Cadeau secret', 3490, j, 'cadeaux', '[]', true, me, null),
    (gen_random_uuid(), fa, 'Avant', 9900, m0 - 1, 'courses', '[]', false, me, null),
    (gen_random_uuid(), fa, 'Cantine', 2500, suite, 'enfants', '[]', false, me, null),
    (gen_random_uuid(), fa, 'Forfait', 50000, m0 - 70, 'sorties', '[]', false, mt, ski),
    (gen_random_uuid(), fa, 'Moufles', 2200, m0, 'enfants', '[]', false, me, ski),
    (gen_random_uuid(), fa, 'Surprise', 7000, m0, 'cadeaux', '[]', true, mt, ski),
    (gen_random_uuid(), fa, 'Sapin', 6400, m0, 'cadeaux', '[]', false, me, noel);
  insert into public.depenses_mensuelles(family_id, ou, total, jour, poste, prive, created_by, dernier) values (fa, 'Loyer', 70000, 5, 'logement', false, me, m0), (fa, 'Abonnement', 990, 5, 'autres', true, me, m0);

  -- Elisa : la maison, puis les siens, dans l'ordre ; ni le rangé, ni l'argent de poche de Thomas
  r := private.widget_budgets(fa, me);
  assert r ->> 'devise' = 'EUR' and (select string_agg(x ->> 'id', ' ' order by n) from jsonb_array_elements(r -> 'budgets') with ordinality l(x, n)) = 'maison ' || ski || ' ' || noel, r::text;
  b := r -> 'budgets' -> 0;
  assert b ->> 'm' = '60000' and b ->> 'd' = '8420' and (b ->> 'mois')::boolean, 'la maison : ce mois-ci, sans le cadeau secret : ' || b::text;
  assert b ->> 's' = '72500', 'le mois d''après : la cantine et le loyer, pas l''abonnement privé : ' || b::text;
  assert b -> 'p' = '[{"k":"courses","t":6530},{"k":"enfants","t":1890}]'::jsonb, 'le ticket réparti : ' || b::text;
  assert b -> 'l' ->> 'ou' = 'Le Grand Panier', 'la dernière dépense commune';
  b := r -> 'budgets' -> 1;
  assert b ->> 'n' = 'Vacances au ski' and b ->> 'i' = 'montagne' and b ->> 'd' = '52200' and b -> 's' = 'null'::jsonb, 'le ski : tout, même d''avant, sans la surprise : ' || b::text;
  assert r -> 'budgets' -> 2 -> 'm' = 'null'::jsonb, 'Noël, sans montant';
  assert r::text not like '%ecret%' and r::text not like '%urprise%' and r::text not like '%Abonnement%', 'rien de privé';

  -- Thomas : pas la maison, le ski qu'on lui montre, son argent de poche
  r := private.widget_budgets(fa, mt);
  assert (select string_agg(x ->> 'n', ', ' order by n) from jsonb_array_elements(r -> 'budgets') with ordinality l(x, n)) = 'Vacances au ski, Argent de poche', r::text;
  assert r -> 'budgets' -> 1 ->> 'd' = '0' and r -> 'budgets' -> 1 -> 'l' = 'null'::jsonb and r -> 'budgets' -> 1 -> 'p' = '[]'::jsonb, 'rien de noté';

  -- une remise, un remboursement, plusieurs catégories (les mêmes réponses que tests/widgetBudget.test.mjs)
  assert (select string_agg(z.k || ' ' || z.t, ', ') from private.parts_depense(1000, 'courses', '[{"n":"a","p":800,"k":"enfants"},{"n":"b","p":900,"k":"sante"}]') z) = 'enfants 800, sante 200', 'plus d''articles que le total';
  assert (select string_agg(z.k || ' ' || z.t, ', ') from private.parts_depense(-500, 'courses', '[{"n":"a","p":800,"k":"enfants"}]') z) = 'courses -500', 'un remboursement';

  -- la clé : personne sans elle
  begin perform public.widget_budgets('nimporte'); raise exception 'raté'; exception when others then assert sqlerrm = 'CLE_INCONNUE', sqlerrm; end;
  assert not has_function_privilege('anon', 'private.widget_budgets(uuid, uuid)', 'execute') and has_function_privilege('anon', 'public.widget_budgets(text)', 'execute'), 'les droits';
  raise notice 'WIDGET_BUDGETS_OK';
end;
$$;
rollback;
