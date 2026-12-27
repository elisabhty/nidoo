// Siri en anglais, espagnol, portugais, italien et allemand (Elisa, 27 déc. : « Et Siri aussi ») : chaque phrase dite range la bonne
// chose au bon endroit, et la réponse n'a pas un mot de français.
import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import { fabriquer, FICHIER } from '../scripts/siri_langues.mjs'
const lu = JSON.parse(readFileSync(FICHIER, 'utf8'))

test('ce que Siri comprend et répond n’a pas changé (sinon : node scripts/siri_langues.mjs, puis relire)', () => assert.equal(fabriquer(), readFileSync(FICHIER, 'utf8')))

test('aucune réponse ne garde un mot de français', () => {
  const FR = /(?:^|[\s«“„(])(?:c’est|c’était|aujourd’hui|demain|ce soir|ce midi|noté|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|décembre|janvier|dans les|pour les|qu’est|je n’ai|rien|lait|œufs|pommes|pain|rendez-vous|agenda de|et)(?=$|[\s,.;:!?»”“])/i
  const rates = lu.phrases.filter((p) => FR.test(p.attendu)).map((p) => `${p.langue} | ${p.texte} → ${p.attendu}`)
  assert.deepEqual(rates, [])
})

test('les courses et les plats gardent leur nom français, le même pour toute la maison', () => {
  for (const [l, t] of [['en', 'milk and eggs'], ['es', 'leche, huevos y dos botellas de agua'], ['de', 'Milch, Eier und zwei Flaschen Wasser']]) {
    const p = lu.phrases.find((x) => x.langue === l && x.texte === t)
    assert.ok(p && p.ecrit.length > 1, `${l} | ${t}`)
    assert.match(p.ecrit[0], /^course \| Lait/)
  }
})

test('une phrase que l’iPhone compose lui-même (« dire »), et le français inchangé', () => {
  const c = vm.createContext({ console })
  vm.runInContext(readFileSync(new URL('../ios/App/Partage/cerveau.js', import.meta.url), 'utf8'), c)
  const dire = (t, langue) => c.dire(t, JSON.stringify({ langue, ecrits: ['Léa'] }))
  assert.equal(dire('C’est noté : mangue et pommes de terre, 2 kg. Et avec ça ?', 'en'), 'Got it: mango and potatoes, 2 kg. Anything else?')
  assert.equal(dire('Câlin envoyé à Léa.', 'de'), 'Umarmung an Léa geschickt.')
  assert.equal(dire('Et avec ça ?', 'fr'), 'Et avec ça ?')
  assert.equal(dire('Et avec ça ?', 'ja'), 'Et avec ça ?')
})
