import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const { URGENCES, lienUrgence, libelleUrgence } = await loadTs('src/lib/urgences.ts')
const { numeroValable, afficherNumero } = await loadTs('src/lib/telephone.ts')
const { texteBan, textePhoton, coordonnees, phraseSms } = await loadTs('src/lib/adresseExacte.ts')

test('les numéros d’urgence : 15, 17, 18, 112, 114 et l’antipoison, tous composables', () => {
  assert.deepEqual(URGENCES.map((u) => u.numero), ['15', '17', '18', '112', '114', '0140054848'])
  for (const u of URGENCES) assert.ok(numeroValable(u.numero), u.numero)
})

test('un appel, sauf le 114 qui ouvre Messages, l’adresse déjà écrite', () => {
  assert.equal(lienUrgence(URGENCES[0]), 'tel:15')
  assert.equal(lienUrgence(URGENCES[0], 'Mon adresse : x. '), 'tel:15')
  const sms = URGENCES.find((u) => u.numero === '114')
  assert.equal(lienUrgence(sms), 'sms:114')
  assert.equal(lienUrgence(sms, 'Mon adresse : 3 Rue des Lilas, 74000 Annecy. '), 'sms:114&body=Mon%20adresse%20%3A%203%20Rue%20des%20Lilas%2C%2074000%20Annecy.%20')
  assert.equal(lienUrgence(URGENCES.at(-1)), 'tel:0140054848')
})

test('ce que lit VoiceOver', () => {
  assert.equal(libelleUrgence(URGENCES[0], '15'), 'Appeler le 15, SAMU : un malaise, une urgence médicale')
  assert.match(libelleUrgence(URGENCES[4], '114'), /^Écrire un SMS au 114/)
  const ap = URGENCES.at(-1)
  assert.equal(libelleUrgence(ap, afficherNumero(ap.numero)), 'Appeler le centre antipoison, 01 40 05 48 48 : produit, plante ou médicament avalé')
})

test('l’adresse à dire aux secours : le numéro de la rue et le code postal', () => {
  assert.deepEqual(texteBan({ type: 'housenumber', name: '3 Rue des Lilas', housenumber: '3', street: 'Rue des Lilas', postcode: '74000', city: 'Annecy' }), { rue: '3 Rue des Lilas', ville: '74000 Annecy' })
  assert.deepEqual(texteBan({ type: 'street', name: 'Rue des Lilas', street: 'Rue des Lilas', postcode: '74000', city: 'Annecy' }), { rue: 'Rue des Lilas', ville: '74000 Annecy' })
  assert.deepEqual(texteBan({ type: 'municipality', name: 'Annecy', postcode: '74000', city: 'Annecy' }), { rue: null, ville: '74000 Annecy' })
  assert.equal(texteBan(undefined), null)
  assert.deepEqual(textePhoton({ housenumber: '12', street: 'Via Roma', postcode: '10121', city: 'Torino' }), { rue: '12 Via Roma', ville: '10121 Torino' })
  assert.equal(textePhoton({}), null)
})

test('les coordonnées et le début du SMS', () => {
  assert.equal(coordonnees(45.9029, 6.1269), '45,90290° N · 6,12690° E')
  assert.equal(coordonnees(-21.1, -55.5), '21,10000° S · 55,50000° O')
  assert.equal(phraseSms({ rue: '3 Rue des Lilas', ville: '74000 Annecy' }), 'Mon adresse : 3 Rue des Lilas, 74000 Annecy. ')
  assert.equal(phraseSms({ rue: null, ville: '74000 Annecy' }), 'Mon adresse : 74000 Annecy. ')
  assert.equal(phraseSms(null), null)
})
