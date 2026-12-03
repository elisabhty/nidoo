import test from 'node:test'
import assert from 'node:assert/strict'
import { loadTs } from './loadTs.mjs'

const { clipDe, placement, ombreAu, dureeClip, repitApresClip } = await loadTs('src/lib/clips.ts')

// une vidéo de 4 images à 2 i/s : son dessin fixe occupe la moitié de la largeur, centré, en bas
const clip = {
  src: 'anim/x.mp4', w: 400, h: 400, entre: 4, fps: 2, images: 4,
  fixe: [0.25, 0.45, 0.5, 0.5],
  pattes: [[0.5, 0.95], [0.5, 0.65], [0.3, 0.95], [0.5, 0.95]],
}

test('la vidéo se pose sur son dessin fixe et déborde autour de lui', () => {
  assert.deepEqual(placement(clip), { left: -50, top: -90, width: 200, height: 200 })
})

test('son ombre reste sous ses pattes : elle rapetisse quand il saute, glisse quand il court', () => {
  assert.deepEqual(ombreAu(clip, 0), { dx: 0, echelle: 1, opacite: 1 })
  const saut = ombreAu(clip, 0.5)
  assert.ok(saut.echelle < 1 && saut.echelle >= 0.45 && saut.opacite < 1 && saut.opacite >= 0.35)
  assert.equal(saut.dx, 0)
  assert.deepEqual(ombreAu(clip, 1), { dx: -0.4, echelle: 1, opacite: 1 })
  // au-delà de la fin, la dernière image
  assert.deepEqual(ombreAu(clip, 99), { dx: 0, echelle: 1, opacite: 1 })
})

test('il recommence tout seul entre 7 et 13 s après la fin', () => {
  assert.equal(dureeClip(clip), 2000)
  assert.equal(repitApresClip(0), 7000)
  assert.ok(repitApresClip(0.999) <= 13000)
})

test('sans vidéo pour cet animal, rien', () => {
  assert.equal(clipDe('licorne'), undefined)
})
