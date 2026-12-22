import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const { plat, ecart, fautes, presqueMeme, plusProche, Vocabulaire } = await loadTs('src/lib/orthographe.ts')

test('les formes plates : sans accents, sans majuscules, sans ponctuation', () => {
  assert.equal(plat('Fromage Râpé !'), 'fromage rape')
  assert.equal(plat('Œufs  frais'), 'oeufs frais')
  assert.equal(plat('Pique-nique'), 'pique nique')
})

test('les fautes de frappe se comptent (deux lettres inversées comptent pour une)', () => {
  assert.equal(ecart('carrote', 'carotte'), 2)
  assert.equal(ecart('lati', 'lait'), 1)
  assert.equal(ecart('rapee', 'rape'), 1)
  assert.equal(ecart('chocolat', 'chocolat'), 0)
})

test('mot par mot, et pas sur les petits mots', () => {
  assert.equal(fautes('fromage rapee', 'fromage rape'), 1)
  assert.equal(fautes('pain de mie', 'pain de riz'), null)
  assert.equal(fautes('riz', 'ris'), null)
  assert.equal(fautes('lati', 'lait'), 1)
  // une lettre doublée ou pas : une seule faute
  assert.equal(fautes('carrote', 'carotte'), 1)
  assert.equal(fautes('mozarella', 'mozzarella'), 1)
  assert.equal(fautes('tomates cerise', 'tomate'), null)
  assert.equal(fautes('lot de 2', 'lot de 3'), null)
  assert.ok(presqueMeme('Appeler le pédiatre', 'apeler le pediatre'))
  assert.ok(!presqueMeme('Sortir le chien', 'Sortir le chat'))
})

test('le plus proche, seulement s’il est seul', () => {
  const noms = ['anniversaire', 'dentiste', 'piscine']
  assert.equal(plusProche('aniversaire', noms, (x) => x), 'anniversaire')
  assert.equal(plusProche('dentite', noms, (x) => x), 'dentiste')
  assert.equal(plusProche('zoo', noms, (x) => x), null)
  // deux aussi proches : on ne choisit pas
  assert.equal(plusProche('poivre', ['poire', 'poivré'], (x) => plat(x)), 'poivré')
  assert.equal(plusProche('bate', ['bâté', 'bote'], (x) => plat(x)), 'bâté')
})

test('un vocabulaire : les accents et les mots mal tapés', () => {
  const v = new Vocabulaire(['crème fraîche', 'fraise', 'yaourt', 'pâte', 'pâté'])
  assert.equal(v.phrase('Yaourt a la frase'), 'Yaourt a la fraise')
  assert.equal(v.phrase('creme fraiche'), 'crème fraîche')
  assert.equal(v.phrase('Creme'), 'Crème')
  // « pate » : pâte ou pâté ? on ne choisit pas
  assert.equal(v.phrase('pate'), 'pate')
  assert.equal(v.phrase('Danone'), 'Danone')
})

// ───── l'épreuve du 22 déc. : un vrai mot n'est pas une faute ─────
const courses22 = await loadTs('src/lib/courses.ts')
const { doublonTache: doublon22 } = await loadTs('src/lib/ajoutTache.ts')
const ecrit22 = (t) => { const a = courses22.comprendre(t); return a.qte ? `${a.nom} · ${a.qte}` : a.nom }

test('dans les courses, un vrai mot reste tel qu’on l’a écrit', () => {
  for (const t of ['Magazine', 'Lunettes de soleil', 'Carte d’anniversaire', 'Grand sac poubelle', 'Nouvelle brosse à dents', 'Rideau de douche', 'Cadeau pour leur maîtresse', 'Tente', 'Livres', 'Disque dur', 'Toile cirée', 'Chaussons', 'Vitamine D', 'Cadeau Anna'])
    assert.equal(ecrit22(t), t, t)
  assert.equal(courses22.memeArticle('Lunettes', 'Lingettes'), false)
  assert.equal(courses22.memeArticle('Magazine', 'Margarine'), false)
})

test('une taille ou un âge n’est pas une quantité', () => {
  assert.equal(ecrit22('Couches taille 4'), 'Couches taille 4')
  assert.equal(ecrit22('lait 2'), 'Lait · 2')
})

test('les fautes, elles, se corrigent toujours', () => {
  const cas = { carrote: 'Carotte', mozarella: 'Mozzarella', bannane: 'Banane', courjette: 'Courgette', dentifrisse: 'Dentifrice', 'petits poids': 'Petits pois', basilique: 'Basilic', sossisse: 'Saucisses', 'fromage rapee': 'Fromage râpé' }
  for (const [t, bon] of Object.entries(cas)) assert.equal(ecrit22(t), bon, t)
})

test('deux tâches à un vrai mot près sont deux tâches', () => {
  const l = [{ id: '1', kind: 'tache', done: false, title: 'Acheter des tartes', assigned_to: null }]
  assert.ok(!doublon22(l, 'Acheter des cartes', []))
  assert.ok(doublon22(l, 'Acheter des tarttes', []))
})
