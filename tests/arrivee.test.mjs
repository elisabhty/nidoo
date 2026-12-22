import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadTs } from './loadTs.mjs'

const { motAnniversaire, quiAttend } = await loadTs('src/lib/arrivee.ts')
const net = (s) => s.replace(/\u00a0/g, ' ')

test('Qui attend dans la maison : jamais « 1 personnes », jamais un trou', () => {
  assert.equal(net(quiAttend(3, '', 'Flocon')), '3 personnes et Flocon t’attendent.')
  assert.equal(net(quiAttend(1, '', null)), 'Une personne t’attend.')
  assert.equal(net(quiAttend(1, '', 'Moka')), 'Une personne et Moka t’attendent.')
  assert.equal(net(quiAttend(1, 'Marie', null)), 'Marie t’attend.')
  assert.equal(net(quiAttend(1, 'Marie', 'Moka')), 'Marie t’attend, avec Moka.')
  assert.equal(net(quiAttend(2, 'Marie', null)), 'Marie t’attend, avec une autre personne.')
  assert.equal(net(quiAttend(5, 'Marie', 'Moka')), 'Marie t’attend, avec 4 autres personnes et Moka.')
})

test('Mochi compte les jours jusqu’à l’anniversaire', () => {
  const le = (j, m, a) => motAnniversaire(j, m, 'mars', new Date(...a))
  assert.match(le(22, 12, [2026, 11, 22, 23, 50]), /aujourd’hui/)
  assert.match(le(23, 12, [2026, 11, 22]), /demain/)
  assert.match(le(1, 1, [2026, 11, 31]), /demain/)
  assert.match(le(5, 1, [2026, 11, 22]), /Plus que 14 jours/)
  assert.match(le(29, 3, [2026, 2, 27]), /Plus que 2 jours/) // le passage à l’heure d’été
  assert.match(le(14, 3, [2026, 11, 22]), /^Le 14 mars \?/)
  assert.match(le(1, 3, [2026, 5, 1]), /^Le 1er mars \?/)
  assert.match(le(29, 2, [2027, 1, 27]), /demain/)
  assert.match(le(29, 2, [2028, 1, 27]), /Plus que 2 jours/)
})
