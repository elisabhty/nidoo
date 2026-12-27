import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'
const { gainDeDuel, gainDePartie, victoiresDAffilee, victoiresDuJour } = await loadTs('src/lib/gainDePartie.ts')

const PANDA = '00000000-0000-4000-8000-00000000da7a'
const T = '2026-12-23T10:00:00.123456+00:00'
const a10 = (min) => new Date(Date.parse(T) - min * 60000).toISOString()
const l = (member_id, reason, amount, created_at = T) => ({ member_id, reason, amount, created_at })
const duel = (x = {}) => ({ id: 'g', kind: 'puissance4', p1: 'a', p2: 'b', status: 'fini', winner: 'a', state: { g: [] }, created_at: a10(5), updated_at: T, ...x })
const partie = (kind, state = {}, x = {}) => ({ id: 'p', kind, players: ['a', 'b'], status: 'fini', winner: null, state, created_at: a10(5), updated_at: T, ...x })

test('un duel : les étoiles notées au moment de la victoire, les mêmes pour les deux joueurs', () => {
  assert.equal(gainDeDuel(duel(), [l('a', 'partie', 2)]), 2)
  // la réponse arrive un instant après la fin (l'appli simulée)
  assert.equal(gainDeDuel(duel(), [l('a', 'partie', 2, new Date(Date.parse(T) + 40).toISOString())]), 2)
})
test('la sixième victoire du jour ne rapporte rien, et on le sait', () => {
  const cinq = [1, 2, 3, 4, 5].map((k) => l('a', 'partie', 2, a10(k * 7)))
  assert.equal(gainDeDuel(duel(), cinq), 0)
  assert.equal(gainDeDuel(duel(), cinq.slice(1)), null, 'quatre seulement : le journal n’est pas encore à jour, on n’annonce rien')
  assert.equal(gainDeDuel(duel(), cinq.map((x) => ({ ...x, member_id: 'b' }))), null, 'le plafond de l’autre ne compte pas')
  assert.equal(gainDeDuel(duel(), cinq.map((x) => ({ ...x, created_at: '2026-12-22T10:00:00Z' }))), null, 'ni celui d’hier')
  assert.equal(gainDeDuel(duel(), [l('a', 'partie', 2), ...cinq.slice(1)]), 2, 'la cinquième rapporte encore')
})
test('égalité, abandon, partie en cours ou trop ancienne : rien à annoncer', () => {
  assert.equal(gainDeDuel(duel({ winner: null }), []), null)
  assert.equal(gainDeDuel(duel({ state: { g: [], abandon: true } }), [l('a', 'partie', 2)]), null)
  assert.equal(gainDeDuel(duel({ status: 'en_cours' }), [l('a', 'partie', 2)]), null)
  assert.equal(gainDeDuel(duel(), []), null)
})
test('les autres jeux', () => {
  assert.equal(gainDePartie(partie('bataille', {}, { winner: 'b' }), [l('b', 'partie', 2)]), 2)
  assert.equal(gainDePartie(partie('tour', { perdant: 'a', pieces: [] }), [l('b', 'tour', 1)]), 1)
  // contre le compagnon : une étoile si c'est lui qui la fait tomber, rien sinon
  assert.equal(gainDePartie(partie('tour', { perdant: PANDA, pieces: [] }, { players: ['a', PANDA] }), [l('a', 'tour', 1)]), 1)
  assert.equal(gainDePartie(partie('tour', { perdant: 'a', pieces: [] }, { players: ['a', PANDA] }), []), null)
  // moitié-moitié : une étoile chacun, donc deux pour la maison (la carte disait « +1 »)
  assert.equal(gainDePartie(partie('moitie'), [l('a', 'moitie', 1), l('b', 'moitie', 1)]), 2)
  const plein = [1, 2, 3, 4, 5].map((k) => l('a', 'moitie', 1, a10(k)))
  assert.equal(gainDePartie(partie('moitie'), [l('b', 'moitie', 1), ...plein]), 1, 'l’un des deux au plafond')
  assert.equal(gainDePartie(partie('moitie'), [l('b', 'moitie', 1)]), null)
  // dessine et devine : la somme des mots trouvés, si on les retrouve tous
  const mots = [l('a', 'trouve', 1, a10(3)), l('b', 'trouve', 1, a10(2)), l('a', 'trouve', 1)]
  assert.equal(gainDePartie(partie('dessin', { trouves: 3 }), mots), 3)
  assert.equal(gainDePartie(partie('dessin', { trouves: 4 }), mots), null)
  assert.equal(gainDePartie(partie('dessin', { trouves: 0 }), []), null)
  assert.equal(gainDePartie(partie('moitie', { abandon: true }), [l('a', 'moitie', 1)]), null)
})
test('le score : les victoires du jour, au même jeu et entre les mêmes', () => {
  const f = (winner, min, x = {}) => ({ kind: 'morpion', status: 'fini', winner, updated_at: a10(min), joueurs: ['b', 'a'], ...x })
  const ici = f('a', 0, { joueurs: ['a', 'b'] })
  assert.deepEqual(victoiresDuJour([ici, f('b', 4), f('a', 8), f(null, 9), f('a', 1, { kind: 'puissance4' }), f('a', 2, { joueurs: ['a', 'c'] }), f('a', 60 * 24 * 2), f('a', 3, { status: 'en_cours' })], ici), { a: 2, b: 1 })
  // on rouvre une partie de ce matin : son score du moment, pas celui d'après
  assert.deepEqual(victoiresDuJour([ici, f('b', 4)], f('b', 4)), { a: 0, b: 1 })
})
test('la carte de fin ne promet plus un nombre écrit d’avance, et ne se répète plus', () => {
  const lire = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8')
  for (const f of ['components/jeux.tsx', 'components/parties.tsx']) {
    assert.doesNotMatch(lire(f), /etoiles: [^\n]*frais/, f)
    assert.doesNotMatch(lire(f), /juste avant toi|'Victoire'/, f)
    assert.match(lire(f), /state\.starLog\)/, f)
  }
  assert.doesNotMatch(lire('components/jeuxCompagnon.tsx'), /juste avant toi|'Victoire'/)
  assert.match(lire('index.css'), /\n\.game-room:has\(\.fin-place\) > \.game-status \{ max-height: 0/)
})

test('les victoires d’affilée : la flamme compte jusqu’à la partie qui finit, et s’éteint à la première défaite', () => {
  const f = (winner, min, x = {}) => ({ kind: 'tour', status: 'fini', winner, updated_at: a10(min), joueurs: ['a', PANDA], ...x })
  const ici = { kind: 'tour', status: 'fini', updated_at: a10(0), joueurs: [PANDA, 'a'] }
  assert.equal(victoiresDAffilee([f('a', 0), f('a', 5), f('a', 9)], 'a', ici), 3)
  assert.equal(victoiresDAffilee([f('a', 0), f('a', 5), f(PANDA, 9), f('a', 12)], 'a', ici), 2, 'une défaite avant : on ne compte que depuis')
  assert.equal(victoiresDAffilee([f(PANDA, 0), f('a', 5), f('a', 9)], 'a', ici), 0, 'celle-ci est perdue')
  assert.equal(victoiresDAffilee([f('a', 0), f(null, 5), f('a', 9)], 'a', ici), 1, 'une égalité l’arrête')
  assert.equal(victoiresDAffilee([f('a', 0), f('a', 5, { kind: 'bataille' }), f('a', 6, { joueurs: ['a', 'b'] }), f('a', 9)], 'a', ici), 2, 'un autre jeu, un autre adversaire : à part')
  // une ancienne partie rouverte : ce qu'elle valait ce jour-là
  assert.equal(victoiresDAffilee([f('a', 0), f('a', 5), f('a', 9)], 'a', { ...ici, updated_at: a10(5) }), 2)
  // pendant la partie suivante : la série à défendre, des deux côtés
  const encours = { ...ici, status: 'en_cours', updated_at: a10(60) }
  assert.equal(victoiresDAffilee([f('a', 0), f('a', 5), { ...f(null, 0), status: 'en_cours' }], 'a', encours), 2)
  assert.equal(victoiresDAffilee([f(PANDA, 0), f(PANDA, 5)], PANDA, encours), 2)
  // à trois et plus, le perdant est désigné, pas un gagnant
  assert.equal(victoiresDAffilee([f('a', 0, { joueurs: ['a', 'b', 'c'] })], 'a', { ...ici, joueurs: ['a', 'b', 'c'] }), 0)
})
