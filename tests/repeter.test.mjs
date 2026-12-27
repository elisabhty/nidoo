import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const { dateEvenementAffichee, finDe, nextOccurrence, occursOn, rythme, repeteDe } = await loadTs('src/lib/util.ts')

const jj = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const ev = (debut, repete, plus = {}) => ({ starts_at: new Date(`${debut}T18:00`).toISOString(), yearly: repete === 'annee', weekly: repete === 'semaine', repete, ...plus })
const le = (j) => new Date(`${j}T10:00`)

test('les anciens événements gardent leur rythme', () => {
  assert.equal(repeteDe({ starts_at: '', yearly: true }), 'annee')
  assert.equal(repeteDe({ starts_at: '', yearly: false, weekly: true }), 'semaine')
  assert.equal(repeteDe({ starts_at: '', yearly: false }), null)
})

test('chaque jour, chaque semaine, une semaine sur deux', () => {
  assert.equal(jj(nextOccurrence(ev('2026-11-02', 'jour'), false, le('2026-11-21'))), '2026-11-21')
  assert.equal(jj(nextOccurrence(ev('2026-11-02', 'semaine'), false, le('2026-11-21'))), '2026-11-23') // un lundi
  assert.equal(jj(nextOccurrence(ev('2026-11-02', '2semaines'), false, le('2026-11-21'))), '2026-11-30')
  assert.equal(jj(nextOccurrence(ev('2026-11-02', '2semaines'), false, le('2026-11-16'))), '2026-11-16')
  assert.ok(occursOn(ev('2026-11-02', '2semaines'), le('2026-11-16')))
  assert.equal(occursOn(ev('2026-11-02', '2semaines'), le('2026-11-23')), null)
  // pas avant le premier jour
  assert.equal(jj(nextOccurrence(ev('2026-12-10', 'jour'), false, le('2026-11-21'))), '2026-12-10')
  assert.equal(occursOn(ev('2026-12-10', 'jour'), le('2026-11-21')), null)
})

test('chaque mois, le même jour (le 31 tombe le dernier jour des mois courts)', () => {
  assert.equal(jj(nextOccurrence(ev('2026-09-05', 'mois'), false, le('2026-11-21'))), '2026-12-05')
  assert.equal(jj(nextOccurrence(ev('2026-09-25', 'mois'), false, le('2026-11-21'))), '2026-11-25')
  assert.equal(jj(nextOccurrence(ev('2026-01-31', 'mois'), false, le('2027-02-10'))), '2027-02-28')
  assert.ok(occursOn(ev('2026-09-05', 'mois'), le('2027-03-05')))
  assert.equal(occursOn(ev('2026-09-05', 'mois'), le('2027-03-06')), null)
})

test('la petite phrase du rythme', () => {
  assert.equal(rythme(ev('2026-11-02', 'jour'), le('2026-11-21')), 'Tous les jours')
  assert.equal(rythme(ev('2026-11-02', 'semaine'), le('2026-11-23')), 'Tous les lundis')
  assert.equal(rythme(ev('2026-11-02', '2semaines'), le('2026-11-30')), 'Un lundi sur deux')
  assert.equal(rythme(ev('2026-11-01', 'mois'), le('2026-12-01')), 'Tous les mois, le 1er')
  assert.equal(rythme(ev('2026-11-14', 'mois'), le('2026-12-14')), 'Tous les mois, le 14')
  // un séjour garde ses vraies dates, quel que soit le jour qu'on regarde (27 déc. : « Du 26 décembre au 10 janvier »)
  const vacances = { ...ev('2026-12-19'), all_day: true, ends_on: '2027-01-03' }
  for (const j of ['2026-12-19', '2026-12-26', '2027-01-03']) assert.equal(rythme(vacances, le(j)), 'Du 19 décembre au 3 janvier')
  assert.equal(rythme({ ...ev('2026-11-28'), all_day: true, ends_on: '2026-11-29' }, le('2026-11-29')), 'Du 28 au 29 novembre')
})

test('la fiche garde l’occurrence sélectionnée et le vrai début d’un événement de plusieurs jours', () => {
  const rendezVous = ev('2026-11-02', 'semaine')
  const occurrence = dateEvenementAffichee(rendezVous, le('2026-12-14'))
  assert.equal(jj(occurrence), '2026-12-14')
  assert.equal(occurrence.getHours(), 18)
  const sejour = ev('2026-12-12', null, { ends_on: '2026-12-14' })
  const debut = dateEvenementAffichee(sejour, le('2026-12-13'))
  assert.equal(jj(debut), '2026-12-12')
  assert.equal(jj(finDe(sejour, debut)), '2026-12-14')
  const deplace = ev('2026-12-17', null)
  assert.equal(jj(dateEvenementAffichee(deplace, le('2026-12-14'))), '2026-12-17')
})

test('une occurrence quotidienne garde son jour local au changement d’heure', () => {
  const fuseau = process.env.TZ
  process.env.TZ = 'Europe/Paris'
  try {
    const rendezVous = ev('2027-03-24', 'jour')
    assert.equal(jj(nextOccurrence(rendezVous, false, le('2027-03-29'))), '2027-03-29')
    assert.equal(dateEvenementAffichee(rendezVous, le('2027-03-29')).getHours(), 18)
  } finally {
    if (fuseau === undefined) delete process.env.TZ
    else process.env.TZ = fuseau
  }
})

test('anniversaire du 29 février : fêté le 28 hors année bissextile, puis revient le 29', () => {
  const e = ev('2024-02-29', 'annee')
  assert.equal(jj(nextOccurrence(e, false, le('2027-02-27'))), '2027-02-28')
  assert.ok(occursOn(e, le('2027-02-28')))
  assert.equal(occursOn(e, le('2027-03-01')), null)
  assert.equal(jj(nextOccurrence(e, false, le('2027-03-01'))), '2028-02-29')
})

test('compte à rebours anniversaire : 30 jours inclus, jours civils, pas de badge passé', async () => {
  const { libelleCompteAReboursAnniversaire: label } = await loadTs('src/lib/util.ts')
  const ref = le('2026-12-07')
  assert.equal(label(le('2026-12-25'), ref), 'Dans 18 jours')
  assert.equal(label(le('2027-01-06'), ref), 'Dans 30 jours')
  assert.equal(label(le('2027-01-07'), ref), null)
  assert.equal(label(le('2026-12-08'), ref), 'Demain')
  assert.equal(label(le('2026-12-07'), ref), 'Aujourd’hui 🎉')
  assert.equal(label(le('2026-12-06'), ref), null)
  const fuseau = process.env.TZ
  process.env.TZ = 'Europe/Paris'
  try {
    assert.equal(label(le('2027-03-29'), le('2027-03-27')), 'Dans 2 jours')
  } finally {
    if (fuseau === undefined) delete process.env.TZ
    else process.env.TZ = fuseau
  }
})

test('filtre anniversaires : prochainement jusqu’à 30 jours, plus tard ensuite, et prénoms à égalité', async () => {
  const { groupesAnniversaires } = await loadTs('src/lib/naissance.ts')
  const ref = le('2026-12-07')
  const anniversaire = (title, date) => ({ ...ev(date, 'annee'), title, kind: 'anniversaire' })
  const events = [
    anniversaire('Loin', '2026-10-07'),
    anniversaire('Zoe', '2026-12-07'),
    anniversaire('Anniversaire d’Alice', '2026-12-07'),
    anniversaire('Elisa', '2026-12-25'),
    anniversaire('Demain', '2026-12-08'),
    anniversaire('Limite', '2026-01-06'),
    anniversaire('Après la limite', '2026-01-07'),
    { ...ev('2026-12-07', null), title: 'Rendez-vous', kind: 'autre' },
    { ...ev('2026-12-06', null), title: 'Passé', kind: 'anniversaire' },
  ]
  const occurrences = events.map(e => ({ e, at: nextOccurrence(e, false, ref) }))
  const { proches, plusTard } = groupesAnniversaires(occurrences, ref)
  assert.deepEqual(proches.map(x => x.e.title), ['Anniversaire d’Alice', 'Zoe', 'Demain', 'Elisa', 'Limite'])
  assert.deepEqual(plusTard.map(x => x.e.title), ['Après la limite', 'Loin'])
  assert.equal(jj(proches.at(-1).at), '2027-01-06')
  assert.equal(occurrences[0].e.title, 'Loin') // ne modifie pas l’agenda
  assert.deepEqual(groupesAnniversaires([], ref), { proches: [], plusTard: [] })
})

test('filtre anniversaire : le jour bissextile rejoint le même groupe que son badge', async () => {
  const { groupesAnniversaires } = await loadTs('src/lib/naissance.ts')
  const e = { ...ev('2024-02-29', 'annee'), title: 'Léa', kind: 'anniversaire' }
  const ref = le('2027-02-28')
  const at = nextOccurrence(e, false, ref)
  assert.equal(jj(at), '2027-02-28')
  assert.deepEqual(groupesAnniversaires([{ e, at }], ref).proches, [{ e, at }])
  const lendemain = le('2027-03-01')
  const prochain = nextOccurrence(e, false, lendemain)
  assert.equal(jj(prochain), '2028-02-29')
  assert.deepEqual(groupesAnniversaires([{ e, at: prochain }], lendemain).plusTard, [{ e, at: prochain }])
})
