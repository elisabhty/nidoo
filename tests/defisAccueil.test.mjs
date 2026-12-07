import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const { suivreDefisAccueil, activiteAttend } = await loadTs('src/lib/defisAccueil.ts')
const lignes = (q, p, m = false) => [{ k: 'question', fait: q }, { k: 'photo', fait: p }, { k: 'mot', fait: m }]

test('pas de fête au premier affichage ou au changement de jour, famille ou membre', () => {
  const initial = suivreDefisAccueil(null, 'a:jour1', lignes(true, false))
  assert.deepEqual(initial.nouveaux, [])
  const autreJour = suivreDefisAccueil(initial, 'a:jour2', lignes(true, true))
  assert.deepEqual(autreJour.nouveaux, [])
  assert.deepEqual(suivreDefisAccueil(autreJour, 'b:jour2', lignes(true, true)).nouveaux, [])
})

test('un défi nouvellement fait est distingué et un rerendu sans changement ne rejoue rien', () => {
  const initial = suivreDefisAccueil(null, 'a', lignes(false, false))
  const fait = suivreDefisAccueil(initial, 'a', lignes(true, false))
  assert.deepEqual(fait.nouveaux, ['question'])
  assert.equal(suivreDefisAccueil(fait, 'a', lignes(true, false)), fait)
  const deux = suivreDefisAccueil(fait, 'a', lignes(true, true))
  assert.deepEqual(deux.nouveaux, ['photo'])
  const rouvert = suivreDefisAccueil(deux, 'a', lignes(false, true))
  assert.deepEqual(rouvert.nouveaux, [])
  assert.deepEqual(suivreDefisAccueil(rouvert, 'a', lignes(true, true)).nouveaux, ['question'])
})

test('les changements derrière une feuille attendent le retour à Maison', () => {
  const initial = suivreDefisAccueil(null, 'a', lignes(false, false))
  const cache = suivreDefisAccueil(initial, 'a', lignes(true, true), false)
  assert.equal(cache, initial)
  const retour = suivreDefisAccueil(cache, 'a', lignes(true, true))
  assert.deepEqual(retour.nouveaux, ['question', 'photo'])
  const recache = suivreDefisAccueil(retour, 'a', lignes(true, true), false)
  assert.deepEqual(recache.nouveaux, [])
  assert.deepEqual(suivreDefisAccueil(recache, 'a', lignes(true, true)).nouveaux, [])
})

test('un nouveau défi saisonnier déjà terminé ne déclenche pas une fausse fête', () => {
  const initial = suivreDefisAccueil(null, 'a', lignes(false, false))
  const avent = suivreDefisAccueil(initial, 'a', [...lignes(false, false), { k: 'avent', fait: true }])
  assert.deepEqual(avent.nouveaux, [])
})

test('une activité ne bouge que si son badge indique une action', () => {
  assert.equal(activiteAttend(undefined, 'a-faire'), false)
  assert.equal(activiteAttend('', 'a-toi'), false)
  assert.equal(activiteAttend('À nourrir', 'a-faire'), true)
  assert.equal(activiteAttend('5 parties', 'a-toi'), true)
  assert.equal(activiteAttend('Disponible', 'disponible'), false)
  assert.equal(activiteAttend('Fait', 'termine'), false)
})
