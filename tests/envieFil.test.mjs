import test from 'node:test'
import assert from 'node:assert/strict'
import { loadTs } from './loadTs.mjs'

const { texteEnvie, lireEnvieFil } = await loadTs('src/lib/envieFil.ts')
const { lireVerdict, texteVerdict } = await loadTs('src/lib/verdictFil.ts')

test('une sortie partagée : lisible telle quelle, et relue en carte', () => {
  const t = texteEnvie({ genre: 'lieu', titre: 'Gulli Parc Carré Sénart', adresse: "Allée de l'avant scène, 77127 Lieusaint", mot: ' On y va\npendant les vacances ? ', lien: 'https://maps.app.goo.gl/s8ZZuoNsVtP6Ktbm9?g_st=ic' })
  assert.equal(t, "🎟️ Sortie à faire : Gulli Parc Carré Sénart\n📍 Allée de l'avant scène, 77127 Lieusaint\n« On y va pendant les vacances ? »\nhttps://maps.app.goo.gl/s8ZZuoNsVtP6Ktbm9?g_st=ic")
  assert.deepEqual(lireEnvieFil(t), { genre: 'lieu', titre: 'Gulli Parc Carré Sénart', adresse: "Allée de l'avant scène, 77127 Lieusaint", detail: '', mot: 'On y va pendant les vacances ?' })
})
test('un cadeau : pour qui, quelle liste, quel prix ; un resto sans rien d’autre que son nom', () => {
  const t = texteEnvie({ genre: 'cadeau', titre: 'New Balance 530', detail: 'Pour Léa · Noël · 120 €' })
  assert.equal(t, '🎁 Idée cadeau : New Balance 530\nPour Léa · Noël · 120 €')
  assert.deepEqual(lireEnvieFil(t), { genre: 'cadeau', titre: 'New Balance 530', adresse: '', detail: 'Pour Léa · Noël · 120 €', mot: '' })
  assert.deepEqual(lireEnvieFil(texteEnvie({ genre: 'resto', titre: 'Chez Lulu' })), { genre: 'resto', titre: 'Chez Lulu', adresse: '', detail: '', mot: '' })
})
test('les anciennes publications se lisent aussi ; les autres restent du texte', () => {
  assert.deepEqual(lireEnvieFil('🍽️ Un resto à tester : Chez Lulu (Paris) — pour samedi\nhttps://www.tiktok.com/@a/video/1'), { genre: 'resto', titre: 'Chez Lulu', adresse: 'Paris', detail: '', mot: 'pour samedi' })
  for (const b of ['', null, 'On a trouvé un resto à tester : Chez Lulu', 'Sortie à faire : zoo', '🎁 Joyeux Noël !']) assert.equal(lireEnvieFil(b), null)
  // un verdict n'est pas une envie, et l'inverse
  assert.equal(lireEnvieFil(texteVerdict({ verdict: 'pepite', genre: 'resto', titre: 'Chez Lulu' })), null)
  assert.equal(lireVerdict(texteEnvie({ genre: 'resto', titre: 'Chez Lulu' })), null)
})
test('un texte trop long perd son lien, jamais son nom', () => {
  const t = texteEnvie({ genre: 'lieu', titre: 'X'.repeat(200), adresse: 'a'.repeat(300), mot: 'b'.repeat(400), lien: 'https://x.fr/' + 'c'.repeat(700) })
  assert.ok(t.length <= 1000)
  assert.ok(!t.includes('https://'))
})
