-- Sondage nominatif, uniquement dans la maison, données fictives et transaction annulée.
begin;
do $$
declare
  fa uuid := gen_random_uuid(); fb uuid := gen_random_uuid();
  ua uuid := gen_random_uuid(); ub uuid := gen_random_uuid(); uc uuid := gen_random_uuid();
  ma uuid := gen_random_uuid(); mb uuid := gen_random_uuid(); mc uuid := gen_random_uuid();
  sa uuid := gen_random_uuid(); sb uuid := gen_random_uuid(); fini uuid := gen_random_uuid();
  r jsonb;
begin
  insert into auth.users(id) values (ua), (ub), (uc);
  insert into public.families(id, name, created_by) values (fa, 'Maison A', ua), (fb, 'Maison B', uc);
  insert into public.members(id, family_id, user_id, display_name, role)
    values (ma, fa, ua, 'A', 'responsable'), (mb, fa, ub, 'B', 'membre'), (mc, fb, uc, 'C', 'responsable');
  insert into public.moments(id, family_id, member_id, body, poll_options, created_at)
    values (sa, fa, ma, 'Question A', array['Oui','Non','Autre'], now() - interval '1 minute'),
           (sb, fb, mc, 'Question B', array['Oui','Non'], now());
  insert into public.poll_votes(moment_id, member_id, family_id, option_index, created_at)
    values (sa, ma, fa, 0, now() - interval '1 minute'), (sa, mb, fa, 0, now()), (sb, mc, fb, 1, now());
  r := private.widget_sondage(fa, ma);
  assert r->>'id'=sa::text and r->'voix'='[2,0,0]'::jsonb, 'compteurs des choix';
  assert r->'votants'=jsonb_build_array(jsonb_build_array(mb,ma),'[]'::jsonb,'[]'::jsonb), 'ordre des portraits';
  assert r->>'moi'='0', 'mon vote';
  assert private.widget_sondage(fa,mc) is null, 'aucune lecture depuis une autre maison';
  assert private.widget_sondage(fb,mc)->'votants'=jsonb_build_array('[]'::jsonb,jsonb_build_array(mc)), 'maison B seulement';
  update public.poll_votes set option_index=2 where moment_id=sa and member_id=ma;
  r := private.widget_sondage(fa, mb);
  assert r->'voix'='[1,0,1]'::jsonb and r->'votants'=jsonb_build_array(jsonb_build_array(mb),'[]'::jsonb,jsonb_build_array(ma)), 'le portrait suit le vote';
  insert into public.moments(id, family_id, member_id, body, poll_options, deleted_at, deleted_by, created_at)
    values (fini, fa, ma, 'Masqué', array['Oui','Non'], now(), ma, now());
  assert private.widget_sondage(fa,ma)->>'id'=sa::text, 'un sondage retiré ne remplace pas le sondage visible';
  assert position('private.widget_sondage(p_family, p_me)' in pg_get_functiondef('private.widget_etat_base(uuid,uuid)'::regprocedure)) > 0, 'le RPC utilise le helper';
end $$;
rollback;
