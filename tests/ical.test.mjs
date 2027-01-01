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
  assert.equal(s.length, 5)
  // les vacances : des journées entières, du premier au dernier jour (la fin du fichier est exclue)
  const vacances = s.find((x) => x.uid === 'vacances')
  assert.deepEqual([vacances.journee, vacances.genre, vacances.debut.slice(0, 10), vacances.fin.slice(0, 10)], [true, 'vacances', '2026-12-19', '2027-01-03'])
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
  assert.equal(sourceDuCalendrier('BEGIN:VCALENDAR\r\nPRODID:-//Google Inc//Google Calendar 70.9054//EN\r\n'), 'Google Agenda')
  assert.equal(sourceDuCalendrier('BEGIN:VCALENDAR\r\nPRODID:-//Kiosque Harbor//EN\r\n'), null)
})

// le format réel de Pronote (relevé sur la démo publique d'Index Éducation, PRONOTE 2026.2.9) : heures en UTC, statut
// dans CATEGORIES et devant la matière, « Matière : » dans la description, lignes repliées
test('le format réel de Pronote : la matière, pas le statut ; annulé seulement quand le cours n’a pas lieu', () => {
  const ev = (uid, h, categorie, resume, desc, salle = '101') => [
    'BEGIN:VEVENT', `CATEGORIES:${categorie}`, 'DTSTAMP:20261210T230148Z', `UID:Cours-${uid}-1-20261211T000148Z-Index-Education`,
    `DTSTART:20261214T${h}0000Z`, `DTEND:20261214T${h}5500Z`, `SUMMARY;LANGUAGE=fr:${resume}`, `LOCATION;LANGUAGE=fr:${salle}`,
    `DESCRIPTION;LANGUAGE=fr:${desc}`.replace(/(.{70})/, '$1\r\n '), `X-ALT-DESC;FMTTYPE=text/html:${desc.replace(/\\n/g, '<br/>')}`, 'COLOR:#E0E5A4', 'END:VEVENT',
  ]
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID;LANGUAGE=fr:Copyright Index-Education - Index-Education - ProNote2026', 'METHOD:PUBLISH',
    ...ev(1, '07', 'Cours', 'ANGLAIS LV1 - BROWN J.', 'Matière : ANGLAIS LV1\\nProfesseur : BROWN J.\\nSalle : 103\\n', '103'),
    ...ev(2, '08', 'Cours - Absente', 'Absente : LATIN - DUPAS M. - [3LATINGR.1] - <3C> 3A LAT\\, <3B> 3B LAT', 'Absente\\nMatière : LATIN\\nProfesseur : DUPAS M.\\nGroupe : [3LATINGR.1]\\nSalle : 101\\n'),
    ...ev(3, '09', 'Cours - Prof. absent', 'Prof. absent : MATHÉMATIQUES - PROFESSEUR M.', 'Prof. absent\\nMatière : MATHÉMATIQUES\\nProfesseur : PROFESSEUR M.\\nSalle : 207\\n', '207'),
    ...ev(4, '10', 'Cours - Cours annulé', 'Cours annulé : HISTOIRE-GÉOGRAPHIE - MOREAU C.', 'Cours annulé\\nMatière : HISTOIRE-GÉOGRAPHIE\\nProfesseur : MOREAU C.\\nSalle : 206\\n', '206'),
    ...ev(5, '12', 'Cours', 'DISPENSE - Présence Facultative : ÉDUCATION PHYSIQUE ET SPORTIVE - ROUX N.', 'DISPENSE - Présence Facultative\\nMatière : ÉDUCATION PHYSIQUE ET SPORTIVE\\nProfesseur : ROUX N.\\n', 'Piscine municipale'),
    ...ev(6, '13', 'Cours - Sortie pédagogique', 'Sortie pédagogique : FRANCAIS - GALLET B.', 'Sortie pédagogique\\nMatière : FRANCAIS\\nProfesseur : GALLET B.\\n'),
    ...ev(7, '14', 'Punitions', 'Retenue', 'Surveillant : BEN SOUSSAN J.', 'Permanence'),
    'END:VCALENDAR'].join('\r\n')
  assert.equal(sourceDuCalendrier(ics), 'Pronote')
  const s = lireCalendrier(ics, new Date('2026-12-14T00:00:00Z'), new Date('2026-12-15T00:00:00Z'))
  const vu = Object.fromEntries(s.map((x) => [x.uid.split('-')[1], [x.titre, x.annule ? x.motif : 'a lieu', x.salle]]))
  assert.deepEqual(vu, {
    1: ['Anglais LV1', 'a lieu', '103'],
    2: ['Latin', 'a lieu', '101'],
    3: ['Mathématiques', 'Prof absent', '207'],
    4: ['Histoire-géographie', 'Annulé', '206'],
    5: ['Éducation physique et sportive', 'a lieu', 'Piscine municipale'],
    6: ['Francais', 'a lieu', '101'],
    7: ['Retenue', 'a lieu', 'Permanence'],
  })
  // en UTC dans le fichier : 7 h Z = 8 h à Paris en hiver
  assert.equal(new Date(s[0].debut).toLocaleTimeString('fr-FR', { timeZone: 'Europe/Paris' }), '08:00:00')
})

test('iCloud : une séance exclue par EXDATE sans RRULE disparaît, les autres restent', () => {
  const seance = (uid, exclusion) => [
    'BEGIN:VEVENT', 'UID:' + uid, 'SUMMARY:Design',
    'DTSTART;TZID=Europe/Berlin:20261030T140000',
    'DTEND;TZID=Europe/Berlin:20261030T170000',
    'EXDATE;TZID=Europe/Berlin:20261204T140000', exclusion, 'END:VEVENT',
  ]
  const ics = ['BEGIN:VCALENDAR',
    ...seance('retire', 'EXDATE;TZID=Europe/Berlin:20261030T140000'),
    ...seance('utc', 'EXDATE:20261030T130000Z'),
    ...seance('jour', 'EXDATE;VALUE=DATE:20261030'),
    ...seance('maintenu', 'EXDATE;TZID=Europe/Berlin:20261030T150000'),
    'END:VCALENDAR'].join('\r\n')
  const cours = lireCalendrier(ics, new Date('2026-10-01'), new Date('2026-11-01'))
  assert.deepEqual(cours.map(c => c.uid), ['maintenu'])
})
