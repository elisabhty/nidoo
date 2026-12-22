import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const { deltaVolet, rythmeDepli } = await loadTs('src/lib/defilementVolet.ts')

test('volet déjà entièrement visible : pas de saut', () => {
  assert.equal(deltaVolet(180, 400, 72, 620), 0)
})
test('volet sous le menu du bas : montre sa fin et garde le haut visible', () => {
  assert.equal(deltaVolet(430, 770, 72, 620), 150)
})
test('volet caché sous le haut : remonte seulement du nécessaire', () => {
  assert.equal(deltaVolet(20, 300, 72, 620), -52)
})
test('volet plus grand que l’écran : début pour lire, fin pour action principale', () => {
  assert.equal(deltaVolet(300, 1000, 72, 620), 228)
  assert.equal(deltaVolet(300, 1000, 72, 620, 'fin'), 380)
})
test('onglet masqué ou volet fermé : aucun déplacement', () => {
  assert.equal(deltaVolet(100, 300, 0, 0), 0)
  assert.equal(deltaVolet(100, 100, 72, 620), 0)
})
test('la page descend au rythme du bloc qui se déplie : vite au début, en douceur à la fin', () => {
  assert.equal(rythmeDepli(0), 0)
  assert.equal(rythmeDepli(1), 1)
  let avant = 0
  for (let t = 0.05; t < 1; t += 0.05) { const y = rythmeDepli(t); assert.ok(y > avant && y < 1, `${t}`); avant = y }
  assert.ok(rythmeDepli(0.5) > 0.8)
})
