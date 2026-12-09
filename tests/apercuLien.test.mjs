import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const { elaguer } = await loadTs('src/lib/apercuLien.ts')

const JOUR = 86400000
test('les aperçus gardés sur l’appareil : les plus récents, sans ceux qui ont expiré (Elisa, 9 déc.)', () => {
  const maintenant = 100 * JOUR
  const g = {
    a: { t: 'A', a: '', i: null, at: maintenant - 1000 },
    b: { t: 'B', a: '', i: null, at: maintenant - 31 * JOUR }, // un aperçu de plus de 30 jours
    c: { x: 1, at: maintenant - 7 * 3600000 }, // une page illisible, il y a 7 h : on réessaiera
    d: { x: 1, at: maintenant - 3600000 },
    e: { t: 'E', a: '', i: null, at: maintenant - 5000 },
  }
  assert.deepEqual(Object.keys(elaguer(g, maintenant)), ['a', 'e', 'd'])
  assert.deepEqual(Object.keys(elaguer(g, maintenant, 2)), ['a', 'e'])
})
