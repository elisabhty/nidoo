import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadTs } from './loadTs.mjs'

const { casCompte, cestChezLui, peutEnCreer } = await loadTs('src/lib/casCompte.ts')
const maison = (id, role = 'responsable', creee = true, plan = 'free') => ({ family: { id, name: `Maison ${id}`, house_type: 'maison', plan, created_by: creee ? 'moi' : 'autre' }, me: { user_id: 'moi', role, display_name: 'Elisa' } })
const demande = (nom, status = 'attente') => ({ id: 'd', family_id: 'x', family_name: nom, house_type: 'maison', status, created_at: '' })
const ouverte = (nom, etat = 'ouverte') => ({ etat, nom, maison: 'maison', personnes: 3, compagnon: null })
const base = { chez: 'google', maisons: [], demandes: [], dernier: null }

test('Le responsable écrit le code de sa propre maison : il rentre, sans demande', () => {
  const c = casCompte({ ...base, but: 'rejoindre', maisons: [maison('b', 'membre', false), maison('a')], apercu: { etat: 'dedans', id: 'a', nom: 'Maison a', maison: 'maison' } })
  assert.equal(c.la, 'retrouve')
  assert.deepEqual(c.maisons.map((m) => [m.family.id, m.me.role]), [['a', 'responsable']])
})
test('Un membre aussi, même si la maison est complète ou le code périmé pour les autres', () => {
  const c = casCompte({ ...base, but: 'rejoindre', maisons: [maison('a', 'membre', false)], apercu: { etat: 'dedans', id: 'a', nom: 'Maison a', maison: 'maison' } })
  assert.equal(c.maisons[0].me.role, 'membre')
})
test('Il rejoint une maison et en a une autre : on le lui dit ; sinon il continue', () => {
  assert.equal(casCompte({ ...base, but: 'rejoindre', maisons: [maison('a')], apercu: ouverte('Chez Mamie') }).la, 'ailleurs')
  assert.equal(casCompte({ ...base, but: 'rejoindre', apercu: ouverte('Chez Mamie') }).la, 'pret')
})
test('Sa demande est déjà partie ; refusée, il peut toquer de nouveau', () => {
  assert.equal(casCompte({ ...base, but: 'rejoindre', demandes: [demande('Chez Mamie')], apercu: ouverte('Chez Mamie') }).la, 'demande')
  assert.equal(casCompte({ ...base, but: 'rejoindre', demandes: [demande('Chez Mamie', 'refusee')], apercu: ouverte('Chez Mamie') }).la, 'pret')
  assert.equal(casCompte({ ...base, but: 'rejoindre', demandes: [demande('Autre')], apercu: ouverte('Chez Mamie') }).la, 'pret')
  assert.equal(casCompte({ ...base, but: 'creer', demandes: [demande('Autre')] }).la, 'demande')
})
test('« J’y habite déjà » avec un compte qui n’y habite pas', () => {
  const c = casCompte({ ...base, but: 'rejoindre', habite: true, dernier: { chez: 'apple' }, apercu: ouverte('Chez Mamie') })
  assert.deepEqual([c.la, c.autre], ['pas-ici', 'apple'])
})
test('Il crée une maison et en a déjà une : la règle de la version gratuite', () => {
  assert.equal(casCompte({ ...base, but: 'creer', maisons: [maison('a')] }).peutCreer, false)
  assert.equal(casCompte({ ...base, but: 'creer', maisons: [maison('a', 'membre', false)] }).peutCreer, true)
  assert.equal(peutEnCreer([maison('a', 'responsable', true, 'plus')]), true)
})
test('« J’ai déjà un compte » : la maison, le mauvais bouton, la maison perdue', () => {
  assert.equal(casCompte({ ...base, but: 'revenir', maisons: [maison('a')] }).la, 'retrouve')
  assert.deepEqual(casCompte({ ...base, but: 'revenir', dernier: { chez: 'apple', maison: 'Notre nid' } }), { la: 'sans', chez: 'google', autre: 'apple', perdue: undefined })
  assert.deepEqual(casCompte({ ...base, but: 'revenir', dernier: { chez: 'google', maison: 'Notre nid' } }), { la: 'sans', chez: 'google', autre: undefined, perdue: 'Notre nid' })
  assert.equal(casCompte({ ...base, but: 'revenir', demandes: [demande('Chez Mamie')] }).la, 'demande')
})
test('L’invitation de la maison où ce téléphone habitait se reconnaît', () => {
  const d = { chez: 'apple', maison: 'Notre nid', type: 'maison' }
  assert.equal(cestChezLui(d, ouverte('Notre nid', 'pleine')), true)
  assert.equal(cestChezLui(d, ouverte('Chez Mamie')), false)
  assert.equal(cestChezLui({ ...d, type: 'chalet' }, ouverte('Notre nid')), false)
  assert.equal(cestChezLui(null, ouverte('Notre nid')), false)
})
