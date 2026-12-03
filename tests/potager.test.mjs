import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const { compterRecoltes, totalRecoltes, encorePour, prochaineVariete, arrosageDuJour } = await loadTs('src/lib/potager.ts')
const { PLANTS } = await loadTs('src/lib/data.ts')

test('la collection compte les récoltes de chaque légume', () => {
  const r = compterRecoltes(['recolte:carotte', 'soin:potager', 'recolte:carotte', 'recolte:tomate', 'caresse'])
  assert.deepEqual(r, { carotte: 2, tomate: 1 })
  assert.equal(totalRecoltes(r), 3)
  assert.equal(totalRecoltes(), 0)
})

test('les variétés s’ouvrent au fil des récoltes', () => {
  const p = (k) => PLANTS.find((x) => x.key === k)
  assert.equal(encorePour(p('carotte'), 0), 0)
  assert.equal(encorePour(p('tournesol'), 0), 1)
  assert.equal(encorePour(p('tomate'), 1), 2)
  assert.equal(encorePour(p('citrouille'), 12), 0)
  assert.deepEqual(prochaineVariete(0).plante.key, 'tournesol')
  assert.equal(prochaineVariete(4).plante.key, 'fraise')
  assert.equal(prochaineVariete(4).encore, 1)
  assert.equal(prochaineVariete(8), null)
})

test('toute la famille a arrosé : double pousse (à deux au moins)', () => {
  assert.deepEqual(arrosageDuJour(['a', 'b', 'c'], ['a']), { n: 1, total: 3, tous: false })
  assert.deepEqual(arrosageDuJour(['a', 'b'], ['b', 'a', 'z']), { n: 2, total: 2, tous: true })
  assert.equal(arrosageDuJour(['a'], ['a']).tous, false)
})
