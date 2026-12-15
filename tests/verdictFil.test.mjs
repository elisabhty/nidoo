import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const { texteVerdict, lireVerdict, blobDeDataUrl } = await loadTs('src/lib/verdictFil.ts')

test('écrit un verdict ligne par ligne, et le relit', () => {
  const t = texteVerdict({ verdict: 'pepite', genre: 'resto', titre: 'Mamazini Restaurant', adresse: '8 Allée Rose Dieng-Kuntz, 75019 Paris', avis: 'Le tiramisu !', lien: 'https://www.tiktok.com/@x/video/1' })
  assert.equal(t, '😍 Pépite : Mamazini Restaurant\n🍽️ Resto testé · 8 Allée Rose Dieng-Kuntz, 75019 Paris\n« Le tiramisu ! »\nhttps://www.tiktok.com/@x/video/1')
  assert.deepEqual(lireVerdict(t), { verdict: 'pepite', genre: 'resto', titre: 'Mamazini Restaurant', adresse: '8 Allée Rose Dieng-Kuntz, 75019 Paris', avis: 'Le tiramisu !' })
})

test('une sortie sans adresse ni avis', () => {
  const t = texteVerdict({ verdict: 'bof', genre: 'lieu', titre: 'Musée du parfum' })
  assert.equal(t, '😐 Bof : Musée du parfum\n🎟️ Sortie faite')
  assert.deepEqual(lireVerdict(t), { verdict: 'bof', genre: 'lieu', titre: 'Musée du parfum', adresse: '', avis: '' })
})

test('reconnaît les anciennes publications sur une ligne', () => {
  assert.deepEqual(lireVerdict('👍 Sympa : Chez Lulu (Paris) — Bonne pizza\nhttps://maps.app.goo.gl/abc'), { verdict: 'sympa', genre: null, titre: 'Chez Lulu', adresse: 'Paris', avis: 'Bonne pizza' })
  assert.deepEqual(lireVerdict('😍 Pépite : Le Square'), { verdict: 'pepite', genre: null, titre: 'Le Square', adresse: '', avis: '' })
})

test('laisse les autres publications', () => {
  assert.equal(lireVerdict('Super soirée 😍'), null)
  assert.equal(lireVerdict('🍽️ Un resto à tester : Chez Lulu'), null)
  assert.equal(lireVerdict(null), null)
})

test('reste dans la limite du Fil : un lien trop long est laissé', () => {
  const lien = 'https://exemple.fr/' + 'a'.repeat(990)
  const t = texteVerdict({ verdict: 'sympa', genre: 'resto', titre: 'X', lien })
  assert.ok(t.length <= 1000)
  assert.ok(!t.includes('exemple.fr'))
})

test('une photo « data: » devient un fichier', () => {
  const b = blobDeDataUrl('data:image/jpeg;base64,/9j/AA==')
  assert.equal(b.type, 'image/jpeg')
  assert.equal(b.size, 4)
  assert.equal(blobDeDataUrl('https://x.fr/a.jpg'), null)
})
