// L'appli rouverte dans une autre langue comprend tout de suite ce qu'on y tape (27 déc. : au redémarrage, « milk » restait
// « milk », rangé dans « Autres », tant qu'on ne rechoisissait pas la langue dans les réglages).
import assert from 'node:assert/strict'
import test from 'node:test'

globalThis.location = { search: '' }
globalThis.localStorage = { getItem: (k) => (k === 'nidoo.langue' ? 'en' : null), setItem() {}, removeItem() {} }
const { parole } = await import('./langueNode.mjs')
await import('../src/langues/comprendre.ts')
const C = await import('../src/lib/courses.ts')

test('dès l’ouverture, les courses se comprennent dans la langue gardée', async () => {
  await parole.preparerLangue()
  assert.equal(parole.langue(), 'en')
  assert.equal(C.fiche('milk')?.rayon, 'cremerie')
  assert.equal(C.corrigerArticle('Birthday candles'), 'Bougies d’anniversaire')
})
