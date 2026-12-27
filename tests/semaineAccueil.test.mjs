import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'

const { semaineALAccueil, cleSemaine } = await loadTs('src/lib/semaine.ts')
// le dimanche 27 décembre 2026, et le lundi qui suit
const dim = (h, m = 0) => new Date(2026, 11, 27, h, m), lun = (h, m = 0) => new Date(2026, 11, 28, h, m)

test('« Notre semaine » reste sur l’accueil jusqu’au dimanche 23 h 59, même déjà regardée (Elisa, 27 déc.)', () => {
  for (const [h, m] of [[0, 0], [9, 0], [18, 4], [23, 59]]) for (const vue of [false, true]) assert.equal(semaineALAccueil(vue, dim(h, m)), true, `${h}h${m} ${vue}`)
  assert.equal(semaineALAccueil(true, new Date(2026, 11, 27, 23, 59, 59)), true)
  assert.equal(semaineALAccueil(true, new Date(2026, 11, 26, 23, 59, 59)), false)
})

test('à minuit elle s’en va ; le lundi matin, seulement pour qui ne l’a pas vue', () => {
  assert.equal(semaineALAccueil(true, lun(0)), false)
  assert.equal(semaineALAccueil(false, lun(0)), true)
  assert.equal(semaineALAccueil(false, lun(11, 59)), true)
  assert.equal(semaineALAccueil(false, lun(12)), false)
  for (const j of [29, 30, 31]) assert.equal(semaineALAccueil(false, new Date(2026, 11, j, 10)), false)
  // la même semaine des deux côtés de minuit : vue le dimanche, vue le lundi
  assert.equal(cleSemaine(dim(23, 59)), cleSemaine(lun(8)))
})
