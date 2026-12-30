import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'
// Les trois audits du 28 déc. (partager, fiches, personnages) : un essai par bug retrouvé dans le code.

const { ajouter, relire, retirer, ouvert } = await loadTs('src/lib/filePartages.ts')
test('chaque nouveau lien partagé remplace le précédent, même après redémarrage', () => {
  const h = Date.UTC(2026, 11, 28, 14)
  let l = []
  for (let i = 1; i <= 5; i++) l = ajouter(l, `https://exemple.fr/${i}`, h + i)
  assert.deepEqual(l.map((p) => p.url.slice(-1)), ['5'])
  assert.equal(ajouter(l, 'https://exemple.fr/5', h + 9), l, 'le même lien annoncé deux fois : une seule feuille')
  const avant = l[0].id
  // Le nouveau lien est gardé sur ce téléphone, même si une ancienne feuille répond en retard.
  l = ajouter(l, 'https://exemple.fr/6', h + 10)
  assert.equal(retirer(l, avant), l)
  assert.equal(l[0].url, 'https://exemple.fr/6')
  l = relire(JSON.stringify(l), h + 3600e3)
  assert.equal(l.length, 1)
  assert.deepEqual(relire(JSON.stringify(l), h + 25 * 3600e3), [], 'un lien d’hier ne surgit pas tout seul')
  // une ancienne file d’attente : c’est seulement le dernier lien qui compte
  const ancienne = JSON.stringify([{ ...l[0], id: avant, url: 'https://exemple.fr/5' }, l[0]])
  assert.equal(relire(ancienne, h)[0].url, 'https://exemple.fr/6')
  for (let i = 0; i < 3; i++) l = ouvert(l, l[0].id)
  assert.deepEqual(relire(JSON.stringify(l), h + 60e3), [], 'un lien qui fait tomber l’appli n’est pas rouvert sans fin')
  assert.deepEqual(retirer(l, l[0].id), [])
  for (const abime of [null, '', '{', '{}', '[null,3,{"url":"javascript:alert(1)"}]']) assert.deepEqual(relire(abime, h), [])
})

const { lireRecette, ingredientDe, vraiesEtapes } = await loadTs('src/lib/lecture/recette.ts')
test('une étape d’un seul mot n’est pas perdue', () => {
  const r = lireRecette('Purée maison\nIngrédients\n1 kg de pommes de terre\n50 g de beurre\nPréparation\n1. Épluchez les pommes de terre.\n2. Faites cuire 20 min.\n3. Mixez.\n4. Salez.\n5. Servez.')
  assert.deepEqual(r.etapes, ['Épluche les pommes de terre.', 'Fais cuire 20 min. Mixe. Sale. Sers.'])
  assert.deepEqual(vraiesEtapes(['1', 'p. 12', 'Mixe']), ['Mixe.'])
})
test('les ingrédients gardent ce qui compte, sans leur prix', () => {
  const i = (t) => { const x = ingredientDe(t); return [x.nom, x.qty, x.unit] }
  assert.deepEqual(i('200 g de farine (sans gluten)'), ['Farine sans gluten', 200, 'g'])
  assert.deepEqual(i('⅛ l de lait'), ['Lait', 125, 'ml'])
  assert.deepEqual(i('1½ cuillère à soupe d’huile'), ['Huile', 1.5, 'cas'])
  assert.deepEqual(i('3 pommes 1,20 €'), ['Pommes', 3, 'pce'])
  assert.equal(i('100 g de noix de cajou grillées non salées concassées grossièrement au couteau')[0], 'Noix de cajou grillées non salées concassées grossièrement', 'jamais un mot coupé')
})
const { recetteDeLaPage } = await loadTs('supabase/functions/lire-lien/pageRecette.ts')
test('une page de recette : ses virgules entre parenthèses, ses deux préparations', () => {
  const page = (o) => `<script type="application/ld+json">${JSON.stringify({ '@type': 'Recipe', name: 'Tarte', ...o })}</script>`
  const section = (name, ...t) => ({ '@type': 'HowToSection', name, itemListElement: t.map((text) => ({ '@type': 'HowToStep', text })) })
  const r = recetteDeLaPage(page({ recipeIngredient: '200 g de farine (T45, T55), 1,5 l de lait, 3 œufs', recipeInstructions: [section('Pour la pâte', 'Mélangez.', 'Laissez reposer.'), section('Pour la garniture :', 'Coupez les pommes.')] }))
  assert.deepEqual(r.ingredients, ['200 g de farine (T45, T55)', '1,5 l de lait', '3 œufs'])
  assert.deepEqual(r.etapes, ['Pour la pâte : Mélangez.', 'Laissez reposer.', 'Pour la garniture : Coupez les pommes.'])
})

const { lireEnvie } = await loadTs('src/lib/lecture/envie.ts')
test('un cadeau d’un site étranger garde sa monnaie', () => {
  const lu = (t) => { const r = lireEnvie(t); return [r.genre, r.titre, r.prix] }
  assert.deepEqual(lu('Wooden train set\n$29.99\nAdd to cart\nIn stock'), ['cadeau', 'Wooden train set', '29,99 $'])
  assert.deepEqual(lu('Sofa\n£1,299.00\nAdd to basket'), ['cadeau', 'Sofa', '1299,00 £'])
  assert.deepEqual(lu('Train en bois\nCHF 35.00\nAjouter au panier'), ['cadeau', 'Train en bois', '35,00 CHF'])
  assert.deepEqual(lu('Train en bois\n29 €99\nAjouter au panier'), ['cadeau', 'Train en bois', '29,99 €'])
})

const { pointApres } = await loadTs('src/lib/situerEnvie.ts')
test('corriger le nom d’un resto sans réseau ne l’enlève pas de la carte', () => {
  const p = { adresse: 'x', lat: 1, lon: 2 }
  assert.equal(pointApres(null, false), undefined)
  assert.equal(pointApres(null, true), null, 'une autre adresse : l’ancien point serait faux')
  assert.equal(pointApres(p, false), p)
})

const g = await loadTs('src/lib/garde.ts')
test('un week-end sur deux : la question a deux réponses possibles, quel que soit le jour où on la pose', () => {
  for (let i = 0; i < 7; i++) {
    const auj = g.plus('2026-12-28', i), v = g.vendrediDe(auj)
    assert.ok([4, 5].includes(g.jourSemaine(v)) && g.ecart(auj, v) >= 0 && g.ecart(auj, v) < 7, auj)
    for (const principal of ['a', 'b']) for (const chez of ['a', 'b']) {
      const r = g.calerCeSoir(g.rythmeDeDepart(auj, { modele: 'weekend', cycle: g.cycleDe('weekend', { principal }) }), v, chez)
      assert.equal(g.nuit({ rythme: { ...r, vacances: 'rythme' }, vacances: [], echanges: [] }, v), chez, `${auj} ${principal} ${chez}`)
    }
  }
})

test('les allergies gardées sur ce téléphone s’en vont avec le compte et la maison', async () => {
  const s = new Map([['nidoo.allergies.m1', '[1]'], ['nidoo.cuisine.m1', '{}'], ['nidoo.allergies.m2', '[2]'], ['nidoo.cuisine.m2', '{}'], ['nidoo.cuisine.voix', '1'], ['nidoo.sons', '1']])
  globalThis.localStorage = new Proxy({ removeItem: (k) => s.delete(k) }, { ownKeys: () => [...s.keys()], getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }) })
  try {
    const { rangerAllergies } = await loadTs('src/lib/copieAllergies.ts')
    rangerAllergies([{ family: { id: 'm1' } }])
    assert.deepEqual([...s.keys()], ['nidoo.allergies.m1', 'nidoo.cuisine.m1', 'nidoo.cuisine.voix', 'nidoo.sons'])
    rangerAllergies()
    assert.deepEqual([...s.keys()], ['nidoo.cuisine.voix', 'nidoo.sons'])
  } finally { delete globalThis.localStorage }
  const b = readFileSync('src/lib/supabaseBackend.ts', 'utf8')
  assert.equal(b.match(/await effacerCopies\(\)\n\s+rangerAllergies\(\)/g)?.length, 2, 'se déconnecter, et supprimer son compte')
})

const { humeurDite } = await loadTs('src/lib/humeurDite.ts'), { MOODS } = await loadTs('src/lib/data.ts')
test('chaque humeur a son idée à elle', () => {
  const idees = MOODS.map((m) => humeurDite(m.key).idee)
  assert.equal(new Set(idees).size, idees.length, idees.join(' | '))
  for (const i of idees) assert.doesNotMatch(i, /tout changer/)
})

const { cleHabille } = await loadTs('src/lib/habille.ts'), { lookOf, mettre } = await loadTs('src/lib/look.ts'), { PERSOS } = await loadTs('src/lib/persos.ts'), { TENUES } = await loadTs('src/lib/tenues.ts')
test('des cheveux en épis s’aplatissent sous un bonnet ou une casquette ; le reste se pose par-dessus, sans refaire la figurine', () => {
  const nu = lookOf('perso:k61')
  assert.equal(cleHabille(nu), '')
  for (const a of ['bonnet', 'casquette']) assert.ok(cleHabille(mettre(nu, a)).endsWith(`|${a}`), a)
  for (const a of ['paille', 'couronne', 'fleurs', 'noeud', 'lunettes', 'boucles']) assert.equal(cleHabille(mettre(nu, a)), '', a)
})
test('des jambes nues ont la couleur de la peau, pas celle de collants', () => {
  assert.equal(TENUES.fi7.jl, null)
  assert.match(cleHabille(mettre(lookOf(`perso:k${PERSOS.findIndex((p) => p.id === 'fi7') + 1}`), 'robe')), /^fi7-2\./, 'l’image gardée sur les téléphones se refait')
})
