-- Le compagnon dans son widget (Elisa, 27 déc. : « il peut pas y avoir plusieurs boutons, genre caresser, donner à manger,
-- jouer, brosser ? ») : les gestes de sa page, depuis l'écran d'accueil. Les mêmes fonctions que l'appli, donc les mêmes règles :
-- une étoile par geste et par jour, un seul repas par jour pour toute la maison, seulement les jouets qu'on a.

-- ce que le widget sait de lui : en plus, son repas du jour, les croquettes, les jouets, et les gestes que j'ai déjà faits aujourd'hui
-- (le widget réagit avant la réponse du serveur : il compte comme lui)
create or replace function private.widget_compagnon(p_family uuid, p_me uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'e', p.species, 'n', p.name, 'a', p.love, 'tenue', p.outfit,
    'friandises', coalesce((select s.qty from public.family_stock s where s.family_id = p_family and s.item_key = 'friandises'), 0),
    'repas', exists (select 1 from public.house_care h where h.family_id = p_family and h.item_key = 'compagnon'
      and h.day = (now() at time zone 'Europe/Paris')::date),
    'croquettes', coalesce((select f.food from public.families f where f.id = p_family), 0),
    'jouets', (select coalesce(jsonb_agg(i.item_key order by i.item_key), '[]'::jsonb) from public.shop_items i where i.family_id = p_family and i.item_key like 'jeu:%'),
    'faits', (select coalesce(jsonb_agg(distinct case l.reason when 'brossage' then 'brosse' else l.reason end), '[]'::jsonb) from public.star_log l
      where l.member_id = p_me and l.reason in ('caresse', 'jeu', 'brossage')
        and l.created_at >= ((now() at time zone 'Europe/Paris')::date)::timestamp at time zone 'Europe/Paris')
  )
  from public.pets p where p.family_id = p_family
$$;
revoke all on function private.widget_compagnon(uuid, uuid) from public, anon, authenticated;

-- l'état des widgets passe par là (le reste de la fonction ne bouge pas)
do $migration$
declare
  definition text := pg_get_functiondef('private.widget_etat_base(uuid,uuid)'::regprocedure);
  a integer := position('    ''compagnon'', (' in definition);
  b integer := position('    ''sondage'', (' in definition);
begin
  if position('private.widget_compagnon(' in definition) > 0 then return; end if;
  if a = 0 or b < a then raise exception 'widget_etat_base a changé'; end if;
  execute left(definition, a - 1) || '    ''compagnon'', private.widget_compagnon(p_family, p_me),' || chr(10) || substr(definition, b);
end;
$migration$;

-- un geste envoyé deux fois (iOS a endormi le widget avant la réponse, il renvoie) ne compte qu'une fois : les vingt derniers de
-- ce téléphone, l'heure du toucher faisant numéro
alter table private.widget_keys add column if not exists soins bigint[] not null default '{}';

-- les gestes : « soin », avec lequel et son numéro (la friandise garde aussi sa propre action, les widgets d'avant s'en servent)
do $migration$
declare
  definition text := pg_get_functiondef('public.widget_agir(text,text,jsonb)'::regprocedure);
  a integer := position('  elsif p_action = ''vote'' then' in definition);
begin
  if a = 0 then raise exception 'widget_agir a changé'; end if;
  if position('p_action = ''soin''' in definition) > 0 then return; end if;
  execute left(definition, a - 1) || $b$  elsif p_action = 'soin' then
    v_txt := a ->> 'g';
    v_fait := true;
    if a ->> 'n' is not null then
      update private.widget_keys w
        set soins = (w.soins || (a ->> 'n')::bigint)[greatest(1, cardinality(w.soins) - 18):]
        where w.key_hash = k.key_hash and not (a ->> 'n')::bigint = any (w.soins);
      v_fait := found;
    end if;
    if v_fait then
      if v_txt = 'caresse' then perform public.pet_animal(k.family_id, 'compagnon');
      elsif v_txt = 'brosse' then perform public.brush_pet(k.family_id);
      elsif v_txt = 'jeu' then perform public.play_pet(k.family_id, coalesce(a ->> 'j', ''));
      elsif v_txt = 'repas' then perform public.care_item(k.family_id, 'compagnon');
      elsif v_txt = 'friandise' then perform public.give_treat(k.family_id);
      else raise exception 'ACTION_INCONNUE';
      end if;
    end if;

$b$ || substr(definition, a);
end;
$migration$;
