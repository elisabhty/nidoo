import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const { lireCalendrier, lireDate, lienValide, sourceDuCalendrier, versInstant } = await loadTs('supabase/functions/sync-ical/ical.ts')

const ICS = [
  'BEGIN:VCALENDAR',
  'VERSION:2.0',
  'BEGIN:VEVENT',
  'UID:cours-1@pronote',
  'DTSTART;TZID=Europe/Paris:20261214T083000',
  'DTEND;TZID=Europe/Paris:20261214T093000',
  'SUMMARY:MATHEMATIQUES - M. DUPONT',
  'LOCATION:Salle B12',
  'END:VEVENT',
  'BEGIN:VEVENT',
  'UID:cours-2@pronote',
  'DTSTART:20261214T090000Z',
  'DTEND:20261214T100000Z',
  'SUMMARY:Cours annulé - HISTOIRE-GEOGRAPHIE',
  'DESCRIPTION:Professeur : Mme Martin\\, absente',
  'END:VEVENT',
  'BEGIN:VEVENT',
  'UID:cours-3@pronote',
  'DTSTART;TZID=Europe/Paris:20260615T140000',
  'DTEND;TZID=Europe/Paris:20260615T150000',
  'SUMMARY:Anglais',
  'STATUS:CANCELLED',
  'END:VEVENT',
  'BEGIN:VEVENT',
  'UID:vacances',
  'DTSTART;VALUE=DATE:20261219',
  'DTEND;VALUE=DATE:20270104',
  'SUMMARY:Vacances de Noël',
  'END:VEVENT',
  'BEGIN:VEVENT',
  'UID:long-uid-coupe',
  'DTSTART;TZID=Europe/Paris:20261215T100000',
  'DTEND;TZID=Europe/Paris:20261215T120000',
  'SUMMARY:Education physique et spor',
  ' tive',
  'END:VEVENT',
  'END:VCALENDAR',
].join('\r\n')

test('un calendrier Pronote : les heures de Paris, les cours annulés, les lignes repliées', () => {
  const s = lireCalendrier(ICS, new Date('2026-06-01T00:00:00Z'), new Date('2027-01-31T00:00:00Z'))
  assert.equal(s.length, 4)
  const maths = s.find((x) => x.uid === 'cours-1@pronote')
  // l'hiver, Paris = UTC + 1
  assert.equal(maths.debut, '2026-12-14T07:30:00.000Z')
  assert.equal(maths.titre, 'Mathematiques')
  assert.equal(maths.salle, 'Salle B12')
  assert.equal(maths.annule, false)
  const histoire = s.find((x) => x.uid === 'cours-2@pronote')
  assert.equal(histoire.annule, true)
  assert.equal(histoire.titre, 'Histoire-geographie')
  const anglais = s.find((x) => x.uid === 'cours-3@pronote')
  // l'été, Paris = UTC + 2
  assert.equal(anglais.debut, '2026-06-15T12:00:00.000Z')
  assert.equal(anglais.annule, true)
  assert.equal(s.find((x) => x.uid === 'long-uid-coupe').titre, 'Education physique et sportive')
  // un jour entier (les vacances) n'est pas un cours
  assert.ok(!s.some((x) => x.uid === 'vacances'))
})

test('seulement la période demandée', () => {
  const s = lireCalendrier(ICS, new Date('2026-12-01T00:00:00Z'), new Date('2026-12-15T00:00:00Z'))
  assert.deepEqual(s.map((x) => x.uid).sort(), ['cours-1@pronote', 'cours-2@pronote'])
})

test('le changement d’heure', () => {
  // dimanche 29 mars 2026, 3 h à Paris : déjà l'heure d'été
  assert.equal(versInstant(2026, 3, 29, 3, 30, 0).toISOString(), '2026-03-29T01:30:00.000Z')
  assert.equal(versInstant(2026, 10, 26, 8, 0, 0).toISOString(), '2026-10-26T07:00:00.000Z')
  assert.equal(lireDate('20261214', {}), null)
})

test('un lien collé : webcal devient https, pas d’adresse locale', () => {
  assert.equal(lienValide('webcal://0750001a.index-education.net/pronote/ical/mesinformations.ics?icalsecurise=ABC'), 'https://0750001a.index-education.net/pronote/ical/mesinformations.ics?icalsecurise=ABC')
  assert.equal(lienValide('http://api.ecoledirecte.com/ical/123.ics'), 'https://api.ecoledirecte.com/ical/123.ics')
  assert.equal(lienValide('https://127.0.0.1/a.ics'), null)
  assert.equal(lienValide('https://localhost/a.ics'), null)
  assert.equal(lienValide('https://monserveur.local/a.ics'), null)
  assert.equal(lienValide('ftp://exemple.fr/a.ics'), null)
  assert.equal(lienValide('pas un lien'), null)
})

test('un rappel (VALARM) dans un cours ne remplace ni son UID ni sa description (Google, iCloud)', () => {
  const ics = [
    'BEGIN:VCALENDAR',
    'PRODID:-//Apple Inc.//macOS 15.0//EN',
    'BEGIN:VEVENT',
    'UID:essai-1@icloud',
    'DTSTART;TZID=Europe/Paris:20261214T083000',
    'DTEND;TZID=Europe/Paris:20261214T093000',
    'SUMMARY:Physique-chimie',
    'DESCRIPTION:Prof absent',
    'BEGIN:VALARM',
    'UID:alarme-1',
    'ACTION:DISPLAY',
    'DESCRIPTION:Rappel',
    'TRIGGER:-PT15M',
    'END:VALARM',
    'END:VEVENT ',
    'END:VCALENDAR',
  ].join('\r\n')
  const [s] = lireCalendrier(ics, new Date('2026-12-01T00:00:00Z'), new Date('2026-12-31T00:00:00Z'))
  assert.equal(s.uid, 'essai-1@icloud')
  assert.equal(s.annule, true)
  assert.equal(s.motif, 'Prof absent')
})

test('d’où vient un fichier .ics importé', () => {
  assert.equal(sourceDuCalendrier('BEGIN:VCALENDAR\r\nPRODID:-//INDEX EDUCATION//PRONOTE//FR\r\n'), 'Pronote')
  assert.equal(sourceDuCalendrier('BEGIN:VCALENDAR\r\nPRODID:-//Aplim//EcoleDirecte//FR\r\n'), 'ÉcoleDirecte')
  assert.equal(sourceDuCalendrier('BEGIN:VCALENDAR\r\nX-WR-CALNAME:Skolengo - Agenda\r\n'), 'Skolengo')
  assert.equal(sourceDuCalendrier('BEGIN:VCALENDAR\r\nPRODID:-//Google Inc//Google Calendar 70.9054//EN\r\n'), null)
})
