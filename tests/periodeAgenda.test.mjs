import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const { casesAgenda, deplacerAgenda } = await loadTs('src/lib/periodeAgenda.ts')

test('le 19 décembre ouvre sa semaine du lundi au dimanche, sans répéter la journée choisie', () => {
  const jour = '2026-12-19'
  const semaine = casesAgenda(jour, true)
  assert.deepEqual(semaine, [14, 15, 16, 17, 18, 19, 20].map(j => '2026-12-' + j))
  const mois = casesAgenda(jour, false)
  assert.equal(mois.indexOf(jour), 19)
  assert.equal(mois.filter(Boolean).length, 31)
  assert.equal(mois.at(-1), '2026-12-31')
})

test('la semaine du dimanche au samedi, et le dimanche même', () => {
  assert.deepEqual(casesAgenda('2026-12-19', true, 7), [13, 14, 15, 16, 17, 18, 19].map(j => '2026-12-' + j))
  assert.equal(casesAgenda('2026-12-20', true, 7)[0], '2026-12-20')
  assert.equal(casesAgenda('2026-12-18', true, 6)[0], '2026-12-12')
})

test('une semaine reste entière entre deux années et lors du changement d’heure', () => {
  const semaine = casesAgenda('2027-01-01', true)
  assert.equal(semaine[0], '2026-12-28')
  assert.equal(semaine[6], '2027-01-03')
  assert.equal(deplacerAgenda('2027-01-01', true, -1), '2026-12-25')
  assert.equal(deplacerAgenda('2026-03-27', true, 1), '2026-04-03')
  assert.equal(deplacerAgenda('2026-10-23', true, 1), '2026-10-30')
})

test('changer de mois conserve le jour si possible, y compris en année bissextile', () => {
  assert.equal(deplacerAgenda('2026-12-19', false, 1), '2027-01-19')
  assert.equal(deplacerAgenda('2027-01-31', false, 1), '2027-02-28')
  assert.equal(deplacerAgenda('2028-03-31', false, -1), '2028-02-29')
})
