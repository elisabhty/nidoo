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

test('pendant qu’une page suit un bloc, personne d’autre ne la fait défiler ; un doigt reprend la main', async () => {
  const { glisserZone, defilePilote } = await loadTs('src/lib/defilementVolet.ts')
  const images = [], ecoutes = {}
  globalThis.requestAnimationFrame = (f) => images.push(f)
  globalThis.cancelAnimationFrame = () => {}
  globalThis.window = { addEventListener: (e, f) => { ecoutes[e] = f }, removeEventListener: (e) => { delete ecoutes[e] } }
  const zone = { scrollTop: 0 }
  glisserZone(zone, 436, 0)
  assert.equal(zone.scrollTop, 436, 'elle part d’où on était, pas du bas de la page déjà raccourcie')
  assert.equal(defilePilote(), true)
  const vues = []
  for (let t = 1000; images.length && t < 2000; t += 16) { images.shift()(t); vues.push(zone.scrollTop) }
  assert.equal(zone.scrollTop, 0)
  assert.ok(vues.every((v, i) => !i || v <= vues[i - 1]), 'elle remonte sans repartir en arrière')
  assert.equal(defilePilote(), false)
  glisserZone(zone, 0, 200)
  ecoutes.touchmove()
  assert.equal(defilePilote(), false)
})
