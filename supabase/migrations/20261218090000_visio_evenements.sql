-- Le lien d'une réunion dans l'agenda (Elisa, 18 déc. : « pouvoir mettre le lien d'une réunion dans agenda ->
-- pouvoir la rejoindre via le widget quand c'est renseigné, ou le lieu »).
--   - events.visio : le lien de la visio (Zoom, Meet, Teams, FaceTime…), facultatif, à côté du lieu ;
--   - le widget « Prochaines dates » reçoit, pour chaque date, le lien de sa visio (v) et s'il y a un endroit où aller
--     (ya), pour ses boutons « Rejoindre » et « Y aller ».
alter table public.events add column if not exists visio text;
alter table public.events drop constraint if exists events_visio_lien;
alter table public.events add constraint events_visio_lien check (visio is null or (visio ~* '^https?://[^[:space:]]+$' and length(visio) <= 500));

-- La visio d'un événement : son lien, ou (les anciens) un lien de visio collé dans le champ du lieu.
create or replace function private.visio_de(p_visio text, p_lieu text) returns text
language sql immutable set search_path = ''
as $$
  select coalesce(
    nullif(btrim(p_visio), ''),
    (regexp_match(coalesce(p_lieu, ''), '(https?://(?:[a-z0-9-]+\.)*(?:zoom\.us|zoom\.com|meet\.google\.com|teams\.microsoft\.com|teams\.live\.com|facetime\.apple\.com|whereby\.com|webex\.com|meet\.jit\.si)(?:[/?#][^[:space:]<>"'']*)?)', 'i'))[1]
  );
$$;
revoke all on function private.visio_de(text, text) from public, anon, authenticated;

-- Y a-t-il un endroit où aller ? La même règle que l'appli (src/lib/endroits.ts, lieuAffiche) : une adresse écrite, ou
-- une de nos adresses par son nom ; « Chez Mamie » sans adresse, non. Un lien collé (une fiche Maps) s'ouvre ; une
-- visio collée là a son bouton à elle.
create or replace function private.lieu_itineraire(p_family uuid, p_lieu text) returns boolean
language sql stable security definer set search_path = ''
as $$
  select case
    when nullif(btrim(coalesce(p_lieu, '')), '') is null then false
    when p_lieu ~* 'https?://' then private.visio_de(null, p_lieu) is null
    when position(E'\n' in p_lieu) = 0 then true
    when btrim(split_part(p_lieu, E'\n', 2)) <> '' then true
    else exists (
      select 1 from public.endroits en
      where en.family_id = p_family and lower(btrim(en.nom)) = lower(btrim(split_part(p_lieu, E'\n', 1)))
    )
  end;
$$;
revoke all on function private.lieu_itineraire(uuid, text) from public, anon, authenticated;

-- l'état des widgets : la visio et « y aller » avec chaque date
do $m$
declare
  d text;
begin
  d := pg_get_functiondef('private.widget_etat_base(uuid, uuid)'::regprocedure);
  if position('visio_de' in d) = 0 then
    d := replace(d, 'e.weekly, e.lieu,', 'e.weekly, e.lieu, e.visio,');
    d := replace(d, '''l'', x.lieu, ''an'', x.yearly', '''l'', x.lieu, ''v'', private.visio_de(x.visio, x.lieu), ''ya'', private.lieu_itineraire(p_family, x.lieu), ''an'', x.yearly');
    if position('visio_de' in d) = 0 or position('e.visio' in d) = 0 then raise exception 'widget_etat_base : je ne trouve pas les dates'; end if;
    execute d;
  end if;
end;
$m$;
