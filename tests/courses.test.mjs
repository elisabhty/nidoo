import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const { comprendre, completer, lireArticle, ecrireArticle, nombre, rayonDe, pourAllerAvec, fiche, plusUn, moinsUn, additionner, lireQte, qteLisible, qteCourte, corrigerArticle, memeArticle } = await loadTs('src/lib/courses.ts')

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
  assert.deepEqual(comprendre('la vache qui rit'), { nom: 'Vache qui rit', qte: '' })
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

