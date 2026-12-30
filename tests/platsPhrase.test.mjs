import assert from 'node:assert/strict'
import test from 'node:test'
import { loadTs } from './loadTs.mjs'

const { lectureDuLien, platsDuLien } = await loadTs('src/lib/lecture/lien.ts')
const base = { titre: '', site: 'www.tiktok.com', lien: 'https://vm.tiktok.com/exemple/', paroles: '', page: '', adresse: '', auteur: '', image: null, lieu: null }

test('Partage TikTok avec plusieurs repas dans une phrase', () => {
  const legende = 'Des idées de repas rapides ? 🍽️ Quelques bowls à tester : boulgour et brochettes , steak et purée, burrito bowl, udon ou encore orzo… Bonus brunch ! #recette'
  const lu = lectureDuLien({ ...base, legende }, 'courses')
  assert.equal(lu.vers, 'plats')
  assert.deepEqual(lu.plats.map(p => p.nom), ['Boulgour et brochettes', 'Steak et purée', 'Burrito bowl', 'Udon', 'Orzo'])
})

test('Un plat, ses ingrédients ou une commande ne sont pas un planning', () => {
  for (const legende of ['Repas simple : sel, poivre, huile', 'Idées repas : 200 g de pâtes, poulet rôti, riz sauté', 'Au resto on a pris : burger, frites, tiramisu', 'Idées repas : steak et purée, burrito bowl']) {
    assert.deepEqual(platsDuLien({ ...base, legende }), [])
  }
})
