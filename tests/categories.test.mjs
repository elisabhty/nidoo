import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const { suggererCategorie, CATEGORIES_PROPOSEES } = await loadTs('src/lib/categories.ts')

test('neuf catégories, « Fête » en deuxième', () => {
  assert.deepEqual(CATEGORIES_PROPOSEES.map((c) => c.label), ['Anniversaire', 'Fête', 'Rendez-vous', 'Sport', 'Repas en famille', 'Sortie', 'Vacances', 'École', 'Autre'])
})

test('l’icône devinée d’après le nom', () => {
  assert.equal(suggererCategorie('Réveillon de Noël'), 'evenement')
  assert.equal(suggererCategorie('Anniversaire de Léa'), 'evenement')
  assert.equal(suggererCategorie('Dentiste de Léa'), 'rdv')
  assert.equal(suggererCategorie('Vacances à la mer'), 'vacances')
  assert.equal(suggererCategorie('Judo'), 'activite')
  assert.equal(suggererCategorie('Piscine de Noé'), 'activite')
  assert.equal(suggererCategorie('Vacances au ski'), 'vacances')
  assert.equal(suggererCategorie('Dîner chez Mamie'), 'repas')
  assert.equal(suggererCategorie('Zoo de Beauval'), 'sortie')
  assert.equal(suggererCategorie('Réunion parents-profs'), 'ecole')
  assert.equal(suggererCategorie('Fête de l’école'), 'evenement')
  assert.equal(suggererCategorie('Sortie scolaire'), 'ecole')
  assert.equal(suggererCategorie('Mamie'), null)
  assert.equal(suggererCategorie('Re'), null)
  // pas de faux amis au milieu d'un mot
  assert.equal(suggererCategorie('Transfert'), null)
})

test('une faute de frappe dans le titre : la catégorie se devine quand même (Elisa, 3 déc.)', () => {
  assert.equal(suggererCategorie('Dentite de Léa'), 'rdv')
  assert.equal(suggererCategorie('Piscinne avec Papa'), 'activite')
  assert.equal(suggererCategorie('Entrainemant de foot'), 'activite')
  assert.equal(suggererCategorie('Zorglub'), null)
})
