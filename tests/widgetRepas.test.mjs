import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync, readdirSync } from 'node:fs'
import { recettesNidoo } from '../scripts/recettes_widget_sql.mjs'

// « Repas de la semaine » (Elisa, 20 déc.) : le widget nomme les plats d'après la base (private.recette_nidoo). Une recette
// ajoutée à l'appli sans regénérer cette liste apparaîtrait sans nom dans le widget.

const derniere = () => {
  const f = readdirSync('supabase/migrations').filter((n) => readFileSync(`supabase/migrations/${n}`, 'utf8').includes('function private.recette_nidoo')).sort().pop()
  return readFileSync(`supabase/migrations/${f}`, 'utf8')
}

test('chaque recette de Nidoo a son nom et son émoji dans la base, comme dans l’appli', () => {
  const sql = derniere()
  const recettes = recettesNidoo()
  assert.ok(recettes.length >= 150, `${recettes.length} recettes lues`)
  for (const r of recettes) {
    const ligne = `('${r.id}', '${r.nom.replace(/'/g, "''")}', ${r.emoji ? `'${r.emoji.replace(/'/g, "''")}'` : 'null'})`
    assert.ok(sql.includes(ligne), `${r.id} ${r.nom} : relancer node scripts/recettes_widget_sql.mjs`)
  }
})

test('l’état des widgets garde tout ce qu’il disait déjà, et ajoute les menus', () => {
  const sql = readFileSync('supabase/migrations/20261220190000_widget_repas.sql', 'utf8')
  for (const k of ['widget_etat_lieux', "'photo'", "'liste'", "'potager'", "'serie'", "'menus'"]) assert.ok(sql.includes(k), k)
  // le nom de la recette d'abord (ajoutée par la famille, puis de Nidoo), puis le mot, comme menus.tsx
  assert.match(sql, /coalesce\(a\.nom, n\.nom, m\.titre\)/)
})

test('le widget lit les plats comme la base les envoie', () => {
  const swift = readFileSync('ios/App/NidooWidgets/Modeles.swift', 'utf8')
  assert.match(swift, /struct Plat: Codable, Identifiable \{\s+var id: String\s+var j: String\s+var r: String\s+var t: String\?\s+var e: String\?/)
  assert.match(swift, /var menus: \[Plat\]\?/)
})
