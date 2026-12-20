// Les catégories des tâches (Elisa, 21 déc.) : devinées d'après le nom, celles de la maison en plus.
import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'

const { CATEGORIES_TACHES, toutesCategories, categorieDe, devinerCategorie, categoriesUtilisees, nomCategorie, clePerso } = await loadTs('src/lib/categoriesTaches.ts')

test('les sept catégories proposées', () => {
  assert.deepEqual(CATEGORIES_TACHES.map((c) => c.nom), ['Ménage', 'Cuisine', 'Enfants', 'Administratif', 'Achats', 'Bricolage', 'Animaux'])
})

test('la catégorie se devine d’après le nom de la tâche', () => {
  const cas = {
    'Passer l’aspirateur': 'menage', 'Sortir les poubelles': 'menage', 'Ranger la cuisine': 'menage', 'Faire une lessive': 'menage',
    'Préparer le repas de ce soir': 'cuisine', 'Faire un gâteau': 'cuisine',
    'Signer le carnet de liaison': 'enfants', 'Aider Léa pour ses devoirs': 'enfants', 'Appeler la nounou': 'enfants',
    'Payer la facture EDF': 'admin', 'Déclarer les impôts': 'admin', 'Renouveler le passeport': 'admin',
    'Acheter le gâteau': 'achats', 'Trouver le cadeau de Papa': 'achats', 'Récupérer le colis': 'achats',
    'Réparer la fuite': 'bricolage', 'Changer l’ampoule du salon': 'bricolage',
    'Acheter des croquettes': 'animaux', 'Promener le chien': 'animaux', 'Rendez-vous chez le véto': 'animaux',
  }
  for (const [titre, cle] of Object.entries(cas)) assert.equal(devinerCategorie(titre), cle, titre)
  for (const titre of ['Appeler Mamie Jo', 'Jsjzjej', 'ok', '']) assert.equal(devinerCategorie(titre), null, titre)
})

test('une catégorie de la maison dont le nom est dans la tâche passe avant', () => {
  const perso = [{ id: 'j1', family_id: 'f', nom: 'Jardin', emoji: '🌱', created_by: null, created_at: '2026-12-21T00:00:00Z' }]
  assert.equal(devinerCategorie('Arroser le jardin', perso), clePerso('j1'))
  assert.equal(devinerCategorie('Nettoyer le jardin', perso), clePerso('j1'))
  assert.equal(devinerCategorie('Passer l’aspirateur', perso), 'menage')
})

test('toutes les catégories : les proposées puis celles de la maison ; une retirée n’est plus rien', () => {
  const perso = [
    { id: 'b', family_id: 'f', nom: ' Voiture ', emoji: '🚗', created_by: null, created_at: '2026-12-21T02:00:00Z' },
    { id: 'a', family_id: 'f', nom: 'Jardin', emoji: '', created_by: null, created_at: '2026-12-21T01:00:00Z' },
  ]
  const toutes = toutesCategories(perso)
  assert.deepEqual(toutes.slice(7).map((c) => [c.cle, c.nom, c.emoji, c.perso]), [['perso:a', 'Jardin', '🏷️', true], ['perso:b', 'Voiture', '🚗', true]])
  assert.equal(categorieDe('menage', toutes).nom, 'Ménage')
  assert.equal(categorieDe('perso:zzz', toutes), null)
  assert.equal(categorieDe(null, toutes), null)
})

test('la barre des filtres : les catégories qui ont des tâches, dans l’ordre, avec leur nombre', () => {
  const toutes = toutesCategories([])
  assert.deepEqual(categoriesUtilisees(['achats', 'menage', null, 'menage', 'perso:x', undefined], toutes).map(({ c, n }) => [c.cle, n]), [['menage', 2], ['achats', 1]])
})

test('un nom de catégorie propre', () => {
  assert.equal(nomCategorie('  jardin   et   potager '), 'Jardin et potager')
  assert.equal(nomCategorie('x'.repeat(40)).length, 24)
  assert.equal(nomCategorie('   '), '')
})
