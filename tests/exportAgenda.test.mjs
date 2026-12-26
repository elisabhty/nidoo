// Tout l'agenda dans un fichier .ics : la même heure toute l'année, les répétitions, rien de cassé
import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { loadTs } from './loadTs.mjs'
process.env.TZ = 'Europe/Paris'
const { agendaIcs, aExporter, reglesFuseau, regleIcs, pageAgenda } = await loadTs('src/lib/exportAgenda.ts')
const { occursOn } = await loadTs('src/lib/util.ts')

const maintenant = new Date(2026, 11, 26, 20)
const evt = (o) => ({ id: 'a', title: 'Judo', kind: 'autre', all_day: false, starts_at: new Date(2026, 10, 4, 18).toISOString(), members: [], ...o })
const deplier = (s) => s.replace(/\r\n /g, '')

test('l’heure d’ici, avec les règles de l’heure d’été : le judo de 18 h reste à 18 h en avril', () => {
  assert.deepEqual(reglesFuseau(2026, 'Europe/Paris'), ['BEGIN:VTIMEZONE', 'TZID:Europe/Paris',
    'BEGIN:DAYLIGHT', 'DTSTART:19700329T020000', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU', 'TZOFFSETFROM:+0100', 'TZOFFSETTO:+0200', 'END:DAYLIGHT',
    'BEGIN:STANDARD', 'DTSTART:19701025T030000', 'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU', 'TZOFFSETFROM:+0200', 'TZOFFSETTO:+0100', 'END:STANDARD', 'END:VTIMEZONE'])
  const s = agendaIcs([evt({ repete: 'semaine' })], { maintenant })
  assert.match(s, /DTSTART;TZID=Europe\/Paris:20261104T180000\r\nDTEND;TZID=Europe\/Paris:20261104T190000\r\nRRULE:FREQ=WEEKLY\r\n/)
})
test('« à venir » : le passé reste dehors, ce qui se répète part de sa prochaine date', () => {
  const l = [evt({ id: 'vieux' }), evt({ id: 'judo', repete: 'semaine' }), evt({ id: 'ski', all_day: true, starts_at: new Date(2026, 11, 24).toISOString(), ends_on: '2026-12-28' }), evt({ id: 'apple', starts_at: new Date(2027, 0, 2, 9).toISOString() })]
  assert.deepEqual(aExporter(l, { aVenir: true, maintenant }).map((e) => e.id), ['judo', 'ski', 'apple'])
  assert.deepEqual(aExporter(l, { aVenir: true, maintenant, sauf: new Set(['apple']) }).map((e) => e.id), ['judo', 'ski'])
  assert.equal(aExporter(l, { maintenant }).length, 4)
  const s = agendaIcs(l, { aVenir: true, maintenant })
  assert.match(s, /TZID=Europe\/Paris:20261230T180000/)
  // la fin d'une journée entière est exclue
  assert.match(s, /DTSTART;VALUE=DATE:20261224\r\nDTEND;VALUE=DATE:20261229/)
})
test('les répétitions tombent les mêmes jours que dans Nidoo', () => {
  const r = (jour, repete) => regleIcs(evt({ starts_at: jour.toISOString(), repete }))
  assert.equal(r(new Date(2026, 0, 12, 9), 'mois'), 'FREQ=MONTHLY')
  assert.equal(r(new Date(2026, 0, 31, 9), 'mois'), 'FREQ=MONTHLY;BYMONTHDAY=28,29,30,31;BYSETPOS=-1')
  assert.equal(r(new Date(2024, 1, 29, 9), 'annee'), 'FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=28,29;BYSETPOS=-1')
  assert.equal(regleIcs(evt({})), null)
  // Nidoo fait bien pareil : le 31 → le 30 avril ; le 29 février → le 28
  assert.ok(occursOn(evt({ starts_at: new Date(2026, 0, 31, 9).toISOString(), repete: 'mois' }), new Date(2026, 3, 30)))
  assert.ok(occursOn(evt({ starts_at: new Date(2024, 1, 29, 9).toISOString(), repete: 'annee' }), new Date(2027, 1, 28)))
})
test('les textes : accents, virgules, retours à la ligne, lignes de 75 octets au plus, et qui vient', () => {
  const s = agendaIcs([evt({ title: 'Dîner, chez Mamie ; « très » longue soirée avec toute la famille réunie autour du feu', description: 'Apporter :\nle gâteau', members: ['l', 't', 'x'], lieu: '3 rue des Lilas\n75011 Paris', visio: 'https://meet.example/x' })], { maintenant, membres: [{ id: 'l', display_name: 'Léa' }, { id: 't', display_name: 'Tom' }] })
  for (const l of s.split('\r\n')) assert.ok(new TextEncoder().encode(l).length <= 75, l)
  const d = deplier(s)
  assert.match(d, /SUMMARY:Dîner\\, chez Mamie \\; « très » longue soirée avec toute la famille réunie autour du feu\r\n/)
  assert.match(d, /DESCRIPTION:Avec Léa et Tom\\n\\nVisio : https:\/\/meet\.example\/x\\n\\nApporter :\\nle gâteau\r\n/)
  assert.ok(!/VALARM/.test(d))
  assert.equal(d.match(/BEGIN:VCALENDAR/g).length, 1)
})
test('l’adresse pour Safari reste courte, et rend le même agenda', async () => {
  const l = Array.from({ length: 300 }, (_, i) => evt({ id: crypto.randomUUID(), title: `Rendez-vous numéro ${i}`, starts_at: new Date(2027, 0, 1 + i, 9).toISOString() }))
  const p = await pageAgenda('https://exemple.fr/nidoo/', l, { maintenant })
  assert.equal(p.nombre + p.reste, 300)
  assert.ok(p.url.length < 60_100)
  const o = Buffer.from(p.url.split('#')[1], 'base64url')
  const texte = await new Response(new Blob([o]).stream().pipeThrough(new DecompressionStream('gzip'))).text()
  assert.equal(texte.match(/BEGIN:VEVENT/g).length, p.nombre)
  console.log(p.nombre, p.url.length)
})
