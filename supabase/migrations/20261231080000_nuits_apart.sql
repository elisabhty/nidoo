-- « Qui veille cette nuit ? » (Elisa, 31 déc. : « si mamie est à la maison ») : une nuit arrangée à part, et elle seule. Le soir
-- « AAAA-MM-JJ » → les deux tours ; deux fois la même personne : toute la nuit. Un membre de la maison (son id) ou un prénom
-- (« nom:Mamie ») : mamie n'a pas besoin de Nidoo. Le planning ne change pas. Les règles : src/lib/nuits.ts (`apart`).
-- Celui qui veille une nuit sans partager ces nuits ne les voit pas pour autant : les règles de lecture ne bougent pas.

alter table public.nuits add column if not exists apart jsonb not null default '{}'::jsonb;

create or replace function private.nuit_membre(p text) returns uuid language sql immutable set search_path = '' as $$
  select case when p ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' then p::uuid end $$;
revoke all on function private.nuit_membre(text) from public, anon, authenticated;

/* son prénom : celui qu'on a écrit, ou celui du membre */
create or replace function private.nuit_nom(p text) returns text language sql stable security definer set search_path = '' as $$
  select case when p like 'nom:%' then substr(p, 5) else coalesce((select split_part(btrim(m.display_name), ' ', 1) from public.members m where m.id = private.nuit_membre(p)), '') end $$;
revoke all on function private.nuit_nom(text) from public, anon, authenticated;

-- dix nuits au plus, deux noms par nuit : des gens de la maison (pas le bébé), ou un prénom court
create or replace function private.nuits_apart() returns trigger language plpgsql security definer set search_path = '' as $$
declare x record; q text;
begin
  if tg_op = 'UPDATE' and new.apart is not distinct from old.apart then return new; end if;
  if new.apart is null then new.apart := '{}'; end if;
  if jsonb_typeof(new.apart) <> 'object' or (select count(*) from jsonb_object_keys(new.apart)) > 10 then raise exception 'NUIT_APART'; end if;
  for x in select * from jsonb_each(new.apart) loop
    -- (une nuit déjà arrangée, avec quelqu'un qui a quitté la maison depuis : on n'empêche pas d'en arranger une autre)
    continue when tg_op = 'UPDATE' and old.apart -> x.key = x.value;
    if x.key !~ '^\d{4}-\d{2}-\d{2}$' or jsonb_typeof(x.value) <> 'array' or jsonb_array_length(x.value) <> 2 then raise exception 'NUIT_APART'; end if;
    for q in select jsonb_array_elements_text(x.value) loop
      if q is null or not (q ~ '^nom:\S.{0,23}$' or exists (select 1 from public.members m where m.id = private.nuit_membre(q) and m.family_id = new.family_id and m.id <> new.bebe_id)) then raise exception 'NUIT_APART'; end if;
    end loop;
  end loop;
  return new;
end; $$;
revoke all on function private.nuits_apart() from public, anon, authenticated;
drop trigger if exists nuits_apart on public.nuits;
create trigger nuits_apart before insert or update on public.nuits for each row execute function private.nuits_apart();

alter table private.nuits_avis drop constraint if exists nuits_avis_quoi_check;
alter table private.nuits_avis add constraint nuits_avis_quoi_check check (quoi in ('partage','tour','heures','soir','relais','apart'));

create or replace function private.nuit_de(n public.nuits, p_quand timestamptz default now())
returns table (soir date, en_cours boolean, debut int, releve int, fin int, premier uuid, second uuid, veille uuid, minute int)
language plpgsql stable security definer set search_path = '' as $$
declare z text := private.fuseau_de(n.family_id); loc timestamp; k int; c record; j date; d int; r int; f int; cle date; cours boolean; m int; un uuid; de uuid; x jsonb;
begin
  begin loc := p_quand at time zone coalesce(n.fuseau, z); z := coalesce(n.fuseau, z); exception when others then loc := p_quand at time zone z; end;
  m := extract(hour from loc)::int * 60 + extract(minute from loc)::int;
  -- une nuit commencée garde ses heures : un changement fait à 3 h du matin vaut à partir du soir suivant
  for k in 0..2 loop
    d := n.debut; r := n.releve; f := n.fin; j := loc::date - k;
    if k < 2 then
      for c in select x.at, (x.avant ->> 'debut')::int ad, (x.avant ->> 'releve')::int ar, (x.avant ->> 'fin')::int af from public.nuit_changements x where x.bebe_id = n.bebe_id order by x.at desc loop
        exit when (c.at at time zone z) <= j + make_interval(mins => c.ad);
        d := c.ad; r := c.ar; f := c.af;
      end loop;
    end if;
    cours := (m - d + 1440) % 1440 < case when (f - d + 1440) % 1440 = 0 then 1440 else (f - d + 1440) % 1440 end;
    cle := case when cours and m < d then loc::date - 1 else loc::date end;
    exit when k = 2 or (cours and cle = j);
  end loop;
  un := case when abs(cle - n.ref) % 2 = 0 then n.premier else case when n.parents[1] = n.premier then n.parents[2] else n.parents[1] end end;
  de := case when n.parents[1] = un then n.parents[2] else n.parents[1] end;
  -- une nuit arrangée à part : ceux qu'on a choisis pour elle (un prénom seul n'a pas d'id : null)
  x := n.apart -> cle::text;
  if x is not null then un := private.nuit_membre(x ->> 0); de := private.nuit_membre(x ->> 1); end if;
  return query select cle, cours, d, r, f, un, de, case when not cours then null when (m - d + 1440) % 1440 < (r - d + 1440) % 1440 then un else de end, m;
end; $$;

create or replace function private.nuits_trace() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  a jsonb := to_jsonb(old) - 'apart' - 'updated_at' - 'fuseau' - 'family_id' - 'bebe_id';
  b jsonb := to_jsonb(new) - 'apart' - 'updated_at' - 'fuseau' - 'family_id' - 'bebe_id';
begin
  new.updated_at := now();
  if a is distinct from b then
    insert into public.nuit_changements(family_id, bebe_id, par, avant, apres) values (new.family_id, new.bebe_id, private.my_member(new.family_id), a, b);
    delete from public.nuit_changements c where c.bebe_id = new.bebe_id
      and c.id not in (select x.id from public.nuit_changements x where x.bebe_id = new.bebe_id order by x.at desc limit 30);
  end if;
  return new;
end;
$$;

create or replace function private.nuits_prevenir() returns trigger language plpgsql security definer set search_path = '' as $$
declare v_par uuid := private.my_member(new.family_id); p uuid; v_avant uuid; v_apres uuid; v_soir text;
begin
  if v_par is null then return null; end if;
  foreach p in array new.parents loop
    continue when p = v_par;
    if tg_op = 'INSERT' then perform private.nuits_dire(new.bebe_id, p, v_par, 'partage');
    elsif not (p = any (old.parents)) then perform private.nuits_dire(new.bebe_id, p, v_par, 'partage');
    elsif (old.debut, old.releve, old.fin) is distinct from (new.debut, new.releve, new.fin) then
      perform private.nuits_dire(new.bebe_id, p, v_par, 'heures', jsonb_build_object('debut', old.debut, 'releve', old.releve, 'fin', old.fin));
    elsif old.apart is distinct from new.apart then
      -- quelqu'un d'autre veille cette nuit (ou le planning revient) : l'autre parent le sait tout de suite
      select z.soir::text into v_soir from private.nuit_de(new) z;
      if (old.apart -> v_soir) is distinct from (new.apart -> v_soir) then perform private.nuits_dire(new.bebe_id, p, v_par, 'apart'); end if;
    else
      select z.premier into v_avant from private.nuit_de(old) z; select z.premier into v_apres from private.nuit_de(new) z;
      if v_avant is distinct from v_apres then perform private.nuits_dire(new.bebe_id, p, v_par, 'tour'); end if;
    end if;
  end loop;
  return null;
exception when others then return null;
end; $$;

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
      elsif s.en_cours and s.premier is distinct from s.second and (s.minute - s.releve + 1440) % 1440 < 15 and exists (select 1 from public.members x join public.reglages_notifications r on r.user_id = x.user_id where x.id = s.second and r.relais) then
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

create or replace function private.widget_nuits(p_family uuid, p_me uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'v', 1,
    'moi', p_me,
    'bebes', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', b.id, 'n', b.display_name, 'c', b.color,
        'debut', n.debut, 'releve', n.releve, 'fin', n.fin,
        'premier', n.premier, 'ref', n.ref, 'repas', n.repas, 'fuseau', n.fuseau,
        -- les parents, dans l'ordre ; « la » : encore dans la maison. Un parent seul : une place vide à côté de lui, comme quand
        -- l'autre a quitté la maison ; les widgets déjà installés savent alors qu'il n'y a ni tour ni relais
        'parents', (
          select jsonb_agg(jsonb_build_object('id', p.id, 'n', coalesce(m.display_name, ''), 'c', coalesce(m.color, 'lavande'), 'la', m.id is not null) order by p.rang)
          from unnest(n.parents) with ordinality p(id, rang)
          left join public.members m on m.id = p.id and m.family_id = n.family_id
        ) || case when cardinality(n.parents) = 1 then jsonb_build_array(jsonb_build_object('id', '', 'n', '', 'c', 'lavande', 'la', false)) else '[]'::jsonb end,
        -- les heures d'avant, changées depuis deux jours : la nuit en cours garde les siennes (src/lib/nuits.ts)
        -- les nuits à part, depuis avant-hier, et ceux qui y veillent sans partager ces nuits (un prénom, ou un proche de la maison)
        'apart', (select coalesce(jsonb_object_agg(x.key, x.value), '{}'::jsonb) from jsonb_each(n.apart) x where x.key >= (current_date - 2)::text),
        'autres', (
          select coalesce(jsonb_agg(distinct jsonb_build_object('id', q.id, 'n', replace(private.nuit_nom(q.id), ' ', E'\u00a0'), 'c', coalesce(m.color, 'peche'), 'la', true)), '[]'::jsonb)
          from jsonb_each(n.apart) x, lateral jsonb_array_elements_text(x.value) q(id)
          left join public.members m on m.id = private.nuit_membre(q.id)
          where x.key >= (current_date - 2)::text and not (q.id = any (n.parents::text[]))
        ),
        'changements', coalesce((
          select jsonb_agg(jsonb_build_object('at', c.at, 'debut', (c.avant ->> 'debut')::int, 'releve', (c.avant ->> 'releve')::int, 'fin', (c.avant ->> 'fin')::int) order by c.at desc)
          from public.nuit_changements c where c.bebe_id = n.bebe_id and c.family_id = n.family_id and c.at > now() - interval '48 hours'
        ), '[]'::jsonb),
        'reveils', coalesce((
          select jsonb_agg(jsonb_build_object('id', r.id, 'k', r.kind, 'c', r.cote, 'at', r.at, 'de', r.member_id) order by r.at desc)
          from (select * from public.nuit_reveils v where v.bebe_id = n.bebe_id and v.family_id = n.family_id and v.at > now() - interval '40 hours' order by v.at desc limit 80) r
        ), '[]'::jsonb)
      ) order by b.joined_at, b.id)
      from public.nuits n
      join public.members b on b.id = n.bebe_id and b.family_id = n.family_id
      where n.family_id = p_family and p_me = any(n.parents)
    ), '[]'::jsonb)
  )
$$;

CREATE OR REPLACE FUNCTION public.notification_nuits_a_envoyer(p_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v private.nuits_avis; n public.nuits; s record; v_user uuid; b text; o text; t text; c text; ce text; v_cle text; v_autre uuid; ch int; v_ici boolean; x jsonb; e boolean; n1 text; n2 text; m1 boolean; m2 boolean;
begin
  select * into v from private.nuits_avis where id = p_id and created_at > now() - interval '10 minutes';
  if v.id is null then return '[]'; end if;
  select * into n from public.nuits where bebe_id = v.bebe;
  if n.bebe_id is null or not (v.a = any (n.parents)) then return '[]'; end if;
  select user_id into v_user from public.members where id = v.a;
  if v_user is null or exists (select 1 from public.reglages_notifications r where r.user_id = v_user and not r.nuits) then return '[]'; end if;
  if v.quoi = 'relais' and not exists (select 1 from public.reglages_notifications r where r.user_id = v_user and r.relais) then return '[]'; end if;
  v_autre := case when n.parents[1] = v.a then n.parents[2] else n.parents[1] end;
  select split_part(btrim(display_name), ' ', 1) into o from public.members where id = v_autre;
  select * into s from private.nuit_de(n);
  -- la nuit arrangée à part (Elisa, 31 déc. : « si mamie est à la maison ») : on nomme ceux qui veillent vraiment
  x := n.apart -> s.soir::text;
  e := x is not null and x ->> 0 = x ->> 1;
  n1 := private.nuit_nom(coalesce(x ->> 0, s.premier::text)); n2 := private.nuit_nom(coalesce(x ->> 1, s.second::text));
  m1 := s.premier is not distinct from v.a; m2 := s.second is not distinct from v.a;
  -- l'autre parent n'est plus dans la maison : plus de relais à annoncer (sauf si quelqu'un veille avant moi cette nuit)
  if o is null and not (v.quoi = 'relais' and x is not null) then return '[]'; end if;
  -- il dort dans son autre maison : personne ne veille ici cette nuit, il n'y a ni tour ni relais à annoncer
  v_ici := private.deux_ici(n.bebe_id, s.soir);
  if not v_ici and v.quoi in ('soir','relais','tour','apart') then return '[]'; end if;
  -- des jumeaux, avec les mêmes heures et le même tour : une seule notification le soir
  if v.quoi in ('soir','relais') then
    select string_agg(x.nom, ' et ' order by x.nom) into b from (select split_part(btrim(m.display_name), ' ', 1) nom from public.nuits k join public.members m on m.id = k.bebe_id
      where k.family_id = n.family_id and k.parents @> n.parents and (k.apart -> s.soir::text) is not distinct from x and (k.debut, k.releve) = (n.debut, n.releve) and (select z.premier from private.nuit_de(k) z) is not distinct from s.premier and private.deux_ici(k.bebe_id, s.soir)) x;
  else select split_part(btrim(display_name), ' ', 1) into b from public.members where id = v.bebe; end if;
  v_cle := case when v.quoi in ('soir','relais') then 'nuits:' || v.quoi || ':' || v.a || ':' || s.soir || ':' || n.debut || ':' || n.releve else 'nuits:' || p_id end;
  insert into private.notifications_envoyees (cle) values (v_cle) on conflict do nothing;
  if not found then return '[]'; end if;
  ce := case when s.en_cours then 'Cette nuit' else 'Ce soir' end;
  if v.quoi = 'partage' then
    t := o || ' partage les nuits avec toi';
    c := 'Vous veillez à tour de rôle.' || case when not v_ici then '' when s.premier = v.a then ' ' || ce || ', tu veilles sur ' || b || ' en premier.' else ' ' || ce || ', ' || o || ' veille sur ' || b || ' en premier.' end;
  elsif v.quoi = 'heures' then
    ch := ((v.avant ->> 'debut')::int <> n.debut)::int + ((v.avant ->> 'releve')::int <> n.releve)::int + ((v.avant ->> 'fin')::int <> n.fin)::int;
    if ch <> 1 then
      t := o || ' a modifié les horaires pour ' || b;
      c := 'Dès la prochaine nuit, vous veillez de ' || private.dit_heure(n.debut) || ' à ' || private.dit_heure(n.fin) || ', avec un relais à ' || private.dit_heure(n.releve) || '.';
    elsif (v.avant ->> 'releve')::int <> n.releve then
      t := o || ' a décalé le relais'; c := 'Dès la prochaine nuit, le relais pour ' || b || ' se fera à ' || private.dit_heure(n.releve) || '.';
    elsif (v.avant ->> 'debut')::int <> n.debut then
      t := o || ' a modifié le début de nuit'; c := 'Pour ' || b || ', la prochaine nuit commencera à ' || private.dit_heure(n.debut) || '.';
    else
      t := o || ' a modifié la fin de nuit'; c := 'Pour ' || b || ', la prochaine nuit se terminera à ' || private.dit_heure(n.fin) || '.';
    end if;
  elsif v.quoi = 'relais' then
    t := 'C’est à toi de veiller sur ' || b;
    c := n1 || ' veillait jusqu’ici. À toi jusqu’à ' || private.dit_heure(s.fin) || '.';
  elsif v.quoi = 'apart' or (v.quoi = 'soir' and x is not null) then
    if v.quoi = 'apart' then t := o || case when s.en_cours then ' a changé les tours de cette nuit' else ' a changé les tours de ce soir' end;
    elsif e then t := case when m1 then ce || ', tu veilles sur ' || b else ce || ', ' || n1 || ' veille sur ' || b end;
    else t := case when m1 then ce || ', tu commences' else ce || ', ' || n1 || ' commence' end; end if;
    if e and v.quoi = 'soir' then c := 'Toute la nuit, jusqu’à ' || private.dit_heure(s.fin) || '.';
    elsif e then c := case when m1 then 'Tu veilles sur ' || b || ' toute la nuit.' else n1 || ' veille sur ' || b || ' toute la nuit.' end;
    elsif m1 then c := 'Tu veilles sur ' || b || ' jusqu’à ' || private.dit_heure(s.releve) || '. ' || n2 || ' prend ensuite le relais.';
    else c := n1 || ' veille sur ' || b || ' jusqu’à ' || private.dit_heure(s.releve) || '. ' || case when m2 then 'Tu prends le relais à ' || private.dit_heure(s.releve) || '.' else n2 || ' prend ensuite le relais.' end; end if;
  elsif v.quoi = 'tour' and s.en_cours then
    -- les tours changent en pleine nuit : c'est à lui tout de suite, ou l'autre veille et il prendra (ou a déjà pris) son tour
    if s.veille = v.a then t := 'À toi de veiller sur ' || b || ' maintenant'; c := o || ' vient d’inverser vos tours pour cette nuit.';
    else t := o || ' a inversé vos tours'; c := o || ' veille sur ' || b || case when s.second = v.a then '. Tu prends le relais à ' || private.dit_heure(s.releve) || '.' else ' jusqu’à ' || private.dit_heure(s.fin) || '.' end; end if;
  elsif s.premier = v.a then
    t := ce || ', tu commences';
    c := case when v.quoi = 'tour' then o || ' a inversé vos tours pour veiller sur ' || b || '.' else 'Tu veilles sur ' || b || ' jusqu’à ' || private.dit_heure(s.releve) || '. ' || o || ' prend ensuite le relais.' end;
  elsif v.quoi = 'tour' then
    t := o || ' a inversé vos tours'; c := ce || ', ' || o || ' veille sur ' || b || ' en premier.';
  else
    t := ce || ', ' || o || ' commence'; c := 'Tu prends le relais à ' || private.dit_heure(s.releve) || ' pour veiller sur ' || b || '.';
  end if;
  return jsonb_build_array(jsonb_build_object(
    'titre', t, 'corps', c, 'fil', 'nuits-' || n.bebe_id,
    'remplace', case when v.quoi in ('tour','soir','apart') then 'nuits-' || n.bebe_id || '-tour' when v.quoi = 'heures' then 'nuits-' || n.bebe_id || '-heures' end,
    -- la nuit, on ne réveille pas celui qui dort : elle l'attend sans un bruit (sauf si c'est à lui de veiller)
    'silencieux', s.en_cours and s.veille is distinct from v.a,
    -- ses widgets et l'écran verrouillé se remettent à jour
    'rafraichir', true,
    'ouvrir', jsonb_build_object('ecran', 'nuits', 'maison', n.family_id::text, 'enfant', n.bebe_id::text),
    'appareils', (select coalesce(jsonb_agg(jsonb_build_object('jeton', ap.jeton, 'bac_a_sable', ap.bac_a_sable)), '[]'::jsonb) from public.appareils ap where ap.user_id = v_user)));
end; $function$;
