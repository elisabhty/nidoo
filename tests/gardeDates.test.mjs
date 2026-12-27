// Les nuits choisies au crayon dans un planning de garde (Elisa, 27 déc.) : elles changent le calendrier, déplacent le relais, et se
// retrouvent pareilles partout (l'autre parent, le document, l'historique).
import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import fs from 'node:fs'
import { loadTs } from './loadTs.mjs'
const G = await loadTs('src/lib/garde.ts'), K = await loadTs('src/lib/gardeDates.ts'), M = await loadTs('src/lib/deuxMots.ts'), T = await loadTs('src/lib/deuxTrace.ts'), D = await loadTs('src/lib/ponctuation.ts')
const noel = { nom: 'Vacances de Noël', debut: '2026-12-19', fin: '2027-01-04' }
const r = { modele: 'semaine', cycle: 'aaaaaaabbbbbbb', ref: '2026-12-28', heure: '18:00', lieu: 'maison', ou: 'autre', adresse: 'Devant la gare', vacances: 'moitie', premiere: 'a', annee: 2026, zone: 'A' }
const nuit = (x, j, e = []) => G.nuit(K.gardeAvec(x, [noel], e), j)

test('au crayon : la nuit change de maison, le relais suit, et la retoucher efface la date', () => {
  assert.equal(nuit(r, '2027-01-12'), 'a')
  const un = K.changerNuit(r, [noel], '2027-01-11')
  assert.deepEqual(un.dates, { b: ['2027-01-11'] }); assert.equal(nuit(un, '2027-01-11'), 'b')
  const relais = (x) => G.passages(K.gardeAvec(x, [noel]), '2027-01-05', '2027-01-15').map((p) => p.jour)
  assert.deepEqual(relais(r), ['2027-01-11']); assert.deepEqual(relais(un), ['2027-01-12'])
  const deux = K.changerNuit(un, [noel], '2027-01-11'); assert.equal(deux.dates, undefined); assert.deepEqual(deux, r)
})
test('pendant les vacances partagées aussi, mais pas « toutes les deux semaines »', () => {
  const j = '2026-12-28', x = K.changerNuit(r, [noel], j)
  assert.notEqual(nuit(x, j), nuit(r, j)); assert.equal(K.repeterNuit(x, [noel], j), null)
})
test('toutes les deux semaines : le rythme change, la date particulière disparaît', () => {
  const x = K.changerNuit(r, [noel], '2027-01-12'), y = K.repeterNuit(x, [noel], '2027-01-12')
  assert.equal(y.modele, 'perso'); assert.equal(y.dates, undefined); assert.equal(y.cycle, 'abaaaaabbbbbbb')
  for (const j of ['2027-01-12', '2027-01-26', '2027-02-09']) assert.equal(nuit(y, j), 'b', j)
})
test('un changement accepté l’emporte, et ne se touche plus au crayon ; une date du planning se demande encore', () => {
  const x = K.changerNuit(r, [noel], '2027-01-12'), e = [{ pour: 'a', prend: '2027-01-12', rend: null }]
  assert.equal(nuit(x, '2027-01-12', e), 'a'); assert.equal(K.crayonnable(K.gardeAvec(x, [noel], e), '2027-01-12', '2027-01-01'), false)
  assert.equal(K.demandable(K.gardeAvec(x, [noel]), 'a', '2027-01-12', '2027-01-01'), true)
  // ce que la base ajoute déjà ne se compte pas deux fois
  assert.equal(K.gardeAvec(x, [noel], [{ pour: 'b', prend: '2027-01-12', rend: null, planning: true }]).echanges.length, 1)
})
test('les dates se disent, d’un parent à l’autre et dans le document', () => {
  const x = ['2027-01-12', '2027-01-13', '2027-01-20'].reduce((y, j) => K.changerNuit(y, [noel], j), r), v = { moi: 'a', autre: 'Nadir' }
  assert.equal(M.direDates(K.datesDe(x), v), 'Chez Nadir du 12 au 14 janvier, chez toi le 20 janvier')
  assert.deepEqual(M.differences(r, x, v, '2027-01-01').map((d) => d.quoi), ['dates']); assert.equal(M.differences(x, x, v, '2027-01-01').length, 0)
  assert.equal(T.detailPlanning(x, { a: 'Inès', b: 'Nadir' }, 'Milo')[5].v, 'Chez Nadir du 12 au 14 janvier, chez Inès le 20 janvier'); assert.equal(T.detailPlanning(r, { a: 'Inès', b: 'Nadir' }, 'Milo').length, 5)
  assert.deepEqual(K.datesAVenir(x, '2027-02-03'), r)
})
test('la base compte ces nuits comme l’appli', () => {
  const f = fs.readdirSync('supabase/migrations').find((x) => /planning_dates/.test(x)), sql = fs.readFileSync(`supabase/migrations/${f}`, 'utf8')
  for (const nom of ['private.deux_echanges', 'private.deux_contenu', 'private.deux_etat', 'private.deux_nuit', 'private.widget_deux', 'public.agenda_enfant']) assert.ok(sql.includes(`function ${nom}`), nom)
})
test('dicter à la suite : ce qui est écrit reste (Elisa, 27 déc.)', () => {
  assert.equal(D.suiteDictee('Une semaine sur deux, on se relaie le lundi', 'À 18 h'), 'Une semaine sur deux, on se relaie le lundi à 18 h')
  assert.equal(D.suiteDictee('On se relaie le lundi.', 'à la gare'), 'On se relaie le lundi. À la gare'); assert.equal(D.suiteDictee('Rendez-vous avec', 'Nadir'), 'Rendez-vous avec Nadir')
  assert.equal(D.suiteDictee('', 'Dentiste'), 'Dentiste'); assert.equal(D.suiteDictee('Dentiste', ''), 'Dentiste')
  assert.equal(D.suiteListe('Lait', 'Des œufs'), 'Lait, des œufs'); assert.equal(D.suiteListe('Un kilo de', 'Carottes'), 'Un kilo de carottes')
})
