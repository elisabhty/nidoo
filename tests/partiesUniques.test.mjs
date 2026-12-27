import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const { partieCommencee, sansDoublons } = await loadTs('src/lib/partiesUniques.ts')
const { finDite } = await loadTs('src/lib/finDite.ts')

const M = 'mochi'
const p = (id, kind, players, status, created_at) => ({ id, kind, players, status, created_at })

test('la même tour, quittée puis relancée : une seule reste dans « À toi de jouer » (Elisa, 27 déc.)', () => {
  // ses vraies parties : trois tours en plan avec Mochi, deux dessins avec Ely, et les parties finies entre les deux
  const l = [
    p('b5', 'tour', ['moi', M], 'en_cours', '2026-12-27T16:22:35Z'),
    p('51', 'tour', ['moi', M], 'fini', '2026-12-27T16:21:55Z'),
    p('b8', 'tour', ['moi', M], 'en_cours', '2026-12-27T16:19:27Z'),
    p('02', 'dessin', ['moi', 'ely'], 'en_cours', '2026-12-21T20:49:13Z'),
    p('63', 'dessin', ['ely', 'moi'], 'en_cours', '2026-12-21T20:35:38Z'),
    p('75', 'tour', ['moi', M], 'en_cours', '2026-12-21T10:21:44Z'),
  ]
  assert.deepEqual(sansDoublons(l).map((x) => x.id), ['b5', '51', '02'])
})

test('la partie finie est la plus récente : celles d’avant, restées en plan, ne reviennent pas', () => {
  assert.deepEqual(sansDoublons([p('a', 'tour', ['moi', M], 'fini', '2026-12-27T16:00:00Z'), p('b', 'tour', ['moi', M], 'en_cours', '2026-12-27T15:00:00Z')]).map((x) => x.id), ['a'])
})

test('un autre jeu ou un autre adversaire : ce n’est pas la même partie', () => {
  const l = [p('a', 'tour', ['moi', M], 'en_cours', '1'), p('b', 'tour', ['moi', 'papa'], 'en_cours', '2'), p('c', 'dessin', ['moi', 'papa'], 'en_cours', '3')]
  assert.equal(sansDoublons(l).length, 3)
  assert.equal(partieCommencee(l, 'tour', [M, 'moi']).id, 'a')
  assert.equal(partieCommencee(l, 'dessin', ['moi', M]), undefined)
  assert.equal(partieCommencee([p('a', 'tour', ['moi', M], 'fini', '1')], 'tour', ['moi', M]), undefined)
})

test('lancées des deux téléphones à la même seconde : les deux gardent la même', () => {
  const a = p('a', 'dessin', ['x', 'y'], 'en_cours', '1'), b = p('b', 'dessin', ['y', 'x'], 'en_cours', '1')
  assert.deepEqual(sansDoublons([a, b]).map((x) => x.id), ['b'])
  assert.deepEqual(sansDoublons([b, a]).map((x) => x.id), ['b'])
})

test('une partie finie dit son jour et son heure', () => {
  const ici = new Date(2026, 11, 27, 22, 26)
  assert.deepEqual(finDite(new Date(2026, 11, 27, 17, 22).toISOString(), ici), { jour: 'Aujourd’hui', heure: '17 h 22' })
  assert.deepEqual(finDite(new Date(2026, 11, 26, 9, 5).toISOString(), ici), { jour: 'Hier', heure: '9 h 05' })
  assert.deepEqual(finDite(new Date(2026, 11, 21, 15, 55).toISOString(), ici), { jour: '21 déc.', heure: '15 h 55' })
})
