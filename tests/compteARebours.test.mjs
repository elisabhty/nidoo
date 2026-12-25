import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'

const { compteEvenement, compteTache, moment, placeDe } = await loadTs('src/lib/compteARebours.ts')
// (heures d'ici, quel que soit le fuseau de la machine)
const a = (j, h = 0, m = 0) => new Date(2026, 11, j, h, m)
const now = a(25, 14, 7)
const ev = (at, plus = {}) => ({ all_day: false, starts_at: at.toISOString(), ...plus })
const lu = (c) => (c.place === 'dessus' ? `${c.petit} ${c.grand}` : `${c.grand} ${c.petit}`)
const bulle = (at, plus, quand = now) => lu(compteEvenement(ev(at, plus), at, quand))

test('un rendez-vous : des jours, puis des heures, puis des minutes', () => {
  assert.equal(bulle(a(30, 10)), '5 jours')
  assert.equal(bulle(a(26, 10)), '1 jour')
  assert.equal(bulle(a(25, 16, 30)), 'Dans 2 h')
  assert.equal(bulle(a(25, 14, 33)), '26 min')
  assert.equal(bulle(a(25, 14, 7)), 'En cours')
  // la nuit qui vient se compte en heures : « 1 jour » mentirait
  assert.equal(bulle(a(26, 7), {}, a(25, 23)), 'Dans 8 h')
})

test('toute la journée : « C’est auj. », comme le widget', () => {
  assert.equal(bulle(a(25), { all_day: true }), 'C’est auj.')
  assert.equal(bulle(a(26), { all_day: true }, a(25, 23, 50)), '1 jour')
  assert.equal(bulle(a(20), { all_day: true, ends_on: '2026-12-28' }), 'C’est auj.')
})

test('en cours trois heures, puis passé', () => {
  assert.equal(moment(ev(a(25, 11, 8)), a(25, 11, 8), now), 'encours')
  assert.equal(moment(ev(a(25, 11)), a(25, 11), now), 'passe')
  assert.equal(compteEvenement(ev(a(25, 9)), a(25, 9), now).etat, 'fini')
})

test('le trait avance quand le moment approche', () => {
  const parts = [a(38, 10), a(30, 10), a(27, 10), a(26, 10), a(25, 18), a(25, 14, 20)].map((at) => compteEvenement(ev(at), at, now).part)
  assert.deepEqual([...parts].sort((x, y) => x - y), parts)
  assert.ok(parts.every((p) => p >= 0.08 && p <= 1))
})

test('une tâche : ce qu’il reste de la journée, ou le retard', () => {
  assert.equal(lu(compteTache(a(28), now)), '3 jours')
  assert.equal(lu(compteTache(a(26), now)), '1 jour')
  assert.equal(lu(compteTache(a(25), now)), 'Reste 9 h')
  assert.equal(lu(compteTache(a(25), a(25, 23, 40))), '20 min')
  const r = compteTache(a(23), now)
  assert.equal(lu(r), 'Retard 2 j')
  assert.equal(r.etat, 'retard')
  assert.equal(r.dit, 'en retard de 2 jours')
})

test('l’ordre : ce qui a une heure, l’anniversaire du jour, demain, puis ce qui est passé', () => {
  const l = [['marche', a(25, 9), {}], ['anniv', a(25), { all_day: true }], ['demain', a(26, 8), {}], ['judo', a(25, 14, 33), {}]]
  const ordre = l.map(([nom, at, plus]) => [nom, placeDe(ev(at, plus), at, now)]).sort((x, y) => x[1] - y[1]).map(([n]) => n)
  assert.deepEqual(ordre, ['judo', 'anniv', 'demain', 'marche'])
})
