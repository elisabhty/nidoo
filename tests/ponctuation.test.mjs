import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const { ponctuer, phraseDictee, texteDicte } = await loadTs('src/lib/ponctuation.ts')
const N = ' '

test('la ponctuation dite devient la ponctuation', () => {
  assert.equal(ponctuer('je vois que tu es fatigué virgule tu veux qu’on en parle point d’interrogation'), `je vois que tu es fatigué, tu veux qu’on en parle${N}?`)
  assert.equal(ponctuer('on arrive à midi point à ce soir point d’exclamation'), `on arrive à midi. À ce soir${N}!`)
  assert.equal(ponctuer('il faut deux points du pain et du lait'), `il faut${N}: du pain et du lait`)
  assert.equal(ponctuer('bonjour à la ligne bisous'), 'bonjour\nBisous')
})

test('« point » reste un mot quand c’en est un', () => {
  assert.equal(ponctuer('c’est un bon point pour toi'), 'c’est un bon point pour toi')
  assert.equal(ponctuer('mon point de vue est simple'), 'mon point de vue est simple')
})

test('une phrase dite jusqu’à la pause : majuscule et point, « ? » pour une question', () => {
  assert.equal(phraseDictee('je vois que depuis quelques semaines tu n’es pas normal', true), 'Je vois que depuis quelques semaines tu n’es pas normal.')
  assert.equal(phraseDictee('est-ce que tu viens dimanche', true), `Est-ce que tu viens dimanche${N}?`)
  assert.equal(phraseDictee('je viens', false), 'Je viens')
  assert.equal(phraseDictee('je viens mais tard', true), 'Je viens, mais tard.')
})

test('plusieurs phrases, une par pause', () => {
  assert.equal(texteDicte([{ texte: 'coucou la famille', fini: true }, { texte: 'on mange à quelle heure', fini: false }]), 'Coucou la famille. On mange à quelle heure')
})

const { decouperListe } = await loadTs('src/lib/courses.ts')
test('une liste dictée et ponctuée : un article par morceau, « 1,5 kg » reste entier', () => {
  assert.deepEqual(decouperListe('Du lait, six œufs et des pommes.'), ['Du lait', 'six œufs', 'des pommes'])
  assert.deepEqual(decouperListe('1,5 kg de pommes, du pain'), ['1,5 kg de pommes', 'du pain'])
  assert.deepEqual(decouperListe('Du lait. Des œufs.'), ['Du lait', 'Des œufs'])
  assert.deepEqual(decouperListe('Du lait, six œufs. Et 1 kg de pommes.'), ['Du lait', 'six œufs', '1 kg de pommes'])
})
