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
