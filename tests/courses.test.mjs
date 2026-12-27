import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { existsSync, readdirSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'
const { comprendre, completer, lireArticle, ecrireArticle, nombre, rayonDe, pourAllerAvec, fiche, plusUn, moinsUn, additionner, lireQte, qteLisible, qteCourte, corrigerArticle, memeArticle, iconeDe, iconeDuRayon, CATALOGUE, coinsDuRayon, chercherArticles, RAYONS, cle, decouperListe, memeAchat, trouverAchat, articlesEcrits } = await loadTs('src/lib/courses.ts')
const { ICONES_ARTICLES, ICONES_RAYONS, COINS } = await loadTs('src/lib/coursesIcones.ts')

test('comprend la quantité tapée, devant ou derrière', () => {
  assert.deepEqual(comprendre('2 lait'), { nom: 'Lait', qte: '2' })
  assert.deepEqual(comprendre('500g de farine'), { nom: 'Farine', qte: '500 g' })
  assert.deepEqual(comprendre('œufs x6'), { nom: 'Œufs', qte: '6' })
  assert.deepEqual(comprendre('pommes 1 kg'), { nom: 'Pommes', qte: '1 kg' })
  assert.deepEqual(comprendre('3 bouteilles d’eau'), { nom: 'Eau', qte: '3 bouteilles' })
  assert.deepEqual(comprendre('pain'), { nom: 'Pain', qte: '' })
  assert.deepEqual(comprendre('Lait · 2'), { nom: 'Lait', qte: '2' })
})

test('écrit et relit un article, sans « · 1 »', () => {
  assert.equal(ecrireArticle({ nom: 'Lait', qte: '2' }), 'Lait · 2')
  assert.equal(ecrireArticle({ nom: 'Lait', qte: '1' }), 'Lait')
  assert.deepEqual(lireArticle('Farine · 500 g'), { nom: 'Farine', qte: '500 g' })
  assert.equal(nombre(''), 1)
  assert.equal(nombre('3'), 3)
  assert.equal(nombre('500 g'), null)
})

test('range chaque article dans son rayon', () => {
  assert.equal(rayonDe('Baguette').key, 'boulangerie')
  assert.equal(rayonDe('Lait').key, 'cremerie')
  assert.equal(rayonDe('Laitue').key, 'fruits')
  assert.equal(rayonDe('Lait d’avoine').key, 'cremerie')
  assert.equal(rayonDe('Lait de coco').key, 'epicerie')
  assert.equal(rayonDe('Carrote').key, 'fruits')
  assert.equal(rayonDe('Nutella').key, 'sucre')
  assert.equal(rayonDe('Croquettes chat').key, 'animaux')
  assert.equal(rayonDe('Glaçons').key, 'surgeles')
  assert.equal(rayonDe('Pâtes').key, 'epicerie')
  assert.equal(rayonDe('Papier toilette').key, 'hygiene')
  assert.equal(rayonDe('Lessive').key, 'maison')
  assert.equal(rayonDe('Truc bizarre').key, 'autres')
  assert.equal(rayonDe('Sauce tomate').key, 'epicerie')
  assert.equal(rayonDe('Tomates').key, 'fruits')
})

test('reconnaît bien plus de produits (Elisa, 29 novembre : « Mont d’or » tombait dans « Autres »)', () => {
  const attendus = {
    'Mont d’or': 'cremerie', 'Purée': 'epicerie', 'Gâteau': 'sucre', 'Gâteau d’anniversaire': 'boulangerie', 'Saint-Nectaire': 'cremerie',
    'Yaourt à la fraise': 'cremerie', 'Tarte aux pommes': 'boulangerie', 'Steak haché surgelé': 'surgeles', 'Haricots verts en conserve': 'epicerie',
    'Taboulé': 'traiteur', 'Houmous': 'traiteur', 'Poulet rôti': 'traiteur', 'Bar': 'boucherie', 'Fruits de mer': 'boucherie', 'Panais': 'fruits',
    'Sauce tartare': 'epicerie', 'Sel lave-vaisselle': 'maison', 'Kinder': 'sucre', 'Heineken': 'boissons', 'Eau micellaire': 'hygiene',
    'Bougie parfumée': 'maison', 'Sable à chat': 'animaux', 'Croquettes de pommes de terre': 'surgeles', 'Bonbons à la menthe': 'sucre',
  }
  for (const [nom, rayon] of Object.entries(attendus)) assert.equal(rayonDe(nom).key, rayon, nom)
})

test('propose ce qui va avec, pas ce qui est déjà là', () => {
  const r = pourAllerAvec(['Pâtes', 'Parmesan'])
  assert.equal(r[0].avec, 'Parmesan')
  assert.ok(!r[0].idees.includes('Pâtes'))
  const p = pourAllerAvec(['Pâtes'])
  assert.deepEqual(p[0].idees, ['Sauce tomate', 'Fromage râpé', 'Viande hachée', 'Lardons'])
  assert.deepEqual(pourAllerAvec(['Café', 'Lait'])[0].idees, ['Céréales', 'Chocolat en poudre'])
  assert.deepEqual(pourAllerAvec(['Croquettes chat'])[0].idees, ['Litière', 'Pâtée chat', 'Friandises chat'])
})

test('comprend les mots et les façons de dire', () => {
  assert.deepEqual(comprendre('une douzaine d’œufs'), { nom: 'Œufs', qte: '12' })
  // (écrit sans son œ, il le reprend : Elisa, 3 déc. : « il faut que l'app soit intelligente »)
  assert.deepEqual(comprendre('demi-douzaine d’oeufs'), { nom: 'Œufs', qte: '6' })
  assert.deepEqual(comprendre('deux douzaines d’huîtres'), { nom: 'Huîtres', qte: '2 douzaines' })
  assert.deepEqual(comprendre('une livre de cerises'), { nom: 'Cerises', qte: '500 g' })
  assert.deepEqual(comprendre('1,5 kg de pommes'), { nom: 'Pommes', qte: '1,5 kg' })
  assert.deepEqual(comprendre('un demi-kilo de carottes'), { nom: 'Carottes', qte: '0,5 kg' })
  assert.deepEqual(comprendre('jambon x4'), { nom: 'Jambon', qte: '4 tranches' })
  assert.deepEqual(comprendre('2x yaourts'), { nom: 'Yaourts', qte: '2' })
  assert.deepEqual(comprendre('du lait'), { nom: 'Lait', qte: '' })
  assert.deepEqual(comprendre('lait'), { nom: 'Lait', qte: '' })
  assert.deepEqual(comprendre('la vache qui rit'), { nom: 'La vache qui rit', qte: '' })
  assert.deepEqual(comprendre('pq'), { nom: 'Papier toilette', qte: '' })
  assert.deepEqual(comprendre('2 l de lait'), { nom: 'Lait', qte: '2 l' })
  assert.deepEqual(comprendre('7up'), { nom: '7up', qte: '' })
  assert.deepEqual(comprendre('eau 6x1,5L'), { nom: 'Eau 6 × 1,5 L', qte: '' })
  assert.deepEqual(comprendre('1 ou 2 baguettes'), { nom: 'Baguettes', qte: '2' })
  assert.equal(fiche('Kiri').nom, 'fromage frais')
  assert.equal(fiche('Sopalin').nom, 'essuie-tout')
})

test('chaque article a sa quantité habituelle et son pas', () => {
  assert.deepEqual(completer({ nom: 'Œufs', qte: '' }), { nom: 'Œufs', qte: '12' })
  assert.deepEqual(completer({ nom: 'Pommes', qte: '' }), { nom: 'Pommes', qte: '1 kg' })
  assert.deepEqual(completer({ nom: 'Jambon', qte: '' }), { nom: 'Jambon', qte: '4 tranches' })
  assert.deepEqual(completer({ nom: 'Comté', qte: '' }), { nom: 'Comté', qte: '250 g' })
  assert.deepEqual(completer({ nom: 'Pain de mie', qte: '' }), { nom: 'Pain de mie', qte: '' })
  assert.equal(plusUn('Œufs', '12'), '18')
  assert.equal(moinsUn('Œufs', '12'), '6')
  assert.equal(moinsUn('Œufs', '6'), null)
  assert.equal(plusUn('Pommes', '1 kg'), '1,5 kg')
  assert.equal(moinsUn('Pommes', '0,5 kg'), null)
  assert.equal(plusUn('Jambon', '4 tranches'), '6 tranches')
  assert.equal(moinsUn('Pain', ''), null)
  assert.equal(moinsUn('Pain', '2'), '1')
  assert.equal(plusUn('Pain', ''), '2')
  assert.equal(plusUn('Eau', '3 bouteilles'), '4 bouteilles')
  assert.equal(lireQte('6 × 1,5 l'), null)
  assert.equal(additionner('500 g', '1 kg'), '1500 g')
  assert.equal(additionner('2', '3'), '5')
})

test('à l’œil, 1000 g se lit 1 kg, sans toucher à ce qui est rangé', () => {
  assert.equal(qteLisible('1000 g'), '1 kg')
  assert.equal(qteLisible('1500 g'), '1,5 kg')
  assert.equal(qteLisible('800 g'), '800 g')
  assert.equal(qteLisible('150 cl'), '1,5 l')
  assert.equal(qteLisible('4 tranches'), '4 tranches')
  assert.equal(qteLisible(''), '')
  assert.equal(qteCourte(lireQte('1000 g')), '1 kg')
  assert.equal(plusUn('Fromage à raclette', '800 g'), '1000 g')
})

test('les fautes se corrigent toutes seules (Elisa, 3 déc. : « fromage rapee » → « Fromage râpé »)', () => {
  // sans ses accents : il les reprend
  assert.equal(corrigerArticle('Fromage rape'), 'Fromage râpé')
  assert.equal(corrigerArticle('fromage rapé'), 'Fromage râpé')
  assert.equal(corrigerArticle('creme fraiche'), 'Crème fraîche')
  // une faute de frappe : le bon article, s'il est seul à ressembler autant
  assert.equal(corrigerArticle('Fromage rapee'), 'Fromage râpé')
  assert.equal(corrigerArticle('Carrote'), 'Carotte')
  assert.equal(corrigerArticle('Mozarella'), 'Mozzarella')
  assert.deepEqual(comprendre('2 fromage rapee'), { nom: 'Fromage râpé', qte: '2' })
  // ce qui est bien écrit ne bouge pas, ni ce qu'on ne connaît pas
  assert.equal(corrigerArticle('Pommes'), 'Pommes')
  assert.equal(corrigerArticle('Riz'), 'Riz')
  assert.equal(corrigerArticle('Ris'), 'Ris')
  assert.equal(corrigerArticle('Croquettes'), 'Croquettes')
  assert.equal(corrigerArticle('Zorglub'), 'Zorglub')
})

test('le même article, même avec une faute : on le fusionne', () => {
  assert.ok(memeArticle('Fromage râpé', 'Fromage rapee'))
  assert.ok(memeArticle('Fromage râpé', 'fromage rape'))
  assert.ok(memeArticle('Chocapic', 'Chocapik'))
  // deux articles différents restent deux
  assert.ok(!memeArticle('Poire', 'Poivre'))
  assert.ok(!memeArticle('Pain de mie', 'Pain de riz'))
  assert.ok(!memeArticle('Lait de coco', 'Lait de soja'))
  assert.ok(!memeArticle('Riz', 'Ris'))
})

test('chaque aliment a son rayon et sa vraie icône (Elisa, 23 déc. : « paprika, thym, mangue, litchi, est-ce que tout est catégorisé ? »)', () => {
  const attendus = {
    'Paprika': ['epicerie', 'paprika'], 'Thym': ['epicerie', 'thym'], 'Mangue': ['fruits', 'mangue'], 'Litchis': ['fruits', 'litchi'], 'Lychee': ['fruits', 'litchi'],
    'Betteraves': ['fruits', 'betterave'], 'Citrouille': ['fruits', 'potiron'], 'Gombo': ['fruits', 'gombo'], 'Brugnon': ['fruits', 'nectarine'], 'Rattes': ['fruits', 'pomme-de-terre'],
    'Menthe': ['fruits', 'menthe'], 'Laurier': ['epicerie', 'laurier'], 'Curcuma': ['epicerie', 'curcuma'], 'Noix de muscade': ['epicerie', 'muscade'], 'Clous de girofle': ['epicerie', 'clou-girofle'],
    'Baies roses': ['epicerie', 'poivre'], 'Épices à merguez': ['epicerie', 'paprika'], 'Doritos': ['epicerie', 'chips-tortilla'], 'Oreo': ['sucre', 'biscuits-noirs'], 'Meringues': ['sucre', 'meringue'],
    'Malabar': ['sucre', 'bonbons'], 'Mozza': ['cremerie', 'mozzarella'], 'St Nectaire': ['cremerie', 'tomme'], 'Côtelettes': ['boucherie', 'cotelette'], 'Langue': ['boucherie', 'foie'],
    'Merlan': ['boucherie', 'filet-poisson'], 'Noix de Saint-Jacques': ['boucherie', 'saint-jacques'], 'Boulettes': ['boucherie', 'boulettes'], 'Naan': ['boulangerie', 'naan'],
    'Bourbon': ['boissons', 'alcool'], 'Lipton': ['boissons', 'the-glace'], 'Gyoza': ['surgeles', 'gyoza'], 'Croquettes de pommes de terre': ['surgeles', 'croquettes-pdt'],
    'Talc': ['bebe', 'creme-soin'], 'Spasfon': ['hygiene', 'medicaments'], 'Crème de rasage': ['hygiene', 'mousse-raser'], 'Lentilles de contact': ['hygiene', 'lentilles-contact'],
    'Lait corporel': ['hygiene', 'gel-douche'], 'Moules en papier': ['maison', 'papier-cuisson'], 'Moules à muffins': ['maison', 'moule-gateau'], 'Capsules lave-vaisselle': ['maison', 'pastilles-lave-vaisselle'],
    'Sapin de Noël': ['maison', 'sapin'], 'Charbon': ['maison', 'charbon'], 'Royal Canin': ['animaux', 'croquettes'], 'Sable': ['animaux', 'litiere'], 'Salade de fruits': ['traiteur', 'salade-fruits'],
    'Beurre de cacahuète': ['sucre', 'beurre-cacahuete'], 'Coulis de framboise': ['sucre', 'confiture'], 'Truc bizarre': ['autres', 'sac-courses'],
  }
  for (const [nom, [rayon, icone]] of Object.entries(attendus)) assert.deepEqual([rayonDe(nom).key, iconeDe(nom)], [rayon, icone], nom)
})

test('l’image montre le produit (Elisa, 27 déc. : « des icônes qui ne représentent pas le produit »)', () => {
  const attendus = {
    'Bûche glacée': 'buche-glacee', 'Pains hot-dog': 'pain-hot-dog', 'Pain à hot-dog': 'pain-hot-dog', 'Brioches vapeur': 'brioche-vapeur', 'Glace au chocolat': 'glace-chocolat', 'Steak haché': 'steak-hache',
    'Lapin': 'viande-morceaux', 'Huile d’olive': 'huile', 'Huile de tournesol': 'huile-tournesol', 'Fromage râpé': 'fromage-rape', 'Jus d’orange': 'jus-orange', 'Jus de tomate': 'jus-tomate', 'Haricots verts surgelés': 'haricots-verts',
    'Lentilles corail': 'lentilles-corail', 'Poivron jaune': 'poivron-jaune', 'Gomme': 'gomme', 'Croquettes chat': 'croquettes-chat',
    // un autre nom ne se juge pas à son premier mot
    'Noix coco': 'noix-coco', 'Pain hamburger': 'pain-burger', 'Chouchou légume': 'butternut', 'Bûches de bois': 'buches-bois', 'Pâté chat': 'patee',
  }
  for (const [nom, icone] of Object.entries(attendus)) assert.equal(iconeDe(nom), icone, nom)
})

test('les marques : leur rayon et l’image de ce que c’est (Elisa, 27 déc. : « Fanta, Coca, Coca zéro, et plein d’autres »)', async () => {
  const { MARQUES } = await loadTs('src/lib/coursesMarques.ts')
  const attendus = {
    'Coca': ['boissons', 'soda'], 'Coca-Cola': ['boissons', 'soda'], 'Coca zéro': ['boissons', 'soda-zero'], 'coca cola zero': ['boissons', 'soda-zero'], 'Pepsi Max': ['boissons', 'soda-zero'],
    'Fanta': ['boissons', 'soda-orange'], 'Fanta citron': ['boissons', 'soda-citron'], 'Fanta exotique': ['boissons', 'soda-orange'], 'Sprite': ['boissons', 'soda-citron'], 'Oasis tropical': ['boissons', 'jus-multifruits'],
    'Red Bull': ['boissons', 'boisson-energisante'], 'Lipton Ice Tea': ['boissons', 'the-glace'], 'Tourtel': ['boissons', 'biere-pression'], 'Volvic fraise': ['boissons', 'eau-aromatisee'],
    // le premier mot d'une marque trompait
    'Côte d’Or': ['sucre', 'chocolat'], 'Carte d’Or': ['surgeles', 'glace'], 'Carte Noire': ['sucre', 'cafe'], 'Canard WC': ['maison', 'nettoyant-wc'], 'Canard': ['boucherie', 'dinde'], 'Fruit d’Or': ['cremerie', 'beurre'],
    'Miel Pops': ['sucre', 'cereales'], 'Persil': ['fruits', 'persil'], 'Persil lessive': ['maison', 'lessive'], 'Le Chat': ['maison', 'lessive'],
    // ce qui suit la marque dit ce que c'est, sauf un goût
    'Barilla sauce tomate': ['epicerie', 'sauce-tomate'], 'Milka biscuits': ['sucre', 'biscuits'], 'Milka noisette': ['sucre', 'chocolat'], 'Bonne Maman madeleines': ['sucre', 'madeleines'], 'Yaourt Danone': ['cremerie', 'yaourt'],
    // et avec une faute
    'Nutela': ['sucre', 'pate-a-tartiner'], 'Orangena': ['boissons', 'soda-orange'], 'Danete': ['cremerie', 'creme-dessert'],
  }
  for (const [nom, attendu] of Object.entries(attendus)) { const { nom: n } = comprendre(nom); assert.deepEqual([rayonDe(n).key, iconeDe(n)], attendu, nom) }
  // chaque marque dit un article du référentiel, une seule fois
  const connus = new Set(CATALOGUE.map((f) => cle(f.nom))), vus = new Map()
  for (const l of MARQUES.trim().split('\n').filter(Boolean)) {
    const i = l.lastIndexOf('='), vers = l.slice(i + 1)
    assert.ok(i > 0 && connus.has(cle(vers)), l)
    for (const x of l.slice(0, i).split(',')) { assert.ok(!vus.has(cle(x)) || vus.get(cle(x)) === vers, `${x} : ${vus.get(cle(x))} et ${vers}`); vus.set(cle(x), vers) }
  }
  assert.ok(vus.size > 2000)
})

test('les marques gardent leur nom, leurs chiffres et leur « et »', () => {
  assert.deepEqual(comprendre('Pastis 51'), { nom: 'Pastis 51', qte: '' })
  assert.deepEqual(comprendre('1664'), { nom: '1664', qte: '' })
  assert.deepEqual(comprendre('2 7up'), { nom: '7up', qte: '2' })
  assert.deepEqual(comprendre('3 Fanta'), { nom: 'Fanta', qte: '3' })
  assert.deepEqual(comprendre('La Vache qui rit'), { nom: 'La Vache qui rit', qte: '' })
  assert.deepEqual(decouperListe('Michel et Augustin et du pain, Ben et Jerry’s'), ['Michel et Augustin', 'du pain', 'Ben et Jerry’s'])
  assert.deepEqual(decouperListe('du coca et du fanta'), ['du coca', 'du fanta'])
  assert.deepEqual(chercherArticles('coca zéro').map((x) => [x.nom, x.rayon.key]), [['Coca zéro', 'boissons']])
  // en cours de route aussi
  assert.ok(chercherArticles('fant').some((x) => x.nom === 'Fanta' && x.rayon.key === 'boissons'))
  assert.ok(chercherArticles('nute').some((x) => x.nom === 'Nutella'))
})

test('deux marques du même produit sont deux achats ; une recette, elle, se contente de l’une ou l’autre', () => {
  assert.ok(!memeAchat('Coca', 'Pepsi') && !memeArticle('Coca', 'Pepsi'))
  assert.ok(memeAchat('Coca', 'Coca-Cola') && memeAchat('7up', 'Seven up') && memeAchat('Vache qui rit', 'La Vache qui rit'))
  assert.ok(!memeAchat('Yaourt nature', 'Activia') && memeArticle('Yaourt nature', 'Activia'))
  assert.equal(trouverAchat(['Coca', 'Soda'], 'soda', (x) => x), 'Soda')
  assert.equal(trouverAchat(['Lait', 'Coca'], 'soda', (x) => x), 'Coca')
})

test('un accent change l’article : pâté et pâtes, sablés et sable, rosé et roses, poiré et poire', () => {
  assert.deepEqual([iconeDe('Pâté'), rayonDe('Pâté').key], ['terrine', 'boucherie'])
  assert.deepEqual([iconeDe('Pâtes'), rayonDe('Pâtes').key], ['pates', 'epicerie'])
  assert.equal(iconeDe('Pâté en croûte'), 'pate-croute')
  assert.equal(iconeDe('Pâte feuilletée'), 'pate-tarte')
  assert.equal(iconeDe('Pâtée chat'), 'patee')
  assert.ok(!memeArticle('Pâté', 'Pâtes'))
  assert.equal(rayonDe('Sablés').key, 'sucre')
  assert.equal(rayonDe('Rosé').key, 'boissons')
  assert.equal(rayonDe('Roses').key, 'maison')
  assert.equal(iconeDe('Poire'), 'poire')
})

test('tout le référentiel a une icône qui existe, et aucune icône ne se perd', () => {
  const fichiers = new Set(readdirSync('public/art/courses').map((f) => f.replace('.webp', '')))
  assert.ok(CATALOGUE.length > 3000)
  const connus = new Set(RAYONS.map((r) => r.key))
  for (const f of CATALOGUE) {
    assert.ok(connus.has(f.rayon), f.nom)
    assert.ok(fichiers.has(iconeDe(f.nom)), f.nom)
    assert.notEqual(iconeDe(f.nom), 'sac-courses', f.nom)
  }
  const table = new Map(ICONES_ARTICLES.trim().split('\n').map((l) => l.split(': ')))
  for (const k of [...table.keys(), ...Object.values(ICONES_RAYONS), ...Object.values(COINS).flatMap((c) => c.flatMap(([, i]) => i.split(' '))).filter((i) => i !== '*')]) assert.ok(existsSync(`public/art/courses/${k}.webp`), k)
  for (const k of fichiers) assert.ok(table.has(k) || Object.values(ICONES_RAYONS).includes(k), k)
  // deux lignes de la table ne se disputent pas le même nom
  const vus = new Map()
  for (const [icone, noms] of table) for (const n of noms.split(',')) {
    const nom = n.trim().toLowerCase()
    assert.ok(!vus.has(nom) || vus.get(nom) === icone, `${nom} : ${vus.get(nom)} et ${icone}`)
    vus.set(nom, icone)
  }
})

test('« Tous les rayons » : chaque article une seule fois, et la recherche trouve aussi les marques', () => {
  for (const r of RAYONS) {
    const coins = coinsDuRayon(r.key)
    const noms = coins.flatMap((c) => c.articles.map((a) => a.nom))
    assert.equal(new Set(noms).size, noms.length, r.label)
    assert.equal(noms.length, CATALOGUE.filter((f) => f.rayon === r.key).length, r.label)
    for (const c of coins) assert.ok(c.articles.some((a) => a.courant), `${r.label} : ${c.titre}`)
    assert.ok(existsSync(`public/art/courses/${iconeDuRayon(r.key)}.webp`))
  }
  assert.equal(coinsDuRayon('fruits')[0].articles[1].nom, 'Pomme')
  assert.equal(chercherArticles('papri')[0].nom, 'Paprika')
  assert.equal(chercherArticles('mangue')[0].nom, 'Mangue')
  assert.deepEqual(chercherArticles('doritos').map((x) => [x.nom, x.rayon.key]), [['doritos'.replace('d', 'D'), 'epicerie']])
  assert.equal(chercherArticles('p').length, 0)
  assert.equal(chercherArticles('zorglub').length, 0)
})

test('un nom de marque ou de lieu n’est pas une faute', () => {
  for (const x of ['Biscuits Prince', 'Moules de bouchot', 'Boudin blanc truffé', 'Toasts briochés', 'Presse', 'Chaise', 'Veste']) assert.equal(corrigerArticle(x), x)
  assert.equal(corrigerArticle('Yaourt à la framboize'), 'Yaourt à la framboise')
  for (const [faute, rayon] of [['Tomatte', 'fruits'], ['Consombre', 'fruits'], ['Epinnard', 'fruits'], ['Papricka', 'epicerie'], ['Litchie', 'fruits'], ['Fromaje', 'cremerie'], ['Shampoin', 'hygiene']]) assert.equal(rayonDe(faute).key, rayon, faute)
})

test('« 1/2 baguette » : la quantité est dans le nom, on n’en met pas deux', () => {
  assert.equal(completer(comprendre('1/2 baguette')).qte, '')
})

test('dictée du téléphone : la liste arrive sans virgules', async () => {
  const { decouperParle } = await loadTs('src/lib/courses.ts')
  assert.equal(decouperParle('du lait 6 œufs et 2 kg de pommes').length, 3)
  assert.equal(decouperParle('du pain des tomates et du beurre').length, 3)
  assert.equal(decouperParle('lait').length, 1)
  assert.equal(decouperParle('des pommes de terre').length, 1)
})

test('une phrase dite au micro du clavier : il ne reste que l’article (Elisa, 27 déc. : « J’ai besoin d’un rasoir »)', () => {
  const lire = (t) => articlesEcrits(t).map((x) => { const a = comprendre(x); return a.qte ? `${a.nom} · ${a.qte}` : a.nom })
  const attendus = {
    'J\'ai besoin d\'un rasoir': ['Rasoir'], 'On a besoin de papier toilette.': ['Papier toilette'], 'Il me faut du beurre': ['Beurre'], 'Il faut acheter des œufs': ['Œufs'], 'Il manque du sucre': ['Sucre'],
    'Il n’y a plus de lait': ['Lait'], 'Y a plus de café': ['Café'], 'J’ai pas de rasoir': ['Rasoir'], 'On a fini le lait': ['Lait'], 'Le café est bientôt fini': ['Café'], 'On est à court de papier toilette': ['Papier toilette'],
    'Pense à acheter du dentifrice': ['Dentifrice'], 'N’oublie pas les couches': ['Couches'], 'Il faut que j’achète du lait': ['Lait'], 'Je voudrais un kilo de tomates': ['Tomates · 1 kg'], 'J’ai besoin de 3 rasoirs': ['Rasoirs · 3'],
    'Mets du beurre sur la liste': ['Beurre'], 'Est-ce que tu peux ajouter du lait ?': ['Lait'], 'Du lait, il n’y en a plus': ['Lait'], 'Rajoute 2 packs d’eau s’il te plaît': ['Eau · 2 packs'],
    // plusieurs d'un coup, sans dire les virgules
    'J’ai besoin d’un rasoir et de mousse à raser': ['Rasoir', 'Mousse à raser'], 'Il nous faut 3 kg de pommes et du jus': ['Pommes · 3 kg', 'Jus'], 'Il me faut du pain des œufs et 2 kg de pommes': ['Pain', 'Œufs', 'Pommes · 2 kg'],
    'du lait et on n’a plus de beurre': ['Lait', 'Beurre'], 'J’ai besoin de lait de beurre et d’œufs': ['Lait', 'Beurre', 'Œufs'], 'On n’a plus de lait ni de beurre': ['Lait', 'Beurre'], 'Lait et beurre': ['Lait', 'Beurre'],
    // un seul article, même avec « et » ; et ce qui n'est pas une demande reste entier
    'Pizza jambon et fromage': ['Pizza jambon et fromage'], 'Yaourt fraise et framboise': ['Yaourt fraise et framboise'], 'Fromage ail et fines herbes': ['Fromage ail et fines herbes'], 'Cadeau Tom et Léa': ['Cadeau Tom et Léa'],
    'Lait sans lactose': ['Lait sans lactose'], 'Coca zéro': ['Coca zéro'], 'Bon d’achat': ['Bon d’achat'], 'Rasoir': ['Rasoir'], 'Aller chercher Tom à l’école': ['Aller chercher Tom à l’école'],
  }
  for (const [dit, noms] of Object.entries(attendus)) assert.deepEqual(lire(dit), noms, dit)
  // « plus besoin » dit le contraire : on n'en fait pas un article tout court
  assert.notDeepEqual(lire('J’ai plus besoin de lait'), ['Lait'])
})

test('« une carotte » : une seule, pas la quantité habituelle (Elisa, 27 déc.)', () => {
  const lire = (t) => { const a = completer(comprendre(t)); return `${a.nom} · ${a.qte || '1'}` }
  const attendus = { 'Je veux une carotte': 'Carotte · 1', 'un œuf': 'Œuf · 1', '1 yaourt': 'Yaourt · 1', 'une baguette': 'Baguette · 1', 'un paquet de pâtes': 'Pâtes · 1 paquet', 'un rasoir': 'Rasoir · 1', 'deux carottes': 'Carottes · 2',
    // sans nombre, ou « des » : la quantité habituelle
    'des carottes': 'Carottes · 1 kg', 'carottes': 'Carottes · 1 kg', 'des œufs': 'Œufs · 12', 'un kilo de carottes': 'Carottes · 1 kg' }
  for (const [dit, attendu] of Object.entries(attendus)) assert.equal(lire(dit), attendu, dit)
  assert.equal(ecrireArticle(completer(comprendre('une carotte'))), 'Carotte')
  assert.equal(plusUn('Carotte', ''), '2')
})
