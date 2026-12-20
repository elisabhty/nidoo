import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const { photoDuJour, legendePhoto } = await loadTs('src/lib/photoWidget.ts')
const photo = (id, created_at, options = {}) => ({ id, created_at, family_id: 'a', widget: true, image_path: 'image', ...options })
const recente = photo('2', '2026-03-28T22:59:00Z')
const ancienne = photo('1', '2025-01-02T18:00:00Z')
const choisir = (photos, date = '2026-03-28T22:59:59Z') => photoDuJour(photos, 'a', new Date(date))

test('seules les photos partagées sur le widget de cette maison peuvent revenir', () => {
  const sans = [{ widget: false }, { widget: null }, { family_id: 'b' }, { deleted_at: 'hier' }, { reply_to: '1' }, { image_path: null }].map(x => ({ ...recente, ...x }))
  assert.equal(choisir(sans), undefined)
  assert.equal(choisir([...sans, ancienne]), ancienne)
})

test('le dernier partage passe devant puis les photos alternent à minuit à Paris, même en heure d’été', () => {
  const photos = [ancienne, recente]
  assert.equal(choisir(photos), recente)
  assert.equal(choisir(photos, '2026-03-28T23:00:00Z'), ancienne)
  assert.equal(choisir(photos, '2026-03-29T21:59:59Z'), ancienne)
  assert.equal(choisir(photos, '2026-03-29T22:00:00Z'), recente)
  const ajout = photo('3', '2026-03-29T11:00:00Z')
  assert.equal(choisir([...photos, ajout], '2026-03-29T11:10:00Z'), ajout)
  assert.equal(choisir([...photos, ajout], '2026-03-29T22:00:00Z'), recente)
  assert.equal(choisir([...photos, ajout], '2026-03-30T22:00:00Z'), ancienne)
  assert.equal(photos[0], ancienne)
})

test('une photo unique reste en place et une légende vide laisse la place au défi', () => {
  assert.equal(choisir([ancienne]), ancienne)
  assert.equal(legendePhoto({ body: '  Souvenir  ', challenge: 'Le défi' }), 'Souvenir')
  assert.equal(legendePhoto({ body: ' ', challenge: 'Le défi' }), 'Le défi')
  assert.equal(legendePhoto({ body: null, challenge: '' }), 'En famille')
})
