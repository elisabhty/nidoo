import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'

const charger = () => loadTs('src/lib/rappelsMaisonsRegles.ts', { sansReact: true })
const rythme = { modele: 'semaine', cycle: 'aaaabbbbbbbaaa', ref: '2026-12-21', heure: '18:00', lieu: 'ecole', ou: 'a', vacances: 'moitie', premiere: 'a', annee: 2026 }
const enfant = (o = {}) => ({ id: 'e1', lien: 'l', cote: 'a', decide: true, enfant: 'm1', moi: 'Maman', autre: 'Papa', fiche: { prenom: 'Léa', avatar: '', color: '' }, rythme, vacances: [], echanges: [], relie: true, demandes: [], agenda: null, cree: '', ...o })
const quand = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`
const T = new Date(2027, 0, 4, 9, 0)

test('la veille au soir : elle part, puis elle arrive, avec les mots de l’appli', async () => {
  const { rappelsDesMaisons } = await charger()
  const [un, deux] = rappelsDesMaisons([enfant()], T)
  assert.equal(quand(un.at), '2027-01-07 18:30')
  assert.equal(un.titre, 'Léa part demain chez Papa')
  assert.equal(un.texte.replace(/\u00a0/g, ' '), 'Rendez-vous à 18 h, à l’école. Pense à préparer son sac ce soir.')
  assert.equal(quand(deux.at), '2027-01-14 18:30')
  assert.equal(deux.titre, 'Léa arrive demain')
  assert.equal(un.enfant, 'm1')
})

test('des frères et sœurs qui bougent ensemble : un seul rappel, au pluriel', async () => {
  const { rappelsDesMaisons } = await charger()
  const l = rappelsDesMaisons([enfant(), enfant({ id: 'e2', enfant: 'm2', fiche: { prenom: 'Noé', avatar: '', color: '' } })], T)
  assert.equal(l[0].titre, 'Léa et Noé partent demain chez Papa')
  assert.match(l[0].texte, /préparer les sacs ce soir/)
  assert.equal(new Set(l.map((x) => quand(x.at))).size, l.length)
})

test('une date changée d’un commun accord : l’ancien jour ne sonne plus, et on dit « comme convenu »', async () => {
  const { rappelsDesMaisons } = await charger()
  // la nuit du 8 reste chez Maman : le départ passe au 9
  const l = rappelsDesMaisons([enfant({ echanges: [{ pour: 'a', prend: '2027-01-08', rend: null }] })], T)
  assert.equal(quand(l[0].at), '2027-01-08 18:30')
  assert.match(l[0].texte, /^Comme convenu, rendez-vous à/)
  assert.ok(!l.some((x) => quand(x.at) === '2027-01-07 18:30'))
})

test('les vacances partagées : une semaine avant, qui commence, et quand il change de maison', async () => {
  const { rappelsDesMaisons } = await charger()
  const l = rappelsDesMaisons([enfant({ vacances: [{ nom: 'Vacances d’hiver', debut: '2027-02-06', fin: '2027-02-22' }] })], T)
  const v = l.find((x) => /vacances/i.test(x.titre))
  assert.equal(v.titre, 'Vacances d’hiver dans une semaine')
  assert.equal(quand(v.at), '2027-01-29 18:30')
  assert.match(v.texte, /^Léa commence les vacances chez toi, puis rejoint Papa le 13 février\.$/)
})

test('seulement pour le parent qui décide, jamais pour hier, et douze au plus', async () => {
  const { rappelsDesMaisons } = await charger()
  assert.deepEqual(rappelsDesMaisons([enfant({ decide: false, partage: 'maison' })], T), [])
  assert.deepEqual(rappelsDesMaisons([enfant({ rythme: null })], T), [])
  const l = rappelsDesMaisons([enfant({ rythme: { ...rythme, modele: '223', cycle: 'aabbaaabbaabbb' } })], new Date(2027, 0, 7, 19, 0))
  assert.ok(l.length === 12 && l.every((x) => x.at > new Date(2027, 0, 7, 19, 0)))
})

test('des mots d’enfant, pas de transaction : ni « échange », ni « garde », ni compte à rebours en heures', async () => {
  const { rappelsDesMaisons } = await charger()
  const tout = rappelsDesMaisons([enfant({ echanges: [{ pour: 'a', prend: '2027-01-08', rend: '2027-01-15' }], vacances: [{ nom: 'Vacances d’hiver', debut: '2027-02-06', fin: '2027-02-22' }] })], T).map((x) => `${x.titre} ${x.texte}`).join(' ')
  assert.doesNotMatch(tout, /échang|garde|contre|en retour|dans \d+ ?h/i)
})

test('le compagnon s’appelle Mochi, partout où il se présente', () => {
  for (const f of ['src/lib/notifications.ts', 'src/components/scenesAccueil.tsx', 'src/components/victoire.tsx', 'src/screens/DecouvrirNid.tsx']) assert.doesNotMatch(readFileSync(f, 'utf8'), /['"=«][^'"\n]*(Merci|suis|Caresser) Panda|Panda 🐼|"Panda t’ouvre/)
})
