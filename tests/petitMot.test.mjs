import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'

const { MOT_MAX, MOTS_PRETS, ecritureDuMot, longueurDuMot, motPropre } = await loadTs('src/lib/petitMot.ts')

test('un petit mot tient sur une ligne de texte, et jamais au-delà de ce que la lettre contient', () => {
  assert.equal(motPropre('  Coucou\n\n  toi '), 'Coucou toi ')
  assert.equal(longueurDuMot(motPropre('é'.repeat(200))), MOT_MAX)
  // un émoji n'est jamais coupé en deux
  assert.equal(motPropre('💜'.repeat(80)), '💜'.repeat(MOT_MAX))
})

test('plus il est long, plus il s’écrit petit, et il a toujours assez de lignes', () => {
  const tailles = [5, 18, 19, 28, 29, 44, 45, MOT_MAX].map((n) => ecritureDuMot('a'.repeat(n)))
  for (let i = 1; i < tailles.length; i++) assert.ok(tailles[i].taille <= tailles[i - 1].taille)
  // en moyenne, une lettre fait 0,54 fois la taille de l'écriture ; 24 points de marges
  for (const n of [18, 28, 44, MOT_MAX]) {
    const e = ecritureDuMot('a'.repeat(n))
    assert.ok((e.lignes * (e.large - 24)) / (e.taille * 0.54) >= n, `${n} caractères`)
    assert.ok(e.lignes * e.taille * 1.3 <= 63, `${n} caractères : trop haut`)
  }
  for (const m of MOTS_PRETS) assert.ok(ecritureDuMot(m).court)
})

test('le widget de l’iPhone a les mêmes mesures que l’appli', () => {
  const swift = readFileSync('ios/App/NidooWidgets/VuesGestes.swift', 'utf8')
  assert.match(swift, /if n > 44 \{ taille = 10\.8; lignes = 4; large = 150; court = false \} else if n > 28 \{ taille = 13; lignes = 3; large = 150; court = false \} else if n > 18 \{ taille = 15; lignes = 3 \}/)
})
