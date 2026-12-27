import { readFileSync } from 'node:fs'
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

// Elisa, 28 déc. : « 1 janvier, 6 janvier, c'est collé, non ? ». Un bouton ne reprend pas l'espace entre les mots de la page : il faut le dire.
test('dans un bouton aussi, les mots gardent leur espace', () => {
  const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8')
  const bouton = /\n  button \{\n([\s\S]*?)\n  \}/.exec(css)?.[1] ?? ''
  assert.ok(/word-spacing: inherit;/.test(bouton))
  assert.ok(Number(/\n  body \{\n    word-spacing: ([\d.]+)em;/.exec(css)?.[1]) >= 0.05)
  assert.ok(/\.pe button \{ word-spacing:inherit \}/.test(readFileSync(new URL('../src/enfant/enfant.css', import.meta.url), 'utf8')))
})
