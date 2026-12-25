import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { validateStyleMin } from '@maplibre/maplibre-gl-style-spec'

// le fond de carte de l'appli (scripts/carte/style_nidoo.py → public/carte/nidoo.json)
const style = JSON.parse(readFileSync(new URL('../public/carte/nidoo.json', import.meta.url), 'utf8'))

test('le fond de carte est un style MapLibre valide', () => {
  assert.deepEqual(validateStyleMin(style).map((e) => e.message), [])
})

test('il ne parle qu’à OpenFreeMap (aucun serveur d’essai oublié dedans)', () => {
  const adresses = JSON.stringify(style).match(/https?:\/\/[^"]+/g) ?? []
  assert.ok(adresses.length > 0)
  for (const a of adresses) assert.match(a, /^https:\/\/tiles\.openfreemap\.org\//, a)
  assert.equal(style.sources.openmaptiles.url, 'https://tiles.openfreemap.org/planet')
})
