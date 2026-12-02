import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const { combienMontrer, texteLong } = await loadTs('src/lib/suite.ts')

test('une longue liste : les premiers, puis « Voir plus » — jamais pour une poignée (Elisa, 2 déc.)', () => {
  // 16 tâches, on en veut 6 : 6, il en reste 10
  assert.equal(combienMontrer(16, 6), 6)
  // 8 tâches : il n'en resterait que 2, on les montre toutes (pas de bouton pour deux lignes)
  assert.equal(combienMontrer(8, 6), 8)
  assert.equal(combienMontrer(7, 6), 7)
  assert.equal(combienMontrer(9, 6), 6)
  // moins que ce qu'on veut : toutes
  assert.equal(combienMontrer(3, 6), 3)
  assert.equal(combienMontrer(0, 6), 0)
  // après « Voir plus » (6 + 15) : 21 des 30 ; puis toutes
  assert.equal(combienMontrer(30, 21), 21)
  assert.equal(combienMontrer(23, 21), 23)
  // une autre poignée
  assert.equal(combienMontrer(9, 6, 3), 9)
  assert.equal(combienMontrer(10, 6, 0), 6)
})

test('un texte long se replie quand il dépasse douze lignes, pas pour deux ou trois de trop', () => {
  // des lignes de 23 px : huit se montrent, il en faut plus de douze pour replier
  assert.equal(texteLong(23 * 8, 23, 12), false)
  assert.equal(texteLong(23 * 12, 23, 12), false)
  assert.equal(texteLong(23 * 13, 23, 12), true)
  assert.equal(texteLong(23 * 22, 23, 12), true)
  // une hauteur arrondie au pixel près ne fait pas basculer
  assert.equal(texteLong(23 * 12 + 1, 23, 12), false)
  // pas encore mesuré (hauteur de ligne inconnue) : on ne replie rien
  assert.equal(texteLong(400, 0, 12), false)
  assert.equal(texteLong(400, NaN, 12), false)
})
