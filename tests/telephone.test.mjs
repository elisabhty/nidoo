import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const { numeroPropre, numeroValable, afficherNumero, lienAppel, lienMessage, numeroCanonique, memeNumero, depuisSaisieFrance, versSaisieFrance, numeroAGarder } = await loadTs('src/lib/telephone.ts')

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

test('le même numéro, à la française ou à l’international', () => {
  assert.equal(numeroCanonique('06 12 34 56 78'), '+33612345678')
  assert.equal(numeroCanonique('+33 6 12 34 56 78'), '+33612345678')
  assert.equal(numeroCanonique('+44 7911 123456'), '+447911123456')
  assert.equal(numeroCanonique(''), null)
  assert.ok(memeNumero('06 12 34 56 78', '0033612345678'))
  assert.ok(!memeNumero('06 12 34 56 78', '06 12 34 56 79'))
  assert.ok(!memeNumero('', ''))
})

test('le champ « Téléphone » avec +33 devant (Elisa, 3 déc.)', () => {
  // ce qu'on tape après l'indicatif
  assert.equal(depuisSaisieFrance('6 12 34 56 78'), '+33612345678')
  assert.equal(depuisSaisieFrance('06 12 34 56 78'), '+33612345678')
  assert.equal(depuisSaisieFrance('+33 06 12 34 56 78'), '+33612345678')
  assert.equal(depuisSaisieFrance('+44 7911 123456'), '+447911123456')
  assert.equal(depuisSaisieFrance('0044 7911 123456'), '+447911123456')
  assert.equal(depuisSaisieFrance('  '), null)
  assert.ok(numeroValable(depuisSaisieFrance('6 12 34 56 78')))
  assert.ok(!numeroValable(depuisSaisieFrance('6 12 34')))
  // et pour le remplir
  assert.equal(versSaisieFrance('0612345678'), '6 12 34 56 78')
  assert.equal(versSaisieFrance('+33612345678'), '6 12 34 56 78')
  assert.equal(versSaisieFrance('+447911123456'), '+447911123456')
  assert.equal(versSaisieFrance(null), '')
  // ce qu'on garde : à la française, comme les numéros de la famille
  assert.equal(numeroAGarder('+33612345678'), '0612345678')
  assert.equal(numeroAGarder('+447911123456'), '+447911123456')
})
