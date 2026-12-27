// Ce qui est écrit sur les photos d'un diaporama TikTok, et le vrai nom derrière un pseudo (Elisa, 27 déc. : « on peut encore aller
// plus loin ? »). Les textes sont inventés, sur le modèle de vraies publications.
import test from 'node:test'
import assert from 'node:assert/strict'
import { loadTs } from './loadTs.mjs'
const { lectureDe, envieDe, photosALire } = await loadTs('src/lib/lecture/lien.ts')
const T = (x) => ({ site: 'tiktok.com', lien: 'https://www.tiktok.com/@a/photo/7100000000000000001', titre: '', auteur: 'Lou', image: null, legende: '', paroles: '', lieu: null, page: '', adresse: '', recette: null, produit: null, endroit: null, evenement: null, ...x })
const I = (legende, x = {}) => T({ site: 'instagram.com', lien: 'https://www.instagram.com/reel/Abcdefgh1/', legende, ...x })
const noms = (t) => (envieDe(t).liste ?? [envieDe(t)]).map((e) => e.titre)

test('des listes sous un titre : chaque nom, et la ville du titre', () => {
  const t = T({ titre: 'places that I love in Oslo 💌', photos: ['x'], surPhotos: ['places that I\nlove in Oslo', 'go for coffee\nLUNA\nMokka\nNils Hansen\nBlå Kafé', 'visit museums\nSkog Museet\nFjord Hall', ''] })
  assert.equal(lectureDe(t, 'courses').vers, 'resto')
  assert.deepEqual(noms(t), ['LUNA', 'Mokka', 'Nils Hansen', 'Blå Kafé', 'Skog Museet', 'Fjord Hall'])
  const l = envieDe(t).liste; assert.ok(l.every((e) => e.adresse === 'Oslo')); assert.equal(l[0].genre, 'resto'); assert.equal(l[4].genre, 'lieu')
})
test('une photo par endroit, avec ou sans adresse', () => {
  const t = T({ titre: '5 restos à tester à Paris', legende: '#foodtok', photos: ['x'], surPhotos: ['5 restos à tester\nà Paris', '1. Chez Rosa\n12 rue des Lilas, 75011 Paris\n20-30€', '2. Le Petit Moulin\nParis 9e\n15€ le midi', '3. Maison Kiwa\nParis 3e'] })
  assert.deepEqual(envieDe(t).liste, [{ genre: 'resto', titre: 'Chez Rosa', adresse: '12 rue des Lilas, 75011 Paris' }, { genre: 'resto', titre: 'Le Petit Moulin', adresse: 'Paris 9e' }, { genre: 'resto', titre: 'Maison Kiwa', adresse: 'Paris 3e' }])
})
test('« nom : ce qu’on y fait »', () => {
  assert.deepEqual(noms(T({ titre: 'my amsterdam guide for coffee lovers', photos: ['x'], surPhotos: ['my guide', 'cafe hopping\nlera: for matcha and coffee\ncato: for matcha\nand bowls'] })), ['Lera', 'Cato'])
})
test('une recette écrite sur les photos', () => {
  const t = T({ titre: 'Gâteau au yaourt', legende: '#gouter', photos: ['x'], surPhotos: ['Gâteau au yaourt', 'Ingrédients\n1 yaourt nature\n200 g de farine\n150 g de sucre\n3 œufs', 'Mélange le yaourt et le sucre.\nEnfourne 35 min à 180°C.'] })
  const l = lectureDe(t, 'courses'); assert.equal(l.pour, 'courses'); assert.ok(l.articles.length >= 4)
})
test('une histoire, des tenues, des conseils : rien d’inventé', () => {
  for (const surPhotos of [['L’hôtel parfait existe, et il est\nà 2h30 de vol', 'Voici la suite,\nsur l’île de Zante', 'Cette ambiance'], ['Weekly fits', '', ''], ['Things I’ve learned from\nposting for 120 days', 'You do not NEED a niche, despite\nwhat people say.']]) assert.equal(lectureDe(T({ titre: 'Ma semaine', photos: ['x'], surPhotos }), 'courses').vers, undefined)
})
test('on ne lit les photos que si la légende ne suffit pas', () => {
  const photos = ['a', 'b', 'c']
  assert.equal(photosALire(T({ photos, legende: 'mes cafés préférés' })), true)
  assert.equal(photosALire(T({ photos, legende: '📍 Chez Rosa, 12 rue des Lilas, 75011 Paris' })), false)
  assert.equal(photosALire(T({ legende: 'une vidéo' })), false)
})
test('le vrai nom derrière un pseudo', () => {
  for (const [t, nom] of [
    [I('Mr. K est un restaurant contemporain.\n\nSon insta 📸 : @mrkrestaurant\n\nMr. K ⭐️\n38 rue des Lilas, Paris 3e 📍'), 'Mr. K'],
    [I('Excellent brunch à Paris @miloparis_ ! 🥰\n\nINFOS PRATIQUES :\n📍87 Rue des Lilas, 75009 Paris\n#brunch'), 'Milo'],
    [I('Bienvenue dans la nouvelle adresse de @norma_cafe ! Un café niché dans un hôtel, qui abrite aussi le musée @citedelamer.\n\n📍11 bis Rue des Lilas, 75017'), /^Norma/],
    [I('À @lacompagniedupain , on brunch tous les jours…\n\n📍19 Rue des Lilas, 75009 Paris #brunch'), 'La Compagnie du Pain'],
    [I('Le resto du jour ! \n\nBON À SAVOIR :\n📍88 quai des Lilas, 33000 Bordeaux\n\n👉 @mimisurletoit'), 'Mimi sur le Toit'],
    [I('LE MAGNIFIQUE - LE RESTAURANT AVEC LE PLUS BEAU JARDIN ✨\n\nLe Magnifique c’est l’endroit idéal pour se régaler.\n\n📍76 Boulevard des Lilas, 13006 Marseille'), 'Le Magnifique'],
    [I('Menu du soir à la Laiterie en ce moment\n👨🏻‍🍳 @paul.martin 🔪\n#restaurant #bistronomie', { auteur: 'La Laiterie Marseille Resto' }), 'La Laiterie'],
    [I('Ma chemise vient de chez @liwen.paris\n\n📍Sale e Zucchero - 30 Rue des Lilas, 75018 Paris\n@salezucchero_paris #restaurant'), 'Sale e Zucchero'],
  ]) { const e = envieDe(t); if (nom instanceof RegExp) assert.match(e.titre, nom); else assert.equal(e.titre, nom) }
})
test('une liste d’adresses : le nom est la ligne du dessus, ou collé au @', () => {
  assert.deepEqual(noms(I('3 adresses de brunch à Paris ↓\n\n1- La Compagnie du Pain\n@lacompagniedupain 📍19 Rue des Lilas, 75009 Paris\n💶 15€\n\n2- FOUFOU\n@foufouparis 📍 55 Rue des Roses, 75003 Paris\n\n🥘Ambassade du Sud @ambassadedusud \n📍22 Rue du Lac, 75003 Paris')), ['La Compagnie du Pain', 'Foufou', 'Ambassade du Sud'])
  assert.deepEqual(noms(I('where to grab coffee in paris?\n\n1 @saint_perle \n2 @boot_cafe \n3 @maisonfleur\n#paris #coffeeshop')), ['Saint Perle', 'Boot Café', 'Maison Fleur'])
})
