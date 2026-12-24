import test from 'node:test'
import assert from 'node:assert/strict'
import { insecable, soigner } from '../src/lib/typo/insecable.ts'

const N = '\u00a0'
test('la ponctuation française ne commence jamais une ligne', () => {
  assert.equal(insecable('écrivez sa référence : elle est en bas'), `écrivez sa référence${N}: elle est en bas`)
  assert.equal(insecable('Prêt ? Oui ! « Bravo » ; fin'), `Prêt${N}? Oui${N}! «${N}Bravo${N}»${N}; fin`)
  assert.equal(insecable('16:30, https://nidoo.fr/a?b=1'), '16:30, https://nidoo.fr/a?b=1')
})
test('un texte coupé par une valeur est soigné aussi, le reste ne bouge pas', () => {
  const p = { children: ['Relais', ' : ', { x: 1 }, 3] }
  assert.deepEqual(soigner('p', p).children, ['Relais', `${N}: `, { x: 1 }, 3])
  assert.deepEqual(p.children[1], ' : ')
  const sans = { children: ['Bonjour', { x: 1 }] }, css = { children: 'a :hover { }' }, ecrit = { children: 'Quoi ?' }
  assert.equal(soigner('p', sans), sans); assert.equal(soigner('style', css), css); assert.equal(soigner('textarea', ecrit), ecrit)
  assert.equal(soigner('img', null), null)
})
