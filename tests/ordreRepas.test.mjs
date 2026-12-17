import test from 'node:test'
import assert from 'node:assert/strict'
import { loadTs } from './loadTs.mjs'
// L'ordre d'un repas (Elisa, 17 déc. : « je ne comprends pas l'ordre »)
const { enOrdre, principalDe, serviceDe, emojiDuMot, bilanDe, trajets } = await loadTs('src/lib/menus.ts', { sansReact: true })
const { LES_RECETTES } = await loadTs('src/lib/recettes.ts')
const ENTREE = LES_RECETTES.find((r) => r.cat === 'entree').id, DESSERT = LES_RECETTES.find((r) => r.cat === 'dessert').id
let n = 0
const m = (quoi, o = {}) => ({ id: `m${n}`, family_id: 'f', jour: '2026-12-18', repas: 'soir', recette: /^[A-Z]{1,3}\d+$/.test(quoi) ? quoi : null, titre: /^[A-Z]{1,3}\d+$/.test(quoi) ? null : quoi, ordre: n++, portions: null, batch: false, added_by: null, ...o })
const lu = (l) => enOrdre(l).map((x) => x.m.recette === ENTREE ? 'entrée' : x.m.recette === DESSERT ? 'dessert' : x.m.recette ? 'plat' : x.m.titre)

test('le dîner d’Elisa se lit comme on le mange, pas comme on l’a ajouté', () => {
  assert.deepEqual(lu([m('Q17'), m('Fromage'), m('Salade verte'), m('Yaourt'), m('Fruits'), m(ENTREE), m(DESSERT)]), ['entrée', 'plat', 'Salade verte', 'Fromage', 'Yaourt', 'Fruits', 'dessert'])
})

test('chaque mot sait où il va', () => {
  const s = (t) => serviceDe(m(t))
  for (const t of ['Yaourt', 'Yaourts', 'Fruits', 'Compote', 'Salade de fruits', 'Fromage blanc', 'Gâteau au chocolat', 'Tarte aux pommes', 'Glace']) assert.equal(s(t), 'dessert', t)
  for (const t of ['Fromage', 'Plateau de fromages', 'Comté']) assert.equal(s(t), 'fromage', t)
  for (const t of ['Crudités', 'Charcuterie', 'Salade de tomates', 'Carottes râpées', 'Œufs mimosa']) assert.equal(s(t), 'entree', t)
  for (const t of ['Pain', 'Salade verte', 'Salade', 'Riz', 'Frites', 'Haricots verts']) assert.equal(s(t), 'avec', t)
  for (const t of ['Resto', 'Pizza', 'Chez mamie', 'Sandwichs', 'Soupe et fromage', 'Restes : Tarte aux pommes', 'Pâtes', 'Salade César']) assert.equal(s(t), 'plat', t)
})

test('le plat du repas : la recette, sinon ce qu’on a écrit, sinon ce qu’il y a', () => {
  const p = m('Q17'), soupe = m('Soupe'), pizza = m('Pizza'), yaourt = m('Yaourt')
  assert.equal(principalDe([m(ENTREE), yaourt, p]), p)
  assert.equal(principalDe([yaourt, pizza]), pizza)
  assert.equal(principalDe([yaourt]), yaourt)
  assert.equal(principalDe([]), undefined)
  assert.deepEqual(enOrdre([p, soupe, m('Boulgour')]).map((x) => x.service), ['entree', 'plat', 'avec'], 'une soupe précède le plat, un mot inconnu va avec lui')
})

test('un mot qui accompagne ne chasse pas le plat d’un autre jour', () => {
  const pain = m('Pain'), autre = m('Q02', { jour: '2026-12-19' })
  assert.equal(trajets([m('Q17'), pain, autre], [pain], { jour: '2026-12-19', repas: 'soir' }, new Date(2026, 11, 17, 20, 55)).length, 1)
})

test('plus d’assiette grise pour tout', () => {
  const l = ['Salade verte', 'Pain', 'Fromage', 'Yaourt', 'Fruits', 'Compote'].map(emojiDuMot)
  assert.equal(new Set(l).size, 6)
  assert.ok(!l.includes('🍽️'))
  assert.equal(emojiDuMot('Truc inconnu'), '🍽️')
})

test('le bilan compte des repas, pas des lignes, et tout ce qu’on y mange', () => {
  const seul = bilanDe([m('Q17')], 2), complet = bilanDe([m('Q17'), m(ENTREE), m(DESSERT), m('Fromage'), m('Yaourt')], 2)
  assert.equal(seul.repas, 1)
  assert.equal(complet.repas, 1)
  assert.ok(complet.kcal > seul.kcal && complet.budget >= seul.budget)
  assert.equal(bilanDe([m('Q17'), m('Q02', { jour: '2026-12-19' })], 2).repas, 2)
})
