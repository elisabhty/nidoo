import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const { doublonTache, correspondAjout } = await loadTs('src/lib/ajoutTache.ts')
const tache = (id, title, assigned_to = null, event_id = null, done = false) => ({ id, title, assigned_to, event_id, done, kind: 'tache' })

test('une tâche identique en attente ou confirmée bloque une nouvelle validation', () => {
  const a = { ...tache('attente-1', 'Acheter le gâteau'), connus: new Set(), ok: false }
  assert.equal(doublonTache([a], 'acheter le gateau !', null), a)
  const confirmée = { ...a, ok: true }
  assert.equal(doublonTache([confirmée], 'Acheter le gâteau', null), confirmée)
  assert.equal(doublonTache([], 'Acheter le gâteau', null), undefined)
  assert.equal(doublonTache([a], 'Acheter le gâteau', 'claude'), undefined)
  assert.equal(doublonTache([{ ...a, done: true }], 'Acheter le gâteau', null), undefined)
  assert.equal(doublonTache([{ ...a, kind: 'course' }], 'Acheter le gâteau', null), undefined)
})
test('une confirmation ne fait pas disparaître un autre ajout de même titre', () => {
  const a = { ...tache('attente-1', 'Acheter le gâteau', 'claude', 'anniversaire'), connus: new Set(['ancienne']) }
  assert.equal(correspondAjout(tache('nouvelle', a.title, 'claude', 'anniversaire'), a), true)
  assert.equal(correspondAjout(tache('ancienne', a.title, 'claude', 'anniversaire'), a), false)
  assert.equal(correspondAjout(tache('nouvelle', a.title, null, 'anniversaire'), a), false)
  assert.equal(correspondAjout(tache('nouvelle', a.title, 'claude', 'noel'), a), false)
})
