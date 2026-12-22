import assert from 'node:assert/strict'
import test from 'node:test'
import { loadTs } from './loadTs.mjs'

const { elideDe, elideQue } = await loadTs('src/lib/elision.ts')

test('« de » et « que » s’élident devant les prénoms des 20 familles', () => {
  for (const [nom, attendu] of [
    ['Olivier', 'd’Olivier'], ['Élise', 'd’Élise'], ['Inès', 'd’Inès'], ['Enzo', 'd’Enzo'], ['Yves', 'd’Yves'], ['Hugo', 'd’Hugo'], ['Éric', 'd’Éric'],
    ['Papa', 'de Papa'], ['Yassine', 'de Yassine'], ['Yuki', 'de Yuki'], ['Marie-Capucine', 'de Marie-Capucine'], ['Hafsa', 'de Hafsa'], ['Moka', 'de Moka'],
    ['toi', 'de toi'], ['un proche', 'd’un proche'], ['la famille', 'de la famille'],
  ]) assert.equal(elideDe(nom), attendu)
  assert.equal(elideQue('Inès'), 'qu’Inès')
  assert.equal(elideQue('Papa'), 'que Papa')
})
