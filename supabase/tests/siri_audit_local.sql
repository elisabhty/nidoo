-- Sur une base vide, jamais la vraie : ce fichier, sans la partie « essais », puis supabase/migrations/20261228180000_siri_audit.sql, puis les essais.
create role anon; create role authenticated;
create schema private; create schema auth;
create table public.members (id uuid primary key, family_id uuid, user_id uuid, display_name text);
create table public.list_items (id uuid primary key default gen_random_uuid(), family_id uuid, kind text, title text, assigned_to uuid, aussi_a uuid[] default '{}', created_by uuid, visibilite text default 'famille', visible_par uuid[] default '{}', done boolean default false, repete text, echeance date, heure text, categorie text, created_at timestamptz default clock_timestamp());
create table public.events (id uuid primary key default gen_random_uuid(), family_id uuid, title text, kind text, starts_at timestamptz, all_day boolean, ends_on date, repete text, weekly boolean default false, yearly boolean default false, lieu text, description text, members uuid[] default '{}', created_by uuid, fuseau text, visibilite text default 'famille', visible_par uuid[] default '{}', created_at timestamptz default clock_timestamp());
create table public.gift_wishes (id uuid primary key default gen_random_uuid(), family_id uuid, owner_id uuid, occasion text, title text, price text, favorite boolean default false, received boolean default false, created_at timestamptz default clock_timestamp());
create table public.envies_lieux (id uuid primary key default gen_random_uuid(), family_id uuid, genre text, titre text, adresse text, added_by uuid, fait_at timestamptz, created_at timestamptz default clock_timestamp());
create table public.menus (id uuid primary key default gen_random_uuid(), family_id uuid, jour date, repas text, recette text, titre text, ordre int, portions smallint, added_by uuid, created_at timestamptz default clock_timestamp());
create table public.moments (id uuid primary key default gen_random_uuid(), family_id uuid, member_id uuid, body text, created_at timestamptz default now());
create table public.recettes_ajoutees (family_id uuid, recette jsonb);
create type private.recette_n as (nom text, cat text);
create function private.recette_nidoo(p text) returns setof private.recette_n language sql stable as $$ select 'Carbonara'::text, 'plat'::text where p = 'carbonara' $$;
create table private.widget_keys (key_hash bytea, user_id uuid, family_id uuid, member_id uuid);
create function private.widget_qui(p text) returns private.widget_keys language plpgsql as $$ declare k private.widget_keys; begin select * into k from private.widget_keys w where w.key_hash = p::bytea; if not found then raise exception 'CLE_INCONNUE'; end if; return k; end $$;
insert into public.members values ('00000000-0000-0000-0000-00000000000e','00000000-0000-0000-0000-0000000000f1','00000000-0000-0000-0000-0000000000a1','Elisa'),('00000000-0000-0000-0000-00000000000b','00000000-0000-0000-0000-0000000000f1','00000000-0000-0000-0000-0000000000a2','Paul'),('00000000-0000-0000-0000-00000000000c','00000000-0000-0000-0000-0000000000f2','00000000-0000-0000-0000-0000000000a3','Autre');
insert into private.widget_keys values ('cle','00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000f1','00000000-0000-0000-0000-00000000000e'),('paul','00000000-0000-0000-0000-0000000000a2','00000000-0000-0000-0000-0000000000f1','00000000-0000-0000-0000-00000000000b');
-- ───────── essais ─────────
\set ON_ERROR_STOP 1
create function pg_temp.eg(a text, b text, quoi text) returns void language plpgsql as $$ begin if a is distinct from b then raise exception 'RATÉ % : % au lieu de %', quoi, a, b; end if; end $$;
create function pg_temp.n(l jsonb, c text default 'cle') returns text language sql as $$ select public.widget_noter(c, l)::text $$;
do $$ begin
 perform pg_temp.eg(private.quantite_apres('','2',false),'2','aucune → 2');
 perform pg_temp.eg(private.quantite_apres('2','2',false),null,'la même');
 perform pg_temp.eg(private.quantite_apres('2','2',true),'4','encore deux');
 perform pg_temp.eg(private.quantite_apres('2','3',false),'5','2 et 3');
 perform pg_temp.eg(private.quantite_apres('1 bouteille','2 bouteilles',false),'3 bouteilles','bouteilles');
 perform pg_temp.eg(private.quantite_apres('1 bocal','1 bocal',true),'2 bocaux','bocaux');
 perform pg_temp.eg(private.quantite_apres('500 g','1 kg',false),'1500 g','g et kg');
 perform pg_temp.eg(private.quantite_apres('1,5 l','50 cl',false),'2 l','l et cl');
 perform pg_temp.eg(private.quantite_apres('2','',false),null,'rien de dit');
 perform pg_temp.eg(private.quantite_apres('1 pot','200 g',false),'200 g','autre unité');
 perform pg_temp.eg(pg_temp.n('[{"genre":"course","titre":"Lait"}]'),'{"deja": [], "ajoutes": ["Lait"]}','lait');
 perform pg_temp.eg(pg_temp.n('[{"genre":"course","titre":"Laits"}]'),'{"deja": ["Lait"], "ajoutes": []}','lait encore');
 perform pg_temp.eg(pg_temp.n('[{"genre":"course","titre":"Lait · 2"}]'),'{"deja": [], "ajoutes": ["Lait · 2"]}','deux laits');
 perform pg_temp.eg(pg_temp.n('[{"genre":"course","titre":"Lait · 2"}]'),'{"deja": ["Lait · 2"], "ajoutes": []}','deux laits redits');
 perform pg_temp.eg(pg_temp.n('[{"genre":"course","titre":"Lait · 2","plus":true}]'),'{"deja": [], "ajoutes": ["Lait · 4"]}','encore deux');
 perform pg_temp.eg((select count(*)::text||max(title) from public.list_items where kind='course'),'1Lait · 4','un seul lait');
 update public.list_items set done = true;
 perform pg_temp.eg(pg_temp.n('[{"genre":"course","titre":"Lait"}]'),'{"deja": [], "ajoutes": ["Lait"]}','racheté');
 -- tâches : le jour et l'heure comptent
 perform pg_temp.eg(pg_temp.n('[{"genre":"tache","titre":"Sortir les poubelles","echeance":"2026-12-28"},{"genre":"tache","titre":"Sortir les poubelles","echeance":"2026-12-29"},{"genre":"tache","titre":"Sortir les poubelles","echeance":"2026-12-29"},{"genre":"tache","titre":"Sortir les poubelles","echeance":"2026-12-29","heure":"18:00"}]'),
   '{"deja": ["Sortir les poubelles"], "ajoutes": ["Sortir les poubelles", "Sortir les poubelles", "Sortir les poubelles"]}','tâches');
 perform pg_temp.eg(pg_temp.n('[{"genre":"tache","id":"11111111-1111-4111-8111-111111111111","titre":"Appeler"}]'),'{"deja": [], "ajoutes": ["Appeler"]}','id');
 perform pg_temp.eg(pg_temp.n('[{"genre":"tache","id":"11111111-1111-4111-8111-111111111111","titre":"Appeler Paul"}]'),'{"deja": ["Appeler Paul"], "ajoutes": []}','même id');
 -- rendez-vous
 perform pg_temp.eg(pg_temp.n(jsonb_build_array(jsonb_build_object('genre','evenement','titre','Dentiste','kind','rdv','starts_at',date_trunc('day',now())+interval '5 days 9 hours'))),'{"deja": [], "ajoutes": ["Dentiste"]}','dentiste 9 h');
 perform pg_temp.eg(pg_temp.n(jsonb_build_array(jsonb_build_object('genre','evenement','titre','dentiste','kind','rdv','starts_at',date_trunc('day',now())+interval '5 days 9 hours 5 minutes'))),'{"deja": ["dentiste"], "ajoutes": []}','dentiste 9 h 05');
 perform pg_temp.eg(pg_temp.n(jsonb_build_array(jsonb_build_object('genre','evenement','titre','Dentiste','kind','rdv','starts_at',date_trunc('day',now())+interval '5 days 16 hours'))),'{"deja": [], "ajoutes": ["Dentiste"]}','dentiste 16 h');
 perform pg_temp.eg(pg_temp.n(jsonb_build_array(jsonb_build_object('genre','evenement','titre','Dentiste','kind','rdv','all_day',true,'starts_at',date_trunc('day',now())+interval '5 days 9 hours'))),'{"deja": ["Dentiste"], "ajoutes": []}','dentiste toute la journée');
 insert into public.events(family_id,title,kind,starts_at,all_day,yearly,created_by) values ('00000000-0000-0000-0000-0000000000f1','Mamie','anniversaire','1955-03-03 09:00+01',true,true,'00000000-0000-0000-0000-00000000000b');
 perform pg_temp.eg(pg_temp.n('[{"genre":"evenement","titre":"Mamie","kind":"anniversaire","all_day":true,"repete":"annee","starts_at":"2027-03-03T08:00:00Z"}]'),'{"deja": ["Mamie"], "ajoutes": []}','anniversaire');
 perform pg_temp.eg(pg_temp.n('[{"genre":"evenement","titre":"Mamie","kind":"anniversaire","all_day":true,"repete":"annee","starts_at":"2027-03-04T08:00:00Z"}]'),'{"deja": [], "ajoutes": ["Mamie"]}','autre Mamie');
 -- lire : les adresses pas encore faites, les envies pas reçues, jamais d'une autre maison
 insert into public.envies_lieux(family_id,genre,titre,fait_at) values ('00000000-0000-0000-0000-0000000000f1','resto','Chez Marcel',null),('00000000-0000-0000-0000-0000000000f1','lieu','Zoo',now()),('00000000-0000-0000-0000-0000000000f2','resto','Ailleurs',null);
 insert into public.gift_wishes(family_id,owner_id,title,received) values ('00000000-0000-0000-0000-0000000000f1','00000000-0000-0000-0000-00000000000b','Vélo',false),('00000000-0000-0000-0000-0000000000f1','00000000-0000-0000-0000-00000000000b','Pull',true),('00000000-0000-0000-0000-0000000000f2','00000000-0000-0000-0000-00000000000c','Secret',false);
 perform pg_temp.eg((public.widget_siri_etat('cle')->'lieux')::text,'[{"sorte": "resto", "titre": "Chez Marcel"}]','lieux');
 perform pg_temp.eg((public.widget_siri_etat('cle')->'envies')::text,'[{"pour": "00000000-0000-0000-0000-00000000000b", "titre": "Vélo"}]','envies');
 -- un rendez-vous privé d'Elisa : Paul ne le voit pas, et ne sait pas qu'il existe
 insert into public.events(family_id,title,kind,starts_at,all_day,created_by,visibilite) values ('00000000-0000-0000-0000-0000000000f1','Surprise','rdv',date_trunc('day',now())+interval '3 days 9 hours',false,'00000000-0000-0000-0000-00000000000e','prive');
 perform pg_temp.eg((public.widget_siri_etat('paul')->'evenements' @> '[{"title":"Surprise"}]')::text,'false','privé');
 perform pg_temp.eg((public.widget_siri_etat('cle')->'evenements' @> '[{"title":"Surprise"}]')::text,'true','le mien');
 perform pg_temp.eg(pg_temp.n(jsonb_build_array(jsonb_build_object('genre','evenement','titre','Surprise','kind','rdv','starts_at',date_trunc('day',now())+interval '3 days 9 hours')),'paul'),'{"deja": [], "ajoutes": ["Surprise"]}','privé pas révélé');
 begin perform public.widget_siri_etat('exclu'); raise exception 'RATÉ exclu'; exception when raise_exception then perform pg_temp.eg(sqlerrm,'CLE_INCONNUE','exclu'); end;
 raise notice 'tout est bon';
end $$;
select has_function_privilege('anon','private.quantite_apres(text,text,boolean)','execute') as quantite_anon, has_function_privilege('anon','public.widget_noter(text,jsonb)','execute') as noter_anon;
