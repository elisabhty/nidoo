// Le planning de garde est privé (Elisa, 24 déc. : « personne d'autre ne le voit… sauf si on le rend public »)
import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import fs from 'node:fs'
import { loadTs } from './loadTs.mjs'
const boite = new Map()
globalThis.localStorage = { getItem: (k) => boite.get(k) ?? null, setItem: (k, v) => void boite.set(k, String(v)), removeItem: (k) => void boite.delete(k) }
const D = await loadTs('src/lib/deuxMaisons.ts'), M = await loadTs('src/lib/deuxDemo.ts')
const noe = { prenom: 'Noé', avatar: 'a', color: 'lavande' }, fiche = () => noe

test('privé tant que le parent ne le montre pas, même si la base d’avant l’envoie encore', () => {
  assert.deepEqual(D.pourMesYeux([{ id: 1, decide: true }, { id: 2, decide: false }, { id: 3, decide: false, partage: 'prive' }, { id: 4, decide: false, partage: 'maison' }]).map((x) => x.id), [1, 4])
  assert.equal(D.estPrive({}), true); assert.equal(D.estPrive({ partage: 'prive' }), true); assert.equal(D.estPrive({ partage: 'maison' }), false)
})
test('Papy ne voit rien, sauf si le parent l’a montré ; et il ne peut pas le montrer lui-même', () => {
  const l = M.demoRelier('A', 'noe-a', noe, 'Maman', 'Papa', undefined, () => 'noe-b', 'ely')
  assert.equal(M.demoListe('A', fiche, 'ely')[0].partage, 'prive')
  assert.deepEqual(M.demoListe('A', fiche, 'papy'), [{ enfant: 'noe-a', decide: false, partage: 'prive' }])
  M.demoAgir(l, 'A', 'montrer', { oui: true }, () => '')
  const vu = M.demoListe('A', fiche, 'papy')[0]
  assert.equal(vu.decide, false); assert.equal(vu.partage, 'maison'); assert.deepEqual(vu.demandes, []); assert.equal(vu.jeton, undefined)
  M.demoAgir(l, 'A', 'montrer', { oui: false }, () => '')
  assert.deepEqual(D.pourMesYeux(M.demoListe('A', fiche, 'papy')), [])
})
test('dans la base aussi : privé par défaut, et rien n’est envoyé aux autres', () => {
  const sql = fs.readFileSync(new URL('../supabase/migrations/20261224230000_deux_historique.sql', import.meta.url), 'utf8')
  assert.match(sql, /a_partage boolean not null default false/); assert.match(sql, /b_partage boolean not null default false/)
  assert.match(sql, /case when c\.moi or c\.montre then private\.deux_etat/); assert.match(sql, /b_partage = false where id = l\.id/)
})
