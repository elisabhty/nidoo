// Ce qui reste sur le téléphone après un départ (26 déc.) : les rappels d'une maison quittée, l'anniversaire et les contacts
// d'urgence d'un compte.
import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'

const memoire = new Map()
globalThis.localStorage = {
  getItem: (k) => (memoire.has(k) ? memoire.get(k) : null),
  setItem: (k, v) => memoire.set(k, String(v)),
  removeItem: (k) => memoire.delete(k),
}
const R = await loadTs('src/lib/rappelsRegles.ts')
const { persoDe, oublierPerso } = await loadTs('src/lib/perso.ts')
const { synchroniserNaissance } = await loadTs('src/lib/naissance.ts')
const ANNIV = 'nidoo.naissance.profil', CONTACTS = 'nidoo.urgences.contacts'

test('une maison quittée ne sonne plus ; les autres, si', () => {
  const posees = [{ id: 9_000_001, extra: { maison: 'a' } }, { id: 7_100_200, extra: { maison: 'b' } }, { id: 7103, extra: { ouvrir: 'question' } }, { id: 6001 }]
  assert.deepEqual(R.aRetirer(posees, ['a', 'b']), [])
  assert.deepEqual(R.aRetirer(posees, ['a']), [{ id: 7_100_200 }])
  // plus de maison du tout : plus rien ne sonne
  assert.equal(R.aRetirer(posees, []).length, 4)
})

test('deux maisons : les rappels de l’une ne remplacent pas ceux de l’autre', () => {
  const t = [{ kind: 'tache', title: 'Pain', done: false, assigned_to: null, created_by: 'moi', echeance: '2026-12-28' }]
  const la = (m) => R.tachesARappeler(t, 'moi', new Date(2026, 11, 26, 18), m)[0].id
  assert.notEqual(la('a'), la('b'))
  const posees = [{ id: la('a'), extra: { maison: 'a' } }, { id: la('b'), extra: { maison: 'b' } }, { id: 9_000_005 }, { id: 7100 }]
  // (posée par une version d'avant, sans sa maison : elle s'en va aussi)
  assert.deepEqual(R.tachesPosees(posees, 'a'), [{ id: la('a') }, { id: 9_000_005 }])
})

test('un autre compte sur ce téléphone ne reprend ni mon anniversaire ni mes contacts d’urgence', async () => {
  localStorage.setItem(ANNIV, '03-12')
  localStorage.setItem(CONTACTS, '[{"id":"1"}]')
  // l'appli d'avant ne disait pas à qui : c'est à celle qui est là
  assert.equal(persoDe('elisa'), false)
  assert.equal(localStorage.getItem(ANNIV), '03-12')
  assert.equal(persoDe('mamie'), true)
  assert.equal(localStorage.getItem(ANNIV), null)
  assert.equal(localStorage.getItem(CONTACTS), null)
  const envois = []
  await synchroniserNaissance({ naissanceGardee: async () => null, garderNaissance: async (x) => void envois.push(x) })
  assert.deepEqual(envois, [])
  localStorage.setItem(ANNIV, '07-20')
  // je reviens : tout est là, et rien d'elle
  assert.equal(persoDe('elisa'), true)
  assert.equal(localStorage.getItem(ANNIV), '03-12')
  assert.equal(localStorage.getItem(CONTACTS), '[{"id":"1"}]')
  assert.equal(persoDe('elisa'), false)
  persoDe('mamie')
  assert.equal(localStorage.getItem(ANNIV), '07-20')
})

test('mon compte supprimé : rien de moi ne reste', () => {
  localStorage.setItem(CONTACTS, '[{"id":"2"}]')
  oublierPerso()
  assert.equal(localStorage.getItem(ANNIV), null)
  assert.equal(localStorage.getItem(CONTACTS), null)
  assert.equal(persoDe('neuf'), false)
  assert.equal(localStorage.getItem(ANNIV), null)
})
