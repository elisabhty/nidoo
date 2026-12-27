import assert from 'node:assert/strict'
import test from 'node:test'
import { loadTs } from './loadTs.mjs'

const { humeurDite } = await loadTs('src/lib/humeurDite.ts'), { MOODS } = await loadTs('src/lib/data.ts')

test('chaque humeur a sa phrase et son idée, sans supposer un homme ou une femme', () => {
  for (const m of MOODS) {
    const h = humeurDite(m.key)
    assert.ok(h, m.key)
    assert.match(h.idee, /[.!?]$/, m.key)
    assert.doesNotMatch(`${h.debut} ${h.mot} ${h.idee}`, /fatigué|stressé|agacé|heureux|heureuse|enthousiaste\b/, m.key)
  }
  assert.equal(humeurDite('inconnue'), null)
  assert.equal(humeurDite(null), null)
})
