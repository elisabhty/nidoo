-- Test transactionnel (20261227170000_widgets_budget.sql), aucune famille de test ne subsiste.
-- Les widgets du budget : les montants à ceux qui voient déjà le budget ; mes habitudes à moi ; noter seulement ce qu'on a déjà noté, une
-- seule fois ; annuler la sienne, dans l'heure.
begin;
do $test$
declare
  ua uuid := gen_random_uuid(); ub uuid := gen_random_uuid(); uz uuid := gen_random_uuid(); f uuid; f2 uuid; ma uuid; mb uuid; mz uuid;
  ka text; kb text; kz text; w jsonb; refus text; auj date := current_date; n1 uuid := gen_random_uuid(); avant bigint; pain text;
begin
  insert into auth.users(id, email) select x, 'budget-test-' || x || '@example.invalid' from unnest(array[ua, ub, uz]) x;
  insert into public.families(name, invite_code, created_by) values ('Budget test', left(floor(random() * 1e12)::text || '000000', 6), ua) returning id into f;
  insert into public.families(name, invite_code, created_by) values ('Voisins', left(floor(random() * 1e12)::text || '000000', 6), uz) returning id into f2;
  insert into public.members(family_id, user_id, display_name, role) values (f, ua, 'Maman', 'responsable') returning id into ma;
  insert into public.members(family_id, user_id, display_name, role) values (f, ub, 'Léo', 'membre') returning id into mb;
  insert into public.members(family_id, user_id, display_name, role) values (f2, uz, 'Voisin', 'responsable') returning id into mz;
  insert into public.budgets(family_id, created_by, repere) values (f, ma, 180000);
  insert into public.depenses(id, family_id, ou, total, jour, poste, prive, created_by) values
    (gen_random_uuid(), f, 'Boulangerie', 340, auj, 'courses', false, ma), (gen_random_uuid(), f, 'boulangerie ', 340, auj - 40, 'courses', false, ma),
    (gen_random_uuid(), f, 'Grande surface', 8732, auj, 'courses', false, ma), (gen_random_uuid(), f, 'Bijou secret', 9000, auj, 'cadeaux', true, ma), (gen_random_uuid(), f, 'Bijou secret', 9000, auj - 1, 'cadeaux', true, ma),
    (gen_random_uuid(), f, 'Kebab', 850, auj, 'sorties', false, mb), (gen_random_uuid(), f, 'Kebab', 850, auj - 35, 'sorties', false, mb);

  perform set_config('request.jwt.claims', json_build_object('sub', ua, 'role', 'authenticated')::text, true); perform set_config('request.jwt.claim.sub', ua::text, true);
  ka := public.widget_cle(f);
  perform set_config('request.jwt.claims', json_build_object('sub', ub, 'role', 'authenticated')::text, true); perform set_config('request.jwt.claim.sub', ub::text, true);
  kb := public.widget_cle(f);
  perform set_config('request.jwt.claims', json_build_object('sub', uz, 'role', 'authenticated')::text, true); perform set_config('request.jwt.claim.sub', uz::text, true);
  kz := public.widget_cle(f2);
  perform set_config('request.jwt.claims', '', true); perform set_config('request.jwt.claim.sub', '', true);
  perform set_config('role', 'anon', true);

  -- Maman : les sommes de la maison, sans ses dépenses privées, et sa boulangerie
  w := public.widget_budget(ka, auj);
  if (w #>> '{budget,total}')::int <> 340 + 8732 + 850 or w #>> '{budget,repere}' <> '180000' then raise exception 'Le total : %', w; end if;
  if jsonb_array_length(w -> 'habitudes') <> 1 or w #>> '{habitudes,0,t}' <> '340' then raise exception 'Mes habitudes : %', w; end if;
  if w::text ~* 'bijou|grande surface|kebab|Léo|Maman' then raise exception 'Le widget en dit trop : %', w; end if;
  -- Léo ne voit pas le budget : aucun montant de la maison, seulement son kebab
  w := public.widget_budget(kb, auj);
  if w -> 'budget' <> 'null'::jsonb or w #>> '{ouvert}' <> 'true' or w #>> '{habitudes,0,ou}' <> 'Kebab' or jsonb_array_length(w -> 'habitudes') <> 1 then raise exception 'Léo en voit trop : %', w; end if;
  -- une autre maison : rien
  w := public.widget_budget(kz, auj);
  if w -> 'budget' <> 'null'::jsonb or w #>> '{ouvert}' <> 'false' or w -> 'habitudes' <> '[]'::jsonb then raise exception 'Les voisins : %', w; end if;

  -- noter la boulangerie d'un toucher ; rejouée, elle ne compte qu'une fois
  w := public.widget_budget(ka, auj); avant := (w #>> '{budget,total}')::bigint; pain := w #>> '{habitudes,0,ou}';
  if (public.widget_depense(ka, n1, pain, 340, 'courses', auj) #>> '{budget,total}')::bigint <> avant + 340 then raise exception 'Notée : le total ne suit pas'; end if;
  if (public.widget_depense(ka, n1, pain, 340, 'courses', auj) #>> '{budget,total}')::bigint <> avant + 340 then raise exception 'Rejouée : elle compte deux fois'; end if;
  -- ce qu'on n'a jamais noté, l'habitude d'un autre, une fausse clé : refusés
  refus := ''; begin perform public.widget_depense(ka, gen_random_uuid(), 'Casino', 500000, 'sorties', auj); exception when others then refus := sqlerrm; end;
  if refus <> 'DEPENSE_REFUSEE' then raise exception 'Une dépense inventée : %', refus; end if;
  refus := ''; begin perform public.widget_depense(ka, gen_random_uuid(), 'Kebab', 850, 'sorties', auj); exception when others then refus := sqlerrm; end;
  if refus <> 'DEPENSE_REFUSEE' then raise exception 'L''habitude d''un autre : %', refus; end if;
  refus := ''; begin perform public.widget_budget('nw_' || repeat('0', 64), auj); exception when others then refus := sqlerrm; end;
  if refus <> 'CLE_INCONNUE' then raise exception 'Une fausse clé : %', refus; end if;
  -- Léo n'annule pas la dépense de Maman ; elle, oui ; une heure après, c'est dans l'appli
  perform public.widget_depense_retirer(kb, n1, auj);
  if (public.widget_budget(ka, auj) #>> '{budget,total}')::bigint <> avant + 340 then raise exception 'Léo a retiré la dépense de Maman'; end if;
  if (public.widget_depense_retirer(ka, n1, auj) #>> '{budget,total}')::bigint <> avant then raise exception 'Annulée : le total ne revient pas'; end if;
  perform public.widget_depense(ka, n1, pain, 340, 'courses', auj);
  perform set_config('role', 'postgres', true);
  update public.depenses set created_at = now() - interval '2 hours' where id = n1;
  perform set_config('role', 'anon', true);
  if (public.widget_depense_retirer(ka, n1, auj) #>> '{budget,total}')::bigint <> avant + 340 then raise exception 'Retirée deux heures après'; end if;
  -- les fonctions privées ne s'appellent pas
  refus := ''; begin perform private.widget_budget(f, ma, auj); exception when insufficient_privilege then refus := 'non'; end;
  if refus <> 'non' then raise exception 'La fonction privée répond'; end if;
  -- partie de la maison : sa clé ne lit plus rien
  perform set_config('role', 'postgres', true);
  delete from public.members where id = mb;
  perform set_config('role', 'anon', true);
  refus := ''; begin perform public.widget_budget(kb, auj); exception when others then refus := sqlerrm; end;
  if refus <> 'CLE_INCONNUE' then raise exception 'Léo n''est plus là, et lit encore : %', refus; end if;
end;
$test$;
rollback;
