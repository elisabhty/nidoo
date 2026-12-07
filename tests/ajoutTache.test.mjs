import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const { doublonTache, correspondAjout, tachePourMoi, annulerApresValidation } = await loadTs('src/lib/ajoutTache.ts')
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

test('Pour moi inclut les tâches communes et personnelles, pas celles des autres', () => {
  assert.equal(tachePourMoi({ assigned_to: null }, 'elisa'), true)
  assert.equal(tachePourMoi({}, 'elisa'), true)
  assert.equal(tachePourMoi({ assigned_to: 'elisa' }, 'elisa'), true)
  assert.equal(tachePourMoi({ assigned_to: 'claude' }, 'elisa'), false)
})

test('Annuler attend la validation et ne renverse pas une écriture en échec', async () => {
  let resoudre
  const validation = new Promise(resolve => { resoudre = resolve })
  const actions = []
  const annulation = annulerApresValidation(validation, () => actions.push('réouverte'))
  assert.deepEqual(actions, [])
  resoudre(true)
  await annulation
  assert.deepEqual(actions, ['réouverte'])
  await annulerApresValidation(Promise.resolve(false), () => actions.push('erreur'))
  assert.deepEqual(actions, ['réouverte'])
})
