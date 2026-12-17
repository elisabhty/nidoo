import test from 'node:test'
import assert from 'node:assert/strict'
import { loadTs } from './loadTs.mjs'
// « Découvrir mon nid » (Elisa, 17 déc.) : le film de Panda, juste avant la maison, une seule fois
const garde = new Map()
globalThis.localStorage = { getItem: (k) => garde.get(k) ?? null, setItem: (k, v) => void garde.set(k, String(v)), removeItem: (k) => void garde.delete(k) }
const { attendreAuNid, nidADecouvrir, nidDecouvert } = await loadTs('src/lib/nid.ts')

test('déjà dans sa maison : une fois à l’ouverture, plus jamais ensuite, même dans une autre maison', () => {
  garde.clear()
  assert.equal(nidADecouvrir('a'), true)
  nidDecouvert('a')
  assert.equal(nidADecouvrir('a'), false)
  assert.equal(nidADecouvrir('b'), false)
})

test('une maison qu’on vient de créer ou de rejoindre : Panda attend, même si on a déjà vu le film ailleurs', () => {
  garde.clear()
  nidDecouvert('a')
  attendreAuNid('b')
  assert.equal(nidADecouvrir('a'), false)
  assert.equal(nidADecouvrir('b'), true, 'l’appli fermée pendant le film : il revient')
  nidDecouvert('b')
  assert.equal(nidADecouvrir('b'), false)
})
