import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'
const { changerDeForme, DRAW_H, DRAW_W, forme, hauteur, photoBox, PHOTO_H } = await loadTs('src/lib/drawing.ts', { sansReact: true })
const { estNue } = await loadTs('src/lib/vignette.ts', { sansReact: true })

// Elisa, 25 déc. : « pourquoi c'est flou autour de papa »
const nue = { v: 1, bg: '#FFFFFF', s: [], py: 0.5, h: PHOTO_H }

test('la feuille d’une photo a la forme d’un tirage du widget : rien à couper, rien à combler', () => {
  const swift = readFileSync('ios/App/NidooWidgets/VuesPhotos.swift', 'utf8')
  assert.ok(Math.abs(DRAW_W / PHOTO_H - 234 / 184) < 0.002)
  assert.match(swift, /184(\.0)?\s*\/\s*234|234(\.0)?\s*\/\s*184/)
  assert.doesNotMatch(swift, /\.blur\(/)
})

test('un dessin d’avant, sans hauteur, reste une bande ; une hauteur impossible aussi', () => {
  assert.equal(hauteur({}), DRAW_H)
  assert.equal(hauteur({ h: PHOTO_H }), PHOTO_H)
  for (const h of [0, -5, 100, 90000, NaN]) assert.equal(hauteur({ h }), DRAW_H)
  assert.equal(forme({}), '1000 / 467')
  assert.equal(forme({ h: PHOTO_H }), '1000 / 786')
})

test('la photo remplit toute la feuille, quelle que soit sa forme', () => {
  for (const [width, height] of [[1100, 1100], [768, 1024], [4032, 3024], [2000, 800], [600, 1300]])
    for (const H of [DRAW_H, PHOTO_H])
      for (const py of [0, 0.5, 1]) {
        const b = photoBox({ width, height }, py, H)
        assert.ok(b.x <= 0.01 && b.y <= 0.01 && b.x + b.w >= DRAW_W - 0.01 && b.y + b.h >= H - 0.01, `${width}×${height} sur ${H}, cadrage ${py}`)
        assert.ok(Math.abs(b.w / b.h - width / height) < 1e-6, 'jamais étirée')
      }
})

test('une photo ajoutée à un dessin commencé : les traits restent d’un bloc, les stickers gardent leur place', () => {
  const s = [{ t: 'feutre', c: '#E5484D', w: 11, p: [100, 0, 200, 467] }]
  const k = [{ i: 'coeurs', x: 100, y: 467, s: 200, r: 0 }, { i: 'sapin', x: 500, y: 0, s: 200, r: 0 }]
  const grand = changerDeForme(s, k, DRAW_H, PHOTO_H)
  assert.deepEqual(grand.s[0].p, [100, 160, 200, 627])
  assert.deepEqual(grand.k.map((x) => x.y), [786, 0])
  assert.deepEqual(changerDeForme(grand.s, grand.k, PHOTO_H, DRAW_H), { s, k }) // et retour
  assert.deepEqual(s[0].p, [100, 0, 200, 467]) // l'original n'a pas bougé
  assert.equal(changerDeForme(s, k, DRAW_H, DRAW_H).s, s)
})

test('le widget montre la photo elle-même seulement si rien n’est posé dessus et qu’on n’a pas touché au cadrage', () => {
  assert.equal(estNue(nue), true)
  assert.equal(estNue({ ...nue, py: undefined }), true)
  assert.equal(estNue({ ...nue, py: 0.2 }), false)
  assert.equal(estNue({ ...nue, fr: 'polaroid' }), false)
  assert.equal(estNue({ ...nue, k: [{ i: 'coeurs', x: 1, y: 1, s: 1, r: 0 }] }), false)
  assert.equal(estNue({ ...nue, s: [{ t: 'feutre', c: '#000000', w: 1, p: [0, 0] }] }), false)
})
