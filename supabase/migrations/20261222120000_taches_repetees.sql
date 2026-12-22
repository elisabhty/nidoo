-- NIDOO — des tâches qui reviennent (Elisa, 22 déc. : « Sortir les poubelles tous les lundis » : on coche, et elle revient
-- toute seule le lundi suivant). Une tâche a un rythme (les mêmes que l'agenda). Cochée, dans l'appli ou depuis le widget,
-- la base écrit la suivante, à sa date ; « Annuler » la retire. Chaque fois est une vraie tâche : son étoile, son nom dans
-- « Terminées », son rappel du matin.

alter table public.list_items
  add column if not exists repete text check (repete in ('jour', 'semaine', '2semaines', 'mois', 'annee')),
  -- le premier jour du rythme : « tous les mois, le 31 » reste le 31 après être passé par le 28 février
  add column if not exists repete_origine date,
  -- la série : l'identifiant de la première fois. Vide pour la première, rempli pour les suivantes : une suivante attend
  -- son jour (« Reviennent bientôt ») au lieu de réapparaître tout de suite dans la liste
  add column if not exists serie uuid;
create index if not exists list_items_serie on public.list_items (serie) where serie is not null;

-- ── La prochaine fois : le premier jour du rythme après l'échéance et après aujourd'hui (faite en avance : la suivante ;
--    en retard de trois semaines : pas trois fois de suite)
create or replace function private.tache_prochaine(p_repete text, p_origine date, p_echeance date, p_jour date) returns date
language plpgsql immutable set search_path = '' as $$
declare
  apres date := greatest(p_echeance, p_jour);
  pas integer := case p_repete when 'jour' then 1 when 'semaine' then 7 when '2semaines' then 14 end;
  n integer;
  d date;
begin
  if pas is not null then
    return p_origine + pas * (greatest(0, (apres - p_origine) / pas) + 1);
  end if;
  -- mois, année : comptés depuis l'origine (le 31 tombe le dernier jour des mois plus courts, puis revient au 31)
  n := case p_repete
    when 'mois' then (extract(year from apres)::int - extract(year from p_origine)::int) * 12 + extract(month from apres)::int - extract(month from p_origine)::int
    else extract(year from apres)::int - extract(year from p_origine)::int end;
  n := greatest(1, n);
  loop
    d := (p_origine + case p_repete when 'mois' then make_interval(months => n) else make_interval(years => n) end)::date;
    exit when d > apres;
    n := n + 1;
  end loop;
  return d;
end;
$$;
revoke all on function private.tache_prochaine(text, date, date, date) from public, anon, authenticated;

-- ── Rangé avant d'écrire : un rythme a toujours un jour, et son origine suit le jour qu'on choisit
create or replace function private.tache_repetee() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then
    -- la même limite que pour l'échéance (private.tache_echeance) : une tâche privée ou partagée, son auteur seulement
    if new.repete is distinct from old.repete and old.visibilite <> 'famille' and (select auth.uid()) is not null
       and pg_trigger_depth() = 1 and old.created_by is distinct from private.my_member(new.family_id) then
      raise exception 'ACCES_TACHE';
    end if;
    -- ces deux-là ne se choisissent pas : la base les tient
    new.serie := old.serie;
    new.repete_origine := old.repete_origine;
  elsif pg_trigger_depth() = 1 then
    new.serie := null;
    new.repete_origine := null;
  end if;
  if new.kind <> 'tache' then new.repete := null; end if;
  if new.repete is null then
    new.repete_origine := null;
    return new;
  end if;
  new.echeance := coalesce(new.echeance, (now() at time zone 'Europe/Paris')::date);
  if new.repete_origine is null
     or (tg_op = 'UPDATE' and (new.echeance is distinct from old.echeance or new.repete is distinct from old.repete)) then
    new.repete_origine := new.echeance;
  end if;
  return new;
end;
$$;
revoke all on function private.tache_repetee() from public, anon, authenticated;
drop trigger if exists list_items_repetee on public.list_items;
create trigger list_items_repetee before insert or update of repete, echeance, serie, repete_origine on public.list_items
  for each row execute function private.tache_repetee();

-- ── Cochée : la suivante. Décochée (« Annuler ») : elle repart
create or replace function private.tache_suivante() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  s uuid := coalesce(new.serie, new.id);
  -- (sans ceux qui ont quitté la maison entre-temps)
  prevus uuid[];
  lecteurs uuid[];
  prochaine date;
  evt uuid;
begin
  if new.kind <> 'tache' or new.repete is null or new.echeance is null then return null; end if;
  if new.done and not old.done then
    -- une seule en attente par série (deux téléphones, une tâche recochée)
    if exists (select 1 from public.list_items i where i.serie = s and not i.done and i.id <> new.id) then return null; end if;
    prevus := array(select x from unnest(new.aussi_a) x where exists (select 1 from public.members m where m.id = x and m.family_id = new.family_id));
    lecteurs := array(select x from unnest(new.visible_par) x where exists (select 1 from public.members m where m.id = x and m.family_id = new.family_id));
    prochaine := private.tache_prochaine(new.repete, new.repete_origine, new.echeance, (now() at time zone 'Europe/Paris')::date);
    -- liée à une date qui revient (le judo du mercredi), elle le reste ; à un dîner passé, non
    select e.id into evt from public.events e where e.id = new.event_id and (e.repete is not null or e.weekly or e.yearly);
    begin
      insert into public.list_items (family_id, kind, title, created_by, assigned_to, aussi_a, visibilite, visible_par,
        categorie, event_id, repete, repete_origine, serie, echeance)
      values (new.family_id, 'tache', new.title, new.created_by, new.assigned_to, prevus, new.visibilite, lecteurs,
        new.categorie, evt, new.repete, new.repete_origine, s, prochaine);
    exception when raise_exception then
      -- l'événement ne lui est plus ouvert (son accès a changé) : elle revient sans lui, et on peut toujours la cocher
      insert into public.list_items (family_id, kind, title, created_by, assigned_to, aussi_a, visibilite, visible_par,
        categorie, repete, repete_origine, serie, echeance)
      values (new.family_id, 'tache', new.title, new.created_by, new.assigned_to, prevus, new.visibilite, lecteurs,
        new.categorie, new.repete, new.repete_origine, s, prochaine);
    end;
    -- « Terminées » garde la dernière fois de chaque série : une tâche de tous les jours n'y met pas sept lignes par semaine
    -- (les étoiles gagnées restent : star_log ne dépend pas de la ligne)
    delete from public.list_items i where (i.serie = s or i.id = s) and i.done and i.id <> new.id;
  elsif old.done and not new.done then
    delete from public.list_items i where i.serie = s and not i.done and i.id <> new.id and i.echeance > new.echeance;
  end if;
  return null;
end;
$$;
revoke all on function private.tache_suivante() from public, anon, authenticated;
drop trigger if exists list_items_suivante on public.list_items;
create trigger list_items_suivante after update of done on public.list_items
  for each row execute function private.tache_suivante();

-- ── « Papa t'a confié une tâche » : une fois, quand on la confie ; pas à chaque fois qu'elle revient
create or replace function private.appeler_notifier() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- personne n'a encore d'iPhone inscrit : rien à envoyer
  if not exists (select 1 from public.appareils) then return null; end if;
  if tg_table_name = 'list_items' then
    if new.serie is not null then return null; end if;
    if new.kind <> 'tache' or not exists (select 1 from unnest(array[new.assigned_to] || new.aussi_a) x where x is not null and x is distinct from new.created_by) then return null; end if;
    perform net.http_post(
      url := 'https://udhxnxuhyziuiwqotgle.supabase.co/functions/v1/notifier',
      body := jsonb_build_object('sorte', 'tache', 'id', new.id));
  elsif tg_table_name = 'moments' then
    if new.reply_to is null then return null; end if;
    perform net.http_post(
      url := 'https://udhxnxuhyziuiwqotgle.supabase.co/functions/v1/notifier',
      body := jsonb_build_object('sorte', 'commentaire', 'id', new.id));
  end if;
  return null;
exception when others then
  return null;
end; $$;

-- ── Le widget « À faire » : celles qui attendent leur jour n'y sont pas encore (le reste ne change pas)
create or replace function private.widget_etat(p_family uuid, p_me uuid) returns jsonb
language sql stable security definer set search_path to '' as $function$
  select private.widget_etat_lieux(p_family, p_me) || jsonb_build_object('photo', (
    select jsonb_build_object('id', ph.id, 'de', ph.member_id, 'q', ph.created_at, 'd', ph.challenge, 'l', ph.body,
      'aime', exists (
        select 1 from public.reactions r where r.moment_id = ph.id
          and r.member_id = p_me and r.family_id = p_family and r.emoji in ('coeur', '❤️', '❤')
      ))
    from private.widget_photo_de(p_family) ph where ph.id is not null
  )) || jsonb_build_object('liste', (
    select coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'k', i.kind, 't', i.title, 'p', i.assigned_to,
      'v', coalesce(i.visibilite, 'famille'),
      'a', case when cardinality(i.aussi_a) > 0 then to_jsonb(i.aussi_a) end) order by i.created_at), '[]'::jsonb)
    from (
      select * from public.list_items i
      where i.family_id = p_family and not i.done
        and (i.visibilite = 'famille' or (p_me in (i.created_by, i.assigned_to) or p_me = any (i.aussi_a)) or (i.visibilite = 'selection' and p_me = any (i.visible_par)))
        and not (i.serie is not null and i.repete is not null and i.echeance > (now() at time zone 'Europe/Paris')::date)
      order by i.created_at limit 40
    ) i
  )) || jsonb_build_object('serie', private.widget_serie(p_me))
     || jsonb_build_object('menus', private.widget_menus(p_family));
$function$;
