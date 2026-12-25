import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'

const { heureDite, jourOuvert, jourTitre, jourVu, moment, placeDe, rangerJours } = await loadTs('src/lib/joursAccueil.ts')
// (heures d'ici, quel que soit le fuseau de la machine)
const a = (j, h = 0, m = 0) => new Date(2026, 11, j, h, m)
const now = a(25, 14, 7)
const ev = (at, plus = {}) => ({ all_day: false, starts_at: at.toISOString(), ...plus })

test('en cours trois heures, puis passé', () => {
  assert.equal(moment(ev(a(25, 11, 8)), a(25, 11, 8), now), 'encours')
  assert.equal(moment(ev(a(25, 11)), a(25, 11), now), 'passe')
})

test('l’ordre : ce qui a une heure, l’anniversaire du jour, demain, puis ce qui est passé', () => {
  const l = [['marche', a(25, 9), {}], ['anniv', a(25), { all_day: true }], ['demain', a(26, 8), {}], ['judo', a(25, 14, 33), {}]]
  const ordre = l.map(([nom, at, plus]) => [nom, placeDe(ev(at, plus), at, now)]).sort((x, y) => x[1] - y[1]).map(([n]) => n)
  assert.deepEqual(ordre, ['judo', 'anniv', 'demain', 'marche'])
})

test('une journée, une carte ; la première où il reste quelque chose à vivre s’ouvre, ou celle qu’on touche', () => {
  const l = (nom, at, plus = {}, part = false) => ({ e: { ...ev(at, plus), nom }, at, part })
  const jours = rangerJours([l('ski', a(28), { all_day: true, ends_on: '2027-01-02' }), l('marche', a(25, 9)), l('judo', a(26, 10)), l('film', a(25, 20)), l('dejeuner', a(26, 12))], now)
  assert.deepEqual(jours.map((d) => [d.cle, d.lignes.map((y) => y.e.nom)]), [['2026-12-25', ['film', 'marche']], ['2026-12-26', ['judo', 'dejeuner']], ['2026-12-28', ['ski']]])
  assert.deepEqual(jours[0].lignes.map((y) => y.passe), [false, true])
  assert.equal(jourOuvert(jours, null).cle, '2026-12-25')
  assert.equal(jourOuvert(jours, '2026-12-28').cle, '2026-12-28')
  // une journée touchée qui n'existe plus : on revient à la première
  assert.equal(jourOuvert(jours, '2026-12-27').cle, '2026-12-25')
  // le soir, tout est passé : c'est demain qui s'ouvre
  assert.equal(jourOuvert(rangerJours([l('marche', a(25, 9)), l('judo', a(26, 10))], a(25, 21)), null).cle, '2026-12-26')
  // celui qu'on retire garde sa place le temps de se replier, mais n'ouvre plus sa journée
  assert.equal(jourOuvert(rangerJours([l('film', a(25, 20), {}, true), l('judo', a(26, 10))], now), null).cle, '2026-12-26')
  assert.equal(jourOuvert([], null), undefined)
})

test('un séjour commencé avant-hier se vit aujourd\'hui', () => {
  const e = ev(a(23), { all_day: true, ends_on: '2026-12-28' })
  assert.equal(jourVu(e, a(23), now).getDate(), 25)
  assert.equal(jourVu(ev(a(26, 10)), a(26, 10), now).getDate(), 26)
})

test('le jour en titre : aujourd\'hui, demain, dans 3 jours', () => {
  assert.deepEqual(jourTitre(a(25, 18), now), ['Aujourd’hui', 'vendredi 25 déc.'])
  // le soir pour le lendemain matin : c'est demain, pas « dans 8 h »
  assert.deepEqual(jourTitre(a(26, 7), a(25, 23)), ['Demain', 'samedi 26 déc.'])
  assert.deepEqual(jourTitre(a(28, 9), now), ['Dans 3 jours', 'lundi 28 déc.'])
  assert.deepEqual(jourTitre(a(38, 9), now), ['Dans 13 jours', 'jeudi 7 janv.'])
})

test('dans la carte, juste son heure : jamais le jour, ni un compte à rebours', () => {
  const dit = (at, plus) => heureDite(ev(at, plus), at, now)
  assert.equal(dit(a(25, 14, 33)), '14h33')
  assert.equal(dit(a(26, 15)), '15h00')
  assert.equal(dit(a(25, 13, 30)), '13h30 · en cours')
  assert.equal(dit(a(25, 9)), '9h00 · passé')
  assert.equal(dit(a(30), { all_day: true }), 'Toute la journée')
  // un séjour : son dernier jour, pas « toute la journée »
  assert.equal(dit(a(28), { all_day: true, ends_on: '2026-12-31' }), 'Jusqu’au jeu. 31 déc.')
  assert.equal(dit(a(28, 18), { ends_on: '2026-12-31' }), '18h00 · jusqu’au jeu. 31 déc.')
  assert.equal(dit(a(23, 18), { ends_on: '2026-12-27' }), 'Jusqu’au dim. 27 déc.')
})
