import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'

const memoire = new Map()
globalThis.localStorage = { getItem: (k) => memoire.get(k) ?? null, setItem: (k, v) => memoire.set(k, String(v)), removeItem: (k) => memoire.delete(k) }
const { apresManche, garderSerie, mancheReussie, motDeSerie, motsDAffilee, serieGardee } = await loadTs('src/lib/series.ts')

const salon = (jeu, reponses, x = {}) => ({ id: 's', jeu, joueurs: ['e', 't', 'l'], manche: 1, contenu: {}, ont_repondu: [], reponses, vue: null, ...x })

test('tous d’accord : la même réponse chez tout le monde', () => {
  assert.equal(mancheReussie(salon('dilemme', { e: 1, t: 1, l: 1 }), 'e'), true)
  assert.equal(mancheReussie(salon('dilemme', { e: 1, t: 0, l: 1 }), 'e'), false)
  assert.equal(mancheReussie(salon('avoues', { e: false, t: false, l: false }), 'e'), true, '« jamais » à l’unanimité compte aussi')
  assert.equal(mancheReussie(salon('roles', { e: ['e', 't', 'l'], t: ['e', 't', 'l'], l: ['e', 'l', 't'] }), 'e'), false)
  assert.equal(mancheReussie(salon('grave', { e: 6, t: 7, l: 6 }), 'e'), true, 'à un point près')
  assert.equal(mancheReussie(salon('grave', { e: 5, t: 7, l: 6 }), 'e'), false)
})
test('seul, pas encore dévoilé, ou quelqu’un n’a pas répondu : la manche ne compte pas', () => {
  assert.equal(mancheReussie(salon('dilemme', { e: 1 }, { joueurs: ['e'] }), 'e'), null)
  assert.equal(mancheReussie(salon('dilemme', null), 'e'), null)
  assert.equal(mancheReussie(salon('dilemme', { e: 1, t: 1 }), 'e'), null)
})
test('« Qui me connaît ? » : ma réponse est juste ; quand c’est moi la vedette, ma série attend', () => {
  const m = (vedette, justes) => salon('connait', { votes: { [vedette]: justes } }, { contenu: { vedette }, vue: { reponses: { e: 'x', t: 'y', l: 'z' } } })
  assert.equal(mancheReussie(m('t', ['e']), 'e'), true)
  assert.equal(mancheReussie(m('t', ['l']), 'e'), false)
  assert.equal(mancheReussie(m('e', ['t']), 'e'), null)
})
test('la série avance d’une manche à l’autre, une seule fois par manche, et repart avec d’autres joueurs', () => {
  const oui = (manche, x) => salon('dilemme', { e: 1, t: 1, l: 1 }, { manche, ...x })
  let s = apresManche({ n: 0 }, oui(1), 'e')
  s = apresManche(s, oui(2), 'e')
  assert.equal(s.n, 2)
  assert.equal(apresManche(s, oui(2), 'e').n, 2, 'relue')
  assert.equal(apresManche(s, salon('dilemme', { e: 1, t: 1 }, { manche: 3 }), 'e').n, 2, 'une manche qui ne compte pas ne l’éteint pas')
  assert.equal(apresManche(s, salon('dilemme', { e: 1, t: 0, l: 1 }, { manche: 3 }), 'e').n, 0)
  assert.equal(apresManche(s, salon('dilemme', { e: 1, t: 1 }, { manche: 3, joueurs: ['e', 't'] }), 'e').n, 1)
})
test('gardée sur le téléphone, chacun la sienne, par jeu', () => {
  garderSerie('e', 'porte', { n: 3 })
  garderSerie('e', 'grave', { n: 1 })
  assert.equal(serieGardee('e', 'porte').n, 3)
  assert.equal(serieGardee('t', 'porte').n, 0)
})
test('« Dessine et devine » : les mots trouvés à deux, d’une partie à l’autre', () => {
  const p = (id, updated_at, r, x = {}) => ({ id, kind: 'dessin', status: 'fini', players: ['e', 't'], updated_at, state: { rondes: r.map((trouve) => ({ trouve })) }, ...x })
  const ici = p('3', '2026-12-27T10:00', [true, true], { status: 'en_cours' })
  assert.equal(motsDAffilee([ici, p('2', '2026-12-27T09:00', [false, true, true]), p('1', '2026-12-27T08:00', [true])], ici), 4)
  assert.equal(motsDAffilee([p('2', '2026-12-27T09:00', [true]), p('4', '2026-12-27T09:30', [true], { players: ['e', 'l'] })], { ...ici, state: { rondes: [] } }), 1, 'pas encore de manche : la série à défendre')
  assert.equal(motsDAffilee([], { ...ici, state: { rondes: [true, false].map((trouve) => ({ trouve })) } }), 0)
})
test('les mots montent avec la série', () => {
  assert.equal(motDeSerie(2), '2 fois de suite !')
  assert.equal(motDeSerie(3, 'accord'), 'D’accord 3 fois de suite, incroyable !')
  assert.equal(motDeSerie(12, 'trouve'), 'Trouvé 12 fois de suite, du jamais vu !')
})
test('pas de jours de suite au mot mystère (Elisa, 22 déc. : « supprime la série »)', () => {
  assert.doesNotMatch(readFileSync('src/components/motmystere.tsx', 'utf8'), /from '\.\/serie'|from '\.\.\/lib\/series'/)
})
