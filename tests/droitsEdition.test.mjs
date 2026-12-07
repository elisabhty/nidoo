import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const { peutModifierEvenement, peutGererAlbum } = await loadTs('src/lib/droits.ts')
const me = { id: 'elisa' }
const members = [me, { id: 'claude' }]
test('le raccourci événement respecte les droits de la fiche', () => {
  assert.equal(peutModifierEvenement({ created_by: 'claude' }, members, me), false)
  assert.equal(peutModifierEvenement({ created_by: 'elisa' }, members, me), true)
  assert.equal(peutModifierEvenement({ created_by: 'ancien' }, members, me), true)
  assert.equal(peutModifierEvenement({ created_by: 'claude', kind: 'anniversaire', members: ['elisa'] }, members, me), true)
  assert.equal(peutModifierEvenement({ created_by: 'claude', kind: 'anniversaire', members: ['elisa', 'claude'] }, members, me), false)
})
test('renommer un album est réservé à son propriétaire ou celui de la racine', () => {
  const racine = { id: 'r', owner_id: 'claude' }
  const f = { id: 'f', root_id: 'r', owner_id: 'claude' }
  assert.equal(peutGererAlbum(f, [racine], me), false)
  assert.equal(peutGererAlbum({ ...f, owner_id: 'elisa' }, [racine], me), true)
  assert.equal(peutGererAlbum(f, [{ ...racine, owner_id: 'elisa' }], me), true)
})
