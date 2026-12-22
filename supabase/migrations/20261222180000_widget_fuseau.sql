-- Les widgets à l'heure du téléphone (les 20 familles, 22 déc.) : la maison de Tokyo et celle de Fort-de-France lisaient
-- sur leurs widgets les heures de Paris (un vol à 23 h 55 affiché « 15 h 55 »), alors que l'appli dit l'heure d'ici.
-- L'appli donne le fuseau de ce téléphone avec sa clé widget ; sans lui, rien ne change (Paris).
alter table private.widget_keys add column if not exists fuseau text;

create or replace function private.widget_fuseau_de(p_me uuid)
returns text language sql stable security definer set search_path to '' as $$
  select coalesce((
    select w.fuseau from private.widget_keys w
    where w.member_id = p_me and w.fuseau is not null
    order by coalesce(w.last_used_at, w.created_at) desc limit 1
  ), 'Europe/Paris')
$$;
revoke all on function private.widget_fuseau_de(uuid) from public, anon, authenticated;

create or replace function public.widget_fuseau(p_family uuid, p_fuseau text)
returns void language plpgsql security definer set search_path to '' as $$
declare
  mid uuid := private.my_member(p_family);
begin
  if auth.uid() is null or mid is null then raise exception 'PAS_MEMBRE'; end if;
  if p_fuseau is null or char_length(p_fuseau) not between 3 and 64 then return; end if;
  -- un fuseau que la base ne connaît pas ne doit pas casser le widget
  begin
    perform now() at time zone p_fuseau;
  exception when others then
    return;
  end;
  update private.widget_keys w set fuseau = p_fuseau
    where w.member_id = mid and w.user_id = auth.uid() and w.fuseau is distinct from p_fuseau;
end;
$$;
revoke all on function public.widget_fuseau(uuid, text) from public, anon;
grant execute on function public.widget_fuseau(uuid, text) to authenticated;

-- Le jour d'aujourd'hui, l'heure des rendez-vous, l'humeur et les attentions du jour : au fuseau de celui qui regarde.
do $migration$
declare
  definition text := pg_get_functiondef('private.widget_etat_base(uuid,uuid)'::regprocedure);
  debut text := $a$with jour as (select (now() at time zone 'Europe/Paris')::date as d),$a$;
begin
  if array_length(string_to_array(definition, debut), 1) <> 2 or array_length(string_to_array(definition, $a$'Europe/Paris'$a$), 1) <> 6 then
    raise exception 'WIDGET_FUSEAU_INATTENDU';
  end if;
  definition := replace(definition, debut, $b$with ici as (select private.widget_fuseau_de(p_me) as z),
  jour as (select (now() at time zone ici.z)::date as d from ici),$b$);
  execute replace(definition, $a$'Europe/Paris'$a$, '(select z from ici)');
end;
$migration$;
