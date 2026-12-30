// « Il a pas compris et c'est en anglais », « il a pas compris le with », « le coriandre citron sur la même ligne » (Elisa, 27 déc., trois vidéos
// TikTok) : une recette étrangère se lit dans la langue du téléphone, une liste de repas n'est pas une recette, et un lien se range tout
// seul. Les légendes sont inventées, sur le modèle de vraies vidéos.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'
import { alimentsDits, dictionnaire } from '../scripts/langues-dico.mjs'
const X = await loadTs('tests/lectureEtrangere.entree.ts'), M = await loadTs('src/lib/menus.ts', { sansReact: true })
const T = (x) => ({ site: 'tiktok.com', lien: 'https://www.tiktok.com/@a/video/1', titre: '', auteur: '', image: null, legende: '', paroles: '', lieu: null, page: '', adresse: '', recette: null, produit: null, endroit: null, evenement: null, ...x })
const table = alimentsDits(), COL = ['en', 'es', 'pt', 'it', 'de']
const telephone = (l) => { const d = l === 'fr' ? null : dictionnaire(l); X.reglerLecture({ langue: l, dit: d ? (x) => d[x] ?? null : (x) => x, mots: Object.fromEntries(['es', 'pt', 'it', 'de'].map((c) => [c, X.lexiqueDe(c, (f) => table[f[0].toUpperCase() + f.slice(1)]?.[COL.indexOf(c)] || null).vers])) }) }
telephone('fr')
const noms = (r) => r.ingredients.map((i) => i.nom.replace(/’/g, "'"))
const lire = (legende, plus = {}) => X.recetteDuLien(T({ legende, ...plus }))

test('les plats anglais se disent en français, « w/ » compris', () => {
  for (const [en, fr] of [
    ['Garlic Butter Chicken Bites w/ Creamy Lemon Orzo', "Bouchées de poulet au beurre à l'ail avec de l'orzo crémeux au citron"],
    ['Loaded hot honey turkey sweet potatoes', 'Patates douces garnies à la dinde et au miel pimenté'],
    ['Crispy Parmesan Salmon', 'Saumon croustillant au parmesan'], ['Mushroom Risotto', 'Risotto aux champignons'],
    ['Salmon, Rice & Broccoli', 'Saumon, riz et brocoli'], ['Beef stew without potatoes', 'Ragoût de bœuf sans pommes de terre'],
  ]) assert.equal(X.platAnglais(en)?.replace(/’/g, "'"), fr)
  // un seul mot inconnu : on garde tout comme c'est écrit
  assert.equal(X.platAnglais('Grandma Rosie chicken'), null)
  assert.equal(X.platPour('Grandma Rosie chicken', 'en'), 'Grandma Rosie chicken')
})

test('une recette anglaise : chaque ingrédient, sa mesure, et rien de perdu', () => {
  for (const legende of ['Loaded hot honey turkey sweet potato 🍠\n\nThe simplest meals are the best 🤌\n\n- roasted sweet potato\n- grated parmesan\n- smoky paprika seasoned 5% beef mince\n- 2 tbsp cottage cheese\n- half an avocado, sliced\n- salsa\n- hot honey\n\n#highproteindinner',
    'Loaded hot honey turkey sweet potato 🍠 The simplest meals are the best 🤌 - roasted sweet potato - grated parmesan - smoky paprika seasoned 5% beef mince - 2 tbsp cottage cheese - half an avocado, sliced - salsa - hot honey #highproteindinner']) {
    const r = lire(legende)
    assert.deepEqual(noms(r), ['Patate douce rôtie', 'Parmesan râpé', 'Bœuf haché 5 %', 'Paprika fumé', 'Fromage cottage', 'Avocat', 'Salsa', 'Miel pimenté'])
    assert.deepEqual([r.ingredients[4].qty, r.ingredients[4].unit, r.ingredients[5].qty], [2, 'cas', 0.5])
    assert.equal(r.nom, 'Patate douce garnie à la dinde et au miel pimenté')
    const l = X.lectureDuLien(T({ legende }), 'courses')
    assert.equal(l.pour, 'courses')
    // au magasin, une patate douce rôtie est une patate douce
    assert.equal(l.articles[0].nom, 'Patate douce')
  }
})

test('les gestes anglais restent des gestes, dans leurs mots ; les tasses deviennent des grammes', () => {
  const r = lire('Creamy garlic chicken 🍗\nServes 2\nIngredients:\n- 2 chicken breasts\n- 1 cup heavy cream\n- 3 cloves garlic, minced\n- 1/2 cup parmesan\n- 1 can chickpeas, drained and rinsed\n- 2 tbsp TJ’s umami dust\nMethod:\n1. Season the chicken with salt.\n2. Cook for 6 minutes on each side.\nEnjoy! Follow for more')
  assert.deepEqual(noms(r), ['Blancs de poulet', 'Crème liquide', 'Ail', 'Parmesan', 'Pois chiches', 'Tj\'s umami dust'])
  assert.deepEqual(r.ingredients.map((i) => `${i.qty} ${i.unit}`), ['2 pce', '24 cl', '3 gousse', '55 g', '1 boite', '2 cas'])
  assert.deepEqual(r.etapes, ['Season the chicken with salt.', 'Cook for 6 minutes on each side.'])
  assert.equal(r.parts, 2)
})

test('espagnol, italien, portugais, allemand : les produits prennent leur nom d’ici', () => {
  const es = lire('Tortilla de patatas 🥚\nIngredientes:\n- 4 huevos grandes\n- 500 g de patatas\n- 1 cebolla\n- 3 cucharadas de aceite de oliva\n- 200 g de harina de almendras\nPreparación:\n1. Corta las patatas.\n2. Fríe todo 20 minutos.')
  // (« harina de almendras » n'est pas de la farine : on n'en est pas sûr, on garde ses mots)
  assert.deepEqual(noms(es), ['Œufs', 'Pommes de terre', 'Oignon', "Huile d'olive", 'Harina de almendras'])
  assert.equal(es.etapes.length, 2)
  assert.deepEqual(noms(lire('Pasta al limone 🍋\nIngredienti:\n- 320 g di spaghetti\n- 1 limone\n- 2 cucchiai di olio d’oliva\n- sale e pepe q.b.\nProcedimento:\nCuoci la pasta.')), ['Spaghetti', 'Citron', "Huile d'olive", 'Sel', 'Poivre'])
  assert.deepEqual(noms(lire('Kartoffelsuppe 🥔\nZutaten:\n- 1 kg Kartoffeln\n- 1 rote Zwiebel\n- 2 EL Butter\n- Salz und Pfeffer\nZubereitung:\nKoche die Kartoffeln 20 Minuten.')), ['Pommes de terre', 'Oignon rouge', 'Beurre', 'Sel', 'Poivre'])
  assert.equal(lire('Bolo de cenoura 🥕\nIngredientes:\n- 3 cenouras médias\n- 2 xícaras de farinha de trigo\n- 4 ovos\nModo de preparo:\nBata tudo com o óleo.').ingredients[1].qty, 250)
})

test('dans la langue du téléphone : un iPhone en anglais garde ses mots, un iPhone en espagnol lit les siens', () => {
  const l = 'Hot honey beef bowl 🍯\n- 500g beef mince\n- 2 eggs\n- hot honey\n- 1 tbsp soy sauce\n- smoky paprika seasoned 5% beef mince\n- roasted sweet potato\n#dinner with the best sauce'
  telephone('en')
  const en = lire(l), d = dictionnaire('en'), dit = (n) => d[n] ?? n
  assert.equal(en.nom, 'Hot honey beef bowl')
  assert.deepEqual(noms(en).map(dit), [dit('Bœuf haché'), 'Eggs', 'Hot honey', 'Soy sauce', '5% beef mince', dit('Paprika fumé'), 'Roasted sweet potato'])
  telephone('es')
  const e = dictionnaire('es')
  assert.equal(e[lire(l).ingredients[1].nom], 'Huevos')
  // le mot de la vidéo reste à côté de ce que l'appli sait dire
  assert.equal(noms(lire(l))[2], 'Miel (hot honey)')
  telephone('fr')
})

test('une légende d’ici reste d’ici, même avec des mots anglais', () => {
  for (const t of ['One pot rice poulet poivron, le meal prep parfait pour la semaine', 'Cookies aux pépites de chocolat : 200g de farine, 1 œuf, 100g de beurre', 'Le butter chicken de ma mère avec du riz basmati']) assert.equal(X.langueLue(t), 'fr', t)
  assert.equal(X.langueLue('Easy dinner with chicken and rice'), 'en')
})

test('« IDÉES DE RECETTES POUR LA SEMAINE » : des repas, jamais une recette de quatorze ingrédients', () => {
  const plats = '• Saumon grillé, riz & courgettes\n• Dinde rôtie, purée maison & haricots verts\n• Bœuf & carottes express\n• One pot pasta poulet poivron\n• Poulet yassa, oignons & riz'
  for (const t of [T({ titre: 'IDÉES DE RECETTES POUR LA SEMAINE', legende: `🍽️ IDÉES DE RECETTES POUR LA SEMAINE\nSimples et rapides ✨\n${plats}\n\n👉 Des plats faciles pour organiser ses repas sans prise de tête.\n#ideerecette #foodtok` }),
    T({ titre: 'IDÉES DE RECETTES POUR LA SEMAINE', legende: `Simples et rapides ✨ ${plats.replace(/\n/g, ' ')} 👉 Des plats faciles pour organiser ses repas sans prise de tête. #ideerecette` })]) {
    const l = X.lectureDuLien(t, 'courses')
    assert.equal(l.vers, 'plats')
    assert.deepEqual(l.plats.map((p) => p.nom), ['Saumon grillé, riz et courgettes', 'Dinde rôtie, purée maison et haricots verts', 'Bœuf et carottes express', 'One pot pasta poulet poivron', 'Poulet yassa, oignons et riz'])
    assert.equal(X.recetteDuLien(t), null); assert.equal(l.titre, 'Idées de recettes pour la semaine')
    assert.equal(X.photosALire({ ...t, photos: ['a', 'b'] }), false)
  }
  const en = X.lectureDuLien(T({ legende: 'What I eat in a week 🍽️\n- Mediterranean Bowl\n- Crispy Parmesan Chicken\n- Garlic Butter Steak Bites w/Creamy Tomato Orzo\n- Steak, Eggs & Potatoes\n#dinnerideas' }), 'courses')
  assert.equal(en.titre, 'Ce que je mange en une semaine')
  assert.equal(en.vers, 'plats'); assert.equal(en.plats[3].nom, 'Steak, œufs et pommes de terre')
  // les jours dits dans la vidéo
  assert.deepEqual(X.lectureDuLien(T({ legende: 'Menu de la semaine\nLundi : poulet rôti\nMardi : tacos au bœuf\nMercredi : soupe de légumes' }), 'courses').plats, [{ nom: 'Poulet rôti', jour: 0 }, { nom: 'Tacos au bœuf', jour: 1 }, { nom: 'Soupe de légumes', jour: 2 }])
})

test('une vraie recette, une carte de restaurant : pas une liste de repas', () => {
  for (const legende of ['Wrap poulet 🌯\n- galette\n- poulet grillé\n- salade, tomate\n- fromage frais\n- sauce blanche\n#recette', 'Curry express\nIngrédients :\n- pois chiches et épinards\n- lait de coco\n- riz basmati, citron\n- coriandre',
    '3 idées de goûter : Ingrédients : - 200g de farine - 2 œufs - 100g de beurre', 'On a testé ce resto 🍔 on a pris :\n- burger maison\n- frites de patate douce\n- salade César au poulet\n- tiramisu\n#resto']) assert.notEqual(X.lectureDuLien(T({ legende }), 'courses').vers, 'plats', legende)
})

test('« Coriandre / citron » : deux lignes ; « beurre / margarine » et « 1/2 » restent entiers', () => {
  const r = lire('Curry de lentilles 🍛 Ingrédients : - 400g de lentilles - 1/2 oignon - 2 cas de concentré tomate - Coriandre / citron - Beurre / margarine - Beurre VG #curry')
  assert.deepEqual(noms(r), ['Lentilles', 'Oignon', 'Concentré de tomate', 'Coriandre', 'Citron', 'Beurre / margarine', 'Beurre végétal'])
  assert.equal(r.ingredients[1].qty, 0.5)
  assert.equal(X.barres('lait de coco / crème de coco'), 'lait de coco / crème de coco')
})

test('un resto collé dans « Ajouter une recette » : reconnu, jamais une recette faite de son adresse', () => {
  const fr = T({ legende: 'On a testé le nouveau spot italien du 11e 🍝 Pâtes fraîches, ambiance au top ! 📍 Trattoria Lina, 14 rue des Lilas, 75011 Paris #paris' })
  assert.equal(X.lectureDuLien(fr, 'courses').vers, 'resto'); assert.equal(X.recetteDuLien(fr), null)
  const en = T({ legende: 'The best brunch spot in London 🥞 Fluffy pancakes and great coffee 📍 The Lilac Club, 33 Rose St, London #brunch' })
  assert.equal(X.lectureDuLien(en, 'courses').vers, 'resto'); assert.equal(X.envieDuLien(en).titre, 'The Lilac Club')
  // la feuille demande d'abord ce que c'est, et passe la main
  const f = readFileSync(new URL('../src/components/importerRecette.tsx', import.meta.url), 'utf8')
  assert.match(f, /api\.lireLien\(u, 'courses'\)/); assert.match(f, /onAilleurs\(vers, u\) !== false/)
})

test('les idées de repas prennent les prochains repas libres, et gardent leur jour quand il est dit', () => {
  const d = new Date(2026, 11, 27, 10), m = (jour, repas) => ({ id: jour + repas, family_id: 'f', jour, repas, recette: null, titre: 'Déjà là', ordre: 0, portions: null, batch: false, added_by: null })
  const libres = M.creneauxLibres([m('2026-12-28', 'soir')], M.CRENEAUX_DEFAUT, d)
  assert.deepEqual(libres.slice(0, 4), [{ jour: '2026-12-27', repas: 'midi' }, { jour: '2026-12-27', repas: 'soir' }, { jour: '2026-12-29', repas: 'soir' }, { jour: '2026-12-30', repas: 'soir' }])
  assert.equal(M.creneauxLibres([], M.CRENEAUX_DEFAUT, new Date(2026, 11, 27, 13))[0].repas, 'soir')
  const ou = M.placerRepas([{}, null, { jour: 2 }, {}], libres)
  assert.deepEqual(ou.map((c) => c && `${c.jour} ${c.repas}`), ['2026-12-27 midi', null, '2026-12-30 soir', '2026-12-27 soir'])
  // plus de place : on ne pose rien par-dessus
  assert.deepEqual(M.placerRepas([{}, {}], libres.slice(0, 1)).map(Boolean), [true, false])
})

test('une liste de repas, quelle que soit sa façon d’être écrite', () => {
  const p = ['Mediterranean Bowl', 'Parmesan Crusted Chicken with Roasted Potatoes and Green Beans', 'Garlic Butter Steak Bites w/Creamy Tomato Orzo', 'Steak, Eggs & Potatoes']
  const F = [(x) => `- ${x}`, (x, i) => `${i + 1}. ${x}`, (x, i) => `${i + 1}️⃣ ${x}`, (x, i) => `${['🥗', '🍗', '🥩', '🍳'][i]} ${x}`, (x) => x, (x, i) => `Dinner ${i + 1}: ${x}`, (x, i) => `${['Monday', 'Tuesday', 'Wednesday', 'Thursday'][i]}: ${x}`, (x, i) => `${['Breakfast', 'Lunch', 'Dinner', 'Snack'][i]}: ${x}`]
  for (const titre of ['What I ate this week 🍽️', 'Easy high protein dinners', '']) for (const f of F) {
    const legende = `${titre}\n${p.map(f).join('\n')}\n#mealprep #easyrecipes`, l = X.lectureDuLien(T({ legende }), 'courses')
    assert.equal(l.vers, 'plats', legende)
    assert.deepEqual(l.plats.map((x) => x.nom.replace(/’/g, "'")), ['Bowl méditerranéen', 'Poulet pané au parmesan avec des pommes de terre rôties et des haricots verts', "Bouchées de steak au beurre à l'ail avec de l'orzo crémeux à la tomate", 'Steak, œufs et pommes de terre'])
  }
})

test('ce que l’appli ne sait pas dire est marqué, pour la traduction de l’iPhone', () => {
  const en = lire('Creamy garlic chicken 🍗\nIngredients:\n- 2 chicken breasts\n- 1 cup heavy cream\n- 2 tbsp umami dust\nMethod:\n1. Season the chicken with salt.\n2. Bake at 400°F for 20 mins.')
  assert.equal(en.langue, 'en'); assert.equal(en.nomBrut, undefined); assert.equal(en.etapesBrutes, true)
  assert.deepEqual(en.ingredients.map((i) => i.brut), [undefined, undefined, 'umami dust'])
  // un plat italien, un plat français sur un téléphone anglais : leurs noms aussi
  const it = X.lectureDuLien(T({ legende: 'Menu della settimana\n- Pasta al limone con ricotta\n- Pollo al forno con patate\n- Zuppa di ceci e spinaci' }), 'courses')
  assert.equal(it.langue, 'it'); assert.ok(it.plats.every((p) => p.brut))
  telephone('en')
  const fr = X.lectureDuLien(T({ titre: 'Idées de recettes pour la semaine', legende: '• Saumon grillé, riz & courgettes\n• Dinde rôtie, purée maison & haricots verts\n• Bœuf & carottes express' }), 'courses')
  assert.equal(fr.langue, 'fr'); assert.equal(fr.plats[0].brut, 'Saumon grillé, riz et courgettes'); assert.equal(fr.titreBrut, 'Idées de recettes pour la semaine')
  assert.equal(X.recetteDuLien(T({ legende: 'Creamy garlic chicken with rice\n- 2 chicken breasts\n- 1 cup cream\n- 3 cloves garlic' })).langue, undefined)
  telephone('fr')
  assert.equal(X.langueEtrangere('Wrap poulet'), undefined)
})

test('autour de la traduction d’Apple : des mots entiers avant, le ton de l’appli après', () => {
  assert.equal(X.avantTraduction('Season w/ s&p & bake at 400°F for 20 mins.', 'en'), 'Season with salt and pepper and bake at 200°C for 20 minutes.')
  assert.equal(X.avantTraduction('Add 2 tbsp oil and 1 lb of beef.', 'en'), 'Add 2 tablespoons oil and 1 pound of beef.')
  assert.equal(X.avantTraduction('Bake at 180°C for 200 seconds', 'en'), 'Bake at 180°C for 200 seconds')
  for (const [apple, nous] of [['Ajoutez l’ail et la crème, puis laissez mijoter pendant 5 minutes.', 'Ajoute l’ail et la crème, puis laisse mijoter pendant 5 min.'], ['Garnir de persil et servir immédiatement.', 'Garnis de persil et sers immédiatement.'], ['Répétez avec le reste de la pâte.', 'Répète avec le reste de la pâte.'], ['Vous pouvez également utiliser du lait de coco.', 'Tu peux également utiliser du lait de coco.'], ['Ajoutez 2 cuillères à soupe d’huile d’olive.', 'Ajoute 2 c. à soupe d’huile d’olive.']]) assert.equal(X.apresTraduction(apple, 'etape').replace(/’/g, "'"), nous.replace(/’/g, "'"))
  // l'iPhone annonce les deux méthodes ; une appli d'avant ne les a pas, et rien ne s'affiche
  const swift = readFileSync(new URL('../ios/App/App/NidooPlugin.swift', import.meta.url), 'utf8'), ts = readFileSync(new URL('../src/lib/traduction.ts', import.meta.url), 'utf8')
  for (const m of ['traductionEtat', 'traduire']) assert.match(swift, new RegExp(`CAPPluginMethod\\(name: "${m}"`))
  assert.match(ts, /pontSait\('traduire'\)/)
  // tout seul (Elisa : « ça va être automatique ») : la recette arrive traduite, avant de s'afficher
  const srv = readFileSync(new URL('../src/lib/supabaseBackend.ts', import.meta.url), 'utf8')
  assert.match(srv, /recette: await recetteTraduite\(recetteDe\(t, texte\), VOIR_LA_VIDEO\)/); assert.match(srv, /return lectureTraduite\(lectureDe\(t, pour\)\)/)
})

test('le tutoiement : « laisse mijoter », jamais « lais »', () => {
  for (const [v, t] of [['laissez', 'laisse'], ['baissez', 'baisse'], ['graissez', 'graisse'], ['tapissez', 'tapisse'], ['choisissez', 'choisis'], ['épaississez', 'épaissis'], ['répétez', 'répète'], ['levez', 'lève'], ['décongelez', 'décongèle'], ['maintenez', 'maintiens'], ['étendez', 'étends'], ['rabattez', 'rabats'], ['produisez', 'produis'], ['feuilletez', 'feuillette'], ['pressez', 'presse'], ['réservez', 'réserve'], ['liez', 'lie']]) assert.equal(X.tutoyer(v), t)
})

test('le clavier qui se ferme ne fait plus sauter la feuille', () => {
  const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8'), ui = readFileSync(new URL('../src/components/ui.tsx', import.meta.url), 'utf8'), clavier = readFileSync(new URL('../src/lib/useKeyboardViewport.ts', import.meta.url), 'utf8')
  // le haut de la feuille suit --haut-feuille tant que le clavier n'a pas fini de descendre
  assert.match(css, /html\.kb-ouvert \.ios-sheet\.h-\\\[92\\%\\\] \{ height: calc\(100% - var\(--haut-feuille/)
  assert.match(clavier, /--haut-feuille/); assert.match(ui, /cadreBouge < 160/)
})

test('une légende TikTok aplatie avec ingrédients de plusieurs parties et méthode sans deux-points', () => {
  // Recette d'essai : pas de retours à la ligne, titres intermédiaires et quantités au format anglais.
  const legende = 'Chicken au poivre. We cook together on Sunday. Ingredients Chicken 4-5 chicken thighs 1 tsp black pepper ¾ tsp salt 1 tbsp olive oil Creamy Pepper Sauce 1/2 white onion, very finely chopped 3 garlic cloves minced  2 tbsp crushed peppercorns 150 ml chicken stock 100 ml double cream 1 tbsp butter Salt, to taste Extra crushed black pepper, if needed Parsley chopped Crispy Baby Potatoes baby potatoes 1–1½ tbsp olive oil 1/4 tsp rosemary 1 tbsp butter Method Potatoes Boil the potatoes for 6–8 minutes in salted water. Air fry at 190°C for 15 minutes. Chicken Pat the thighs dry, then fry them for 5–7 minutes on each side. Pepper Sauce In the same pan, soften the onion and garlic. Simmer the stock and cream for 3–5 minutes. Return the meat to the sauce. #dinnerideas'
  for (const l of [legende, legende.replace(/ +/g, '  ')]) {
    const r = lire(l), n = noms(r), trouve = (nom) => r.ingredients.find((i) => i.nom === nom)
    assert.equal(r.nom, 'Poulet au poivre')
    assert(n.includes('Hauts de cuisse de poulet'))
    assert(n.includes('Pommes de terre grenaille'))
    assert.deepEqual([trouve('Ail').qty, trouve('Ail').unit], [3, 'gousse'])
    assert.equal(trouve('Bouillon de volaille').qty, 150)
    assert.equal(trouve('Crème liquide').qty, 100)
    assert.equal(trouve('Beurre').qty, 2)
    assert.equal(trouve('Huile d’olive').qty, 2)
    assert(!n.some((x) => /sauce crémeuse|sel au beurre|creamy pepper|method/i.test(x)))
    assert(r.etapes.length >= 5)
    assert(r.etapes.some((x) => /6–8 minutes/.test(x)))
    assert(!r.etapes.some((x) => /^Pepper Sauce|^Chicken Pat|^Suis la vidéo/i.test(x)))
    const v = X.lectureDuLien(T({ legende: l }), 'courses')
    assert.equal(v.pour, 'courses')
    assert.equal(v.nbEtapes, r.etapes.length)
    assert(v.articles.some((x) => /poulet/i.test(x.nom)))
  }
})

test('Recipe sans en-tête Method : reconnaître la liste puis les gestes sans inventer le reste du repas', () => {
  const r = lire('Creamy spinach. Recipe 300 g fresh spinach 1 tbsp butter 1 tbsp olive oil 1 diced onion 2 cloves garlic 100 ml double cream 30 g grated cheddar (optional) Salt and pepper to taste 1 tsp nutmeg 1 tsp chili flakes (optional) Soften the onion with butter and oil. Cook the garlic for 30 seconds. Add the spinach and let it wilt. Reduce heat and simmer the cream for 2–3 minutes. Melt the cheese.')
  assert(r)
  assert(noms(r).some(x => /épinard/i.test(x)))
  assert(noms(r).includes('Crème liquide'))
  assert(!noms(r).some(x => /poulet|purée/i.test(x)))
  assert(r.etapes.length >= 5)
  assert(r.etapes.some(x => /2–3 minutes/.test(x)))
})

test('une légende espagnole aplatie sans deux-points conserve fractions, eau et préparation', () => {
  const r = lire('Sopa de verduras. INGREDIENTES PARA 3-4 PERSONAS 2 patatas 100-120 g de garbanzos ½ cebolla 1-1,2 litros de agua 100 g de fideos Sal y pimienta al gusto PREPARACIÓN Ponemos las verduras en la olla. Cocinamos 20 minutos. Añadimos los fideos.')
  assert.ok(r)
  assert.equal(r.parts, 3)
  assert.equal(r.etapes.length, 3)
  assert.equal(r.ingredients.find((i) => i.nom === 'Eau')?.qty, 1)
  assert.equal(r.ingredients.find((i) => i.nom === 'Oignon')?.qty, 0.5)
  assert.equal(r.ingredients.find((i) => i.nom === 'Pois chiches')?.qty, 100)
})

test('recette bilingue à drapeaux : une seule liste, dans la langue du téléphone', () => {
  const texte = 'Biscuits maison 🇫🇷 INGREDIENTS : - 100g de farine - 1 œuf - extrait de vanille - 70g de beurre PRÉPARATION : - Battre les œufs. - Incorporer la farine et le beurre. - Réfrigérer 15 min. - Cuire 10 min. 🇺🇸 INGREDIENTS: - 100g flour - 1 egg - vanilla extract - 70g butter PREPARATION: - Beat the eggs. - Mix in flour and butter. - Chill for 15 minutes. - Bake for 10 minutes.'
  const fr = lire(texte)
  assert.equal(fr.ingredients.length, 4)
  assert.equal(fr.etapes.length, 4)
  assert.ok(fr.etapes.some((e) => /Réfrigère 15 min/.test(e)))
  telephone('en')
  try {
    const en = lire(texte)
    assert.equal(en.ingredients.length, 4)
    assert.equal(en.etapes.length, 4)
    assert.ok(en.etapes.some((e) => /Chill for 15 minutes/.test(e)))
  } finally { telephone('fr') }
})

test('les gestes courts prélever, filtrer, récupérer et ôter ne disparaissent pas', () => {
  const r = lire('Citronnade 🍋 Ingrédients : • 4 citrons • Eau • Menthe • Sucre Préparation : ➡️ Prélever le zeste. ➡️ Ôter les pépins. ➡️ Mixer avec de l’eau. ➡️ Filtrer. ➡️ Récupérer le jus. ➡️ Servir frais.')
  assert.equal(r.ingredients.length, 4)
  for (const geste of ['Prélève', 'Ôte', 'Mixe', 'Filtre', 'Récupér', 'Sers']) assert.ok(r.etapes.join(' ').includes(geste), geste + ' : ' + r.etapes.join(' | '))
})

test('un CTA épinglé ne transforme pas une recette de boisson en restaurant', () => {
  telephone('fr')
  const legende = 'Citronnade maison que tu vas vouloir refaire. Ingrédients : • 4 citrons • Eau • Menthe • Sucre. Préparation : ➡️ Prélève le zeste. ➡️ Mixe avec 400 ml d’eau. ➡️ Filtre. ➡️ Sers sur des glaçons. 📌 Sauvegarde cette vidéo. #foodtok'
  const r = lire(legende)
  assert.match(r.nom, /^Citronnade maison$/i)
  assert.equal(X.lectureDuLien(T({ legende }), 'courses').pour, 'courses')
  assert.equal(r.ingredients.length, 4)
})

test('liste espagnole précédée d’une annonce, sans personnes dans les ingrédients', () => {
  telephone('fr')
  const legende = 'INGREDIENTES ⬇️ Hoy hacemos una sopa de pollo para el invierno. INGREDIENTES PARA 3-4 PERSONAS 2 jamoncitos de pollo 100-120 g de garbanzos 1 zanahoria 1-1,2 litros de agua 100 g de fideos PREPARACIÓN Ponemos los ingredientes en la olla. Cocinamos 25 minutos. Añadimos los fideos. #SopaDePollo'
  const r = lire(legende)
  assert.equal(r.parts, 3)
  assert.match(r.nom, /sopa de pollo/i)
  assert.equal(r.ingredients.length, 5)
  assert.ok(!r.ingredients.some(i => /personas/i.test(i.nom)))
})

test('drapeaux bilingues sans titres de sections : seulement la version française', () => {
  telephone('fr')
  const legende = '🇫🇷 Voici notre recette du gâteau au chocolat mi-cuit pour ce dimanche. 250 g de beurre 180 g de sucre 200 g d’œufs 70 g de farine 250 g de chocolat. Mélange les ingrédients. Verse dans le moule à cake. Fais cuire 35 min à 180°C. 🇬🇧 Here is our chocolate cake for Sunday. 250 g butter 180 g sugar 200 g eggs 70 g flour 250 g chocolate. Mix everything. Bake for 35 minutes.'
  const r = lire(legende, { site: 'instagram.com' })
  assert.match(r.nom, /^Gâteau au chocolat mi-cuit/i)
  assert.equal(r.ingredients.length, 5)
  assert.equal(r.minutes, 50)
})

test('épinards en crème : seul l’accompagnement détaillé devient recette', () => {
  telephone('fr')
  const r = lire('Creamy cheesy spinach with mash and chicken. Recipe 300 g spinach 1 tbsp butter 1 onion 100 ml cream 30 g cheddar Cook onion in butter. Add spinach. Stir cream and simmer 2 minutes.')
  assert.equal(r.nom, 'Épinards à la crème')
})

test('un produit déjà en cache reprend le prix actuel unique, jamais le prix initial', () => {
  const produit = { nom: 'Sac gris', prix: '' }
  const t = T({ site: 'example.com', lien: 'https://example.com/p/sac-gris', produit, page: 'Prix actuel 19,99 € Prix initial 29,99 €' })
  assert.equal(X.lectureDuLien(t, 'courses').cadeaux[0].prix, '19,99 €')
  assert.equal(X.lectureDuLien({...t, page: 'Prix actuel 19,99 € Prix actuel 24,99 €'}, 'courses').cadeaux[0].prix, '')
})

test('un diaporama de repas d’un supermarché attend ses photos au lieu de devenir un restaurant', () => {
  telephone('fr')
  const t = T({ titre: 'Our dinners from Aldi for the week', legende: 'Our dinners from Aldi for the week #cheapdinnerideas', photos: ['a','b','c','d'], lieu: {nom:'ALDI', adresse:'12 Market Street, London'} })
  assert.equal(X.photosALire(t), true)
  const vide = X.lectureDuLien(t, 'courses')
  assert.equal(vide.pour, 'rien')
  assert.equal(vide.vers, undefined, 'ne pas inventer un resto ni des plats')
  const complet = X.lectureDuLien({...t, surPhotos:['Garlic Butter Chicken','Beef and Broccoli','Mushroom Risotto','Chicken Alfredo']}, 'courses')
  assert.equal(complet.vers, 'plats')
  assert.ok(complet.plats.length >= 3)
})

test('un menu web déjà identifié conserve jours et noms, et une rubrique accès ne devient pas le nom d’un lieu', () => {
  telephone('fr')
  const t = T({ site:'cuisine.example', lien:'https://cuisine.example/menu-de-la-semaine', titre:'Menu de la semaine : recettes faciles', menu:[{nom:'quiche aux légumes',jour:0},{nom:'Curry de légumes',jour:1},{nom:'Poisson au four',jour:2}] })
  const r = X.lectureDuLien(t,'courses')
  assert.equal(r.vers,'plats')
  assert.deepEqual(r.plats.map(x=>[x.nom,x.jour]),[['Quiche aux légumes',0],['Curry de légumes',1],['Poisson au four',2]])
  assert.equal(X.envieDuLien(t).genre,'rien')
  assert.notEqual(X.lectureDuLien({...t,menu:undefined},'courses').vers,'resto')
  const s = T({site:'musee.example',lien:'https://musee.example/serres',titre:'Grandes Serres du Jardin des Plantes',adresse:'Accès 57 rue Cuvier, 75005 Paris'})
  assert.equal(X.envieDuLien(s).titre,'Grandes Serres du Jardin des Plantes')
})
test('une pâte portugaise aplatie distingue les ingrédients liquides et secs', () => {
  telephone('fr')
  const legende = 'Bolo Red Velvet Massa PARTE LÍQUIDA 250ml de leite + 12ml de vinagre 150g de óleo 4 ovos 20 ml de corante 5g de essência de baunilha PARTE SECA 300g de farinha de trigo 300g de açúcar 10g de cacau 6g de fermento 3g de sal MODO DE PREPARO Misture os líquidos. Adicione os secos. Asse por 35 minutos.'
  const r = lire(legende)
  assert.equal(r.ingredients.length, 11)
  assert.equal(r.etapes.length, 3)
  assert.match(r.nom, /Red Velvet/i)
  assert.equal(X.lectureDuLien(T({legende}), 'courses').pour, 'courses')
})

test('le nom affiché multi-mots est retenu seulement lorsque la légende le confirme', () => {
  telephone('fr')
  const legende = 'Activité gratuite à Paris au Centre Culturel Coréen 🇰🇷 ✨ @Centre Culturel Coréen Une exposition autour de Seokguram. Je recommande ! 📍20 rue de la Boétie, 75008 Paris #activité'
  const e = X.envieDuLien(T({legende}))
  assert.equal(e.genre, 'lieu')
  assert.equal(e.titre, 'Centre Culturel Coréen')
  assert.match(e.adresse, /20 rue de la Boétie/)
})
test('les titres de repas sur les photos ignorent les jours, le bruit OCR, les quantités et la publicité', () => {
  telephone('fr')
  const t = T({ titre:'Easy dinner ideas for the week', photos:['a','b','c','d'], surPhotos:[
    'a>\nSunday\nGround Beef Pasta\nINGREDIENTS:\n300 g beef',
    'Saturday\nChicken Rice Bowls\nINGREDIENTS:\n250 g chicken',
    'No need to save\nUse our app and screenshot\nFake Chicken Pasta',
    'Monday\nMushroom Risotto\nINGREDIENTS:\n200 g rice'
  ]})
  const lu = X.lectureDuLien(t,'courses')
  assert.equal(lu.vers,'plats')
  assert.equal(lu.plats.length,3)
  assert.deepEqual(lu.plats.map(x=>x.jour),[6,5,0])
  assert.ok(lu.plats.every(x=>!/Fake|ingredient|300|Saturday|Monday|Sunday/i.test(x.nom)))
})

test('une vidéo de plusieurs repas lit les chapitres et ne mélange jamais les ingrédients', () => {
  const a = T({site:'youtube.com',titre:'5 High-Protein Dinners for the Week',legende:'0:00 – Introduction\n0:20 – Chicken Curry\n2:50 – Salmon Teriyaki Bowls\n5:15 – Mushroom Risotto\n7:45 – Beef Stew\n9:00 – Crispy Parmesan Chicken\n10:00 – Outro\nIngredients: 250 g chicken'})
  const l = X.lectureDuLien(a,'courses')
  assert.equal(l.vers,'plats')
  assert.equal(l.plats.length,5)
  assert.equal(X.recetteDuLien(a),null)
  assert.equal(X.lectureDuLien(T({site:'youtube.com',titre:'3 ingredient pasta recipe',legende:'Ingredients:\n- 300 g pasta\n- 100 g parmesan\n- 80 g butter\nMethod:\n1. Cook the pasta.'}),'courses').pour,'courses')
})

test('meal prep : deux vrais repas annoncés restent distincts des composants et de la liste de courses', () => {
  const a = T({site:'youtube.com',titre:'Une semaine de repas sains - Meal prep',legende:'On prépare :\n- Un pudding de chia au matcha pour les matins\n- Une salade de quinoa au tofu fumé pour les midis\n- Une variété de repas du soir avec les mêmes éléments\n\nLa liste de courses :\n- 400 g de quinoa\n- 200 g de tofu\n0:10 – Introduction\n2:00 – Sauce\n3:40 – Assemblage des repas du soir'})
  const r = X.lectureDuLien(a,'courses')
  assert.equal(r.vers,'plats')
  assert.deepEqual(r.plats.map(x=>x.nom),['Pudding de chia au matcha','Salade de quinoa au tofu fumé'])
  assert.equal(X.recetteDuLien(a),null)
})

test('la liste web sans jours ne les invente pas', () => {
  const x = X.lectureDuLien(T({site:'cuisine.example',titre:'3 idées repas',menu:[{nom:'Quiche aux poireaux'},{nom:'Poulet au citron'},{nom:'Risotto aux champignons'}]}),'courses')
  assert.equal(x.vers,'plats')
  assert.equal(x.plats.length,3)
  assert.ok(x.plats.every(p=>!('jour' in p)))
})

test('une liste anglaise aplatie sans titre ingrédients, mais nom de plat clair, garde les quantités', () => {
  const r = lire('One Pot Creamy Onion Pasta! 3 large onions 2 tbsp butter 1 tbsp vegetable oil 2 garlic cloves 200 g pasta 1 cup fresh parmigiano regianno 1/2 cup fresh gruyère')
  assert.ok(r)
  assert.equal(r.ingredients.length,7)
  assert.ok(r.ingredients.some(i=>/parmesan/i.test(i.nom) && i.qty===110))
  assert.ok(r.ingredients.some(i=>/gruyère/i.test(i.nom) && i.qty===55))
  assert.equal(r.etapes[0], X.VOIR_LA_VIDEO)
})
test('un choix d’huile ne devient pas un avocat et l’alternative entre parenthèses n’est pas achetée deux fois', () => {
  const r = lire('Garlic-Parmesan Potatoes! 2 lbs baby potatoes 2 tbsp avocado or neutral oil 3 tbsp butter 3 garlic cloves, pressed 1 tbsp fresh dill, chopped (or 1 tsp dry dill) 1 tsp salt 1. Wash the potatoes. 2. Bake until tender.')
  assert.ok(r)
  assert.ok(r.ingredients.some(i=>/huile/i.test(i.nom) && i.qty===2))
  assert.ok(!r.ingredients.some(i=>/^avocat$/i.test(i.nom)))
  assert.equal(r.ingredients.filter(i=>/aneth|dill/i.test(i.nom)).length,1)
  assert.ok(r.etapes.length>=2)
})
test('les rubriques assaisonnement ne remplacent ni le titre ni les gestes', () => {
  const r = lire('Creamy Sausage Orzo 🤍 This is so good! 🍝Ingredients: • 1 lb orzo • 3 tomatoes • 4 cups chicken broth 🧂Seasonings: Cajun seasoning, Garlic powder, and Black pepper. 👩‍🍳Directions: 1. Preheat the oven. 2. Add the orzo. 3. Cover and bake.')
  assert.ok(r)
  assert.ok(/orzo/i.test(r.nom))
  assert.ok(r.ingredients.some(i=>/cajun/i.test(i.nom)))
  assert.ok(r.ingredients.some(i=>/ail en poudre/i.test(i.nom)))
  assert.ok(r.etapes.length>=2)
})

test('une philharmonie qui parle de casseroles et d’éveil musical reste une sortie', () => {
  const r=X.lectureDuLien(T({site:'tourisme.example',titre:'La Philharmonie des enfants',legende:'Vos enfants aiment taper sur des casseroles ? Découvrez un espace de musique.',adresse:'La Philharmonie des enfants\n221 avenue Jean-Jaurès, 75019 Paris'}),'courses')
  assert.equal(r.vers,'lieu')
})
