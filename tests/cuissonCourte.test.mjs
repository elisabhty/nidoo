import assert from 'node:assert/strict'
import test from 'node:test'
import { loadTs } from './loadTs.mjs'

const { cuissonCourte } = await loadTs('src/lib/etapes/cuissonCourte.ts')
const { inscrirePreparation, preparationDe, attenteDe } = await loadTs('src/lib/etapes/index.ts')

test('Mode cuisine : les cuissons courtes des recettes importées ont un minuteur', () => {
  inscrirePreparation('wrap-test', { minutes: 10, difficulte: 'facile', etapes: [
    'Laisse cuire pendant environ 3 min.',
    'Ajoute le fromage burger.',
    'Laisse cuire 1 min.',
  ] })
  const prep = preparationDe('wrap-test')
  const attentes = prep.attentes.map((a, i) => a ?? cuissonCourte(prep.etapes[i]))
  assert.equal(cuissonCourte('Fais cuire les pâtes 2 min de moins qu’indiqué.'), null)
  assert.equal(cuissonCourte('Laisse cuire 0 min.'), null)
  assert.deepEqual(attentes.map(a => a?.minutes ?? null), [3, null, 1])
  assert.equal(attentes[0].sans, 'Laisse cuire.')
  assert.equal(attenteDe('Laisse cuire 0 min.'), null)
  assert.equal(attenteDe('Fais cuire 10 min.').minutes, 10)
})
