import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const { quandCourt } = await loadTs('src/lib/quandEvenement.ts')
const maintenant = new Date(2026, 11, 3)

test('sur plusieurs jours : mois abrégés, l’année seulement quand il le faut', () => {
  assert.equal(quandCourt(new Date(2026, 11, 31), new Date(2027, 0, 22), { plusieurs: true, journee: true, maintenant }), 'Du 31 déc. 2026 au 22 janv. 2027')
  assert.equal(quandCourt(new Date(2026, 10, 28), new Date(2026, 11, 2), { plusieurs: true, journee: true, maintenant }), 'Du 28 nov. au 2 déc.')
  assert.equal(quandCourt(new Date(2026, 11, 19), new Date(2026, 11, 20), { plusieurs: true, journee: true, maintenant }), 'Du 19 au 20 déc.')
  assert.equal(quandCourt(new Date(2027, 6, 1), new Date(2027, 6, 15), { plusieurs: true, journee: true, maintenant }), 'Du 1er au 15 juil. 2027')
})

test('un seul jour : son nom, la date courte, l’heure', () => {
  assert.equal(quandCourt(new Date(2026, 11, 5, 19, 30), new Date(2026, 11, 5), { plusieurs: false, journee: false, maintenant }), 'Samedi 5 déc. à 19h30')
  assert.equal(quandCourt(new Date(2026, 11, 25), new Date(2026, 11, 25), { plusieurs: false, journee: true, maintenant }), 'Vendredi 25 déc.')
  assert.equal(quandCourt(new Date(2027, 1, 3), new Date(2027, 1, 3), { plusieurs: false, journee: true, maintenant }), 'Mercredi 3 févr. 2027')
})

test('en long (la fiche d’un événement) : « Samedi 26 décembre à 15 h 00 »', () => {
  const d = new Date(2026, 11, 26, 15, 0)
  assert.equal(quandCourt(d, d, { plusieurs: false, journee: false, long: true, maintenant: new Date(2026, 11, 21) }), 'Samedi 26 décembre à 15\u00a0h\u00a000')
  assert.equal(quandCourt(d, d, { plusieurs: false, journee: false, maintenant: new Date(2026, 11, 21) }), 'Samedi 26 déc. à 15h00')
})
