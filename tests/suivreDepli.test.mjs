import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const { pousseeDepli, placeDuTitre, MONTEE } = await loadTs('src/lib/suivreDepli.ts')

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
test('un guide qu’on ouvre : son titre monte tout en haut, d’un seul trajet, sans dépasser ni revenir (Elisa, 27 déc.)', () => {
  for (const [depart, haut] of [[930, 118], [-134, 118], [118, 118]]) {
    const l = Array.from({ length: 40 }, (_, i) => placeDuTitre(depart, haut, (i / 30) * MONTEE))
    assert.equal(l[0], depart)
    assert.ok(Math.abs(l.at(-1) - haut) < 0.01)
    l.slice(1).forEach((y, i) => assert.ok(Math.abs(y - haut) <= Math.abs(l[i] - haut) + 0.01))
  }
})
