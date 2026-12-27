// Les calculs de jours (Elisa, 27 déc. : « tous les calculs aussi, date »), comparés à un calcul jour par jour, bête et sûr.
import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const U = await loadTs('src/lib/util.ts')
const { dureeEnMots } = await loadTs('src/lib/video.ts')
const k = (d) => U.todayKey(d)

function aLHeureDe(iso, f) {
  const Vraie = Date, t = new Vraie(iso).getTime()
  globalThis.Date = class extends Vraie { constructor(...a) { a.length ? super(...a) : super(t) } static now() { return t } }
  try { return f() } finally { globalThis.Date = Vraie }
}

test('« hier » est le jour d’avant sur le calendrier, pas « entre 24 et 48 heures »', () => {
  aLHeureDe('2026-12-27T09:00:00', () => {
    assert.equal(U.ago('2026-12-26T08:00:00'), 'hier')
    assert.equal(U.ago('2026-12-25T23:00:00'), 'il y a 2 j') // 34 heures, mais avant-hier
    assert.equal(U.ago('2026-12-26T20:00:00'), 'il y a 13 h')
    assert.equal(U.ago('2026-12-21T08:00:00'), 'il y a 6 j')
    assert.equal(U.ago('2026-12-20T08:00:00'), '20 décembre')
  })
})

test('il y a n jours, même la nuit du changement d’heure', () => {
  aLHeureDe('2027-03-29T00:30:00', () => assert.deepEqual([U.daysAgoKey(1), U.daysAgoKey(2), U.daysAgoKey(-1)], ['2027-03-28', '2027-03-27', '2027-03-30']))
  aLHeureDe('2026-10-25T23:30:00', () => assert.equal(U.daysAgoKey(1), '2026-10-24'))
})

test('une durée arrondie ne dit jamais « 60 s »', () => {
  assert.deepEqual([59.7, 119.6, 61, 8.2].map(dureeEnMots), ['1 min', '2 min', '1 min 01', '8 s'])
})

test('ce qui revient, comparé jour par jour : tous les rythmes, plusieurs jours, fins de mois et 29 février', () => {
  let r = 11
  const n = (x) => (r = (Math.imul(r, 1103515245) + 12345) >>> 0) % x
  const jour0 = (d, p = 0) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + p)
  const debute = (e, s, j) => {
    if (j < jour0(s)) return false
    const ecart = Math.round((j - jour0(s)) / 864e5), bout = Math.min(s.getDate(), new Date(j.getFullYear(), j.getMonth() + 1, 0).getDate())
    return { rien: ecart === 0, jour: true, semaine: ecart % 7 === 0, '2semaines': ecart % 14 === 0, mois: j.getDate() === bout, annee: j.getMonth() === s.getMonth() && j.getDate() === bout }[e.repete ?? 'rien']
  }
  for (let i = 0; i < 6000; i++) {
    const repete = [null, 'jour', 'semaine', '2semaines', 'mois', 'annee'][n(6)], s = new Date(2026, n(26), 1 + n(31), n(24), n(4) * 15), duree = repete === 'jour' || n(3) ? 0 : n(repete === 'semaine' ? 6 : 9)
    const e = { starts_at: s.toISOString(), yearly: false, repete, ends_on: duree ? k(jour0(s, duree)) : null, all_day: false }, j = jour0(new Date(2026, n(40), 1 + n(31)))
    if (repete === 'annee' && j < jour0(s)) continue
    const vrai = Array.from({ length: duree + 1 }, (_, x) => debute(e, s, jour0(j, -x))).some(Boolean)
    assert.equal(!!U.occursOn(e, j), vrai, `${repete} ${k(s)} (+${duree}) le ${k(j)}`)
  }
})

test('chaque année, à cheval sur le Nouvel An : encore là le 2 janvier', () => {
  const ski = { starts_at: new Date(2025, 11, 28, 10).toISOString(), yearly: true, repete: 'annee', ends_on: '2026-01-03', all_day: true }
  const la = (a, m, j) => !!U.occursOn(ski, new Date(a, m, j))
  assert.deepEqual([la(2025, 0, 2), la(2025, 11, 27), la(2025, 11, 28), la(2026, 0, 3), la(2026, 0, 4), la(2027, 0, 2)], [false, false, true, true, false, true])
})
