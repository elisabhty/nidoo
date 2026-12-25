import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'

const { autresDits, heureDite, jourTitre, jourVu, moment, placeDe } = await loadTs('src/lib/joursAccueil.ts')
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

test('ce que la carte ne montre pas : le jour de la dernière carte est nommé, le reste est « à venir »', () => {
  const x = (j, passe = false) => ({ jour: a(j, 18), passe }), dit = (vus, caches) => autresDits(vus, caches, now).replace(/\u00a0/g, ' ')
  assert.equal(dit([x(25)], []), '')
  assert.equal(dit([x(25), x(26), x(30)], [x(31)]), '+ 1 autre à venir')
  // quatre le même jour : le dernier ne passe pas pour un rendez-vous lointain
  assert.equal(dit([x(25), x(25), x(25)], [x(25)]), '+ 1 autre aujourd’hui')
  assert.equal(dit([x(25), x(25), x(25)], [x(25), x(31)]), '+ 2 autres, dont 1 aujourd’hui')
  assert.equal(dit([x(25), x(26), x(26)], [x(26), x(26)]), '+ 2 autres demain')
  assert.equal(dit([x(25), x(26), x(30)], [x(30), x(31)]), '+ 2 autres, dont 1 mercredi')
  // un rendez-vous passé n'est pas « à venir », et la carte d'un rendez-vous passé ne donne pas son jour
  assert.equal(dit([x(26), x(27), x(28)], [x(25, true)]), '+ 1 autre')
  assert.equal(dit([x(26), x(27), x(25, true)], [x(25, true)]), '+ 1 autre')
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
