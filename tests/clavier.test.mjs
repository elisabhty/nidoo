import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { loadTs } from './loadTs.mjs'
const { remontee } = await loadTs('src/lib/clavier.ts', { sansReact: true })

test('le bloc où l’on écrit monte juste au-dessus du clavier', () => {
  const vu = { haut: 0, hauteur: 440 }
  assert.equal(remontee({ top: 560, bottom: 780 }, vu), 400) // le bas du bloc, plus la barre du clavier, arrive à 440
  assert.equal(remontee({ top: 100, bottom: 300 }, vu), 0) // déjà visible : rien ne bouge
  assert.equal(remontee({ top: 560, bottom: 1100 }, vu), 548) // trop grand : on garde son haut à l'écran
  assert.equal(remontee({ top: 560, bottom: 780 }, { haut: 120, hauteur: 440 }), 280) // l'iPhone avait déjà poussé la vue
})
test('le bandeau d’Apple attend le numéro de l’appli : des chiffres, ou rien', () => {
  const { id } = JSON.parse(readFileSync(new URL('../src/lib/appStore.json', import.meta.url), 'utf8'))
  assert.match(id, /^(\d{9,11})?$/)
})
