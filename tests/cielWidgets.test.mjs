import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { fabriquer, garde } from '../ci/ciel/fabriquer.mjs'

test('le ciel des widgets : les mêmes villes que l’appli, et des cas à jour (node ci/ciel/fabriquer.mjs)', async () => {
  assert.equal(readFileSync('ios/App/Partage/fuseaux.json', 'utf8'), readFileSync('src/lib/fuseaux.json', 'utf8'))
  assert.deepEqual(garde(), JSON.parse(JSON.stringify(await fabriquer())))
})

test('à 18 h 15 le 27 décembre : la nuit à Paris, et au Maroc aussi, depuis un quart d’heure (Elisa)', () => {
  const vers = (zone, iso) => garde().find((c) => c.zone === zone && !c.maison && c.quand === Date.parse(iso) / 1000)
  assert.equal(vers('Europe/Paris', '2026-12-27T18:00:00Z').ciel, 'nuit')
  assert.equal(vers('Europe/Paris', '2026-12-27T16:30:00Z').ciel, 'soir')
  assert.equal(vers('Africa/Casablanca', '2026-12-27T16:30:00Z').ciel, 'jour')
})
