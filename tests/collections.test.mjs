import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const { COLLECTIONS, recettesDeCollection } = await loadTs('src/lib/collections.ts')
const { LES_RECETTES } = await loadTs('src/lib/recettes.ts')
const { preparationDe } = await loadTs('src/lib/etapes/index.ts')

test('les collections d’« À table ! » : des recettes qui existent, de saison, assez pour une rangée (Elisa, 6 déc.)', () => {
  for (const c of COLLECTIONS) for (const id of c.ids ?? []) assert.ok(LES_RECETTES.some((r) => r.id === id), `${c.key} : ${id} n’existe pas`)
  const dec = new Date(2026, 11, 6)
  for (const c of COLLECTIONS) {
    const rs = recettesDeCollection(c.key, dec)
    assert.ok(rs.length >= 4, `${c.key} : ${rs.length} recettes en décembre`)
    assert.equal(new Set(rs.map((r) => r.id)).size, rs.length, `${c.key} : une recette en double`)
    for (const r of rs) assert.ok(r.mois.includes(12), `${c.key} : ${r.nom} n’est pas de saison en décembre`)
  }
  // en 20 minutes : des plats, prêts en 20 minutes au plus
  for (const r of recettesDeCollection('vite', dec)) {
    assert.ok(r.cat === 'quotidien' || r.cat === 'weekend', r.nom)
    assert.ok(preparationDe(r.id).minutes <= 20, r.nom)
  }
  // pas de raclette en juillet
  assert.ok(!recettesDeCollection('reconfort', new Date(2026, 6, 10)).some((r) => r.id === 'W08'))
})
