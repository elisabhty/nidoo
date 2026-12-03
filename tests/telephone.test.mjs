import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const { numeroPropre, numeroValable, afficherNumero, afficherNational, numeroAvecDrapeau, lienAppel, lienMessage, numeroCanonique, memeNumero, composerNumero, partieNationale, paysDe, PAYS, FRANCE } = await loadTs('src/lib/telephone.ts')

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

test('on le lit en +, avec son drapeau (Elisa, 3 déc.)', () => {
  // les numéros gardés à la française (d'avant) sont français : ils se lisent pareil
  assert.equal(afficherNumero('0612345678'), '+33 6 12 34 56 78')
  assert.equal(afficherNumero('+33612345678'), '+33 6 12 34 56 78')
  assert.equal(afficherNumero('+447911123456'), '+44 7911123456')
  assert.equal(afficherNumero('15'), '15')
  assert.equal(afficherNumero(null), '')
  assert.equal(numeroAvecDrapeau('06 12 34 56 78'), '🇫🇷 +33 6 12 34 56 78')
  assert.equal(numeroAvecDrapeau('+32470123456'), '🇧🇪 +32 470123456')
  assert.equal(numeroAvecDrapeau('112'), '112')
  // les numéros des services : à la française, comme on les compose
  assert.equal(afficherNational('0140054848'), '01 40 05 48 48')
  assert.equal(afficherNational('3237'), '3237')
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

test('le champ : le drapeau et l’indicatif devant, le pays reconnu tout seul', () => {
  assert.equal(PAYS[0], FRANCE)
  assert.equal(new Set(PAYS.map((p) => p.code)).size, PAYS.length)
  // le pays d'un numéro : le plus long indicatif qui convient
  assert.equal(paysDe('0612345678')?.code, 'FR')
  assert.equal(paysDe('+262692123456')?.code, 'RE')
  assert.equal(paysDe('+352621123456')?.code, 'LU')
  assert.equal(paysDe('+14155550100')?.code, 'US')
  assert.equal(paysDe('15'), null)
  // ce qu'on tape après l'indicatif devient le numéro entier
  const be = PAYS.find((p) => p.code === 'BE')
  const it = PAYS.find((p) => p.code === 'IT')
  assert.equal(composerNumero(FRANCE, '6 12 34 56 78'), '+33612345678')
  assert.equal(composerNumero(FRANCE, '06 12 34 56 78'), '+33612345678')
  assert.equal(composerNumero(FRANCE, '+33 06 12 34 56 78'), '+33612345678')
  assert.equal(composerNumero(FRANCE, '0044 7911 123456'), '+447911123456')
  assert.equal(composerNumero(be, '0470 12 34 56'), '+32470123456')
  assert.equal(composerNumero(it, '06 1234 5678'), '+390612345678')
  assert.equal(composerNumero(FRANCE, '  '), '')
  assert.ok(numeroValable(composerNumero(FRANCE, '6 12 34 56 78')))
  assert.ok(!numeroValable(composerNumero(FRANCE, '6 12 34')))
  // et l'inverse, pour remplir le champ
  assert.equal(partieNationale('0612345678', FRANCE), '6 12 34 56 78')
  assert.equal(partieNationale('+33612345678', FRANCE), '6 12 34 56 78')
  assert.equal(partieNationale('+32470123456', be), '470123456')
  assert.equal(partieNationale(null, FRANCE), '')
  // le même numéro, d'une forme ou de l'autre
  assert.equal(numeroCanonique('+33 06 12 34 56 78'), '+33612345678')
})
