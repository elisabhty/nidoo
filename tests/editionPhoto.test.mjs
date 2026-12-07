import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const { memoriserEdition } = await loadTs('src/lib/editionPhoto.ts')
const original = new Blob(['original'])
const filtre = new Blob(['filtré'])
const sticker = { i: 'coeur', x: 100, y: 200, s: 80, r: 0 }

test('annuler dans l’ordre inverse restitue cadre, filtre et photo affichée', () => {
  const historique = []
  memoriserEdition(historique, { f: 'aucun', stickers: [], shown: original })
  memoriserEdition(historique, { f: 'pop', stickers: [], shown: filtre })
  memoriserEdition(historique, { f: 'pop', fr: 'dentelle', stickers: [sticker], shown: filtre })
  const avantRetrait = historique.pop()
  assert.deepEqual(avantRetrait.stickers, [sticker])
  assert.equal(avantRetrait.fr, 'dentelle')
  const avantCadre = historique.pop()
  assert.equal(avantCadre.fr, undefined)
  assert.equal(avantCadre.shown, filtre)
  const avantFiltre = historique.pop()
  assert.equal(avantFiltre.f, 'aucun')
  assert.equal(avantFiltre.shown, original)
  assert.equal(historique.length, 0)
})

test('le retour arrière mémorise le sticker exact, ses coordonnées et son ordre', () => {
  const historique = []
  const autre = { ...sticker, i: 'etoile', x: 500, r: 30 }
  const actuel = [ { ...sticker }, autre ]
  memoriserEdition(historique, { f: 'aucun', stickers: actuel, shown: original })
  actuel[0].x = 900
  actuel.reverse()
  actuel.pop()
  assert.deepEqual(historique[0].stickers, [sticker, autre])
})

test('l’historique garde au plus 30 états, sans recopier les blobs', () => {
  const historique = []
  for (let i = 0; i < 40; i++) memoriserEdition(historique, { f: 'aucun', stickers: [{ ...sticker, x: i }], shown: original })
  assert.equal(historique.length, 30)
  assert.equal(historique[0].stickers[0].x, 10)
  assert.equal(historique.at(-1).stickers[0].x, 39)
  assert.equal(historique[0].shown, original)
})
