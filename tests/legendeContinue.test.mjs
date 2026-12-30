import assert from 'node:assert/strict'
import test from 'node:test'
import { loadTs } from './loadTs.mjs'

const { recetteDuLien } = await loadTs('src/lib/lecture/lien.ts')
test('TikTok en anglais sans sauts de ligne : séparer les quantités, la sauce et la méthode', () => {
  const legende = 'Pepper chicken. Ingredients Chicken 4-5 chicken thighs ¾ tsp salt ½ tsp onion powder 1 tbsp olive oil Creamy Pepper Sauce 3 garlic cloves minced 150 ml chicken stock 100 ml double cream 1 tbsp butter Salt, to taste Method Heat the oil in a pan. Cook the chicken until done. Add the cream and simmer for 3 minutes. #easyrecipe'
  const r = recetteDuLien({ titre: '', legende, site: 'www.tiktok.com', lien: 'https://vm.tiktok.com/exemple/', paroles: '', page: '', adresse: '', auteur: '', image: null, lieu: null })
  assert.ok(r.ingredients.some(i => /poulet/i.test(i.nom) && i.qty === 4))
  assert.ok(r.ingredients.some(i => i.nom === 'Sel' && i.qty === 0.75))
  assert.ok(r.ingredients.some(i => i.nom === 'Beurre' && i.qty === 1))
  assert.ok(r.ingredients.some(i => /bouillon/i.test(i.nom) && i.qty === 150))
  assert.equal(r.etapes.length, 3)
  assert.match(r.etapes[2], /3 minutes/)
})
