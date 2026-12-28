-- Un fuseau pour chaque maison (Elisa, 28 déc., l'audit international : « en Martinique, une tâche quotidienne cochée à 20 h saute le
-- lendemain »). Avant, la journée de la base changeait à minuit, heure de Paris, pour tout le monde : tâches répétées, étoile du jour,
-- compagnon, menus et photo des widgets, budget du 1er du mois, mot mystère, calendrier de l'avent, rappel de la garde.
--
-- `fuseau` : « America/Martinique ». Rien (null) : la maison reste à l'heure de Paris, comme avant ; aucune maison ne change toute seule.
-- C'est l'appli d'un responsable qui le donne (l'adresse « Maison » de la Carte, sinon le téléphone), jamais un téléphone en voyage.
-- Le document de la garde (deux_periode) reste à l'heure de Paris pour tout le monde : il le dit, et il se vérifie.
alter table public.families add column if not exists fuseau text;
alter table public.families drop constraint if exists families_fuseau;
alter table public.families add constraint families_fuseau check (fuseau is null or char_length(fuseau) between 3 and 64);

/* L'heure d'une maison, son jour, et l'instant où il a commencé. */
create or replace function private.fuseau_de(p_family uuid) returns text
language sql stable security definer set search_path = '' as $$
  select coalesce((select f.fuseau from public.families f where f.id = p_family), 'Europe/Paris')
$$;
create or replace function private.jour_de(p_family uuid) returns date
language sql stable security definer set search_path = '' as $$
  select coalesce(nullif(current_setting('nidoo.aujourdhui', true), '')::date, (now() at time zone private.fuseau_de(p_family))::date)
$$;
create or replace function private.debut_du_jour(p_family uuid) returns timestamptz
language sql stable security definer set search_path = '' as $$
  select private.jour_de(p_family)::timestamp at time zone private.fuseau_de(p_family)
$$;
revoke all on function private.fuseau_de(uuid), private.jour_de(uuid), private.debut_du_jour(uuid) from public, anon, authenticated;

/* Donner son fuseau à la maison : un responsable. Trouvé par le téléphone (p_detecte), il ne remplace jamais celui qu'elle a déjà. */
create or replace function public.regler_fuseau(p_family uuid, p_fuseau text, p_detecte boolean default false) returns text
language plpgsql security definer set search_path = '' as $$
declare avant text;
begin
  if private.my_member(p_family) is null then raise exception 'PAS_MEMBRE'; end if;
  select f.fuseau into avant from public.families f where f.id = p_family for update;
  if not private.is_admin(p_family) then
    if coalesce(p_detecte, false) then return avant; end if;
    raise exception 'Non autorisé';
  end if;
  if avant is not distinct from p_fuseau or (coalesce(p_detecte, false) and avant is not null) then return avant; end if;
  -- un nom que la base ne connaît pas (ou « UTC+5 », que Postgres lirait à l'envers) : la maison garde le sien
  if p_fuseau is null or not exists (select 1 from pg_catalog.pg_timezone_names z where z.name = p_fuseau and p_fuseau ~ '^[A-Z][A-Za-z]+/[A-Za-z0-9_+/-]+$') then return avant; end if;
  update public.families set fuseau = p_fuseau where id = p_family;
  return p_fuseau;
end $$;
revoke all on function public.regler_fuseau(uuid, text, boolean) from public, anon;
grant execute on function public.regler_fuseau(uuid, text, boolean) to authenticated, service_role;

-- ───── Les mêmes fonctions, au jour de la maison ─────

-- (Seule l'heure change dans ces fonctions : elle est remplacée dans celles qui tournent, chacune relue d'abord. Deux travaux en parallèle
-- ne s'effacent pas, et une fonction qui n'a plus la forme attendue arrête tout, sans rien changer.)
do $migration$
declare x record; d text;
begin
  for x in select * from (values
    (1, 'private.widget_fuseau_de(uuid)', 1, $q$), 'Europe/Paris')$q$, '), private.fuseau_de((select m.family_id from public.members m where m.id = p_me)))'),
    (2, 'private.tache_repetee()', 1, $q$(now() at time zone 'Europe/Paris')::date$q$, 'private.jour_de(new.family_id)'),
    (3, 'private.tache_suivante()', 1, $q$(now() at time zone 'Europe/Paris')::date$q$, 'private.jour_de(new.family_id)'),
    (4, 'private.nuit_de(public.nuits,timestamptz)', 1, $q$z text := 'Europe/Paris';$q$, 'z text := private.fuseau_de(n.family_id);'),
    (5, 'private.prevenir_mot(uuid,uuid,uuid[])', 1, $q$(now() at time zone 'Europe/Paris')::time$q$, '(now() at time zone private.fuseau_de(p_family))::time'),
    (6, 'private.widget_compagnon(uuid,uuid)', 1, $q$((now() at time zone 'Europe/Paris')::date)::timestamp at time zone 'Europe/Paris'$q$, 'private.debut_du_jour(p_family)'),
    (7, 'private.widget_compagnon(uuid,uuid)', 1, $q$(now() at time zone 'Europe/Paris')::date$q$, 'private.jour_de(p_family)'),
    (8, 'private.widget_menus(uuid)', 2, $q$(now() at time zone 'Europe/Paris')::date$q$, 'private.jour_de(p_family)'),
    (9, 'private.widget_photo_de(uuid)', 1, $q$(max(m.created_at) over () at time zone 'Europe/Paris')::date$q$, '(max(m.created_at) over () at time zone private.fuseau_de(p_family))::date'),
    (10, 'private.widget_photo_de(uuid)', 1, $q$(now() at time zone 'Europe/Paris')::date$q$, 'private.jour_de(p_family)'),
    (11, 'private.widget_serie(uuid)', 1, $q$  aujourdhui date := (now() at time zone 'Europe/Paris')::date;$q$, '  z text := private.fuseau_de((select m.family_id from public.members m where m.id = p_me));' || chr(10) || '  aujourdhui date := (now() at time zone z)::date;'),
    (12, 'private.widget_serie(uuid)', 3, $q$at time zone 'Europe/Paris'$q$, 'at time zone z'),
    (13, 'public.brush_pet(uuid)', 1, $q$((now() at time zone 'Europe/Paris')::date)::timestamp at time zone 'Europe/Paris'$q$, 'private.debut_du_jour(p_family)'),
    (14, 'public.pet_animal(uuid,text)', 1, $q$((now() at time zone 'Europe/Paris')::date)::timestamp at time zone 'Europe/Paris'$q$, 'private.debut_du_jour(p_family)'),
    (15, 'public.play_pet(uuid,text)', 1, $q$((now() at time zone 'Europe/Paris')::date)::timestamp at time zone 'Europe/Paris'$q$, 'private.debut_du_jour(p_family)'),
    (16, 'public.care_item(uuid,text)', 1, $q$(now() at time zone 'Europe/Paris')::date$q$, 'private.jour_de(p_family)'),
    (17, 'public.check_cabane(uuid)', 1, $q$(now() at time zone 'Europe/Paris')::date$q$, 'private.jour_de(p_family)'),
    (18, 'public.check_cabane(uuid)', 1, $q$(h.unlocked_at at time zone 'Europe/Paris')::date$q$, '(h.unlocked_at at time zone private.fuseau_de(p_family))::date'),
    (19, 'public.etoile_du_jour(uuid)', 1, $q$  aujourdhui date := (now() at time zone 'Europe/Paris')::date;
$q$, ''),
    (20, 'public.etoile_du_jour(uuid)', 1, $q$(aujourdhui::timestamp at time zone 'Europe/Paris')$q$, 'private.debut_du_jour(p_family)'),
    (21, 'public.lire_budget(uuid,date)', 1, $q$date_trunc('month', now() at time zone 'Europe/Paris')::date$q$, $q$date_trunc('month', private.jour_de(p_family))::date$q$),
    (22, 'public.widget_budgets(text)', 1, $q$date_trunc('month', now() at time zone 'Europe/Paris')::date$q$, $q$date_trunc('month', private.jour_de(k.family_id))::date$q$),
    (23, 'public.mot_mes_essais(uuid)', 1, 'private.jour_paris()', 'private.jour_de(p_family)'),
    (24, 'public.mot_proposer(uuid,text,integer,text)', 1, 'private.jour_paris()', 'private.jour_de(p_family)'),
    (25, 'public.mot_proposer(uuid,text,integer,text)', 1, $q$at time zone 'Europe/Paris'$q$, 'at time zone private.fuseau_de(p_family)'),
    (26, 'public.notification_jeu_a_envoyer(uuid)', 1, 'private.jour_paris()', 'private.jour_de(inv.family_id)'),
    (27, 'public.open_advent_door(uuid,integer)', 1, 'private.paris_today()', 'private.jour_de(p_family)'),
    (28, 'public.widget_agir(text,text,jsonb)', 1, $q$(m.mood_at at time zone 'Europe/Paris')::date < (now() at time zone 'Europe/Paris')::date$q$, '(m.mood_at at time zone private.fuseau_de(k.family_id))::date < private.jour_de(k.family_id)'),
    (29, 'public.widget_noter(text,jsonb)', 4, $q$at time zone 'Europe/Paris'$q$, 'at time zone private.fuseau_de(k.family_id)')
  ) v(rang, f, n, a, b) order by rang loop
    d := pg_get_functiondef(x.f::regprocedure);
    if (length(d) - length(replace(d, x.a, ''))) / length(x.a) <> x.n then raise exception 'à relire : % (%)', x.f, x.a; end if;
    execute replace(d, x.a, x.b);
  end loop;
end $migration$;

CREATE OR REPLACE FUNCTION private.horloge(p_quand timestamp with time zone DEFAULT now())
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare n public.nuits; s record; d record; p uuid; v_la timestamp; v_matin timestamp;
begin
  for n in select * from public.nuits loop
    begin
      select * into s from private.nuit_de(n, p_quand);
      -- il dort dans son autre maison : personne ne veille ici cette nuit
      continue when not private.deux_ici(n.bebe_id, s.soir);
      if not s.en_cours and (s.minute - n.debut + 60 + 1440) % 1440 < 15 then
        foreach p in array n.parents loop perform private.nuits_dire(n.bebe_id, p, null, 'soir'); end loop;
      elsif s.en_cours and (s.minute - s.releve + 1440) % 1440 < 15 and exists (select 1 from public.members x join public.reglages_notifications r on r.user_id = x.user_id where x.id = s.second and r.relais) then
        perform private.nuits_dire(n.bebe_id, s.second, null, 'relais');
      end if;
    exception when others then null;
    end;
  end loop;
  -- la demande d'hier, encore sans réponse : rappelée une fois, ce soir à 18 h 30 chez celui qui doit répondre (une demande faite tard le
  -- soir aussi, jusqu'à 6 h 30 du matin ; avant, passé 22 h 30, elle attendait le surlendemain)
  for d in select x.id, x.enfant, x.par, x.created_at, private.fuseau_de(case x.par when 'a' then coalesce(l.b_family, l.a_family) else l.a_family end) as z
    from public.deux_maisons_demandes x join public.deux_maisons e on e.id = x.enfant join public.deux_parents l on l.id = e.lien
    where x.etat = 'attend' and x.created_at > p_quand - interval '3 days' order by x.created_at loop
    v_la := p_quand at time zone d.z;
    v_matin := date_trunc('day', v_la) + interval '6 hours 30 minutes';
    if v_la::time >= time '18:30' and v_la::time < time '18:45' and d.created_at at time zone d.z >= v_matin - interval '1 day' and d.created_at at time zone d.z < v_matin then
      perform private.deux_prevenir(d.enfant, case d.par when 'a' then 'b' else 'a' end, 'attente', d.id);
    end if;
  end loop;
end; $function$;

-- ───── L'agenda auquel un parent s'abonne : l'heure du passage est celle de la maison où le planning a été fait ─────
create or replace function public.agenda_enfant(p_agenda text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', e.id, 'cote', case when e.agenda_a = p_agenda then 'a' else 'b' end, 'prenom', m.display_name, 'rythme', e.rythme, 'vacances', e.vacances,
    'jeton', case when e.agenda_b = p_agenda and l.b_family is null then l.jeton end,
    'fuseau', private.fuseau_de(l.a_family),
    'echanges', private.deux_echanges(e))
  from public.deux_maisons e join public.deux_parents l on l.id = e.lien join public.members m on m.id = e.a_enfant where char_length(p_agenda) = 64 and (e.agenda_a = p_agenda or e.agenda_b = p_agenda)
$$;
