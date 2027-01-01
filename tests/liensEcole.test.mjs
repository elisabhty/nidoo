import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const { lireLienEcole: lire, lienValide } = await loadTs('supabase/functions/sync-ical/liens.ts')
const { plateformesDe } = await loadTs('src/lib/plateformesEcole.ts')

test('abonnements sur les domaines des établissements', () => {
  for (const [chemin, source] of [
    ['campus.za/WebUntis/ical.do?key=xyz', 'WebUntis'],
    ['ecole.sn/calendar/export_execute.php?authtoken=xyz', 'Moodle'],
    ['school.ca/feeds/calendars/user_123.ics', 'Canvas'],
    ['univ.fr/jsp/custom/modules/plannings/ical.jsp?projectId=1', 'ADE'],
    ['campus.be/hyperplanning/ical/edt.ics', 'Hyperplanning'],
    ['cloud.timeedit.net/se/test.ics', 'TimeEdit'], ['mytimetable.example.nl/a?format=ical', 'MyTimetable'],
    ['p12-caldav.icloud.com/published/2/example', 'Calendrier Apple'],
    ['www.google.com/calendar/ical/example/public/basic.ics', 'Google Agenda'],
    ['calendar.google.com/calendar/ical/a/private-abc/basic.ics', 'Google Agenda'],
    ['outlook.office365.com/owa/calendar/test/calendar.ics', 'Outlook'],
  ]) assert.deepEqual(lire('https://' + chemin), { lien: 'https://' + chemin, source, direct: true })
})
const url = 'https://campus.example.jp/edt.ics?k=a+b%2Bc&x=two%20words'
test('message, QR, accents et signatures', () => {
  for (const texte of ['時間割：「' + url + '」。', 'المدرسة https://school.example/ التقويم ‎' + url + '،', url + '#ignore',
    '[EDT](' + url + ')', url.replace('&', '&amp;'), encodeURIComponent(url), 'webcals' + url.slice(5),
    'https://calendar.google.com/calendar/r?cid=' + encodeURIComponent(url),
    'https://outlook.live.com/calendar/0/addfromweb?url=' + encodeURIComponent(url).replace('%2B', '+')]) {
    assert.equal(lire(texte).lien, url, texte)
  }
  assert.equal(lire('時間割 https://学校.jp/数学.ics。').lien, new URL('https://学校.jp/数学.ics').href)
  assert.deepEqual(lire(url.slice(8)), { lien: url, direct: false, source: null })
  assert.equal(lire(url + ' ' + url).lien, url)
  assert.equal(lire(url + ' ' + url.padEnd(4200, 'a')).erreur, 'plusieurs')
  assert.equal(lire(url + ' https://a.be/b.ics').erreur, 'plusieurs')
  assert.equal(lire('https://a.be/xyz?token=google').direct, false)
})
test('pages, identifiants et réseaux locaux refusés', () => {
  for (const x of ['https://calendar.google.com/calendar/u/0/r?cid=abc', 'https://www.google.com/calendar?cid=123', 'https://outlook.live.com/calendar/', 'https://school.eu/calendar/view.php', 'https://school.eu/edt.pdf']) assert.equal(lire(x).erreur, 'page', x)
  for (const x of ['https://school.eu/login?next=abc.ics', '{"url":"https://school.eu/a.ics","token":"x"}', 'https://school.eu/a.ics?password=abc']) assert.equal(lire(x).erreur, 'appli')
  for (const x of ['https://127.0.0.1/a.ics', 'https://abc.local/a.ics', 'https://a:b@campus.jp/a.ics','https:campus.jp/a.ics','https://[::1]/a.ics']) assert.equal(lienValide(x), null)
  assert.equal(lire('https://calendar.google.com/calendar?cid=https%3A%2F%2F127.0.0.1%2Fa.ics').erreur, 'pas-lien')
  assert.equal(lire(url.padEnd(4096, 'a')).lien.length, 4096)
  assert.equal(lire(url.padEnd(4097, 'a')).erreur, 'long')
})
test('recherche indépendante du pays de la maison', () => {
  for (const [nom,id] of [['Google カレンダー','google'],['Google Calendar','google'],['D2L','brightspace'],['Office365','outlook'],['Time Edit','timeedit'],['my timetable','mytimetable']]) assert.equal(plateformesDe('JP',nom).ici[0].id,id)
})

test('PRONOTE 2026 élève, ÉcoleDirecte et WebUntis conservent leurs paramètres', () => {
  for (const [source, url] of [
    ['Pronote', 'https://demo.index-education.net/pronote/ical/mesinformations.ics?icalsecurise=test%2B+&version=2026&param=abc%3D'],
    ['ÉcoleDirecte', 'https://api.ecoledirecte.com/v3/ical/E/123/demo.ics'],
    ['WebUntis', 'https://demo.webuntis.com/WebUntis/ical.do?elemType=5&token=a%2Bb'],
  ]) assert.deepEqual(lire(url), { lien: url, direct: true, source })
})

test('un parent et quatre enfants, horaires simultanés et pause du midi', async () => {
  const { bornesParPersonne } = await loadTs('src/lib/horairesCombines.ts')
  const ligne = (id, debut, fin) => ({ m: { id }, c: { debut, fin } })
  const cours = ['papa', 'a', 'b', 'c', 'd'].map(id => ligne(id, '08:00', '12:00'))
  const vue = bornesParPersonne([ligne('a', '14:00', '17:00'), ...cours, ligne('a', '15:00', '16:00')])
  assert.equal(vue.length, 5)
  assert.deepEqual(vue[4], { m: { id: 'a' }, debut: '08:00', fin: '17:00' })
  assert.equal(bornesParPersonne(cours.filter(x => x.m.id !== 'a')).length, 4)
  assert.deepEqual(bornesParPersonne([]), [])
})
