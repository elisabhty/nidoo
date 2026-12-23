import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const { elaguer, titreCourt } = await loadTs('src/lib/apercuLien.ts')

const JOUR = 86400000
test('les aperçus gardés sur l’appareil : les plus récents, sans ceux qui ont expiré (Elisa, 9 déc.)', () => {
  const maintenant = 100 * JOUR
  const g = {
    a: { t: 'A', a: '', i: null, at: maintenant - 1000 },
    b: { t: 'B', a: '', i: null, at: maintenant - 31 * JOUR }, // un aperçu de plus de 30 jours
    c: { x: 1, at: maintenant - 7 * 3600000 }, // une page illisible, il y a 7 h : on réessaiera
    d: { x: 1, at: maintenant - 3600000 },
    e: { t: 'E', a: '', i: null, at: maintenant - 5000 },
  }
  assert.deepEqual(Object.keys(elaguer(g, maintenant)), ['a', 'e', 'd'])
  assert.deepEqual(Object.keys(elaguer(g, maintenant, 2)), ['a', 'e'])
})

test('un titre de lien court pour la wishlist : avant l’émoji, la première phrase, sinon coupé sur un mot', () => {
  assert.equal(titreCourt('GRATIN CRÉMEUX BOURSIN AU POULET & POMME DE TERRE ✨️ Aujourd’hui je vous propose un gratin ultra réconfortant à base de pommes de terre fondantes.'), 'GRATIN CRÉMEUX BOURSIN AU POULET & POMME DE TERRE')
  assert.equal(titreCourt('whipped ricotta toast - four ways'), 'whipped ricotta toast - four ways')
  assert.equal(titreCourt('Le meilleur gâteau au chocolat du monde, fondant et rapide. Il vous faut seulement cinq ingrédients pour le réussir.'), 'Le meilleur gâteau au chocolat du monde, fondant et rapide.')
  assert.equal(titreCourt('Une très longue légende sans aucune ponctuation qui continue encore et encore pour voir comment elle se coupe'), 'Une très longue légende sans aucune ponctuation qui continue encore et encore…')
})

test('une adresse inconnue est retenue comme telle, une page illisible non (Elisa, 23 déc.)', async () => {
  const { chargerApercu, siteIntrouvable, apercuGarde } = await loadTs('src/lib/apercuLien.ts')
  const non = (raison) => () => Promise.reject(new Error(raison))
  assert.equal(await chargerApercu('https://sjjsjsjzk.fr/', non('introuvable')), null)
  assert.equal(siteIntrouvable('https://sjjsjsjzk.fr/'), true)
  assert.equal(apercuGarde('https://sjjsjsjzk.fr/'), null)
  await chargerApercu('https://refuse.fr/', non('page'))
  assert.equal(siteIntrouvable('https://refuse.fr/'), false)
  assert.equal(siteIntrouvable('https://jamais-vu.fr/'), false)
})
test('ce qui n’avait pas d’image avant le 23 décembre se redemande une fois', async () => {
  const { aRedemander } = await loadTs('src/lib/apercuLien.ts')
  const avant = Date.UTC(2026, 11, 22), apres = Date.UTC(2026, 11, 24)
  assert.equal(aRedemander({ x: 1, at: avant }), true)
  assert.equal(aRedemander({ i: null, at: avant }), true)
  assert.equal(aRedemander({ i: 'data:image/jpeg;base64,x', at: avant }), false)
  assert.equal(aRedemander({ x: 1, at: apres }), false)
})
