import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const { estNuit, anniversaireAdoption, arriveLe } = await loadTs('src/lib/compagnonDates.ts')

test('il dort de 21 h à 6 h', () => {
  assert.equal(estNuit(new Date(2026, 11, 3, 20, 59)), false)
  assert.equal(estNuit(new Date(2026, 11, 3, 21, 0)), true)
  assert.equal(estNuit(new Date(2026, 11, 4, 3, 0)), true)
  assert.equal(estNuit(new Date(2026, 11, 4, 5, 59)), true)
  assert.equal(estNuit(new Date(2026, 11, 4, 6, 0)), false)
})

test('son anniversaire d’adoption : le même jour, chaque année', () => {
  const adopte = new Date(2025, 11, 3, 18, 0).toISOString()
  assert.equal(anniversaireAdoption(adopte, new Date(2026, 11, 3, 9)), 1)
  assert.equal(anniversaireAdoption(adopte, new Date(2028, 11, 3, 23)), 3)
  assert.equal(anniversaireAdoption(adopte, new Date(2026, 11, 4)), 0)
  assert.equal(anniversaireAdoption(adopte, new Date(2025, 11, 3, 20)), 0, 'pas le jour même de son arrivée')
  // arrivé un 29 février : fêté le 28 les autres années
  const bissextile = new Date(2028, 1, 29, 12).toISOString()
  assert.equal(anniversaireAdoption(bissextile, new Date(2029, 1, 28)), 1)
  assert.equal(anniversaireAdoption(bissextile, new Date(2032, 1, 29)), 4)
})

test('le souvenir de son arrivée', () => {
  const m = new Date(2026, 11, 3, 15)
  assert.equal(arriveLe(new Date(2026, 11, 3, 8).toISOString(), m), 'arrivé aujourd’hui')
  assert.equal(arriveLe(new Date(2026, 11, 2, 23).toISOString(), m), 'arrivé hier')
  assert.equal(arriveLe(new Date(2026, 11, 1, 10).toISOString(), m), 'arrivé le 1er\u00A0décembre 2026')
  assert.equal(arriveLe(new Date(2025, 6, 14, 10).toISOString(), m), 'arrivé le 14\u00A0juillet 2025')
})
