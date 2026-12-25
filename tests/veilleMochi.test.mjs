// Mochi attend devant la porte (src/lib/veilleMochi.ts) : ses scènes au hasard, mais toutes vues avant d'en revoir une, et
// rien qui promette une réponse pour tout de suite (Elisa, 25 déc.).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadTs } from './loadTs.mjs'

const { SCENES, REACTIONS, sceneSuivante, reactionSuivante } = await loadTs('src/lib/veilleMochi.ts')
// un hasard qu'on peut rejouer
const de = (graine) => () => ((graine = (graine * 16807) % 2147483647) - 1) / 2147483646

test('les dix scènes passent toutes, sans répétition, et le sommeil se suit', () => {
  for (let g = 1; g < 60; g++) {
    const alea = de(g * 7919), vues = []
    for (let i = 0; i < 40; i++) vues.push(sceneSuivante(vues, alea))
    assert.equal(vues[0], 'cle')
    assert.ok(vues.indexOf('baille') >= 4, 'il ne bâille pas en arrivant')
    vues.forEach((s, i) => {
      if (i) assert.notEqual(s, vues[i - 1])
      if (s === 'dort') assert.equal(vues[i - 1], 'baille')
      if (s === 'sursaute') assert.equal(vues[i - 1], 'dort')
      if (s === 'baille' && i + 2 < vues.length) assert.deepEqual(vues.slice(i + 1, i + 3), ['dort', 'sursaute'])
    })
    assert.equal(new Set(vues.slice(0, 11)).size, 10, `graine ${g} : ${vues.slice(0, 11)}`)
  }
})
test('on le touche : jamais une des deux dernières réactions', () => {
  const alea = de(42), dites = []
  for (let i = 0; i < 60; i++) dites.push(reactionSuivante(dites, alea))
  dites.forEach((r, i) => i > 1 && assert.ok(r !== dites[i - 1] && r !== dites[i - 2]))
  assert.equal(new Set(dites).size, REACTIONS.length)
})
test('ses mots ne promettent rien, et le jour il ne parle pas d’étoiles', () => {
  const mots = Object.values(SCENES).flatMap((s) => [s.mot, s.motJour, s.touche?.mot, s.touche?.motJour]).concat(REACTIONS.map((r) => r.mot)).filter(Boolean)
  for (const m of mots) assert.doesNotMatch(m, /bientôt|minute|tout de suite|plus longtemps|ils arrivent/i)
  assert.ok(SCENES.etoile.motJour && SCENES.etoile.touche.motJour)
})
