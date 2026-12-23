import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'
const { CONSIGNE_RECETTE, SCHEMA_RECETTE, recette } = await loadTs('supabase/functions/lire-document/recette.ts')
const { cadreDuPlat } = await loadTs('src/lib/photoDuPlat.ts')

const lue = (plus = {}) => ({
  assez: true, titre: ' Tarte  aux pommes ', emoji: '🥧', cat: 'dessert', plat: true, parts: 6, minutes: 55, difficulte: 'facile',
  ingredients: [{ nom: 'Pommes', qty: 4, unit: 'pce', placard: false }, { nom: 'Cannelle', qty: 0, unit: 'aucune', placard: true }, { nom: ' ', qty: 1, unit: 'g', placard: false }],
  etapes: ['Préchauffe le four à 180 °C.', '', 'Fais cuire 35 min au four.'],
  photo: { page: 1, boite: [50, 0, 480, 1000] },
  ...plus,
})

test('une photo et un lien suivent les mêmes règles de recette, mot pour mot', () => {
  const lien = readFileSync('supabase/functions/lire-lien/gemini.ts', 'utf8')
  const regles = (s) => s.slice(s.indexOf('"titre" : le nom du plat'), s.indexOf('ni « abonne-toi ».'))
  assert.ok(regles(CONSIGNE_RECETTE).length > 1500)
  assert.equal(regles(CONSIGNE_RECETTE), regles(lien.slice(lien.indexOf('const CONSIGNE_RECETTE'))))
  for (const k of SCHEMA_RECETTE.required) assert.ok(SCHEMA_RECETTE.properties[k], k)
})

test('la recette lue est remise au propre, comme celle d’un lien', () => {
  const r = recette(lue(), 1)
  assert.equal(r.titre, 'Tarte aux pommes')
  assert.deepEqual(r.ingredients, [{ nom: 'Pommes', qty: 4, unit: 'pce', placard: false }, { nom: 'Cannelle', qty: 0, unit: '', placard: true }])
  assert.equal(r.etapes.length, 2)
  assert.equal(r.lien, '')
  assert.deepEqual(r.photo, { page: 1, boite: [50, 0, 480, 1000] })
})

test('pas de quoi cuisiner : on le dit au lieu d’inventer', () => {
  assert.equal(recette(lue({ assez: false }), 1), null)
  assert.equal(recette(lue({ ingredients: [] }), 1), null)
  assert.equal(recette(lue({ etapes: [] }), 1), null)
  assert.equal(recette({}, 1), null)
})

test('la photo du plat : seulement sur une page donnée, avec un cadre entier', () => {
  assert.equal(recette(lue({ photo: { page: 0, boite: [] } }), 1).photo, null)
  assert.equal(recette(lue({ photo: { page: 3, boite: [0, 0, 500, 500] } }), 2).photo, null)
  assert.equal(recette(lue({ photo: { page: 1, boite: [0, 0, 500] } }), 1).photo, null)
  assert.equal(recette(lue({ photo: undefined }), 1).photo, null)
  assert.deepEqual(recette(lue({ photo: { page: 2, boite: [-5, 0, 1200, 500] } }), 2).photo, { page: 2, boite: [0, 0, 1000, 500] })
})

test('le cadre de la photo, en pixels', () => {
  const c = cadreDuPlat([100, 0, 500, 1000], 1650, 2200)
  assert.ok(c.x > 0 && c.x < 20 && c.y > 220 && c.y < 240)
  assert.ok(c.x + c.l <= 1650 && c.y + c.h <= 1100)
  assert.equal(cadreDuPlat([500, 0, 100, 1000], 1650, 2200), null, 'à l’envers')
  assert.equal(cadreDuPlat([0, 0, 50, 50], 1650, 2200), null, 'trop petit')
  assert.equal(cadreDuPlat([0, 0, 100, 1000], 2200, 1650), null, 'un bandeau')
  assert.equal(cadreDuPlat([0, 0, 1000], 1650, 2200), null)
  assert.equal(cadreDuPlat([0, NaN, 500, 500], 1650, 2200), null)
})
