import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const { cadreDuPlat } = await loadTs('src/lib/photoDuPlat.ts')

test('le cadre de la photo, en pixels', () => {
  const c = cadreDuPlat([100, 0, 500, 1000], 1650, 2200)
  assert.ok(c.x > 0 && c.x < 20 && c.y > 220 && c.y < 240)
  assert.ok(c.x + c.l <= 1650 && c.y + c.h <= 1100)
  assert.equal(cadreDuPlat([500, 0, 100, 1000], 1650, 2200), null, 'à l’envers')
  assert.equal(cadreDuPlat([0, 0, 50, 50], 1650, 2200), null, 'trop petit')
  assert.equal(cadreDuPlat([0, 0, 100, 1000], 2200, 1650), null, 'un bandeau')
  assert.equal(cadreDuPlat([0, 0, 1000], 1650, 2200), null)
  assert.equal(cadreDuPlat([0, NaN, 500, 500], 1650, 2200), null)
})
