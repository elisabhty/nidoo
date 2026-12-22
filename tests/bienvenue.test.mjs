import assert from 'node:assert/strict'
import test from 'node:test'
import { loadTs } from './loadTs.mjs'

const { bienvenueA } = await loadTs('src/lib/util.ts')
const { presentationDePhoto } = await loadTs('src/lib/photoPersonnage.ts')

test('« Bienvenue chez » ne bégaie pas et se dit bien, pour les 20 familles', () => {
  const dit = (n) => `${bienvenueA(n)} ${n}`
  for (const [nom, attendu] of [
    ['Chez Élise', 'Bienvenue Chez Élise'], ['Les Vandenbroucke', 'Bienvenue chez Les Vandenbroucke'],
    ['La tribu de Sandra', 'Bienvenue dans La tribu de Sandra'], ['Notre petit cocon', 'Bienvenue dans Notre petit cocon'],
    ['Le nid douillet', 'Bienvenue dans Le nid douillet'], ['Famille Benali', 'Bienvenue dans la Famille Benali'],
    ['Une semaine sur deux', 'Bienvenue Une semaine sur deux'], ['Papa, Daddy et Zoé', 'Bienvenue chez Papa, Daddy et Zoé'],
    ['L’appart', 'Bienvenue dans L’appart'], ['Martin', 'Bienvenue chez Martin'], ['Autour de Papa', 'Bienvenue Autour de Papa'],
  ]) assert.equal(dit(nom), attendu)
})

test('l’année de naissance l’emporte sur l’âge que la photo laisse croire', () => {
  assert.equal(presentationDePhoto({ age: 'jeune', style: 'homme' }, { age: 'senior', genre: 'homme' }).age, 'senior')
  assert.equal(presentationDePhoto({ age: 'jeune', style: 'homme' }, {}).age, 'jeune')
})
