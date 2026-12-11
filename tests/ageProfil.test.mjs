import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const {ageProfil, groupeAge} = await loadTs('src/lib/ageProfil.ts')
test('Âge au jour de l’anniversaire et veille', () => {
  const date = new Date(2026, 9, 13)
  assert.equal(ageProfil(13,10,1997,date),29)
  assert.equal(ageProfil(14,10,1997,date),28)
  assert.equal(ageProfil(13,10,2026,date),0)
  assert.equal(ageProfil(14,10,2026,date),null)
})
test('Dates impossibles et 29 février', () => {
  const date = new Date(2026, 0, 1)
  assert.equal(ageProfil(29,2,2000,date),25)
  assert.equal(ageProfil(29,2,2001,date),null)
  assert.equal(ageProfil(31,4,2020,date),null)
  assert.equal(ageProfil(1,1,0,date),null)
})
test('Tranches de la galerie', () => {
  assert.deepEqual([11,12,17,18,35,60].map(groupeAge),['enfant','ado','ado','jeune','adulte','senior'])
})
