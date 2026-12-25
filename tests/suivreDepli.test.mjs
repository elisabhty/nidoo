import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const { pousseeDepli } = await loadTs('src/lib/suivreDepli.ts')

// (titre, fin de ce qui s'ouvre, haut et bas de ce qu'on voit)
test('ce qui s’ouvre se voit déjà : la page ne bouge pas', () => {
  assert.equal(pousseeDepli(200, 500, 60, 700), 0)
})
test('il s’ouvre sous les onglets : la page descend juste assez pour en voir la fin', () => {
  assert.equal(pousseeDepli(640, 900, 60, 700), 200)
})
test('plus haut que l’écran : le titre monte en haut, il ne disparaît pas', () => {
  assert.equal(pousseeDepli(640, 1800, 60, 700), 580)
})
test('le titre est déjà en haut : on n’y touche plus', () => {
  assert.equal(pousseeDepli(60, 1800, 60, 700), 0)
  assert.equal(pousseeDepli(20, 1800, 60, 700), 0)
})
