import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'
const { partiesDemo } = await loadTs('src/lib/partiesDemo.ts')
const { coteMoitie, SUJETS_MOITIE, aMoi, attendus } = await loadTs('src/lib/parties.ts')

// Moitié-moitié (Elisa, 19 déc.) : les mêmes règles en démo que dans la base (20261219200500_moitie_moitie.sql)
const gauche = [{ c: 0, w: 7, p: [100, 100, 400, 300] }]
const droite = [{ c: 1, w: 7, p: [600, 100, 900, 300] }]

function famille() {
  const f = { family: { id: 'f', stars: 0 }, members: [{ id: 'moi', user_id: 'u1' }, { id: 'lea', user_id: 'u2' }], parties: [], caches: {} }
  let qui = 'moi'
  const etoiles = []
  const api = partiesDemo({ award: (_f, m, r, n) => etoiles.push([m, r, n]), save: () => {}, myId: () => qui })
  return { f, api, etoiles, joue: (x) => { qui = x } }
}

test('les côtés alternent : au premier dessin, celui qui lance prend la gauche', () => {
  assert.deepEqual([0, 1, 2].map((k) => coteMoitie(k, 0)), [0, 1, 0])
  assert.deepEqual([0, 1, 2].map((k) => coteMoitie(k, 1)), [1, 0, 1])
})

test('chacun dessine ses trois moitiés à son rythme ; un dessin se recolle quand les deux sont faites', () => {
  const { f, api, etoiles } = famille()
  const id = api.start(f, 'moitie', ['lea'], {}, [])
  const p = f.parties.find((x) => x.id === id)
  assert.equal(p.state.sujets.length, 3)
  assert.ok(p.state.sujets.every((s) => SUJETS_MOITIE.includes(s)))
  assert.deepEqual(attendus(p), ['moi', 'lea'])
  assert.equal(api.act(f, p, 'moi', { t: 'moitie', k: 0, d: gauche }).revele, false)
  // envoyée deux fois (deux touchers) : refusée, elle ne devient pas la suivante
  assert.throws(() => api.act(f, p, 'moi', { t: 'moitie', k: 0, d: droite }), /DEJA_FAIT/)
  // une moitié qui déborde de l'autre côté : refusée
  assert.throws(() => api.act(f, p, 'moi', { t: 'moitie', k: 1, d: gauche }), /DESSIN_VIDE/)
  api.act(f, p, 'moi', { t: 'moitie', k: 1, d: droite })
  // mes moitiés en attente, rien de celles de l'autre
  assert.deepEqual(api.secret(f, p, 'moi').moities.map((m) => m.k), [0, 1])
  assert.deepEqual(api.secret(f, p, 'lea').moities, [])
  assert.equal(api.act(f, p, 'lea', { t: 'moitie', k: 0, d: droite }).revele, true)
  assert.deepEqual(p.state.reveles[0], { g: gauche, d: droite })
  assert.deepEqual(api.secret(f, p, 'moi').moities.map((m) => m.k), [1])
  api.act(f, p, 'lea', { t: 'moitie', k: 1, d: gauche })
  assert.deepEqual(p.state.reveles[1], { g: gauche, d: droite })
  api.act(f, p, 'moi', { t: 'moitie', k: 2, d: gauche })
  assert.equal(aMoi(p, 'moi'), false)
  assert.equal(aMoi(p, 'lea'), true)
  assert.equal(api.act(f, p, 'lea', { t: 'moitie', k: 2, d: droite }).fini, true)
  assert.equal(p.status, 'fini')
  assert.equal(p.state.reveles.length, 3)
  assert.deepEqual(etoiles, [['moi', 'moitie', 1], ['lea', 'moitie', 1]])
})

test('la base a la même liste de sujets', () => {
  const sql = readFileSync('supabase/migrations/20261219200500_moitie_moitie.sql', 'utf8')
  const debut = sql.indexOf('select array[', sql.indexOf('private.sujets_moitie()'))
  const bloc = sql.slice(debut, sql.indexOf(']::text[]', debut))
  const base = [...bloc.matchAll(/'([^']+)'/g)].map((m) => m[1])
  assert.deepEqual(base, SUJETS_MOITIE)
})
