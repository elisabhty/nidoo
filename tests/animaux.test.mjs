import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { existsSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'
const { ANIMAUX } = await loadTs('src/lib/animaux.ts')
const { boiteHabit, boiteImage, depasse, menton, contourTete, OBJET, HABITS, dessinDe } = await loadTs('src/lib/habitsAnimaux.ts')

const ESPECES = ['chat', 'chien', 'lapin', 'renard', 'panda', 'koala', 'pingouin', 'hibou']

test('chaque compagnon a ses repères, et ils tiennent debout', () => {
  for (const e of ESPECES) {
    const a = ANIMAUX[e]
    assert.ok(a, `pas de repères pour ${e}`)
    assert.ok(a.crane < a.ey && a.ey < menton(a) && menton(a) < a.pieds && a.pieds < 0.95, `${e} : crâne, yeux, menton et pattes dans le désordre`)
    assert.ok(a.d > 0.15 && a.d < 0.32 && a.tw > a.d && a.cw > 0.3 && a.cw < 0.85, `${e} : mesures hors du raisonnable`)
  }
})

test('le nœud et le bandana se portent au cou : sous la bouche, jamais sur le visage', () => {
  for (const e of ESPECES)
    for (const h of ['habit:noeud', 'habit:bandana']) {
      const a = ANIMAUX[e], b = boiteHabit(h, e)
      // il remonte à peine au-dessus du menton, et ce bout-là est caché par la tête, redessinée devant
      assert.ok(b.t > a.ey + a.d * 0.25, `${h} monte sur le visage de ${e}`)
      assert.ok(b.t + b.h * 0.5 > menton(a), `${h} est plus sur le visage de ${e} que sous son menton`)
      assert.ok(b.t + b.h < a.pieds && b.l > 0 && b.l + b.w < 1, `${h} sort du corps de ${e}`)
      assert.ok(Math.abs(b.l + b.w / 2 - a.ex) < 0.01, `${h} n'est pas centré sous le menton de ${e}`)
    }
})

test('le bonnet est posé sur le crâne, au-dessus des yeux, et ne sort jamais du cadre', () => {
  for (const e of ESPECES) {
    const a = ANIMAUX[e], b = boiteHabit('habit:bonnet', e)
    // ses bords descendent de chaque côté du visage, mais son milieu est au-dessus des yeux : le dessin du bonnet est
    // creux entre les deux (vérifié à l'œil) ; ici, qu'il soit bien à sa taille et sur sa tête
    assert.ok(b.t < a.crane, `le bonnet de ${e} ne couvre pas son crâne`)
    assert.ok(b.t + b.h > a.crane + 0.1 && b.t + b.h < menton(a), `le bonnet de ${e} flotte, ou lui couvre le visage`)
    assert.ok(b.w > a.d * 2 && b.w < a.tw * 1.4, `le bonnet de ${e} n'est pas à sa taille`)
    assert.ok(Math.abs(b.l + b.w / 2 - a.ex) < 0.03, `le bonnet de ${e} n'est pas centré sur sa tête`)
    // ce qui dépasse en haut est rattrapé : tout rapetisse d'autant, posé en bas
    const trop = depasse('habit:bonnet', e)
    assert.ok(trop <= 0.1501, `${e} rapetisse trop sous son bonnet (${trop.toFixed(3)})`)
    assert.ok(1 - (1 - b.t) / (1 + trop) >= -1e-9, `le bonnet de ${e} sort du cadre`)
    assert.ok(b.l >= -0.02 && b.l + b.w <= 1.02, `le bonnet de ${e} est trop large`)
  }
  assert.equal(depasse('habit:pull', 'chien'), 0)
  assert.equal(depasse(null, 'chien'), 0)
})

test('chacun a son bonnet et son dessin en pull', () => {
  for (const e of ESPECES) {
    assert.ok(existsSync(`public/art/habit-bonnet-${e}.webp`), `pas de bonnet pour ${e}`)
    assert.ok(existsSync('public/' + dessinDe(e, 'habit:pull').slice(2)), `pas de pull pour ${e}`)
    assert.ok(existsSync('public/' + dessinDe(e, 'habit:noeud').slice(2)))
  }
  assert.deepEqual(HABITS, ['habit:noeud', 'habit:bandana', 'habit:bonnet', 'habit:pull'])
})

test('l’image d’un habit est placée pour que l’objet tombe exactement dans sa boîte', () => {
  for (const h of Object.keys(OBJET)) {
    const b = boiteHabit(h, 'renard'), im = boiteImage(h, b)
    const [x0, y0, x1, y1] = OBJET[h]
    assert.ok(Math.abs(im.l + (im.w * x0) / 320 - b.l) < 1e-9 && Math.abs(im.t + (im.h * y0) / 320 - b.t) < 1e-9)
    assert.ok(Math.abs((im.w * (x1 - x0)) / 320 - b.w) < 1e-9 && Math.abs((im.h * (y1 - y0)) / 320 - b.h) < 1e-9)
  }
  assert.equal(boiteHabit('habit:inconnu', 'chat'), null)
  // un animal inconnu : les repères du chat, plutôt qu'une erreur
  assert.deepEqual(boiteHabit('habit:noeud', 'dragon'), boiteHabit('habit:noeud', 'chat'))
})

test('la tête redessinée devant s’arrête au menton', () => {
  for (const e of ESPECES) {
    const a = ANIMAUX[e]
    const bas = Math.max(...contourTete(a).map(([, y]) => y))
    assert.ok(Math.abs(bas - menton(a)) < 1e-9, `${e} : la tête redessinée ne s'arrête pas au menton`)
  }
})

test('la mâchoire protège la bouche', () => {
  // Bas de la bouche relevé sur les portraits ramenés à 280 px.
  const bouche = { panda: 154, chat: 150, chien: 151, lapin: 178, renard: 162, koala: 159, hibou: 141, pingouin: 132 }
  for (const e of ESPECES) {
    const a = ANIMAUX[e]
    const contour = contourTete(a)
    for (const [x, y] of contour.filter(([x]) => Math.abs(x - a.ex) < a.d * 0.25)) {
      assert.ok(y * 280 > bouche[e], e + ' à ' + x)
    }
  }
})
