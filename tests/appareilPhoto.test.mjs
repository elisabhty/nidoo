import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'

const { prochainRetardateur, secondesRestantes } = await loadTs('src/lib/appareilPhoto.ts')
const { rectangleCadre } = await loadTs('src/lib/cadre.ts')

test('le retardateur parcourt coupé, 3 s, 10 s, puis coupé', () => {
  assert.equal(prochainRetardateur(0), 3)
  assert.equal(prochainRetardateur(3), 10)
  assert.equal(prochainRetardateur(10), 0)
})

test('le compte à rebours garde son échéance, même si le navigateur retarde un tick', () => {
  assert.equal(secondesRestantes(3000, 0), 3)
  assert.equal(secondesRestantes(3000, 1450), 2)
  assert.equal(secondesRestantes(3000, 2500), 1)
  assert.equal(secondesRestantes(3000, 3000), 0)
  assert.equal(secondesRestantes(3000, 4700), 0)
})

test('le zoom numérique 2× enregistre la moitié centrée de chaque dimension du viseur', () => {
  for (const [w, h] of [[1920, 1440], [1440, 1920]]) {
    const base = rectangleCadre(w, h, 3 / 4, { z: 1, x: 0, y: 0 })
    const zoom = rectangleCadre(w, h, 3 / 4, { z: 2, x: 0, y: 0 })
    assert.ok(Math.abs(zoom.sw * 2 - base.sw) < 1e-6)
    assert.ok(Math.abs(zoom.sh * 2 - base.sh) < 1e-6)
    assert.ok(Math.abs(zoom.sx + zoom.sw / 2 - w / 2) < 1e-6)
    assert.ok(Math.abs(zoom.sy + zoom.sh / 2 - h / 2) < 1e-6)
  }
})

const { attendrePhoto } = await loadTs('src/lib/appareilPhoto.ts')
test('la photo déjà chargée reste utilisable même sans decode()', async () => {
  const image = Object.assign(new EventTarget(), { complete: true, naturalWidth: 960, naturalHeight: 1280 })
  await attendrePhoto(image)
})

test('attendre le chargement du tirage avant de retirer le viseur', async () => {
  const image = new EventTarget()
  const attente = attendrePhoto(image)
  Object.assign(image, { complete: true, naturalWidth: 960, naturalHeight: 1280 })
  image.dispatchEvent(new Event('load'))
  await attente
})

test('une image cassée ne valide pas la prise', async () => {
  const image = new EventTarget()
  const attente = attendrePhoto(image)
  image.dispatchEvent(new Event('error'))
  await assert.rejects(attente, /IMAGE_ILLISIBLE/)
  await assert.rejects(attendrePhoto(Object.assign(image, { complete: true, naturalWidth: 0 })), /IMAGE_ILLISIBLE/)
})
