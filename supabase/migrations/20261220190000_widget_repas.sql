-- NIDOO — « Repas de la semaine » (Elisa, 20 déc. : « un widget aussi courses / semaine des menus ») : l'état des widgets
-- dit aussi les menus d'aujourd'hui à dans six jours (heure de Paris), avec le nom et l'émoji de chaque plat : une recette de
-- Nidoo, une recette ajoutée par la famille, ou un simple mot (« Restes », « Chez Mamie »). Comme dans l'appli (menus.tsx :
-- le nom de la recette d'abord, puis le mot).

-- Les recettes de Nidoo (src/lib/recettesDonnees.ts) : le widget ne connaît pas le catalogue de l'appli. Lignes écrites par
-- scripts/recettes_widget_sql.mjs ; tests/widgetRepas.test.mjs dit quand elles ne suivent plus l'appli.
create or replace function private.recette_nidoo(p_id text) returns table (nom text, emoji text)
language sql immutable set search_path = '' as $$
  select v.nom, v.emoji from (values
    ('Q01', 'Pâtes bolognaise', '🍝'),
    ('Q02', 'Carbonara', '🍝'),
    ('Q03', 'Gratin de pâtes au jambon', '🧀'),
    ('Q04', 'Hachis parmentier', '🥔'),
    ('Q05', 'Quiche lorraine', '🥧'),
    ('Q06', 'Croque-monsieur', '🥪'),
    ('Q07', 'Omelette aux champignons', '🍳'),
    ('Q08', 'Poulet rôti et pommes de terre', '🍗'),
    ('Q09', 'Poulet au curry et riz', '🍛'),
    ('Q10', 'Chili con carne', '🌶️'),
    ('Q11', 'Lasagnes bolognaise', '🍝'),
    ('Q12', 'Risotto aux champignons', '🍚'),
    ('Q13', 'Riz cantonais', '🍚'),
    ('Q14', 'Saumon en papillote et riz', '🐟'),
    ('Q15', 'Poisson pané maison et purée', '🐟'),
    ('Q16', 'Soupe de légumes', '🥣'),
    ('Q17', 'Velouté de potiron', '🥣'),
    ('Q18', 'Salade niçoise', '🥗'),
    ('Q19', 'Taboulé', '🥗'),
    ('Q20', 'Tarte à la tomate', '🍅'),
    ('Q21', 'Wraps poulet-crudités', '🌯'),
    ('Q22', 'Tacos au bœuf', '🌮'),
    ('Q23', 'Burgers maison et frites', '🍔'),
    ('Q24', 'Pizza maison jambon-champignons', '🍕'),
    ('Q25', 'Gratin dauphinois', '🥔'),
    ('Q26', 'Endives au jambon', '🥬'),
    ('Q27', 'Lentilles-saucisses', '🍲'),
    ('Q28', 'Cake salé jambon-olives', '🍞'),
    ('Q29', 'Galettes complètes', '🍳'),
    ('W01', 'Couscous poulet-merguez', '🍲'),
    ('W02', 'Tajine poulet, citron et olives', '🍋'),
    ('W03', 'Blanquette de veau', '🍲'),
    ('W04', 'Bœuf bourguignon', '🍲'),
    ('W05', 'Pot-au-feu', '🍲'),
    ('W06', 'Bœuf carottes', '🥕'),
    ('W07', 'Tartiflette', '🧀'),
    ('W08', 'Raclette', '🧀'),
    ('W09', 'Fondue savoyarde', '🫕'),
    ('W10', 'Choucroute garnie', '🥬'),
    ('W11', 'Moules-frites', '🦪'),
    ('W12', 'Paella', '🥘'),
    ('W13', 'Cassoulet', '🫘'),
    ('D01', 'Crêpes', '🥞'),
    ('D02', 'Gaufres', '🧇'),
    ('D03', 'Gâteau au chocolat', '🍫'),
    ('D04', 'Gâteau au yaourt', '🍰'),
    ('D05', 'Cookies', '🍪'),
    ('D06', 'Crumble aux pommes', '🍏'),
    ('D07', 'Tarte aux pommes', '🥧'),
    ('D08', 'Tiramisu', '🍰'),
    ('D09', 'Mousse au chocolat', '🍫'),
    ('D10', 'Riz au lait', '🍚'),
    ('D11', 'Pancakes', '🥞'),
    ('D12', 'Galette des rois', '👑'),
    ('D13', 'Clafoutis aux cerises', '🍒'),
    ('F01', 'Chapon aux marrons', '🎄'),
    ('F02', 'Bûche au chocolat', '🎄'),
    ('F03', 'Gigot d’agneau et flageolets', '🐣'),
    ('F04', 'Brunch', '🥐'),
    ('F05', 'Apéro dînatoire', '🥂'),
    ('F06', 'Goûter d’anniversaire', '🎂'),
    ('E01', 'Foie gras et pain d’épices', '🍞'),
    ('E02', 'Huîtres', '🦪'),
    ('E03', 'Saumon fumé et blinis', '🐟'),
    ('E04', 'Verrines avocat-crevettes', '🥑'),
    ('E05', 'Toasts de fête', '🥂'),
    ('E06', 'Gougères au comté', '🧀'),
    ('E07', 'Feuilletés aux saucisses', '🥐'),
    ('E08', 'Œufs mimosa', '🥚'),
    ('E09', 'Velouté de châtaignes', '🌰'),
    ('E10', 'Salade de chèvre chaud', '🥗'),
    ('E11', 'Champignons farcis', '🍄'),
    ('Q30', 'Gratin de courgettes', '🥒'),
    ('Q31', 'Gnocchis crème et lardons', '🥟'),
    ('Q32', 'Dahl de lentilles corail', '🍛'),
    ('Q33', 'Nuggets de poulet maison', '🍗'),
    ('Q34', 'Pâtes au saumon', '🍝'),
    ('Q35', 'Ratatouille', '🍆'),
    ('Q36', 'Salade de pâtes', '🥗'),
    ('Q37', 'Pâtes au pesto', '🌿'),
    ('Q38', 'Escalopes de dinde à la crème', '🍗'),
    ('Q39', 'Gratin de chou-fleur', '🥦'),
    ('Q40', 'Quiche aux poireaux', '🥧'),
    ('Q41', 'Hot-dogs momies', '🌭'),
    ('Q42', 'Tomates farcies', '🍅'),
    ('Q43', 'Poivrons farcis au bœuf', '🫑'),
    ('Q44', 'Courgettes farcies', '🥒'),
    ('Q45', 'Pommes de terre farcies', '🥔'),
    ('Q46', 'Aubergines farcies', '🍆'),
    ('Q47', 'Cannellonis au bœuf', '🍝'),
    ('W14', 'Poulet basquaise', '🫑'),
    ('W15', 'Rougail saucisses', '🌶️'),
    ('W16', 'Poulet à la crème et aux champignons', '🍄'),
    ('W17', 'Parmentier de canard', '🦆'),
    ('W18', 'Soupe à l’oignon gratinée', '🧅'),
    ('W19', 'Rôti de bœuf et pommes grenaille', '🥩'),
    ('W20', 'Petits farcis niçois', '🫑'),
    ('W21', 'Chou farci', '🥬'),
    ('F07', 'Dinde farcie aux marrons', '🦃'),
    ('F08', 'Saumon en croûte', '🐟'),
    ('F09', 'Filet mignon en croûte', '🥩'),
    ('F10', 'Magrets de canard au miel', '🦆'),
    ('F11', 'Coquilles Saint-Jacques', '🐚'),
    ('F12', 'Épaule d’agneau confite', '🍖'),
    ('F13', 'Fondue bourguignonne', '🫕'),
    ('F14', 'Dinde farcie aux pommes', '🦃'),
    ('D14', 'Bûche aux marrons', '🌰'),
    ('D15', 'Truffes au chocolat', '🍫'),
    ('D16', 'Pain d’épices maison', '🍯'),
    ('D17', 'Sablés de Noël', '⭐'),
    ('D18', 'Chocolat chaud', '☕'),
    ('D19', 'Brioche des rois', '👑'),
    ('D20', 'Galette poires-chocolat', '🍐'),
    ('D28', 'Galette pomme-frangipane', '🍏'),
    ('D21', 'Salade de fruits exotiques', '🥭'),
    ('D22', 'Profiteroles', '🍨'),
    ('D23', 'Beignets de carnaval', '🎭'),
    ('D24', 'Cœurs coulants au chocolat', '🍫'),
    ('D25', 'Charlotte aux fraises', '🍓'),
    ('D26', 'Nid de Pâques au chocolat', '🐣'),
    ('D27', 'Muffins au chocolat', '🧁'),
    ('MA1', 'Harira', '🥣'),
    ('MA2', 'Pastilla au poulet', '🥧'),
    ('MA3', 'Tajine de kefta aux œufs', '🍳'),
    ('DZ1', 'Chorba frik', '🥣'),
    ('DZ2', 'Loubia', '🫘'),
    ('DZ3', 'Bourek à la viande', '🥟'),
    ('DZ4', 'Dolma de courgettes', '🥒'),
    ('TN1', 'Bricks à l’œuf et au thon', '🥟'),
    ('TN2', 'Ojja aux merguez', '🍳'),
    ('TN3', 'Chakchouka', '🫑'),
    ('FR1', 'Coq au vin', '🍲'),
    ('FR2', 'Navarin d’agneau', '🍲'),
    ('FR3', 'Steak-frites', '🥩'),
    ('BE1', 'Carbonnade flamande', '🍲'),
    ('BE2', 'Waterzooi de poulet', '🍲'),
    ('BE3', 'Boulets à la liégeoise', '🍖'),
    ('DE1', 'Currywurst', '🌭'),
    ('DE2', 'Escalope panée façon schnitzel', '🥩'),
    ('CI1', 'Garba (attiéké et thon)', '🐟'),
    ('CI2', 'Kedjenou de poulet', '🍗'),
    ('CI3', 'Alloco et poulet braisé', '🍌'),
    ('CD1', 'Poulet à la moambé', '🥜'),
    ('CD2', 'Pondu (saka-saka)', '🥬'),
    ('SN1', 'Poulet yassa', '🍋'),
    ('SN2', 'Thiéboudienne', '🐟'),
    ('SN3', 'Mafé', '🥜'),
    ('US1', 'Mac and cheese', '🧀'),
    ('US2', 'Brownies', '🍫'),
    ('US3', 'Travers de porc barbecue', '🍖'),
    ('UK1', 'Fish and chips', '🐟'),
    ('AR1', 'Empanadas', '🥟'),
    ('BR1', 'Feijoada', '🫘'),
    ('MX1', 'Fajitas au poulet', '🌮'),
    ('VN1', 'Nems au porc', '🥢'),
    ('VN2', 'Bo bun', '🍜'),
    ('IN1', 'Poulet tikka masala', '🍛'),
    ('TH1', 'Pad thaï aux crevettes', '🍜'),
    ('ES1', 'Tortilla espagnole', '🍳'),
    ('L01', 'Barbecue', '🔥'),
    ('L02', 'Pique-nique', '🧺'),
    ('L03', 'Petit-déjeuner', '🥐'),
    ('L04', 'Goûter', '🍪'),
    ('L05', 'Smoothies', '🥤'),
    ('L06', 'Bébé', '🍼')
  ) as v(id, nom, emoji)
  where v.id = p_id
$$;
revoke all on function private.recette_nidoo(text) from public, anon, authenticated;

-- Les plats de la semaine, dans l'ordre (le midi avant le soir) : toute la famille voit les menus (menus_lire).
create or replace function private.widget_menus(p_family uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', m.id, 'j', m.jour, 'r', m.repas,
      't', coalesce(a.nom, n.nom, m.titre), 'e', coalesce(a.emoji, n.emoji)
    ) order by m.jour, m.repas, m.ordre), '[]'::jsonb)
  from public.menus m
  left join lateral (
    select nullif(x.recette->>'nom', '') as nom, nullif(x.recette->>'emoji', '') as emoji
    from public.recettes_ajoutees x
    where m.recette is not null and x.family_id = m.family_id and x.recette->>'id' = m.recette
    limit 1
  ) a on true
  left join lateral private.recette_nidoo(m.recette) n on true
  where m.family_id = p_family
    and m.jour between (now() at time zone 'Europe/Paris')::date and (now() at time zone 'Europe/Paris')::date + 6
$$;
revoke all on function private.widget_menus(uuid) from public, anon, authenticated;

-- L'état des widgets : le même qu'avant (20261220102000_widget_serie.sql), et les menus.
create or replace function private.widget_etat(p_family uuid, p_me uuid)
 returns jsonb
 language sql
 stable security definer
 set search_path to ''
as $function$
  select private.widget_etat_lieux(p_family, p_me) || jsonb_build_object('photo', (
    select jsonb_build_object('id', ph.id, 'de', ph.member_id, 'q', ph.created_at, 'd', ph.challenge, 'l', ph.body)
    from private.widget_photo_de(p_family) ph where ph.id is not null
  )) || jsonb_build_object('liste', (
    select coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'k', i.kind, 't', i.title, 'p', i.assigned_to) order by i.created_at), '[]'::jsonb)
    from (
      select * from public.list_items i
      where i.family_id = p_family and not i.done
        and (i.visibilite = 'famille' or (p_me in (i.created_by, i.assigned_to) or p_me = any (i.aussi_a)) or (i.visibilite = 'selection' and p_me = any (i.visible_par)))
      order by i.created_at limit 40
    ) i
  )) || jsonb_build_object('potager', private.widget_potager(p_family, p_me))
     || jsonb_build_object('serie', private.widget_serie(p_me))
     || jsonb_build_object('menus', private.widget_menus(p_family));
$function$;
