import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const { URGENCES, lienUrgence, libelleUrgence } = await loadTs('src/lib/urgences.ts')
const { numeroValable, afficherNumero } = await loadTs('src/lib/telephone.ts')

test('les numéros d’urgence : 15, 17, 18, 112, 114 et l’antipoison, tous composables', () => {
  assert.deepEqual(URGENCES.map((u) => u.numero), ['15', '17', '18', '112', '114', '0140054848'])
  for (const u of URGENCES) assert.ok(numeroValable(u.numero), u.numero)
})

test('un appel, sauf le 114 qui ouvre Messages', () => {
  assert.equal(lienUrgence(URGENCES[0]), 'tel:15')
  assert.equal(lienUrgence(URGENCES.find((u) => u.numero === '114')), 'sms:114')
  assert.equal(lienUrgence(URGENCES.at(-1)), 'tel:0140054848')
})

test('ce que lit VoiceOver', () => {
  assert.equal(libelleUrgence(URGENCES[0], '15'), 'Appeler le 15, SAMU : un malaise, une urgence médicale')
  assert.match(libelleUrgence(URGENCES[4], '114'), /^Écrire un SMS au 114/)
  const ap = URGENCES.at(-1)
  assert.equal(libelleUrgence(ap, afficherNumero(ap.numero)), 'Appeler le centre antipoison, 01 40 05 48 48 : produit, plante ou médicament avalé')
})
