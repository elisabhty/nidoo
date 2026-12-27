// Le QR code d'une affiche contient souvent l'événement lui-même, ou un lien « Ajouter à mon agenda » (Elisa, 27 déc.)
process.env.TZ = 'Europe/Paris'
import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const { evenementAgenda, evenementDuLienAgenda } = await loadTs('src/lib/agendaLu.ts')
const { lireEvenement } = await loadTs('src/lib/lecture/evenement.ts')
const { lienDuCode } = await loadTs('src/lib/lienImport.ts')
const ics = (...l) => ['BEGIN:VCALENDAR', 'VERSION:2.0', 'BEGIN:VEVENT', ...l, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n')
const vu = (e) => e && [e.titre, e.date, e.heure, e.date_fin, e.heure_fin, e.lieu]

test('un événement écrit dans le QR code', () => {
  assert.deepEqual(vu(evenementAgenda(ics('SUMMARY:Spectacle de Léa', 'DTSTART:20270313T180000', 'DTEND:20270313T193000', 'LOCATION:Salle des fêtes\\, 12 rue des Lilas\\, Paris'))), ['Spectacle de Léa', '2027-03-13', '18:00', '', '19:30', 'Salle des fêtes, 12 rue des Lilas, Paris'])
  // l'heure universelle, celle d'un autre pays, un fuseau inconnu
  assert.deepEqual(vu(evenementAgenda(ics('SUMMARY;LANGUAGE=fr:Réunion', 'DTSTART:20270713T160000Z'))).slice(1, 3), ['2027-07-13', '18:00'])
  assert.deepEqual(vu(evenementAgenda(ics('SUMMARY:Appel', 'DTSTART;TZID=America/New_York:20270313T200000'))).slice(1, 3), ['2027-03-14', '02:00'])
  assert.deepEqual(vu(evenementAgenda(ics('SUMMARY:Appel', 'DTSTART;TZID="Romance Standard Time":20270313T200000'))).slice(1, 3), ['2027-03-13', '20:00'])
  // une journée entière, trois jours, une nuit, une ligne coupée en deux, pas de « END »
  assert.deepEqual(vu(evenementAgenda(ics('SUMMARY:Kermesse', 'DTSTART;VALUE=DATE:20270626', 'DTEND;VALUE=DATE:20270627'))), ['Kermesse', '2027-06-26', '', '', '', ''])
  assert.deepEqual(vu(evenementAgenda(ics('SUMMARY:Camp', 'DTSTART;VALUE=DATE:20270705', 'DTEND;VALUE=DATE:20270708'))).slice(1, 4), ['2027-07-05', '', '2027-07-07'])
  assert.deepEqual(vu(evenementAgenda(ics('SUMMARY:Bal', 'DTSTART:20270713T210000', 'DTEND:20270714T010000'))).slice(1, 5), ['2027-07-13', '21:00', '', '01:00'])
  assert.equal(evenementAgenda('BEGIN:VEVENT\nSUMMARY:Un très long titre\n  d’affiche\nDTSTART:20270313T180000').titre, 'Un très long titre d’affiche')
  for (const t of ['WIFI:S:Maison;T:WPA;P:secret;;', 'BILLET-4471-AB', ics('SUMMARY:Sans date'), ics('DTSTART:20270313T180000'), ics('SUMMARY:Faux', 'DTSTART:20271345T180000')]) assert.equal(evenementAgenda(t), null, t)
})
test('« Ajouter à mon agenda » : Google et Outlook, sans rien demander à internet', () => {
  const g = 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=Concert+de+printemps&dates=20270320T190000Z/20270320T210000Z&location=%C3%89glise+Saint-Paul&details=Entr%C3%A9e%20libre'
  assert.deepEqual(vu(evenementDuLienAgenda(lienDuCode(g))), ['Concert de printemps', '2027-03-20', '20:00', '', '22:00', 'Église Saint-Paul'])
  assert.deepEqual(vu(evenementDuLienAgenda('https://www.google.com/calendar/event?action=TEMPLATE&text=Brocante&dates=20270501/20270503')).slice(1, 4), ['2027-05-01', '', '2027-05-02'])
  assert.deepEqual(vu(evenementDuLienAgenda('https://outlook.live.com/calendar/0/deeplink/compose?subject=Yoga&startdt=2027-02-03T18:30:00%2B01:00&enddt=2027-02-03T19:30:00%2B01:00')), ['Yoga', '2027-02-03', '18:30', '', '19:30', ''])
  for (const l of ['https://calendar.google.com/calendar/u/0/r', 'https://www.billets.fr/concert?dates=20270501', 'https://www.google.com/search?q=dates', 'pas un lien']) assert.equal(evenementDuLienAgenda(l), null, l)
})
test('et son genre se lit dans son titre', () => {
  const de = (t) => lireEvenement(ics(`SUMMARY:${t}`, 'DTSTART:20270313T180000'), new Date(2026, 11, 27)).genre
  assert.deepEqual([de('Spectacle de Léa'), de('Dîner des voisins'), de('Quelque chose')], ['sortie', de('Dîner des voisins'), 'evenement'])
})

test('dans Sorties, l’affiche donne son nom et son lieu, pas « Begin:vevent »', async () => {
  const { lireEnvie } = await loadTs('src/lib/lecture/envie.ts')
  const e = lireEnvie(ics('SUMMARY:Spectacle de Léa', 'DTSTART:20270313T180000', 'LOCATION:Salle des fêtes\\, 12 rue des Lilas\\, 75011 Paris'))
  assert.deepEqual([e.genre, e.titre, e.adresse], ['lieu', 'Spectacle de Léa', 'Salle des fêtes, 12 rue des Lilas, 75011 Paris'])
  assert.equal(lireEnvie(ics('SUMMARY:Brunch chez Lulu', 'DTSTART:20270313T110000')).genre, 'resto')
})
