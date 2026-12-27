import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const { memesObjets } = await loadTs('src/lib/memesObjets.ts')
const copie = (x) => JSON.parse(JSON.stringify(x))
const MAISON = { family: { id: 'f', stars: 3 }, members: [{ id: 'a', nom: 'Léa', tags: ['x'] }, { id: 'b', nom: 'Tom', tags: [] }], stock: { pomme: 2 }, pet: null, owned: ['jean', 'polo'] }

test('rien n’a changé : c’est la même maison', () => {
  assert.equal(memesObjets(MAISON, copie(MAISON)), MAISON)
})
test('un seul proche change : les autres objets restent les mêmes', () => {
  const n = copie(MAISON); n.members[1].nom = 'Tim'
  const r = memesObjets(MAISON, n)
  assert.deepEqual(r, n)
  assert.notEqual(r, MAISON)
  assert.equal(r.members[0], MAISON.members[0])
  assert.notEqual(r.members[1], MAISON.members[1])
  for (const k of ['family', 'stock', 'owned']) assert.equal(r[k], MAISON[k])
})
test('un ajout en tête, un retrait, un autre ordre : chacun se retrouve par son id', () => {
  const n = copie(MAISON); n.members = [{ id: 'c', nom: 'Zoé', tags: [] }, n.members[1], n.members[0]]
  const r = memesObjets(MAISON, n)
  assert.deepEqual(r, n)
  assert.equal(r.members[1], MAISON.members[1]); assert.equal(r.members[2], MAISON.members[0])
  const moins = copie(MAISON); moins.members.shift()
  assert.deepEqual(memesObjets(MAISON, moins), moins)
})
test('une valeur qui part, arrive ou devient vide', () => {
  for (const f of [(n) => { n.pet = { nom: 'Mochi' } }, (n) => { delete n.stock.pomme }, (n) => { n.stock = {} }, (n) => { n.owned = [] }, (n) => { n.neuf = undefined }, (n) => { n.owned = ['polo', 'jean'] }, (n) => { n.family = null }]) {
    const n = copie(MAISON); f(n)
    const r = memesObjets(MAISON, n)
    assert.deepEqual(r, n); assert.notEqual(r, MAISON)
  }
  assert.equal(memesObjets(MAISON, null), null)
  assert.equal(memesObjets(null, MAISON), MAISON)
})
