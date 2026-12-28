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

// ── l'audit du 28 déc. ──
const { enSuspens, uneSeuleChose, suiteListe, suiteDictee, recollerQuantites } = await loadTs('src/lib/ponctuation.ts')
const { articlesEcrits } = await loadTs('src/lib/courses.ts')
test('« rond point », « deux points de suture », « tissu à virgule » : des mots, pas des signes', () => {
  for (const t of ['rendez-vous au rond point', 'mettre les deux points de suture', 'tissu à virgule', 'colis au point relais', 'retirer deux points de suture', 'cuisson à point', 'marquer deux points', 'acheter un point d’eau', 'regarder le point rouge'])
    assert.equal(ponctuer(t), t)
  // et les signes restent des signes
  assert.equal(ponctuer('il faut deux points de l’eau et du lait'), `il faut${N}: de l’eau et du lait`)
  assert.equal(ponctuer('on se retrouve au rond point point à demain'), 'on se retrouve au rond point. À demain')
  assert.equal(ponctuer('coucou virgule tu viens point d\'interrogation'), `coucou, tu viens${N}?`)
  assert.equal(ponctuer('1 virgule 5 kg de pommes'), '1,5 kg de pommes')
  assert.equal(ponctuer('2 virgule 3'), '2, 3')
})

test('« Quand tu rentres… » n’est pas une question ; « Quand est-ce… » en est une', () => {
  assert.equal(phraseDictee('quand tu rentres prends du pain', true), 'Quand tu rentres prends du pain.')
  assert.equal(phraseDictee('quand est-ce que tu rentres', true), `Quand est-ce que tu rentres${N}?`)
})

test('chaque langue a ses mots de ponctuation', () => {
  const dit = (l, t) => ponctuer(t, l)
  assert.equal(dit('en', 'milk comma eggs comma bread'), 'milk, eggs, bread')
  assert.equal(dit('en', 'are you coming question mark'), 'are you coming?')
  assert.equal(dit('en', 'buy period pads'), 'buy period pads')
  assert.equal(dit('en', 'meet at the meeting point'), 'meet at the meeting point')
  assert.equal(dit('es', 'pan coma leche coma huevos'), 'pan, leche, huevos')
  assert.equal(dit('es', 'a las tres en punto'), 'a las tres en punto')
  assert.equal(dit('es', 'que Léa coma bien'), 'que Léa coma bien')
  assert.equal(phraseDictee('cuándo llegas', true, 'es'), '¿Cuándo llegas?')
  assert.equal(dit('pt', 'comprar mais leite'), 'comprar mais leite')
  assert.equal(dit('pt', 'pão vírgula leite'), 'pão, leite')
  assert.equal(dit('pt', 'às três em ponto'), 'às três em ponto')
  assert.equal(dit('it', 'pane virgola latte'), 'pane, latte')
  assert.equal(dit('it', 'andare al punto vendita'), 'andare al punto vendita')
  assert.equal(dit('de', 'Brot Komma Milch'), 'Brot, Milch')
  assert.equal(dit('de', 'Treffen Punkt acht Uhr'), 'Treffen Punkt acht Uhr')
  assert.equal(dit('de', 'Kommst du Fragezeichen'), 'Kommst du?')
})

test('« Acheter… » attend la suite ; une phrase complète, non', () => {
  for (const t of ['Acheter', 'Acheter du', 'Appeler le', 'Call the', 'Comprar', 'Rendez-vous chez', 'Deux', 'Penser à']) assert.equal(enSuspens(t), true, t)
  for (const t of ['Acheter du pain', 'Sortir le chien à 18', 'Dentiste demain', 'Call mom at 6', 'Tu viens ?', '']) assert.equal(enSuspens(t), false, t)
})

test('une seule chose dite avec des pauses : pas de point au milieu', () => {
  assert.equal(uneSeuleChose([{ texte: 'Acheter' }, { texte: 'du pain demain' }]), 'Acheter du pain demain')
  assert.equal(uneSeuleChose([]), '')
})

test('« Deux kilos », une pause, « de pommes » : un seul article', () => {
  assert.equal(suiteListe('Deux kilos', 'De pommes'), 'Deux kilos de pommes')
  assert.equal(suiteListe('Lait', 'De l’eau'), 'Lait, de l’eau')
  assert.equal(suiteListe('Lait', 'Des œufs'), 'Lait, des œufs')
  assert.equal(recollerQuantites('Deux kilos. De pommes. Du lait.'), 'Deux kilos de pommes. Du lait.')
  assert.deepEqual(articlesEcrits('deux kilos, de pommes, du lait', true), ['deux kilos de pommes', 'du lait'])
  assert.deepEqual(articlesEcrits('du lait, de la farine', true), ['du lait', 'de la farine'])
  assert.equal(suiteDictee('Dentista', 'Mañana a las 3'), 'Dentista mañana a las 3')
})
