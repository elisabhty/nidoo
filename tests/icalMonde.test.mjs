// Les calendriers d'école du monde entier (Elisa, 28 déc. : « un parent japonais, sénégalais, indien ou américain »).
import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const { lireCalendrier, sourceDuCalendrier } = await loadTs('supabase/functions/sync-ical/ical.ts')
const { genreDe, annuleDit } = await loadTs('supabase/functions/sync-ical/genres.ts')
const { fuseauDit } = await loadTs('supabase/functions/sync-ical/fuseaux.ts')

const cal = (evts, tete = []) => ['BEGIN:VCALENDAR', 'VERSION:2.0', ...tete, ...evts.flatMap((e) => ['BEGIN:VEVENT', ...e, 'END:VEVENT']), 'END:VCALENDAR'].join('\r\n')
const de = new Date('2027-01-01T00:00:00Z'), a = new Date('2027-03-01T00:00:00Z')
const lire = (evts, tete, o) => lireCalendrier(cal(evts, tete), de, a, o)
const la = (iso, z) => new Intl.DateTimeFormat('sv-SE', { timeZone: z, dateStyle: 'short', timeStyle: 'short' }).format(new Date(iso))
const cours = (x, plus = []) => ['UID:1', `DTSTART${x[0]}`, `DTEND${x[1]}`, 'SUMMARY:Math', ...plus]

test('9 h à New York reste 9 h, quelle que soit la façon d’écrire le fuseau', () => {
  const ny = 'America/New_York'
  for (const [nom, evt, tete, o] of [
    ['IANA', cours([`;TZID=${ny}:20270105T090000`, `;TZID=${ny}:20270105T100000`])],
    ['Outlook', cours([';TZID=Eastern Standard Time:20270105T090000', ';TZID=Eastern Standard Time:20270105T100000'])],
    ['Mozilla', cours([`;TZID=/mozilla.org/20050126_1/${ny}:20270105T090000`, `;TZID=/mozilla.org/20050126_1/${ny}:20270105T100000`])],
    ['sans fuseau, dit par le calendrier', cours([':20270105T090000', ':20270105T100000']), [`X-WR-TIMEZONE:${ny}`]],
    ['sans fuseau du tout : celui de la maison', cours([':20270105T090000', ':20270105T100000']), [], { fuseau: ny }],
    ['un nom à lui, avec son lieu', cours([';TZID="École, New York: US":20270105T090000', ';TZID="École, New York: US":20270105T100000']), ['BEGIN:VTIMEZONE', 'TZID:École, New York: US', `X-LIC-LOCATION:${ny}`, 'END:VTIMEZONE']],
  ]) {
    const l = lire([evt], tete, o)
    assert.equal(l.length, 1, nom)
    assert.equal(la(l[0].debut, ny), '2027-01-05 09:00', nom)
    assert.equal(l[0].fuseau, ny, nom)
  }
  assert.equal(fuseauDit('n’importe quoi'), null)
  assert.equal(lire([cours([':20270105T090000', ':20270105T100000'])])[0].fuseau, 'Europe/Paris')
})

test('un fuseau que seul le fichier connaît, à décalage fixe', () => {
  const l = lire([cours([';TZID=Riyad:20270105T070000', ';TZID=Riyad:20270105T074500'])], ['BEGIN:VTIMEZONE', 'TZID:Riyad', 'BEGIN:STANDARD', 'TZOFFSETFROM:+0300', 'TZOFFSETTO:+0300', 'END:STANDARD', 'END:VTIMEZONE'])
  assert.equal(l[0].debut, '2027-01-05T04:00:00.000Z')
})

test('un cours répété : chaque semaine, une sur deux, jusqu’à une date, un nombre de fois, sauf un jour', () => {
  const p = (h) => `;TZID=Europe/Paris:${h}`, jours = (l) => l.map((x) => la(x.debut, 'Europe/Paris'))
  const mardi = ['20260901T090000', '20260901T100000'].map(p)
  // commencé en septembre : on lit bien janvier et février
  const l = lire([cours(mardi, ['RRULE:FREQ=WEEKLY;BYDAY=TU'])])
  assert.equal(l.length, 8)
  assert.deepEqual(jours(l).slice(0, 2), ['2027-01-05 09:00', '2027-01-12 09:00'])
  assert.equal(lire([cours(mardi, ['RRULE:FREQ=WEEKLY;INTERVAL=2;BYDAY=TU'])]).length, 4)
  assert.deepEqual(jours(lire([cours(mardi, ['RRULE:FREQ=WEEKLY;BYDAY=TU;UNTIL=20270112T080000Z'])])), ['2027-01-05 09:00', '2027-01-12 09:00'])
  assert.equal(lire([cours(mardi, ['RRULE:FREQ=WEEKLY;BYDAY=TU;UNTIL=20270112T075959Z'])]).length, 1)
  assert.deepEqual(jours(lire([cours(mardi, ['RRULE:FREQ=WEEKLY;BYDAY=TU;UNTIL=20270112'])])), ['2027-01-05 09:00', '2027-01-12 09:00'])
  // vingt fois depuis le 1er septembre : la dernière est le 12 janvier
  assert.equal(jours(lire([cours(mardi, ['RRULE:FREQ=WEEKLY;COUNT=20;BYDAY=TU'])])).at(-1), '2027-01-12 09:00')
  assert.equal(lire([cours(mardi, ['RRULE:FREQ=WEEKLY;BYDAY=TU', `EXDATE;TZID=Europe/Paris:20270105T090000,20270112T090000`])]).length, 6)
  assert.equal(lire([cours(mardi, ['RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR', 'EXDATE;VALUE=DATE:20270106'])]).filter((x) => x.debut.startsWith('2027-01-06')).length, 0)
  // tous les jours de classe du 1er janvier au 1er mars, en Arabie saoudite : du dimanche au jeudi
  const riyad = lire([cours([';TZID=Asia/Riyadh:20260906T070000', ';TZID=Asia/Riyadh:20260906T074500'], ['RRULE:FREQ=WEEKLY;WKST=SU;BYDAY=SU,MO,TU,WE,TH'])])
  assert.deepEqual([...new Set(riyad.map((x) => new Date(x.debut).getUTCDay()))].sort(), [0, 1, 2, 3, 4])
  // le premier lundi du mois, le dernier jour du mois, une date ajoutée
  assert.deepEqual(jours(lire([cours(['20260907T180000', '20260907T190000'].map(p), ['RRULE:FREQ=MONTHLY;BYDAY=1MO'])])), ['2027-01-04 18:00', '2027-02-01 18:00'])
  assert.deepEqual(jours(lire([cours(['20260930T180000', '20260930T190000'].map(p), ['RRULE:FREQ=MONTHLY;BYMONTHDAY=-1'])])), ['2027-01-31 18:00', '2027-02-28 18:00'])
  assert.equal(lire([cours(mardi, ['RDATE;TZID=Europe/Paris:20270108T090000'])]).length, 1)
})

test('le cours de 9 h reste à 9 h quand l’heure change', () => {
  const l = lireCalendrier(cal([cours([';TZID=Europe/Paris:20270315T090000', ';TZID=Europe/Paris:20270315T100000'], ['RRULE:FREQ=WEEKLY'])]), new Date('2027-03-01'), new Date('2027-04-15'))
  assert.deepEqual([...new Set(l.map((x) => la(x.debut, 'Europe/Paris').slice(11)))], ['09:00'])
  assert.deepEqual([...new Set(l.map((x) => x.debut.slice(11, 16)))], ['08:00', '07:00'])
})

test('une seule fois déplacée ou annulée dans la série', () => {
  const p = (h) => `;TZID=Europe/Paris:${h}`
  const serie = cours(['20260901T090000', '20260901T100000'].map(p), ['RRULE:FREQ=WEEKLY'])
  const l = lire([serie,
    ['UID:1', `RECURRENCE-ID${p('20270112T090000')}`, `DTSTART${p('20270113T140000')}`, `DTEND${p('20270113T150000')}`, 'SUMMARY:Math'],
    ['UID:1', `RECURRENCE-ID${p('20270119T090000')}`, `DTSTART${p('20270119T090000')}`, `DTEND${p('20270119T100000')}`, 'SUMMARY:Math', 'STATUS:CANCELLED']])
  assert.equal(l.length, 8)
  assert.ok(l.some((x) => la(x.debut, 'Europe/Paris') === '2027-01-13 14:00'))
  assert.ok(!l.some((x) => la(x.debut, 'Europe/Paris') === '2027-01-12 09:00'))
  assert.equal(l.find((x) => la(x.debut, 'Europe/Paris') === '2027-01-19 09:00').annule, true)
})

test('les journées entières : la bonne date partout, et ce qui n’a pas de durée', () => {
  const l = lire([
    ['UID:a', 'DTSTART;VALUE=DATE:20270215', 'DTEND;VALUE=DATE:20270220', 'SUMMARY:Winter break'],
    ['UID:b', 'DTSTART;VALUE=DATE:20270118', 'SUMMARY:School closed'],
    ['UID:event-assignment-123', 'DTSTART;TZID=America/New_York:20270120T235900', 'DTEND;TZID=America/New_York:20270120T235900', 'SUMMARY:Essay on frogs'],
    ['UID:d', 'DTSTART;TZID=Asia/Tokyo:20270125T080000', 'DTEND;TZID=Asia/Tokyo:20270127T170000', 'SUMMARY:修学旅行'],
  ])
  assert.deepEqual(l.map((x) => [x.genre, x.journee, x.debut.slice(0, 10), x.fin.slice(0, 10)]), [
    ['ferme', true, '2027-01-18', '2027-01-18'], ['devoir', true, '2027-01-20', '2027-01-20'], ['sortie', true, '2027-01-25', '2027-01-27'], ['vacances', true, '2027-02-15', '2027-02-19'],
  ])
})

test('ce que c’est, dans la langue de l’école (les exemples d’Elisa)', () => {
  for (const [t, journee, g] of [
    ['中間試験', true, 'examen'], ['運動会', true, 'sport'], ['수학', false, 'cours'], ['시험', false, 'examen'], ['امتحان', false, 'examen'], ['عطلة مدرسية', true, 'vacances'],
    ['Parents’ evening', false, 'reunion'], ['School closed', true, 'ferme'], ['Reunião de pais', false, 'reunion'],
    ['Midterm exam', false, 'examen'], ['Year 5 field trip', true, 'sortie'], ['Spring Break', true, 'vacances'], ['No school – staff development day', true, 'ferme'], ['Bank Holiday', true, 'ferme'],
    ['Elternabend 5b', false, 'reunion'], ['Klassenarbeit Mathe', false, 'examen'], ['Osterferien', true, 'vacances'], ['Wandertag', true, 'sortie'], ['Bundesjugendspiele', true, 'sport'],
    ['Reunión de padres', false, 'reunion'], ['Vacaciones de Navidad', true, 'vacances'], ['Día no lectivo', true, 'ferme'], ['Gita scolastica a Roma', true, 'sortie'], ['Compito in classe di storia', false, 'examen'],
    ['Férias de julho', true, 'vacances'], ['Prova de matemática', false, 'examen'], ['Devoir surveillé de maths', false, 'examen'], ['Devoirs à rendre', true, 'devoir'], ['Réunion parents-professeurs', false, 'reunion'],
    ['家长会', false, 'reunion'], ['期末考试', false, 'examen'], ['寒假', true, 'vacances'], ['소풍', true, 'sortie'], ['Homework: fractions', true, 'devoir'], ['Spirit week', true, 'evenement'],
    // des mots qui n'en sont pas
    ['Spelling contest', false, 'cours'], ['Vente de gâteaux', true, 'evenement'], ['Physical education', false, 'cours'], ['Mathematics', false, 'cours'],
  ]) assert.equal(genreDe(t, journee), g, t)
})

test('annulé, dans la langue de l’école', () => {
  for (const t of ['Unterricht fällt aus', 'Mathe entfällt', 'Class cancelled', 'Canceled: Science', 'Clase suspendida', 'Aula cancelada', 'Lezione annullata', '休講', '휴강', '停课', 'ملغى', 'Cours annulé', 'Les vervalt', 'İptal edildi']) assert.equal(annuleDit(t), true, t)
  for (const t of ['Math', 'Suspense writing', 'Sport', 'Class photo', 'Ausfahrt']) assert.equal(annuleDit(t), false, t)
})

test('le texte de l’école ne change pas ; celui de Pronote se range comme avant', () => {
  const un = (t, tete) => lire([['UID:1', 'DTSTART:20270105T080000Z', 'DTEND:20270105T090000Z', `SUMMARY:${t}`]], tete)[0].titre
  assert.equal(un('MATH 101: Algebra - Period 3'), 'MATH 101: Algebra - Period 3')
  assert.equal(un('수학'), '수학')
  assert.equal(un('Cours annulé - MATHEMATIQUES - M. DUPONT'), 'Mathematiques')
  assert.equal(un('HISTOIRE - GEOGRAPHIE', ['PRODID:-//INDEX EDUCATION//PRONOTE//FR']), 'Histoire')
})

test('d’où vient un calendrier : son adresse d’abord, puis ce qu’il dit de lui', () => {
  assert.equal(sourceDuCalendrier('BEGIN:VCALENDAR\r\nPRODID:-//Google Inc//Google Calendar 70.9054//EN'), 'Google Agenda')
  assert.equal(sourceDuCalendrier('BEGIN:VCALENDAR', 'https://mese.webuntis.com/WebUntis/Ical.do?x=1'), 'WebUntis')
  assert.equal(sourceDuCalendrier('BEGIN:VCALENDAR', 'https://ecole.managebac.com/parent/events/token/abc.ics'), 'ManageBac')
  assert.equal(sourceDuCalendrier('BEGIN:VCALENDAR', 'https://canvas.instructure.com/feeds/calendars/user_x.ics'), 'Canvas')
  assert.equal(sourceDuCalendrier('BEGIN:VCALENDAR', 'https://une-ecole.example/cal.ics'), null)
})

test('un gros calendrier de dix ans se lit vite', () => {
  const l = Array.from({ length: 400 }, (_, i) => [`UID:${i}`, `DTSTART;TZID=Europe/Paris:20160905T${String(8 + (i % 9)).padStart(2, '0')}0000`, `DTEND;TZID=Europe/Paris:20160905T${String(8 + (i % 9)).padStart(2, '0')}5000`, `SUMMARY:Cours ${i}`, 'RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR'])
  const t = Date.now(), r = lireCalendrier(cal(l), de, a, 1500)
  assert.equal(r.length, 1500)
  assert.ok(Date.now() - t < 8000, `${Date.now() - t} ms`)
})
