-- Test transactionnel (20261224235500_deux_document.sql), aucune famille de test ne subsiste.
-- L'historique d'un planning partagé : les motifs gardés mot pour mot, rien qui se réécrive, un document et sa référence, une
-- copie pour chaque parent quand le planning est supprimé, et rien pour les autres.
begin;
-- (deux aides pour le test, dans leur schéma : elles partent avec le reste)
create schema essai_document;
grant usage on schema essai_document to public;
create function essai_document.je(u uuid) returns void language plpgsql as $$
begin
  perform set_config('role', 'postgres', true);
  perform set_config('request.jwt.claims', case when u is null then '' else json_build_object('sub', u, 'role', 'authenticated')::text end, true);
  perform set_config('request.jwt.claim.sub', coalesce(u::text, ''), true);
  perform set_config('role', case when u is null then 'anon' else 'authenticated' end, true);
end $$;
create function essai_document.refus(q text) returns text language plpgsql as $$
begin execute q; return null; exception when others then return sqlerrm; end $$;
do $test$
declare
  ua uuid := gen_random_uuid(); ub uuid := gen_random_uuid(); uc uuid := gen_random_uuid(); uz uuid := gen_random_uuid();
  f uuid; f2 uuid; f3 uuid; ma uuid; mb uuid; noe uuid; lea uuid; e uuid; e2 uuid; j text; cle text := repeat('k', 30); autre text := repeat('z', 30);
  w jsonb; d jsonb; ref text; q uuid; r text; n int;
  ry jsonb := '{"modele":"semaine","cycle":"aaaabbbbbbbaaa","ref":"2027-01-04","heure":"16:30","lieu":"ecole","vacances":"moitie","premiere":"b","annee":2026}';
begin
  insert into auth.users(id, email) select x, 'doc-test-' || x || '@example.invalid' from unnest(array[ua, ub, uc, uz]) x;
  insert into public.families(name, invite_code, created_by) values ('Doc test', left(floor(random() * 1e12)::text || '000000', 6), ua) returning id into f;
  insert into public.families(name, invite_code, created_by) values ('Chez Papa', left(floor(random() * 1e12)::text || '000000', 6), ub) returning id into f2;
  insert into public.families(name, invite_code, created_by) values ('Voisins', left(floor(random() * 1e12)::text || '000000', 6), uz) returning id into f3;
  insert into public.members(family_id, user_id, display_name) values (f, ua, 'Maman') returning id into ma;
  insert into public.members(family_id, user_id, display_name) values (f2, ub, 'Papa') returning id into mb;
  insert into public.members(family_id, user_id, display_name) values (f, uc, 'Papy'), (f3, uz, 'Voisin');
  insert into public.members(family_id, user_id, display_name, managed_by) values (f, null, 'Noé', ma) returning id into noe;
  insert into public.members(family_id, user_id, display_name, managed_by) values (f, null, 'Léa', ma) returning id into lea;

  -- Maman relie Noé, Papa ouvre le lien sans compte, elle confirme
  perform essai_document.je(ua);
  e := public.relier_enfant(noe, 'Maman', 'Papa');
  w := public.mes_deux_maisons(f);
  j := w #>> '{0,jeton}';
  if w #>> '{0,piece}' <> 'true' then raise exception 'La base ne dit pas qu''elle garde les motifs : %', w; end if;
  perform essai_document.je(null);
  if public.page_enfant(j, cle, 'moi') ->> 'etat' <> 'attend' then raise exception 'Papa n''attend pas'; end if;
  perform essai_document.je(ua);
  w := public.mes_deux_maisons(f);
  if public.page_enfant(j, autre) ->> 'deja' <> 'false' then raise exception 'La page croit qu''un accès a déjà été validé'; end if;
  perform public.deux_agir(e, 'confirmer', jsonb_build_object('appareil', w #>> '{0,appareils,0,id}', 'oui', true));
  -- un autre appareil sait seulement qu'un accès a été validé (« Retrouver mon accès »), et ne voit toujours rien
  w := public.page_enfant(j, autre);
  if w ->> 'etat' <> 'nouveau' or w ->> 'deja' <> 'true' or w #> '{enfants,0}' ? 'rythme' then raise exception 'Un appareil inconnu : %', w; end if;

  -- un planning avec un motif ; Papa le lit, l'accepte, et dit pourquoi
  perform public.deux_agir(e, 'proposer', jsonb_build_object('genre', 'rythme', 'contenu', ry || '{"motif":"  L’école est à côté  "}'));
  perform essai_document.je(null);
  w := public.page_enfant(j, cle, 'vu', jsonb_build_object('enfant', e));
  if w #>> '{enfants,0,demandes,0,motif}' <> 'L’école est à côté' or w #> '{enfants,0,demandes,0,contenu}' ? 'motif' then raise exception 'Le motif : %', w; end if;
  q := (w #>> '{enfants,0,demandes,0,id}')::uuid;
  w := public.page_enfant(j, cle, 'repondre', jsonb_build_object('enfant', e, 'demande', q, 'oui', true, 'motif', 'D’accord pour moi'));
  if w #>> '{enfants,0,rythme,heure}' <> '16:30' or w #>> '{enfants,0,demandes,0,motif_reponse}' <> 'D’accord pour moi' then raise exception 'La réponse : %', w; end if;

  -- Papa demande une date, Maman décline ; puis elle en demande une, et la retire avant qu'il l'ait vue
  w := public.page_enfant(j, cle, 'proposer', jsonb_build_object('enfant', e, 'genre', 'echange', 'contenu', jsonb_build_object('pour', 'b', 'prend', (current_date + 20)::text, 'rend', null, 'motif', 'Son cousin vient')));
  perform essai_document.je(ua);
  select (x ->> 'id')::uuid into q from jsonb_array_elements(public.mes_deux_maisons(f) #> '{0,demandes}') x where x ->> 'etat' = 'attend';
  perform public.deux_agir(e, 'repondre', jsonb_build_object('demande', q, 'oui', false, 'motif', 'On est déjà pris'));
  r := essai_document.refus(format('select public.deux_agir(%L, ''repondre'', %L)', e, jsonb_build_object('demande', q, 'oui', true)));
  if r <> 'DEJA' then raise exception 'Deux réponses (%)', r; end if;
  r := essai_document.refus(format('select public.deux_agir(%L, ''proposer'', %L)', e, jsonb_build_object('genre', 'echange', 'contenu', jsonb_build_object('pour', 'a', 'prend', (current_date + 9)::text, 'rend', null, 'motif', repeat('x', 281)))));
  if r <> 'CONTENU' then raise exception 'Un motif trop long (%)', r; end if;
  perform public.deux_agir(e, 'proposer', jsonb_build_object('genre', 'echange', 'contenu', jsonb_build_object('pour', 'a', 'prend', (current_date + 9)::text, 'rend', null, 'motif', 'retirée tout de suite')));
  select (x.v ->> 'id')::uuid into q from (select jsonb_array_elements(public.mes_deux_maisons(f) #> '{0,demandes}') v) x where x.v ->> 'etat' = 'attend';
  if q is not null then perform public.deux_agir(e, 'repondre', jsonb_build_object('demande', q, 'oui', false)); end if;

  -- rien ne se réécrit, même avec tous les droits
  perform set_config('role', 'postgres', true);
  foreach r in array array['etat = ''non''', 'motif = ''autre chose''', 'motif_reponse = ''autre chose''', 'contenu = ''{}''', 'created_at = now() - interval ''1 day''', 'vu_at = null'] loop
    if essai_document.refus(format('update public.deux_maisons_demandes set %s where enfant = %L and etat = ''oui''', r, e)) is distinct from 'VERROUILLE' then raise exception 'Une demande répondue se réécrit : %', r; end if;
  end loop;
  if essai_document.refus(format('update public.deux_maisons_acces set quoi = ''retire'' where lien = (select lien from public.deux_maisons where id = %L)', e)) is distinct from 'VERROUILLE' then raise exception 'Un accès se réécrit'; end if;

  -- le document de Maman : tout, avec sa référence, vérifiable par qui l'a
  perform essai_document.je(ua);
  d := public.deux_document(e);
  ref := d ->> 'ref';
  if ref !~ '^[0-9A-F]{16}$' or d ->> 'par' <> 'a' or d ->> 'prenom' <> 'Noé' or jsonb_array_length(d -> 'demandes') <> 2 or (d ->> 'total')::int <> 2 or d #>> '{actuel,motif}' <> 'L’école est à côté' then raise exception 'Le document : %', d; end if;
  if d::text ~ (j || '|' || cle || '|retirée|jeton|agenda|"cle"') then raise exception 'Le document en dit trop : %', d; end if;
  perform essai_document.je(null);
  if public.verifier_document(ref) is distinct from d or public.verifier_document(lower(substr(ref, 1, 4) || '-' || substr(ref, 5, 4) || ' ' || substr(ref, 9))) is distinct from d then raise exception 'La vérification ne rend pas le même document'; end if;
  if public.verifier_document('0000000000000000') is not null or public.verifier_document('') is not null or public.verifier_document(null) is not null then raise exception 'Une fausse référence répond'; end if;
  -- une période vide, des dates à l'envers
  perform essai_document.je(ua);
  d := public.deux_document(e, current_date - 30, current_date - 20);
  if jsonb_array_length(d -> 'demandes') <> 0 or (d ->> 'total')::int <> 2 then raise exception 'La période : %', d; end if;
  if essai_document.refus(format('select public.deux_document(%L, current_date, current_date - 1)', e)) <> 'CONTENU' then raise exception 'Des dates à l''envers'; end if;
  -- Papa, sans compte, a le même, de son côté
  perform essai_document.je(null);
  w := public.page_enfant(j, cle, 'document', jsonb_build_object('enfant', e));
  if w #>> '{document,par}' <> 'b' or jsonb_array_length(w #> '{document,demandes}') <> 2 then raise exception 'Le document de Papa : %', w; end if;
  -- les autres n'ont rien
  foreach q in array array[uc, uz] loop
    perform essai_document.je(q);
    if essai_document.refus(format('select public.deux_document(%L)', e)) <> 'PAS_AUTORISE' then raise exception 'Quelqu''un d''autre a le document'; end if;
    if public.mes_copies_deux() <> '[]' then raise exception 'Quelqu''un d''autre a une copie'; end if;
    if essai_document.refus('select 1 from public.deux_maisons_documents') !~ 'permission denied' or essai_document.refus('select 1 from public.deux_maisons_copies') !~ 'permission denied' then raise exception 'Les tables se lisent'; end if;
  end loop;
  perform essai_document.je(null);
  if essai_document.refus(format('select public.deux_document(%L)', e)) !~ 'permission denied' then raise exception 'Sans compte, on appelle le document'; end if;

  -- Maman supprime le planning : chacun garde sa copie, et peut l'effacer pour lui
  perform essai_document.je(ua);
  perform public.deux_agir(e, 'couper');
  if jsonb_array_length(public.mes_deux_maisons(f)) <> 0 then raise exception 'Le planning est encore là'; end if;
  w := public.mes_copies_deux();
  if jsonb_array_length(w) <> 1 or w #>> '{0,cote}' <> 'a' or w #>> '{0,autre}' <> 'Papa' or jsonb_array_length(w #> '{0,piece,demandes}') <> 2 then raise exception 'La copie de Maman : %', w; end if;
  if public.deux_document(e) ->> 'par' <> 'a' then raise exception 'Plus de document après la suppression'; end if;
  perform essai_document.je(null);
  if public.verifier_document(ref) is null then raise exception 'Le document ne se vérifie plus'; end if;
  w := public.page_enfant(j, cle);
  if w ->> 'etat' <> 'fini' or w #>> '{copies,0,cote}' <> 'b' or w::text ~ cle then raise exception 'La copie de Papa : %', w; end if;
  if public.page_enfant(j, autre) ->> 'etat' <> 'ferme' then raise exception 'Un autre appareil a la copie'; end if;
  perform essai_document.je(uc);
  if essai_document.refus(format('select public.effacer_copie_deux(%L)', e)) <> 'PAS_AUTORISE' then raise exception 'Papy efface la copie de Maman'; end if;
  perform essai_document.je(ua);
  perform public.effacer_copie_deux(e);
  if public.mes_copies_deux() <> '[]' then raise exception 'La copie de Maman est encore là'; end if;
  perform essai_document.je(null);
  if public.page_enfant(j, cle) ->> 'etat' <> 'fini' then raise exception 'Maman a effacé la copie de Papa'; end if;

  -- l'enfant retiré de sa maison : la copie de Papa garde son prénom, et l'historique
  perform essai_document.je(null); perform set_config('role', 'postgres', true);
  insert into public.members(family_id, user_id, display_name, managed_by) values (f, null, 'Zoé', ma) returning id into q;
  perform essai_document.je(ua);
  e2 := public.relier_enfant(q, 'Maman', 'Papa');
  j := public.mes_deux_maisons(f) #>> '{0,jeton}';
  perform essai_document.je(null);
  perform public.page_enfant(j, cle, 'moi');
  perform essai_document.je(ua);
  perform public.deux_agir(e2, 'confirmer', jsonb_build_object('appareil', public.mes_deux_maisons(f) #>> '{0,appareils,0,id}', 'oui', true));
  perform public.deux_agir(e2, 'proposer', jsonb_build_object('genre', 'rythme', 'contenu', ry));
  perform set_config('role', 'postgres', true);
  delete from public.members where id = q;
  perform essai_document.je(null);
  select x.v into w from (select jsonb_array_elements(public.page_enfant(j, cle) -> 'copies') v) x where x.v ->> 'id' = e2::text;
  if w ->> 'prenom' is distinct from 'Zoé' or jsonb_array_length(w #> '{piece,demandes}') <> 1 then raise exception 'La copie a perdu le prénom : %', w; end if;

  -- les deux ont Nidoo ; Maman supprime son compte : Papa garde sa copie, puis plus personne : elle s'efface
  perform essai_document.je(ua);
  e2 := public.relier_enfant(lea, 'Maman', 'Papa');
  j := public.mes_deux_maisons(f) #>> '{0,jeton}';
  perform essai_document.je(ub);
  if public.deux_rejoindre(j, f2) <> 'attend' then raise exception 'Papa ne rejoint pas'; end if;
  perform essai_document.je(ua);
  perform public.deux_agir(e2, 'confirmer', jsonb_build_object('appareil', public.mes_deux_maisons(f) #>> '{0,appareils,0,id}', 'oui', true));
  perform public.deux_agir(e2, 'proposer', jsonb_build_object('genre', 'rythme', 'contenu', ry));
  perform essai_document.je(ub);
  q := (public.mes_deux_maisons(f2) #>> '{0,demandes,0,id}')::uuid;
  perform public.deux_agir(e2, 'repondre', jsonb_build_object('demande', q, 'oui', true, 'motif', 'Oui'));
  perform essai_document.je(ua);
  perform public.delete_my_account();
  perform essai_document.je(ub);
  w := public.mes_copies_deux();
  if jsonb_array_length(w) <> 1 or w #>> '{0,cote}' <> 'b' or w #>> '{0,prenom}' <> 'Léa' or jsonb_array_length(w #> '{0,piece,demandes}') <> 1 then raise exception 'Maman partie, Papa n''a pas sa copie : %', w; end if;
  perform public.delete_my_account();
  perform set_config('role', 'postgres', true);
  select count(*) into n from public.deux_maisons_copies where id = e2;
  if n <> 0 then raise exception 'Une copie n''appartient plus à personne'; end if;
  raise notice 'DEUX_DOCUMENT_OK';
end $test$;
rollback;
