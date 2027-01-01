// Les catégories des tâches (Elisa, 21 déc.) : devinées d'après le nom, celles de la maison en plus.
import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { existsSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'

const { CATEGORIES_TACHES, EMOJIS_CATEGORIE, mochiDe, nomDuMochi, toutesCategories, categorieDe, devinerCategorie, categoriesUtilisees, nomCategorie, clePerso } = await loadTs('src/lib/categoriesTaches.ts')

test('les catégories proposées, et un Mochi pour chaque image', () => {
  assert.deepEqual(CATEGORIES_TACHES.map((c) => c.nom), ['Quotidien', 'Ménage', 'Cuisine', 'Enfants', 'Administratif', 'Achats', 'Bricolage', 'Animaux', 'Jardin', 'Voiture', 'Santé', 'Beauté', 'Sport', 'Vacances', 'Fêtes', 'Travail'])
  // celles d'avant le 2 janvier, qu'une maison a pu choisir : toutes ont leur Mochi
  const avant = ['🏷️', '🧺', '🚗', '💊', '🎒', '📚', '💼', '🏋️', '🎁', '🌱', '🧾', '🧸', '🍼', '💻', '🎉', '✈️', '🏡', '🛒', '💡', '🎨', '⚽', '🎵', '🐶', '❤️']
  for (const e of [...avant, ...CATEGORIES_TACHES.map((c) => c.emoji), ...EMOJIS_CATEGORIE]) assert.ok(existsSync(`public/art/mochi/${mochiDe(e)}.webp`), e)
  const m = EMOJIS_CATEGORIE.map(mochiDe)
  assert.equal(new Set(m).size, m.length, 'pas deux fois le même')
  assert.deepEqual([mochiDe('🦄'), nomDuMochi('🦄'), nomDuMochi('🌱')], [null, '🦄', 'Jardin'])
  for (const e of EMOJIS_CATEGORIE) assert.ok(e.length <= 8, e)
})

test('la catégorie se devine d’après le nom de la tâche', () => {
  const cas = {
    'Passer l’aspirateur': 'menage', 'Sortir les poubelles': 'menage', 'Ranger la cuisine': 'menage', 'Faire une lessive': 'menage',
    'Préparer le repas de ce soir': 'cuisine', 'Faire un gâteau': 'cuisine',
    'Signer le carnet de liaison': 'enfants', 'Aider Léa pour ses devoirs': 'enfants', 'Appeler la nounou': 'enfants',
    'Payer la facture EDF': 'admin', 'Déclarer les impôts': 'admin', 'Renouveler le passeport': 'admin',
    'Acheter le gâteau': 'achats', 'Trouver le cadeau de Papa': 'achats', 'Récupérer le colis': 'achats',
    'Réparer la fuite': 'bricolage', 'Changer l’ampoule du salon': 'bricolage',
    'Appeler Mamie Jo': 'quotidien', 'Appeler mamie': 'quotidien', 'Prendre rdv chez le coiffeur': 'beaute', 'Répondre à Julie': 'quotidien', 'Appeler la banque': 'admin', 'Appeler le plombier': 'bricolage',
    'Acheter des croquettes': 'animaux', 'Promener le chien': 'animaux', 'Rendez-vous chez le véto': 'animaux',
    'Tondre la pelouse': 'jardin', 'Arroser les plantes': 'jardin', 'Changer les pneus': 'voiture', 'Faire la vidange': 'voiture', 'Appeler le dentiste': 'sante', 'Acheter les médicaments': 'sante',
    'Préparer les valises': 'vacances', 'Envoyer les invitations': 'fetes', 'Aller à la gym': 'sport', 'Poser mes congés': 'travail',
  }
  for (const [titre, cle] of Object.entries(cas)) assert.equal(devinerCategorie(titre), cle, titre)
  for (const titre of ['Jsjzjej', 'ok', '']) assert.equal(devinerCategorie(titre), null, titre)
})

test('rien d’autre ne parle, mais un petit de la maison est nommé : Enfants', () => {
  const petits = ['Noé', 'Bébé Lou']
  assert.equal(devinerCategorie('Emmener Noé au judo', [], petits), 'enfants')
  assert.equal(devinerCategorie('Coucher Lou', [], petits), 'enfants')
  assert.equal(devinerCategorie('Acheter le cadeau de Noé', [], petits), 'achats')
  assert.equal(devinerCategorie('Appeler Mamie', [], petits), 'quotidien')
  assert.equal(devinerCategorie('Louer une voiture', [], petits), 'voiture')
})

test('une catégorie de la maison dont le nom est dans la tâche passe avant', () => {
  const perso = [{ id: 'j1', family_id: 'f', nom: 'Jardin', emoji: '🌱', created_by: null, created_at: '2026-12-21T00:00:00Z' }]
  assert.equal(devinerCategorie('Arroser le jardin', perso), clePerso('j1'))
  assert.equal(devinerCategorie('Nettoyer le jardin', perso), clePerso('j1'))
  assert.equal(devinerCategorie('Passer l’aspirateur', perso), 'menage')
  // « Tondre la pelouse » est du jardin : celui que la maison avait déjà créé, pas un deuxième
  assert.equal(devinerCategorie('Tondre la pelouse', perso), clePerso('j1'))
})

test('toutes les catégories : les proposées puis celles de la maison ; une retirée n’est plus rien', () => {
  const perso = [
    { id: 'b', family_id: 'f', nom: ' Voiture ', emoji: '🚗', created_by: null, created_at: '2026-12-21T02:00:00Z' },
    { id: 'a', family_id: 'f', nom: 'Jardin', emoji: '', created_by: null, created_at: '2026-12-21T01:00:00Z' },
  ]
  const toutes = toutesCategories(perso)
  assert.deepEqual(toutes.slice(8, -2).map((c) => c.cle), ['sante', 'beaute', 'sport', 'vacances', 'fetes', 'travail'], 'pas deux « Jardin », ni deux « Voiture »')
  assert.deepEqual(toutes.slice(-2).map((c) => [c.cle, c.nom, c.emoji, c.perso]), [['perso:a', 'Jardin', '🏷️', true], ['perso:b', 'Voiture', '🚗', true]])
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

test('chaque catégorie a sa couleur, lisible (contraste 4,5:1 au moins), toujours la même', async () => {
  const { teinteCategorie, CATEGORIES_TACHES } = await loadTs('src/lib/categoriesTaches.ts')
  const lum = (hex) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const contraste = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) }
  const cles = [...CATEGORIES_TACHES.map((c) => c.cle), 'perso:a', 'perso:b', 'perso:c', 'perso:d', 'perso:e', 'perso:f', 'perso:g']
  for (const cle of cles) {
    const t = teinteCategorie(cle)
    assert.ok(contraste(t.fond, t.texte) >= 4.5, `${cle} : ${contraste(t.fond, t.texte).toFixed(2)}`)
    assert.deepEqual(teinteCategorie(cle), t)
  }
  assert.notDeepEqual(teinteCategorie('menage'), teinteCategorie('cuisine'))
})
