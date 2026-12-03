import test from 'node:test'
import assert from 'node:assert/strict'
import { loadTs } from './loadTs.mjs'

const { gesteSuivant, attenteGeste, GESTES_SEULS, MOUVEMENTS } = await loadTs('src/lib/gestes.ts')

test('le compagnon enchaîne ses gestes sans refaire le même', () => {
  let g = null
  const vus = []
  for (let i = 0; i < 8; i++) {
    const s = gesteSuivant(g)
    assert.notEqual(s, g)
    vus.push(s)
    g = s
  }
  assert.deepEqual(new Set(vus), new Set(GESTES_SEULS))
  // après la joie (touché), il reprend au début
  assert.equal(gesteSuivant('joie'), GESTES_SEULS[0])
})

test('entre deux gestes : 3,5 à 6,5 s', () => {
  assert.equal(attenteGeste(0), 3500)
  assert.equal(attenteGeste(1), 6500)
  assert.equal(attenteGeste(2), 6500)
  assert.equal(attenteGeste(-1), 3500)
})

test('chaque geste part de sa pose et y revient (pas de saut à la fin)', () => {
  for (const [nom, m] of Object.entries(MOUVEMENTS)) {
    assert.equal(m.cadres[0].transform, 'none', nom)
    assert.equal(m.cadres.at(-1).transform, 'none', nom)
    assert.ok(m.duree >= 800 && m.duree <= 2200, nom)
    if (m.ombre) assert.equal(m.ombre.at(-1).transform, 'none', nom)
  }
})
