// Les pages web de l'agenda parlent la langue de l'appli (Elisa, 28 déc.) : public/pages-langues.js.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import { loadTs } from './loadTs.mjs'

const lire = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const source = lire('public/pages-langues.js')
const page = (l, telephone = 'fr-FR') => {
  const window = {}
  vm.runInNewContext(source, { window, location: { search: l ? `?l=${l}` : '' }, navigator: { language: telephone }, Intl, Date, String, RegExp })
  return window.NidooPage
}
const LANGUES = ['en', 'es', 'pt', 'it', 'de']
const net = (s) => s.replace(/<br \/>/g, '\n').replace(/[\s\u00a0\u202f]+/g, ' ').trim()

test('chaque phrase des deux pages est traduite dans les cinq langues', () => {
  const { mots } = page('')
  for (const [fr, l] of Object.entries(mots)) { assert.equal(l.length, 5, fr); for (const x of l) assert.ok(x.trim(), fr) }
  for (const f of ['agenda', 'calendrier']) {
    const html = lire(`public/${f}.html`), corps = html.slice(html.indexOf('<body>'), html.lastIndexOf('<script>')).replace(/<!--[\s\S]*?-->/g, '')
    const textes = [html.match(/<title>(.*)<\/title>/)[1], ...[...corps.matchAll(/aria-label="([^"]+)"/g)].map((m) => m[1]), ...corps.replace(/<(\w+)[^>]*data-apple[^>]*>.*?<\/\1>/g, '<b></b>').split(/<[^>]+>/)].map(net).filter((t) => /\p{L}/u.test(t))
    assert.ok(textes.length > 8, f)
    for (const t of textes) assert.ok(mots[t], `${f} : « ${t} » n'est pas traduit`)
    // et ce que le script de la page dit
    for (const m of html.matchAll(/N\.tr\('([^']+)'\)/g)) assert.ok(mots[m[1]], `${f} : « ${m[1]} »`)
    assert.doesNotMatch(html, /fr-FR/)
  }
})

test('sans langue dans l’adresse, ou inconnue : en français, mot pour mot', () => {
  for (const l of ['', 'fr', 'xx']) {
    const n = page(l), d = new Date(2027, 0, 11, 12)
    assert.equal(n.langue, 'fr')
    assert.equal(n.retrouve(2, 'iPhone'), 'Retrouve tes 2 prochains événements dans le calendrier de ton iPhone.')
    assert.equal(n.rythme('FREQ=YEARLY', d), 'Tous les ans')
    assert.equal(n.duAu(new Date(2027, 0, 3, 12), new Date(2027, 0, 5, 12)), 'Du 3 au 5 janvier')
  }
})

test('les rythmes et les dates se disent bien dans chaque langue', () => {
  const lundi = new Date(2027, 0, 11, 12), samedi = new Date(2027, 0, 16, 12), dimanche = new Date(2027, 0, 17, 12)
  assert.deepEqual(LANGUES.map((l) => page(l).rythme('FREQ=WEEKLY', lundi)), ['Every Monday', 'Todos los lunes', 'Toda segunda-feira', 'Ogni lunedì', 'Jeden Montag'])
  assert.deepEqual(LANGUES.map((l) => page(l).rythme('FREQ=WEEKLY', samedi)), ['Every Saturday', 'Todos los sábados', 'Todo sábado', 'Ogni sabato', 'Jeden Samstag'])
  assert.deepEqual(LANGUES.map((l) => page(l).rythme('FREQ=WEEKLY;INTERVAL=2', dimanche)), ['Every other Sunday', 'Un domingo de cada dos', 'Um domingo sim, outro não', 'Una domenica su due', 'Jeden zweiten Sonntag'])
  assert.deepEqual(LANGUES.map((l) => page(l).rythme('FREQ=YEARLY', lundi, true)), ['Every year on 11 January', 'Cada año, el 11 de enero', 'Todo ano, em 11 de janeiro', 'Ogni anno, l’11 gennaio', 'Jedes Jahr am 11. Januar'])
  assert.deepEqual([1, 2, 3, 11, 22].map((j) => page('en').rythme('FREQ=MONTHLY', new Date(2027, 0, j, 12), true).slice(-4)), [' 1st', ' 2nd', ' 3rd', '11th', '22nd'])
  // le pays du téléphone donne la façon d'écrire la date
  assert.equal(page('en', 'en-US').rythme('FREQ=YEARLY', lundi, true), 'Every year on January 11')
  assert.match(page('en', 'en-US').heure(new Date(2027, 0, 11, 18, 30), ''), /^6:30\sPM$/)
  assert.equal(page('de').heure(new Date(2027, 0, 11, 18, 30), ''), '18:30')
})

test('les boutons d’Apple sont dans la langue du téléphone, pas dans celle de Nidoo', () => {
  assert.equal(page('de', 'de-DE').bouton('Tout ajouter'), '„Alle hinzufügen“')
  assert.equal(page('en', 'fr-FR').bouton('Autoriser'), '“Autoriser”')
  assert.equal(page('es', 'es-MX').bouton('Ajouter'), '«Agregar»')
  assert.equal(page('es', 'es-ES').bouton('Ajouter'), '«Añadir»')
  // un téléphone dans une langue que Nidoo ne parle pas : celle de Nidoo
  assert.equal(page('it', 'ar-MA').bouton('Autoriser'), '“Consenti”')
})

test('l’adresse dit la langue, et ce que Nidoo écrit dans le calendrier la suit', async () => {
  const { pageAgenda, agendaIcs, pageEn } = await loadTs('src/lib/exportAgenda.ts')
  const e = { id: 'a', title: 'Léa', kind: 'anniversaire', starts_at: new Date(2027, 0, 11, 12).toISOString(), all_day: true, yearly: true, members: ['l'], visio: 'https://meet.exemple/x' }
  const maintenant = new Date(2026, 11, 28), membres = [{ id: 'l', display_name: 'Tom' }]
  assert.match((await pageAgenda('https://x/', [e], { maintenant, langue: 'de' })).url, /^https:\/\/x\/agenda\.html\?l=de#/)
  assert.match((await pageAgenda('https://x/', [e], { maintenant, langue: 'fr' })).url, /^https:\/\/x\/agenda\.html#/)
  assert.equal(pageEn(), '')
  const dire = (t) => ({ 'Anniversaire de Léa': 'Léa’s birthday', 'Avec Tom': 'With Tom', Visio: 'Video call', Anniversaire: 'Birthday' })[t] ?? t
  const l = agendaIcs([e], { maintenant, membres, dire }).split('\r\n')
  for (const x of ['SUMMARY:Léa’s birthday', 'CATEGORIES:Birthday', 'X-NIDOO-GENRE:anniversaire', 'DESCRIPTION:With Tom\\n\\nVideo call: https://meet.exemple/x']) assert.ok(l.includes(x), x)
  assert.ok(agendaIcs([e], { maintenant, membres }).includes('DESCRIPTION:Avec Tom\\n\\nVisio : https://meet.exemple/x'))
})
