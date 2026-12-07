import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const { creerTimersListe } = await loadTs('src/lib/timersListe.ts')

function horlogeFausse() {
  let id = 0
  const callbacks = new Map()
  return {
    callbacks,
    setTimeout(f) { callbacks.set(++id, f); return id },
    clearTimeout(id) { callbacks.delete(id) },
    lancer(id) {
      const f = callbacks.get(id)
      callbacks.delete(id)
      f?.()
    },
  }
}

test('démonter durant une validation ou suppression exécute les écritures, pas les animations', () => {
  const horloge = horlogeFausse()
  const timers = creerTimersListe(horloge)
  const actions = []
  timers.planifier(() => actions.push('bravo'), 650)
  timers.planifier(() => actions.push('rangement'), 1050)
  timers.planifier(() => actions.push(['validation', timers.vivant]), 1350, true)
  timers.planifier(() => actions.push('départ'), 420)
  timers.planifier(() => actions.push(['suppression', timers.vivant]), 1100, true)
  timers.planifier(() => actions.push('expiration'), 5000)
  timers.arreter()
  timers.arreter()
  assert.deepEqual(actions, [['validation', false], ['suppression', false]])
  assert.equal(horloge.callbacks.size, 0)
})

test('une écriture déjà exécutée ne se répète pas au démontage', () => {
  const horloge = horlogeFausse()
  const timers = creerTimersListe(horloge)
  let ecritures = 0
  const id = timers.planifier(() => ecritures++, 1350, true)
  horloge.lancer(id)
  timers.arreter()
  assert.equal(ecritures, 1)
})

test('annuler un timer, ignorer les callbacks visuels tardifs et reprendre après StrictMode', () => {
  const horloge = horlogeFausse()
  const timers = creerTimersListe(horloge)
  const actions = []
  const id = timers.planifier(() => actions.push('annulé'), 1800)
  timers.annuler(id)
  timers.arreter()
  timers.planifier(() => actions.push('visuel tardif'), 1)
  timers.planifier(() => actions.push('écriture acceptée'), 1, true)
  timers.reprendre()
  const nouveau = timers.planifier(() => actions.push('nouveau'), 1)
  horloge.lancer(nouveau)
  assert.deepEqual(actions, ['écriture acceptée', 'nouveau'])
  assert.equal(horloge.callbacks.size, 0)
})

test('les registres de deux listes sont indépendants', () => {
  const horloge = horlogeFausse()
  const a = creerTimersListe(horloge)
  const b = creerTimersListe(horloge)
  let compteur = 0
  a.planifier(() => compteur++, 100)
  const id = b.planifier(() => compteur++, 100)
  a.arreter()
  horloge.lancer(id)
  assert.equal(compteur, 1)
})
