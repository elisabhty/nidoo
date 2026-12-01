import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const { numeroPropre, numeroValable, afficherNumero, lienAppel, lienMessage } = await loadTs('src/lib/telephone.ts')

test('on garde des chiffres et le + (00 devient +)', () => {
  assert.equal(numeroPropre(' 06 12.34-56 78 '), '0612345678')
  assert.equal(numeroPropre('0033 6 12 34 56 78'), '+33612345678')
  assert.equal(numeroPropre('(01) 64 97 12 34'), '0164971234')
  assert.equal(numeroPropre('   '), null)
  assert.equal(numeroPropre(null), null)
})

test('un numéro qu’on peut composer', () => {
  for (const ok of ['06 12 34 56 78', '+33 6 12 34 56 78', '01 64 97 12 34', '+44 7911 123456', '15', '3624']) assert.ok(numeroValable(ok), ok)
  for (const non of ['06 12 34', '0612345678 9', '+33 6 12', 'Mamie', '00 12', '1', '']) assert.ok(!numeroValable(non), non)
})

test('on le lit deux par deux, à la française', () => {
  assert.equal(afficherNumero('0612345678'), '06 12 34 56 78')
  assert.equal(afficherNumero('+33612345678'), '+33 6 12 34 56 78')
  assert.equal(afficherNumero('+447911123456'), '+447911123456')
  assert.equal(afficherNumero('15'), '15')
  assert.equal(afficherNumero(null), '')
})

test('les liens pour appeler et écrire', () => {
  assert.equal(lienAppel('06 12 34 56 78'), 'tel:0612345678')
  assert.equal(lienMessage('+33 6 12 34 56 78'), 'sms:+33612345678')
})
