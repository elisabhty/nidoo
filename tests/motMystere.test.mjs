import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'

const s = readFileSync('src/components/motmystere.tsx', 'utf8')

test('mot mystère : les lettres restent en place jusqu’à leur révélation (Elisa, 22 déc.)', () => {
  // l'essai est posé avant d'effacer la saisie, et la même case se retourne (une clé stable)
  assert.ok(s.indexOf('setEssai({ rang') < s.indexOf("setSaisie('')", s.indexOf('const valide')))
  assert.ok(!/key=\{enCours \?/.test(s))
})
test('mot mystère : Panda et les étoiles attendent que les lettres se soient retournées', () => {
  assert.ok(s.indexOf('REVELATION * 1000') < s.indexOf('setFete(true)'))
  assert.match(s, /lacher\.current = retenirEnvols\(\)/)
})

test('mot mystère : le bravo suit le nombre d’essais, et le prochain mot arrive à minuit, heure de Paris', async () => {
  const { loadTs } = await import('./loadTs.mjs')
  const { motBravo, motPresque, msAvantMot, texteAvantMot } = await loadTs('src/lib/parties.ts')
  assert.equal(motBravo(1), 'Du premier coup, incroyable !')
  assert.equal(motBravo(6), 'Au sixième essai, de justesse !')
  assert.match(motPresque(['01000', '22220']), /une lettre/)
  assert.doesNotMatch(motPresque(['01000', '22200']), /une lettre/)
  assert.equal(msAvantMot(new Date('2026-12-22T22:18:00Z')), 42 * 60000) // 23 h 18 à Paris
  assert.equal(texteAvantMot(42 * 60000), 'dans 42 min')
  assert.equal(texteAvantMot(185 * 60000), 'dans 3 h 05')
  assert.equal(texteAvantMot(120 * 60000), 'dans 2 h')
  assert.equal(texteAvantMot(20000), 'dans une minute')
})
