import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { existsSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'
const { estFete, fetesDuCalendrier, imageDeFete } = await loadTs('src/lib/fetes.ts')
const { joursSpeciaux } = await loadTs('src/lib/joursSpeciaux.ts')
const e = (title, plus = {}) => ({ title, all_day: true, kind: 'rdv', members: [], lieu: null, description: null, starts_at: '2027-01-01T08:00:00Z', ends_on: null, ...plus })

test('les sept fêtes de l’iPhone d’Elisa (27 déc.), chacune avec son image', () => {
  const l = ['Saint-Sylvestre', "Jour de l'An", 'Épiphanie', 'Mardi Gras', 'Saint-Valentin', 'Heure d’été', 'Pâques'].map((t) => imageDeFete(e(t)))
  assert.ok(l.every(Boolean), l.join())
  assert.equal(new Set(l).size, 7, 'jamais deux fois la même image')
  for (const i of l) assert.ok(existsSync(`public/art/${i}.webp`), i)
})

test('tous nos jours fériés, et les noms des autres agendas', () => {
  for (const j of joursSpeciaux(2027)) assert.ok(estFete(e(j.nom)), j.nom)
  for (const t of ['L’Assomption', 'La Toussaint', 'Lundi de Pâques (Alsace-Moselle)', 'Passage à l’heure d’hiver', "New Year's Day", 'Christmas Day', 'Día de Reyes', 'Véspera de Natal', 'Lunedì dell’Angelo', 'Heilige Drei Könige', '1. Weihnachtstag', 'Aïd el-Fitr', 'Hanoucca', 'Nouvel An chinois']) assert.ok(estFete(e(t)), t)
})

test('un vrai rendez-vous n’est jamais pris pour une fête', () => {
  for (const t of ['Jour de l’An chez Mamie', 'Noël de l’école', 'Marché de Noël', 'Repas de Pâques', 'Réveillon', 'Dentiste', 'Anniversaire de Léa', 'Galette des rois']) assert.ok(!estFete(e(t)), t)
  // la même fête, avec une heure, un lieu, une note, des proches ou plusieurs jours : on y a prévu quelque chose
  for (const x of [{ all_day: false }, { lieu: 'Chez Papa' }, { description: 'Apporter le dessert' }, { members: ['a'] }, { ends_on: '2027-01-03' }, { kind: 'anniversaire' }]) assert.ok(!estFete(e('Jour de l’An', x)), JSON.stringify(x))
})

test('une fête qu’on prépare (une tâche, un album) redevient un rendez-vous', () => {
  const events = [{ ...e('Noël'), id: 'n' }, { ...e('Épiphanie'), id: 'k' }, { ...e('Halloween'), id: 'h' }, { ...e('Dentiste'), id: 'd' }]
  assert.deepEqual([...fetesDuCalendrier({ events, items: [{ event_id: 'k' }, { event_id: null }], folders: [{ event_id: 'h' }] })], ['n'])
})
