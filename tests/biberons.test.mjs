// L'unité des biberons (Elisa, 1er janv. : « pouvoir choisir les unités pour les biberons ») : des millilitres ou des onces, et toujours
// des millilitres dans la base.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadTs } from './loadTs.mjs'

const B = await loadTs('src/lib/biberons.ts')

test('on relit toujours ce qu’on a écrit, en onces comme en millilitres', () => {
  for (let d = 1; d < 1000; d++) {
    const t = String(d / 10).replace('.', ',')
    assert.equal(B.chiffresBiberon(B.mlEcrits(t, 'oz'), 'oz'), t)
  }
  for (const ml of [1, 15, 90, 120, 9999]) assert.equal(B.mlEcrits(String(ml), 'ml'), ml)
  // les graduations des biberons : 30 ml par once
  assert.deepEqual([60, 90, 120, 150, 180, 240, 100].map((x) => B.quantiteDite(x, 'oz').replace('\u00a0', ' ')), ['2 oz', '3 oz', '4 oz', '5 oz', '6 oz', '8 oz', '3,3 oz'])
  assert.equal(B.quantiteDite(120, 'ml'), '120\u00a0ml')
})

test('ce qui se tape : une décimale pour les onces, aucune pour les millilitres', () => {
  assert.deepEqual(['3.5', '3,55', '120', '4oz', ',5', '3..5', ''].map((t) => B.saisieBiberon(t, 'oz')), ['3.5', '3,5', '12', '4', ',5', '3.', ''])
  assert.deepEqual(['120', '12,5', '123456', 'abc'].map((t) => B.saisieBiberon(t, 'ml')), ['120', '125', '1234', ''])
  assert.deepEqual(['', '0', '0,0', ',', '3,'].map((t) => B.mlEcrits(t, 'oz')), [null, null, null, null, 90])
})

test('changer d’unité avec un nombre déjà tapé', () => {
  assert.equal(B.mlEnChangeant('120', 'ml', 'oz'), 120) // devient 4 oz
  assert.equal(B.mlEnChangeant('4', 'ml', 'oz'), 120) // c'était des onces : il reste 4
  assert.equal(B.mlEnChangeant('4', 'oz', 'ml'), 120)
  assert.equal(B.mlEnChangeant('90', 'oz', 'ml'), 90)
  assert.equal(B.mlEnChangeant('', 'ml', 'oz'), null)
})

test('sans choix : des onces aux États-Unis, des millilitres ailleurs ; un choix gagne toujours', () => {
  assert.deepEqual(['USD', 'EUR', 'GBP', 'CAD'].map((d) => B.uniteParDefaut(null, d)), ['oz', 'ml', 'ml', 'ml'])
  assert.equal(B.uniteParDefaut('ml', 'USD'), 'ml')
  assert.equal(B.uniteParDefaut('oz', 'EUR'), 'oz')
})
