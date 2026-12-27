// Siri en voyage (Elisa, 26 déc. : « et Siri, c'est l'heure de Paris ou l'heure qu'on a choisie dans Nidoo ? »). Chaque série est
// jouée dans un vrai fuseau de téléphone (TZ).
import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'

const depuis = (tz, phrases, plus = {}) => {
  const ctx = { moi: 'e', maison: 'Europe/Paris', membres: [{ id: 'e', nom: 'Elisa', compte: true }, { id: 's', nom: 'Florence' }], endroits: [], evenements: [
    { id: '1', title: 'Judo de Tom', kind: 'activite', starts_at: '2026-12-16T13:00:00Z', all_day: false, members: [], repete: null },
    { id: '2', title: 'Spectacle', kind: 'sortie', starts_at: '2027-01-08T08:00:00Z', all_day: true, members: [], repete: null }], ...plus }
  const r = spawnSync(process.execPath, ['--input-type=module', '-e', `import { loadTs } from './tests/loadTs.mjs'
const { lireSiri } = await loadTs('src/lib/siriCerveau.ts', { sansReact: true })
console.log(JSON.stringify(${JSON.stringify(phrases)}.map(([genre, texte, quand, heure]) => { const r = lireSiri({ genre, texte, quand, heure, le: '2026-12-29T11:00:00Z' }, ${JSON.stringify(ctx)}), l = r.lignes[0]; return [r.manque ? '? ' + r.manque : r.dit, l?.titre, l?.starts_at, l?.fuseau].map((x) => typeof x === 'string' ? x.replaceAll('\\u00a0', ' ') : x) })))`], { env: { ...process.env, TZ: tz }, encoding: 'utf8' })
  assert.equal(r.status, 0, r.stderr)
  return JSON.parse(r.stdout.trim().split('\n').pop())
}
const DITES = ['heure de Paris', ', heure de Paris', 'à l’heure de Paris', '(heure de Paris)', 'heure française', 'heure de France', 'heure de la France', 'heure de métropole', 'heure de la maison', 'heure de chez nous', 'à l’heure de chez moi', "à l'heure de Paris", 'Heure de paris', 'fuseau horaire de Paris', 'fuseau Europe/Paris']

test('de Bangkok, « heure de Paris » se comprend de toutes les façons, et s’en va du titre', () => {
  const tours = DITES.flatMap((h) => [`Dentiste le 5 janvier à 10 heures ${h}`, `rappelle-moi le dentiste le 5 janvier à 10 h ${h}`, `ajoute dentiste à 10 h ${h} le 5 janvier dans l’agenda`, `le 5 janvier à 10 h ${h} dentiste`, `le 5 janvier à dix heures ${h} j’ai dentiste`])
  const lus = depuis('Asia/Bangkok', tours.flatMap((t) => [['evenement', t], ['auto', t]]))
  tours.forEach((t, i) => { for (const v of [lus[2 * i], lus[2 * i + 1]]) assert.deepEqual(v, ['C’est noté : dentiste, mardi 5 janvier à 10 h à Paris, 16 h ici.', 'Dentiste', '2027-01-05T09:00:00.000Z', 'Europe/Paris'], t) })
})

test('en voyage, Siri dit les deux heures ; à la maison, une seule', () => {
  const phrases = [['evenement', 'Restaurant demain à 20 h'], ['evenement', 'Restaurant demain à 20 h heure d’ici'], ['evenement', 'Appel de Mamie le 5 janvier à 22 h heure de Paris'], ['evenement', 'Dentiste à Paris le 5 janvier à 10 h'], ['evenement', 'Judo de Tom mercredi 6 janvier'], ['evenement', 'Coiffeur', 'le 5 janvier', '10 h heure de Paris'], ['evenement', 'Coiffeur', 'le 5 janvier à 10 h fuseau Etc/GMT-1'], ['evenement', 'Coiffeur heure de Paris', 'le 5 janvier'], ['evenement', 'Visio le 5 janvier à 9 h heure de New York'], ['evenement', 'Visite le 5 janvier à 9 h heure de Bali']]
  assert.deepEqual(depuis('Asia/Bangkok', phrases).map((x) => x[0]), ['C’est noté : restaurant, demain à 20 h ici, 14 h à Paris.', 'C’est noté : restaurant, demain à 20 h ici, 14 h à Paris.', 'C’est noté : appel de Mamie, mardi 5 janvier à 22 h à Paris, 4 h le lendemain ici.', 'C’est noté : dentiste à Paris, mardi 5 janvier à 10 h à Paris, 16 h ici.', 'C’est noté : judo de Tom, mercredi 6 janvier à 14 h à Paris, 20 h ici.', 'C’est noté : coiffeur, mardi 5 janvier à 10 h à Paris, 16 h ici.', 'C’est noté : coiffeur, mardi 5 janvier à 10 h à Paris, 16 h ici.', '? heure', 'C’est noté : visio, mardi 5 janvier à 9 h à New York, 21 h ici.', 'C’est noté : visite, mardi 5 janvier à 9 h à Bali, 8 h ici.'])
  assert.deepEqual(depuis('Europe/Paris', phrases).slice(0, 7).map((x) => x[0]), ['C’est noté : restaurant, demain à 20 h.', 'C’est noté : restaurant, demain à 20 h.', 'C’est noté : appel de Mamie, mardi 5 janvier à 22 h.', 'C’est noté : dentiste à Paris, mardi 5 janvier à 10 h.', 'C’est noté : judo de Tom, mercredi 6 janvier à 14 h.', 'C’est noté : coiffeur, mardi 5 janvier à 10 h.', 'C’est noté : coiffeur, mardi 5 janvier à 10 h.'])
  // Madrid est à l'heure de Paris : rien à ajouter. De l'autre côté de la Terre, la veille
  assert.equal(depuis('Europe/Madrid', [['evenement', 'Restaurant demain à 20 h']])[0][0], 'C’est noté : restaurant, demain à 20 h.')
  assert.equal(depuis('Pacific/Noumea', [['evenement', 'Restaurant demain à 8 h']])[0][0], 'C’est noté : restaurant, demain à 8 h ici, 22 h la veille à Paris.')
  assert.equal(depuis('America/Martinique', [['evenement', 'Dentiste le 5 janvier à 10 h heure de métropole']])[0][0], 'C’est noté : dentiste, mardi 5 janvier à 10 h à Paris, 5 h ici.')
  // « J'habite ici maintenant » : la maison est ici
  assert.equal(depuis('Asia/Bangkok', [['evenement', 'Restaurant demain à 20 h']], { maison: 'Asia/Bangkok' })[0][0], 'C’est noté : restaurant, demain à 20 h.')
})

// Essayé avec le vrai Siri (iOS 26.2, à l'heure de Bangkok, le 26 déc.) : dite à la fin, « heure de Paris » prend la place du titre.
// L'extension redemande alors la chose, et l'endroit suit le moment (IntentHandler.swift).
test('ce que le vrai Siri donne à Nidoo', () => {
  const lus = depuis('Asia/Bangkok', [['evenement', 'Heure de Paris'], ['evenement', 'Heure de la maison'], ['evenement', 'Dentiste', 'le 5 janvier 2027 à 10 h Heure de Paris'], ['evenement', 'Dentiste', 'le 5 janvier 2027 à 10 h À l’heure de la maison'], ['evenement', 'Dentiste heure de Paris', 'le 5 janvier 2027 à 10 h'], ['evenement', 'J’ai dentiste heure de Paris', 'le 5 janvier 2027 à 10 h'], ['evenement', 'Orthodontiste en France', 'le 5 janvier 2027 à 10 h']])
  assert.deepEqual(lus.map((x) => x[0]), ['? quoi', '? quoi', ...['dentiste', 'dentiste', 'dentiste', 'dentiste', 'orthodontiste en France'].map((x) => `C’est noté : ${x}, mardi 5 janvier à 10 h à Paris, 16 h ici.`)])
})

test('ce qui revient de voyage reprend l’heure d’ici', () => {
  const evenements = [{ id: '3', title: 'Restaurant Marcel', kind: 'repas', starts_at: '2026-12-20T13:00:00Z', all_day: false, members: [], repete: null, fuseau: 'Asia/Bangkok' }]
  assert.deepEqual(depuis('Europe/Paris', [['evenement', 'Restaurant Marcel samedi']], { evenements })[0], ['C’est noté : restaurant Marcel, samedi 2 janvier à 20 h.', 'Restaurant Marcel', '2027-01-02T19:00:00.000Z', 'Europe/Paris'])
})

test('déjà noté se voit aussi d’un autre fuseau', () => {
  const evenements = [{ id: '4', title: 'Dentiste', kind: 'rdv', starts_at: '2027-01-05T21:00:00Z', all_day: false, members: [], repete: null }]
  assert.match(depuis('Asia/Bangkok', [['evenement', 'Dentiste le 5 janvier à 22 h heure de Paris']], { evenements })[0][0], /déjà dans l’agenda/)
  assert.match(depuis('Asia/Bangkok', [['evenement', 'Spectacle le 8 janvier', null, 'toute la journée']])[0][0], /déjà dans l’agenda/)
})

test('« heure » n’est pas toujours un fuseau, et le reste garde ses mots', () => {
  const t = (x) => depuis('Asia/Bangkok', x)
  assert.deepEqual(t([['evenement', 'L’heure du conte samedi à 10 h'], ['evenement', 'Week-end à une heure de Paris samedi à 10 h'], ['evenement', 'Balade à 2 heures de Lyon samedi à 10 h'], ['evenement', 'Heure d’oral de Tom samedi à 10 h'], ['evenement', 'Heure de colle samedi à 10 h'], ['evenement', 'Match une heure de Paris samedi à 10 h'], ['evenement', 'Heure de Florence samedi à 10 h'], ['auto', 'mettre la montre à l’heure de Paris'], ['mot', 'On est à l’heure de Paris demain']]).map((x) => x[1]),
    ['Heure du conte', 'Week-end à une heure de Paris', 'Balade à 2 heures de Lyon', 'Heure d’oral de Tom', 'Heure de colle', 'Match une heure de Paris', 'Heure de Florence', 'Mettre la montre à l’heure de Paris', 'On est à l’heure de Paris demain'])
  // une journée entière n'a pas d'heure, donc pas de fuseau
  assert.deepEqual(t([['evenement', 'L’anniversaire de Mamie le 3 mars']])[0].slice(0, 1).concat(t([['evenement', 'L’anniversaire de Mamie le 3 mars']])[0][3]), ['C’est noté : l’anniversaire de Mamie, mercredi 3 mars.', null])
})

test('la base garde ce fuseau, écrit comme elle l’attend', () => {
  const sql = readFileSync('supabase/migrations/20261226213000_siri_fuseau.sql', 'utf8')
  assert.match(sql, /insert into public\.events \([^)]*fuseau\)/)
  for (const z of ['Europe/Paris', 'America/Argentina/Buenos_Aires', 'Etc/GMT-1', 'Africa/Porto-Novo']) assert.match(z, /^[A-Za-z][A-Za-z0-9_+/-]{1,63}$/)
})
