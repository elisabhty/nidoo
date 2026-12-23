-- NIDOO — 72 mots de plus au mot mystère (Elisa, 21 déc. : « fait aussi le mot mystère pour des mots »).
-- La banque passe de 148 à 220 mots : sept mois sans revoir le même. Remplace 20261221210000, jamais appliquée : elle
-- changeait le mot en pleine journée (le rang dépendait du nombre de mots) et pouvait refaire tomber un mot tout récent.
-- Ici : le mot d'aujourd'hui et ceux d'avant ne bougent pas ; à partir de demain, un nouvel ordre, avec les mots déjà joués
-- depuis l'ouverture (17 nov.) tout à la fin. Pour en ajouter d'autres un jour : leur donner un `rang` à la suite.
do $do$
declare
  demain date := private.jour_paris() + 1;
begin
  if exists (select 1 from information_schema.columns where table_schema = 'private' and table_name = 'mots_mystere' and column_name = 'rang') then return; end if;
  alter table private.mots_mystere add column rang int unique, add column ancien boolean not null default true;
  create temporary table deja on commit drop as
    select distinct private.mot_du_jour(j::date) as mot from generate_series(date '2026-11-17', demain - 1, interval '1 day') j;
  alter table private.mots_mystere alter column ancien set default false;
  insert into private.mots_mystere (mot) values
  ('SAVON'), ('LINGE'), ('VOLET'), ('PLAID'), ('POELE'), ('COLIS'), ('RUBAN'), ('TISSU'), ('CLEFS'), ('FILLE'),
    ('NEVEU'), ('NIECE'), ('MAMIE'), ('GRAND'), ('LIBRE'), ('JEUNE'), ('FROID'), ('FRAIS'), ('FACHE'), ('FIGUE'),
    ('DATTE'), ('STEAK'), ('CYGNE'), ('AIGLE'), ('LOUPS'), ('LIONS'), ('BISON'), ('HYENE'), ('HIPPO'), ('RHINO'),
    ('CROCO'), ('GUEPE'), ('CHAMP'), ('VAGUE'), ('MAREE'), ('GRELE'), ('BRUME'), ('ROSEE'), ('LILAS'), ('GALET'),
    ('ANCRE'), ('DIGUE'), ('MATIN'), ('REGLE'), ('COLLE'), ('RECRE'), ('LECON'), ('PATIN'), ('FLUTE'), ('RUGBY'),
    ('DAMES'), ('PHOTO'), ('BARBE'), ('ONGLE'), ('JAMBE'), ('GILET'), ('VESTE'), ('BERET'), ('TALON'), ('SHORT'),
    ('GANTS'), ('PLACE'), ('AIDER'), ('NAVET'), ('MERLE'), ('MORSE'), ('CANOE'), ('KAYAK'), ('VIGNE'), ('HARPE'),
    ('NAGER'), ('AIMER')
  on conflict (mot) do nothing;
  update private.mots_mystere m set rang = r.n from (
    select x.mot, row_number() over (order by exists (select 1 from pg_temp.deja j where j.mot = x.mot), md5(x.mot || 'nidoo 220')) - 1 as n
    from private.mots_mystere x) r where r.mot = m.mot;
  alter table private.mots_mystere alter column rang set not null;
  execute format($f$
    create or replace function private.mot_du_jour(d date) returns text
    language sql stable security definer set search_path = '' as $$
      select case when d < %1$L::date
        then (select mot from private.mots_mystere where ancien order by md5(mot || 'nidoo') offset (((d - date '2026-01-01') %% 148) + 148) %% 148 limit 1)
        else (select mot from private.mots_mystere where rang = (d - %1$L::date) %% (select count(*) from private.mots_mystere)) end
    $$ $f$, demain);
end
$do$;
revoke execute on function private.mot_du_jour(date) from public, anon, authenticated;
