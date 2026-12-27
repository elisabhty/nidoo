-- Plusieurs budgets : qui voit quoi, et rien d'un budget dans l'autre. À lancer dans une transaction annulée, sur une base qui a la migration.
begin;
create function pg_temp.moi(u uuid) returns void language sql as $$ select set_config('request.jwt.claims', json_build_object('sub', u)::text, true), set_config('request.jwt.claim.sub', u::text, true); $$;
do $$
declare fa uuid := gen_random_uuid(); fb uuid := gen_random_uuid(); e uuid := gen_random_uuid(); t uuid := gen_random_uuid(); l uuid := gen_random_uuid(); x uuid := gen_random_uuid();
  me uuid := gen_random_uuid(); mt uuid := gen_random_uuid(); ml uuid := gen_random_uuid(); mx uuid := gen_random_uuid();
  vac uuid := gen_random_uuid(); noel uuid := gen_random_uuid(); poche uuid := gen_random_uuid(); d1 uuid := gen_random_uuid(); d2 uuid := gen_random_uuid(); d3 uuid := gen_random_uuid(); d4 uuid := gen_random_uuid(); d5 uuid := gen_random_uuid(); d6 uuid := gen_random_uuid(); r jsonb; n int; m0 date;
begin
  insert into auth.users(id) values (e), (t), (l), (x);
  insert into public.families(id, name, created_by) values (fa, 'A', e), (fb, 'B', x);
  insert into public.members(id, family_id, user_id, display_name, role) values (me, fa, e, 'Elisa', 'responsable'), (mt, fa, t, 'Thomas', 'membre'), (ml, fa, l, 'Léa', 'membre'), (mx, fb, x, 'X', 'responsable');
  perform pg_temp.moi(e);
  -- la maison, et deux budgets à part ; Thomas voit « Vacances », personne d'autre ne voit « Noël »
  perform public.noter_depense(fa, d1, 'Le Grand Panier', 8420, current_date, 'courses', null, false, false);
  perform public.garder_enveloppe(fa, vac, '  Vacances à la mer ', 'plage', 150000, false, 'selection', array[mt, mx]);
  perform public.garder_enveloppe(fa, noel, 'Noël', 'sapin', null, false, null, null);
  -- un budget à part n'ouvre pas la maison, et ne compte pas dedans ; une vieille dépense « en tout » est là quand même
  perform public.noter_depense(fa, d2, 'Hôtel', 48000, current_date - 200, 'logement', null, false, false, vac);
  perform public.noter_depense(fa, d3, 'Surprise', 3000, current_date, 'cadeaux', null, true, false, vac);
  r := public.lire_budget(fa, current_date - 60);
  assert jsonb_array_length(r->'depenses') = 1 and r->'depenses'->0->>'id' = d1::text and not (r ? 'autres'), 'l''appli d''avant : la maison seulement';
  r := public.lire_budgets(fa, current_date - 60);
  assert jsonb_array_length(r->'depenses') = 3 and jsonb_array_length(r->'autres') = 2, 'Elisa voit tout';
  assert r->'autres'->0->>'nom' = 'Vacances à la mer' and r->'autres'->0->'acces'->'visible_par' = to_jsonb(array[mt]) and (r->'autres'->0->>'total')::int = 48000 and jsonb_array_length(r->'autres'->0->'voient') = 2, 'le nom propre, une personne d''une autre maison ignorée, le privé hors du total';
  assert r->'autres'->1->'acces'->>'visibilite' = 'prive', 'sans choix : pour soi';
  -- Thomas : « Vacances » seulement, sans la surprise
  perform pg_temp.moi(t);
  r := public.lire_budgets(fa, current_date - 60);
  assert jsonb_array_length(r->'autres') = 1 and jsonb_array_length(r->'depenses') = 1 and r->'depenses'->0->>'enveloppe' = vac::text and not (r->'autres'->0->>'regle')::boolean, 'Thomas : les vacances';
  assert (select count(*) from public.enveloppes z where private.mon_enveloppe(z.id)) = 1, 'le signal ne part qu''à ceux qui voient';
  perform public.noter_depense(fa, d4, 'Restaurant', 6200, current_date, 'sorties', null, false, false, vac);
  perform public.garder_enveloppe(fa, vac, 'Vacances', 'plage', 180000, false, null, null);
  assert (select z.nom || z.montant || z.visibilite from public.enveloppes z where z.id = vac) = 'Vacances180000selection', 'le montant se change, qui le voit reste';
  begin perform public.garder_enveloppe(fa, vac, 'Vacances', 'plage', null, false, 'famille', null); raise exception 'raté'; exception when others then assert sqlerrm = 'Non autorisé', sqlerrm; end;
  begin perform public.supprimer_enveloppe(vac); raise exception 'raté'; exception when others then assert sqlerrm = 'Non autorisé', sqlerrm; end;
  begin perform public.garder_enveloppe(fa, noel, 'x', 'x', null, false, null, null); raise exception 'raté'; exception when others then assert sqlerrm = 'Non autorisé', sqlerrm; end;
  begin perform public.noter_depense(fa, d5, 'x', 1, current_date, 'autres', null, false, false, noel); raise exception 'raté'; exception when others then assert sqlerrm = 'Non autorisé', sqlerrm; end;
  -- il corrige l'hôtel d'Elisa, mais ne l'enlève pas du budget ; le sien, si
  perform public.noter_depense(fa, d2, 'Hôtel de la plage', 48000, current_date - 200, 'logement', null, false, false, vac);
  begin perform public.noter_depense(fa, d2, 'Hôtel', 48000, current_date - 200, 'logement', null, false, false, null); raise exception 'raté'; exception when others then assert sqlerrm = 'Non autorisé', sqlerrm; end;
  begin perform public.retirer_depense(d2, false); raise exception 'raté'; exception when others then assert sqlerrm = 'Non autorisé', sqlerrm; end;
  -- Léa : rien, mais elle a le sien
  perform pg_temp.moi(l);
  r := public.lire_budgets(fa, current_date - 60); assert r->'autres' = '[]'::jsonb and r->'depenses' = '[]'::jsonb, 'Léa ne voit rien';
  perform public.garder_enveloppe(fa, poche, 'Argent de poche', 'tirelire', 2000, true, null, null);
  begin perform public.garder_enveloppe(fb, gen_random_uuid(), 'x', 'x', null, false, null, null); raise exception 'raté'; exception when others then assert sqlerrm = 'PAS_MEMBRE', sqlerrm; end;
  begin perform public.garder_enveloppe(fa, gen_random_uuid(), '   ', 'x', null, false, null, null); raise exception 'raté'; exception when others then assert sqlerrm = 'NOM_INVALIDE', sqlerrm; end;
  -- au mois : ce qui revient se remet dans le même budget
  m0 := (date_trunc('month', now() at time zone 'Europe/Paris') - interval '2 months')::date;
  perform public.noter_depense(fa, d5, 'Musique', 999, m0 + 4, 'autres', null, false, true, poche);
  r := public.lire_budgets(fa, m0); assert (select count(*) from jsonb_array_elements(r->'depenses') z where z->>'enveloppe' = poche::text) = 3, 'chaque mois, dans son budget';
  assert jsonb_array_length(public.lire_budget(fa, m0)->'depenses') = 0, 'et pas dans la maison';
  perform public.ranger_enveloppe(poche, true); assert not exists (select 1 from public.depenses_mensuelles z where z.enveloppe = poche) and (select z.range_le from public.enveloppes z where z.id = poche) is not null, 'rangé : plus rien ne revient';
  perform public.ranger_enveloppe(poche, false); assert (select z.range_le from public.enveloppes z where z.id = poche) is null, 'ressorti';
  -- Elisa règle « Vacances » : elle remet le restaurant de Thomas dans la maison, puis l'y ramène
  perform pg_temp.moi(e);
  perform public.noter_depense(fa, d4, 'Restaurant', 6200, current_date, 'sorties', null, false, false, null); assert jsonb_array_length(public.lire_budget(fa, current_date - 60)->'depenses') = 2, 'dans la maison';
  perform public.noter_depense(fa, d4, 'Restaurant', 6200, current_date, 'sorties', null, false, false, vac);
  -- une autre monnaie : le montant de chaque budget suit
  perform public.regler_devise(fa, 'EUR'); perform public.regler_devise(fa, 'GBP', false, 'EUR', 0.5); assert (select z.montant from public.enveloppes z where z.id = vac) = 90000 and (select z.total from public.depenses z where z.id = d2) = 24000, 'converti';
  -- Thomas garde une surprise dans « Vacances » ; Elisa le supprime : la surprise reste à Thomas, à lui seul
  perform pg_temp.moi(t); perform public.noter_depense(fa, d6, 'Bague', 90000, current_date, 'cadeaux', null, true, false, vac);
  perform pg_temp.moi(e); assert public.lire_budgets(fa, current_date - 400)::text not like '%Bague%', 'elle ne la voit pas';
  perform public.supprimer_enveloppe(vac);
  assert not exists (select 1 from public.depenses z where z.id in (d2, d3, d4)) and exists (select 1 from public.depenses z where z.id = d6 and z.enveloppe is null and z.prive), 'supprimé, avec ses dépenses ; pas la surprise';
  assert public.lire_budgets(fa, current_date - 400)::text not like '%Bague%', 'toujours pas';
  -- Elisa part : « Noël », à elle seule, part avec elle
  delete from public.members where id = me; assert not exists (select 1 from public.enveloppes z where z.id = noel), 'Noël part avec Elisa';
  -- un budget partagé reste à ceux qui le voient ; restreint ensuite, ce qu'ils y ont noté leur revient
  perform pg_temp.moi(t); vac := gen_random_uuid(); perform public.garder_enveloppe(fa, vac, 'Travaux', 'travaux', null, false, 'famille', null);
  perform pg_temp.moi(l); d1 := gen_random_uuid(); perform public.noter_depense(fa, d1, 'Peinture', 4000, current_date, 'logement', null, false, false, vac);
  perform pg_temp.moi(t); perform public.garder_enveloppe(fa, vac, 'Travaux', 'travaux', null, false, 'prive', null);
  delete from public.members where id = mt;
  select count(*) into n from public.enveloppes z where z.id = vac; assert n = 0 and exists (select 1 from public.depenses z where z.id = d1 and z.enveloppe is null and z.prive), 'la peinture de Léa lui reste';
  raise notice 'ENVELOPPES OK';
end $$;
rollback;
