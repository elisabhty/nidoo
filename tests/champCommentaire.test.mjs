import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const { ajusterChampCommentaire } = await loadTs('src/lib/champCommentaire.ts')

function champ(value, scrollHeight, lineHeight = '22px') {
  globalThis.getComputedStyle = () => ({ lineHeight, paddingTop: '9px', paddingBottom: '9px', borderTopWidth: '0px', borderBottomWidth: '0px' })
  return { value, scrollHeight, style: { height: '130px' } }
}

test('un commentaire vide ou court garde exactement la même hauteur, même si le placeholder déborde', () => {
  const vide = champ('', 84)
  ajusterChampCommentaire(vide, 40)
  assert.equal(vide.style.height, '40px')
  const court = champ('Bonjour', 40)
  ajusterChampCommentaire(court, 40)
  assert.equal(court.style.height, '40px')
})

test('le champ grandit seulement pour le texte multiligne, au plus cinq lignes, et se replie dès l’envoi', () => {
  const z = champ('Coucou\nTout le monde', 62)
  ajusterChampCommentaire(z, 40)
  assert.equal(z.style.height, '62px')
  z.scrollHeight = 250
  ajusterChampCommentaire(z, 40)
  assert.equal(z.style.height, '128px')
  z.value = ''
  ajusterChampCommentaire(z, 40)
  assert.equal(z.style.height, '40px')
})

test('le champ respecte la taille de texte et le minimum de la feuille Commentaires', () => {
  const z = champ('', 100, '25px')
  ajusterChampCommentaire(z, 44)
  assert.equal(z.style.height, '44px')
  z.value = 'Plusieurs lignes'
  z.scrollHeight = 200
  ajusterChampCommentaire(z, 44)
  assert.equal(z.style.height, '143px')
})
