import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadTs } from './loadTs.mjs'
const { envoyerChoix, vedetteIndisponible, revelableSeul, choisirVedette } = await loadTs('src/lib/mancheDirect.ts')

const salon = { id: 's', manche: 3, jeu: 'dilemme', joueurs: ['a'], ma_reponse: null, reponses: null, contenu: { total: 10 } }
const connait = { ...salon, jeu: 'connait', joueurs: ['a', 'b', 'c'], contenu: { total: 10, vedette: 'b' } }
async function jouer(depart, avant, apres, ok = true) {
  const actions = []
  let actuel = avant
  await envoyerChoix(depart, () => actuel, 'a', depart.jeu === 'connait',
    async () => { actions.push('répondre'); actuel = apres; return ok },
    async () => { actions.push('révéler'); return true })
  return actions
}

test('la réponse encore animée ne passe jamais à une autre manche, un autre vote ou un autre salon', async () => {
  for (const actuel of [null, { ...salon, id: 'autre' }, { ...salon, manche: 4 }, { ...salon, etape: 2 },
    { ...salon, reponses: {} }, { ...salon, ma_reponse: false }, { ...salon, joueurs: ['b'] }]) {
    assert.deepEqual(await jouer(salon, actuel, salon), [])
  }
})
test('un échec réseau ou une réponse non enregistrée ne déclenche pas de verdict vide', async () => {
  assert.deepEqual(await jouer(salon, salon, { ...salon, ma_reponse: 1 }, false), ['répondre'])
  assert.deepEqual(await jouer(salon, salon, salon), ['répondre'])
})
test('en solo, même zéro ou faux sont des réponses valides et le verdict peut être redemandé', async () => {
  for (const v of [0, false, 1]) {
    const apres = { ...salon, ma_reponse: v }
    assert.deepEqual(await jouer(salon, salon, apres), ['répondre', 'révéler'])
    assert.equal(revelableSeul(apres, 'a', false), true)
    assert.equal(revelableSeul(apres, 'b', false), false)
  }
})
test('le salon a avancé pendant la requête ou un autre joueur est arrivé, pas de révélation forcée', async () => {
  for (const diff of [{ manche: 4 }, { id: 'autre' }, { joueurs: ['a', 'b'] }, { etape: 2 }, { reponses: { a: 1 } }]) {
    assert.deepEqual(await jouer(salon, { ...salon, revision: 5 }, { ...salon, ma_reponse: 1, ...diff }), ['répondre'])
  }
})
test('la vedette quitte pendant la saisie ou la validation, on peut rejouer la manche sans fausser un verdict acquis', async () => {
  const sans = { ...connait, joueurs: ['a', 'c'] }
  assert.equal(vedetteIndisponible(sans), true)
  assert.deepEqual(await jouer(connait, sans, sans), [])
  const vote = { ...connait, etape: 2, vue: { reponses: { a: 'bleu', b: 'vert' } } }
  assert.equal(vedetteIndisponible(vote), false)
  assert.equal(vedetteIndisponible({ ...vote, joueurs: ['a'] }), true)
  assert.equal(vedetteIndisponible({ ...vote, vue: { reponses: { a: 'bleu' } } }), true)
  assert.equal(vedetteIndisponible({ ...sans, reponses: { votes: { b: [] } } }), false)
  assert.equal(vedetteIndisponible({ ...sans, contenu: {} }), false)
  assert.equal(revelableSeul({ ...vote, joueurs: ['a'], ma_reponse: 'bleu' }, 'a', true), false)
})
test('la vedette choisie au départ est respectée puis le tour passe aux joueurs présents', () => {
  const joueurs = ['a', 'b', 'c']
  assert.equal(choisirVedette(joueurs, 'b', false, 'a'), 'b')
  assert.equal(choisirVedette(joueurs, 'b', true, 'a'), 'c')
  assert.equal(choisirVedette(joueurs, 'c', true, 'a'), 'a')
  assert.equal(choisirVedette(['a','c'], 'b', true, 'c'), 'a')
})
