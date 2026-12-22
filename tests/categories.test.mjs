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

test('un vrai mot n’est pas une faute de frappe, ni un bout de mot (l’épreuve du 22 déc.)', () => {
  for (const t of ['Léa malade', 'Repos', 'Il reste du pain', 'Chez Denise', 'Papa rentre à 19h', 'Parcours santé', 'Colonel Moutarde', 'Paquet à récupérer', 'Classement des photos', 'Orléans', 'Place de parking', 'Manque une valise']) assert.equal(suggererCategorie(t), null, t)
})

test('les rendez-vous de la maison et du corps, les sorties, les séjours', () => {
  for (const t of ['Plombier', 'Garagiste', 'Contrôle technique', 'Livraison canapé', 'Orthophoniste Noé', 'Écho jeudi', 'Rdv ORL']) assert.equal(suggererCategorie(t), 'rdv', t)
  assert.equal(suggererCategorie('Spectacle de danse Léa'), 'sortie')
  assert.equal(suggererCategorie('Danse Léa'), 'activite')
  assert.equal(suggererCategorie('Vide-grenier'), 'sortie')
  assert.equal(suggererCategorie('Ski du 6 au 13 février'), 'vacances')
  assert.equal(suggererCategorie('Ski samedi'), 'activite')
  assert.equal(suggererCategorie('Chasse aux œufs'), 'evenement')
})

test('une faute de frappe dans le titre : la catégorie se devine quand même (Elisa, 3 déc.)', () => {
  assert.equal(suggererCategorie('Dentite de Léa'), 'rdv')
  assert.equal(suggererCategorie('Piscinne avec Papa'), 'activite')
  assert.equal(suggererCategorie('Entrainemant de foot'), 'activite')
  assert.equal(suggererCategorie('Zorglub'), null)
})

test('les 20 familles : les fêtes de chacun, le vol pour Paris, et pas de prénom pris pour une faute', () => {
  for (const [titre, attendu] of [['Aïd', 'evenement'], ['Repas de l’Aïd', 'evenement'], ['Hanouka', 'evenement'], ['Diwali', 'evenement'], ['Cousinade', 'evenement'],
    ['Vol pour Paris', 'vacances'], ['Neurologue', 'rdv'], ['Visite de l’éducatrice', 'rdv'], ['Visite de l’appartement', 'rdv'], ['Conduite accompagnée', 'rdv'], ['Brevet blanc', 'ecole'],
    ['Marie arrive', null], ['Cousine arrive', null], ['Anouka', null], ['Partie de cartes', null], ['Jerry', null]]) assert.equal(suggererCategorie(titre), attendu, titre)
})
