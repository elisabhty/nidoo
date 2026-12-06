import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'

const { zoneEncre, blancTransparent } = await loadTs('src/lib/dessinRogne.ts')

/** Une feuille blanche w × h, avec des points d'encre (x, y, couleur). */
function feuille(w, h, points = [], fond = [255, 255, 255, 255]) {
  const px = new Uint8ClampedArray(w * h * 4)
  for (let i = 0; i < w * h; i++) px.set(fond, i * 4)
  for (const [x, y, c = [106, 72, 204, 255]] of points) px.set(c, (y * w + x) * 4)
  return px
}

test('une feuille blanche (ou transparente) n’a rien de dessiné', () => {
  assert.equal(zoneEncre(feuille(90, 120), 90, 120), null)
  assert.equal(zoneEncre(feuille(90, 120, [], [0, 0, 0, 0]), 90, 120), null)
  // le grain du JPEG sur le blanc n'est pas de l'encre
  assert.equal(zoneEncre(feuille(90, 120, [[10, 10, [240, 238, 236, 255]]]), 90, 120), null)
})

test('le trait dans un coin : on garde sa zone, avec un peu d’air autour', () => {
  // le dessin d'Elisa : un trait en bas à droite d'une grande feuille
  const z = zoneEncre(feuille(90, 120, [[50, 80], [70, 82], [60, 110]]), 90, 120)
  assert.ok(z)
  assert.ok(z.x <= 50 && z.x >= 40, `x ${z.x}`)
  assert.ok(z.y <= 80 && z.y >= 70, `y ${z.y}`)
  assert.ok(z.x + z.w >= 71 && z.x + z.w <= 90)
  assert.ok(z.y + z.h >= 111 && z.y + z.h <= 120)
  // bien plus petit que la feuille entière
  assert.ok(z.w * z.h < 90 * 120 * 0.25)
})

test('la marge ne sort jamais de la feuille', () => {
  const z = zoneEncre(feuille(40, 40, [[0, 0], [39, 39]]), 40, 40)
  assert.deepEqual(z, { x: 0, y: 0, w: 40, h: 40 })
})

test('le blanc devient transparent, l’encre garde sa couleur posée sur du blanc', () => {
  const px = new Uint8ClampedArray([255, 255, 255, 255, 106, 72, 204, 255, 0, 0, 0, 255, 253, 254, 252, 255])
  blancTransparent(px)
  assert.equal(px[3], 0)
  // le violet : opaque à 72 %, et sur du blanc on retrouve 106, 72, 204
  const a = px[7] / 255
  for (const [k, v] of [[4, 106], [5, 72], [6, 204]]) assert.ok(Math.abs(Math.round(px[k] * a + 255 * (1 - a)) - v) <= 1, `canal ${k}`)
  // le noir reste noir et opaque
  assert.deepEqual([...px.slice(8, 12)], [0, 0, 0, 255])
  // le grain presque blanc disparaît
  assert.equal(px[15], 0)
})
