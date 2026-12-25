import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'
// L'historique d'un partage : la démo suit la même règle que la base (Elisa, 25 déc. au soir)
const { evenements, noter, MOTS_JOURNAL } = await loadTs('src/lib/journalPartage.ts', { sansReact: true })
const p = { id: 'p', quoi: ['allergies'], contacts: [], fin: '2027-01-10T10:00:00Z', jeton: 'j', code: '1', essais: 0, appareil: null, vu_le: null, signale: null, signale_le: null, pause: false }
const maintenant = Date.parse('2026-12-25T20:00:00Z')
const quoi = (x, avant = p, journal = []) => evenements(avant, { ...avant, ...x }, journal, maintenant)

test('créé, ouvert, relu', () => {
  assert.deepEqual(evenements(null, p, []), ['cree'])
  assert.deepEqual(quoi({ appareil: 'a', vu_le: 'x' }), ['ouverte'])
  const ouverte = { ...p, appareil: 'a', vu_le: 'x' }
  assert.deepEqual(quoi({ vu_le: 'y' }, ouverte, [{ quoi: 'ouverte', le: '2026-12-25T19:45:00Z' }]), [], 'la page se relit toute seule : pas une ligne à chaque fois')
  assert.deepEqual(quoi({ vu_le: 'y' }, ouverte, [{ quoi: 'ouverte', le: '2026-12-25T19:00:00Z' }]), ['lue'])
})
test('ce que le parent change', () => {
  assert.deepEqual(quoi({ fin: '2027-02-10T10:00:00Z' }), ['prolonge'])
  assert.deepEqual(quoi({ fin: '2027-01-02T10:00:00Z' }), ['modifie'])
  assert.deepEqual(quoi({ quoi: ['savoir', 'allergies'] }), ['modifie'])
  assert.deepEqual(quoi({ quoi: ['savoir', 'allergies'] }, { ...p, quoi: ['allergies', 'savoir'] }), [], 'le même choix, dans un autre ordre')
  assert.deepEqual(quoi({ code: '2' }), ['code'])
  assert.deepEqual(quoi({ code: '2', jeton: 'k' }), ['lien'])
  assert.deepEqual(quoi({ pause: true }), ['pause'])
  assert.deepEqual(quoi({ pause: false }, { ...p, pause: true }), ['reprise'])
  assert.deepEqual(quoi({ essais: 5 }, { ...p, essais: 4 }), ['bloque'])
})
test('cent lignes au plus, et les mêmes mots que la base', () => {
  let x = noter(null, p)
  for (let i = 0; i < 150; i++) x = noter(x, { ...x, code: String(i + 2) })
  assert.equal(x.journal.length, 100)
  const sql = readFileSync(new URL('../supabase/migrations/20261225213000_partages_suite.sql', import.meta.url), 'utf8')
  const dans = /quoi in \(([^)]*)\)/.exec(sql)[1].match(/[a-z]+/g).sort()
  assert.deepEqual(Object.keys(MOTS_JOURNAL).sort(), dans)
})
