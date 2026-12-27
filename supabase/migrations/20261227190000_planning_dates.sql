-- NIDOO — des nuits choisies une par une dans un planning de garde (Elisa, 27 déc. : « modifier avec un petit crayon, juste mettre les
-- jours qu'il a, et les jours de relais »). Le planning proposé peut porter « dates » : {"a": ["2027-01-12", …], "b": […]}, les nuits
-- qui ne suivent pas le rythme, chez l'un ou chez l'autre. Elles partent avec la proposition ; rien ne change sans l'accord des deux.
--
-- Pour l'appli d'hier, le widget de l'iPhone et l'agenda auquel on s'abonne, une date choisie est une nuit déjà décidée à deux : la base
-- les ajoute à « echanges », avant les changements acceptés (qui gardent le dernier mot). Personne ne voit donc deux calendriers
-- différents, même sans mise à jour. Le même calcul que src/lib/gardeDates.ts. Rien n'est effacé, aucune table ne change.

/** Au plus 60 nuits, de vraies dates, et jamais la même dans les deux maisons. */
create or replace function private.deux_dates_valables(d jsonb) returns boolean language plpgsql stable set search_path = '' as $$
begin
  if d is null then return true; end if;
  if jsonb_typeof(d) <> 'object' or exists (select 1 from jsonb_each(d) x where x.key not in ('a', 'b') or jsonb_typeof(x.value) <> 'array') then return false; end if;
  return (select count(*) <= 60 and count(*) = count(distinct x.j) and coalesce(bool_and(private.deux_jour(x.j) and x.j::date between current_date - 45 and current_date + 400), true)
    from (select jsonb_array_elements_text(coalesce(d -> 'a', '[]'::jsonb)) as j union all select jsonb_array_elements_text(coalesce(d -> 'b', '[]'::jsonb))) x);
exception when others then return false;
end;
$$;

/** Tout ce qui s'écarte du rythme : les dates du planning d'abord, puis les changements acceptés, dans l'ordre. */
create or replace function private.deux_echanges(e public.deux_maisons) returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce((select jsonb_agg(jsonb_build_object('pour', k.c, 'prend', x.j, 'rend', null, 'planning', true) order by x.j)
      from (values ('a'), ('b')) k(c) cross join lateral jsonb_array_elements_text(coalesce(e.rythme #> array['dates', k.c], '[]'::jsonb)) x(j)), '[]'::jsonb)
    || coalesce((select jsonb_agg(d.contenu order by d.repondu_at) from public.deux_maisons_demandes d where d.enfant = e.id and d.genre = 'echange' and d.etat = 'oui'), '[]'::jsonb)
$$;
revoke all on function private.deux_dates_valables(jsonb) from public, anon, authenticated;
revoke all on function private.deux_echanges(public.deux_maisons) from public, anon, authenticated;

create or replace function private.deux_contenu(p_genre text, c jsonb)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
AS $function$
declare v_prend text := c ->> 'prend'; v_rend text := c ->> 'rend';
begin
  if c is null or jsonb_typeof(c) <> 'object' or pg_column_size(c) > (case p_genre when 'rythme' then 4000 else 1500 end) then return false; end if;
  if p_genre = 'rythme' then
    return coalesce(c ->> 'cycle' ~ '^[ab]{14}$' and c ->> 'cycle' ~ 'a' and c ->> 'cycle' ~ 'b' and private.deux_jour(c ->> 'ref')
      and c ->> 'heure' ~ '^([01]\d|2[0-3]):[0-5]\d$' and c ->> 'lieu' in ('ecole', 'maison') and c ->> 'vacances' in ('moitie', 'rythme')
      and c ->> 'premiere' in ('a', 'b') and c ->> 'annee' ~ '^\d{4}$' and c ->> 'modele' in ('semaine', '223', '2255', 'weekend', 'perso') and private.deux_dates_valables(c -> 'dates'), false);
  end if;
  return coalesce(p_genre = 'echange' and c ->> 'pour' in ('a', 'b') and private.deux_jour(v_prend) and (v_rend is null or private.deux_jour(v_rend)) and v_prend is distinct from v_rend
    and v_prend::date between current_date - 1 and current_date + 200 and (v_rend is null or v_rend::date between current_date - 1 and current_date + 200), false);
end;
$function$;

create or replace function private.deux_nuit(e deux_maisons, j date)
 RETURNS text
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare r jsonb := e.rythme; x jsonb; v jsonb; d date; f int; i int; un text;
begin
  if r is null then return null; end if;
  select c.contenu into x from public.deux_maisons_demandes c
    where c.enfant = e.id and c.genre = 'echange' and c.etat = 'oui' and j::text in (c.contenu ->> 'prend', c.contenu ->> 'rend')
    order by c.repondu_at desc nulls last limit 1;
  if x is not null then return case when x ->> 'prend' = j::text then x ->> 'pour' when x ->> 'pour' = 'a' then 'b' else 'a' end; end if;
  -- une date choisie dans le planning lui-même
  if r #> '{dates,a}' ? j::text then return 'a'; elsif r #> '{dates,b}' ? j::text then return 'b'; end if;
  if r ->> 'vacances' = 'moitie' then
    for v in select z from jsonb_array_elements(e.vacances) z loop
      -- du dernier soir de classe à l'avant-dernier : la veille de la reprise, le rythme a repris
      d := (v ->> 'debut')::date - 1; f := (v ->> 'fin')::date - 1 - d; i := j - d;
      continue when f < 10 or i < 0 or i >= f;
      un := r ->> 'premiere';
      if (extract(year from (v ->> 'debut')::date - interval '8 months')::int - (r ->> 'annee')::int) % 2 <> 0 then un := case un when 'a' then 'b' else 'a' end; end if;
      return case when i < f / 2 then un when un = 'a' then 'b' else 'a' end;
    end loop;
  end if;
  return substr(r ->> 'cycle', ((j - (r ->> 'ref')::date) % 14 + 14) % 14 + 1, 1);
end; $function$;

create or replace function private.deux_etat(l deux_parents, e deux_maisons, p_cote text, p_decide boolean)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select jsonb_build_object(
    'id', e.id, 'lien', l.id, 'cote', p_cote, 'decide', p_decide, 'cree', e.created_at,
    'piece', true, 'partage', case when case p_cote when 'a' then l.a_partage else l.b_partage end then 'maison' else 'prive' end,
    'enfant', case p_cote when 'a' then e.a_enfant else e.b_enfant end,
    'moi', case p_cote when 'a' then l.a_nom else l.b_nom end,
    'autre', case p_cote when 'a' then l.b_nom else l.a_nom end,
    'fiche', private.deux_fiche_de(e.a_enfant),
    'rythme', e.rythme, 'vacances', e.vacances,
    'echanges', private.deux_echanges(e), 'dates', true,
    'relie', l.b_family is not null or exists (select 1 from public.deux_maisons_appareils x where x.lien = l.id and x.etat = 'oui'),
    'demandes', case when p_decide then coalesce((select jsonb_agg(to_jsonb(d) - 'enfant' order by d.created_at desc) from (select * from public.deux_maisons_demandes where enfant = e.id and not (etat = 'annule' and vu_at is null) order by created_at desc limit 60) d), '[]') else '[]' end,
    'agenda', case when p_decide then case p_cote when 'a' then e.agenda_a else e.agenda_b end end)
    || case when p_decide and p_cote = 'a' then jsonb_build_object('jeton', l.jeton, 'jeton_fin', l.jeton_fin, 'maison', e.b_enfant is not null,
      'appareils', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'etat', x.etat, 'cree', x.created_at, 'vu', x.vu_at, 'nidoo', x.family is not null,
        'code', case when x.etat = 'attend' then (select 100 + sum(ascii(substr(x.cle || l.jeton, i, 1))::bigint * i * i) % 900 from generate_series(1, char_length(x.cle || l.jeton)) i)::text end) order by x.created_at desc) from public.deux_maisons_appareils x where x.lien = l.id), '[]')) else '{}' end
$function$;

create or replace function private.widget_deux(p_family uuid, p_me uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select jsonb_build_object(
    'v', 1,
    'maison', (select f.house_type from public.families f where f.id = p_family),
    'enfants', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', m.id, 'n', m.display_name, 'c', m.color,
        'lien', l.id, 'cote', c.cote, 'decide', c.moi, 'prive', c.moi and not c.montre,
        'autre', case c.cote when 'a' then l.b_nom else l.a_nom end,
        'rythme', e.rythme,
        'vacances', e.vacances,
        'echanges', private.deux_echanges(e),
        'relie', l.b_family is not null or exists (select 1 from public.deux_maisons_appareils x where x.lien = l.id and x.etat = 'oui'),
        'expire', c.moi and c.cote = 'a' and l.jeton_fin is not null and l.jeton_fin < now(),
        -- quelqu'un a ouvert le lien : à confirmer, une fois
        'ouvert', c.moi and c.cote = 'a' and exists (select 1 from public.deux_maisons_appareils x where x.lien = l.id and x.etat = 'attend'),
        -- ce qui attend : de l'autre (`mien` faux), ou ma proposition à lui
        'demandes', case when c.moi then coalesce((
          select jsonb_agg(jsonb_build_object('genre', d.genre, 'mien', d.par = c.cote)
            || case d.genre when 'echange' then jsonb_build_object('prend', d.contenu -> 'prend', 'rend', d.contenu -> 'rend') else '{}'::jsonb end order by d.created_at desc)
          from public.deux_maisons_demandes d where d.enfant = e.id and d.etat = 'attend'), '[]'::jsonb) else '[]'::jsonb end
      ) order by e.created_at, e.id)
      from public.deux_parents l
      join public.deux_maisons e on e.lien = l.id
      cross join lateral (select case when l.a_family = p_family then 'a' else 'b' end as cote) k
      cross join lateral (select k.cote, coalesce(p_me = case k.cote when 'a' then l.a_parent else l.b_parent end, false) as moi, case k.cote when 'a' then l.a_partage else l.b_partage end as montre) c
      join public.members m on m.id = case c.cote when 'a' then e.a_enfant else e.b_enfant end and m.family_id = p_family
      where (l.a_family = p_family or l.b_family = p_family) and (c.moi or (c.montre and e.rythme is not null))
    ), '[]'::jsonb)
  )
$function$;

create or replace function public.agenda_enfant(p_agenda text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select jsonb_build_object('id', e.id, 'cote', case when e.agenda_a = p_agenda then 'a' else 'b' end, 'prenom', m.display_name, 'rythme', e.rythme, 'vacances', e.vacances,
    'jeton', case when e.agenda_b = p_agenda and l.b_family is null then l.jeton end,
    'echanges', private.deux_echanges(e))
  from public.deux_maisons e join public.deux_parents l on l.id = e.lien join public.members m on m.id = e.a_enfant where char_length(p_agenda) = 64 and (e.agenda_a = p_agenda or e.agenda_b = p_agenda)
$function$;
