import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'
const { GAINS, dejaRecu, gainPrevu } = await loadTs('src/lib/etoilesDuJour.ts')

const T = Date.parse('2026-12-23T18:00:00Z')
const l = (member_id, reason, created_at = '2026-12-23T09:00:00Z') => ({ member_id, reason, amount: 1, created_at })
const fois = (n, ...x) => Array.from({ length: n }, () => l(...x))

test('tant que le plafond du jour n’est pas atteint, le geste rapporte', () => {
  assert.equal(gainPrevu([], 'a', 'moment', T), 3)
  assert.equal(gainPrevu(fois(4, 'a', 'moment'), 'a', 'moment', T), 3)
  assert.equal(gainPrevu(fois(5, 'a', 'moment'), 'a', 'moment', T), 0)
  assert.equal(gainPrevu(fois(1, 'a', 'question'), 'a', 'question', T), 0, 'une réponse retirée puis refaite ne rapporte plus')
  assert.equal(gainPrevu(fois(8, 'a', 'mission'), 'a', 'mission', T), 0)
})
test('ni les étoiles des autres, ni celles d’hier, ni celles d’un autre geste ne comptent', () => {
  const journal = [...fois(5, 'b', 'moment'), ...fois(5, 'a', 'moment', '2026-12-22T23:59:59Z'), ...fois(5, 'a', 'attention')]
  assert.equal(dejaRecu(journal, 'a', 'moment', T), 0)
  assert.equal(gainPrevu(journal, 'a', 'moment', T), 3)
})
test('le compte ne dépasse jamais le plafond affiché', () => assert.equal(dejaRecu(fois(9, 'a', 'attention'), 'a', 'attention', T), GAINS.attention.max))
test('aucun écran n’annonce en dur les étoiles d’un geste plafonné', () => {
  const lire = (f) => readFileSync(new URL(`../src/components/${f}`, import.meta.url), 'utf8')
  assert.doesNotMatch(lire('defis.tsx'), /ma réponse · \+2/)
  assert.doesNotMatch(lire('sheets.tsx'), /\+3 <Art name="picto-etoile"/)
  assert.doesNotMatch(lire('parties.tsx'), /'Trouvé !', String\(r\.mot\), true/)
})
