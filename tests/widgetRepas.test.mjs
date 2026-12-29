import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync, readdirSync } from 'node:fs'
import { recettesNidoo, ligneSql } from '../scripts/recettes_widget_sql.mjs'

// « Repas de la semaine » (Elisa, 20 déc.) : le widget nomme les plats d'après la base (private.recette_nidoo). Une recette
// ajoutée à l'appli sans regénérer cette liste apparaîtrait sans nom dans le widget.

const derniere = () => {
  const f = readdirSync('supabase/migrations').filter((n) => readFileSync(`supabase/migrations/${n}`, 'utf8').includes('function private.recette_nidoo')).sort().pop()
  return readFileSync(`supabase/migrations/${f}`, 'utf8')
}

test('chaque recette de Nidoo a son nom, son émoji et sa catégorie dans la base, comme dans l’appli', () => {
  const sql = derniere()
  const recettes = recettesNidoo()
  // les deux catalogues de recettes.ts (LES_RECETTES) : le quotidien et les régimes, tout-petits compris
  assert.ok(recettes.length >= 220, `${recettes.length} recettes lues`)
  assert.ok(recettes.some((r) => r.cat === 'bebe'), 'les plats des tout-petits')
  for (const r of recettes) assert.ok(sql.includes(ligneSql(r)), `${r.id} ${r.nom} : relancer node scripts/recettes_widget_sql.mjs`)
})

test('le widget laisse de côté les plats pour bébé, comme l’onglet Repas', () => {
  const sql = readFileSync('supabase/migrations/20261220203000_widget_repas_bebe.sql', 'utf8')
  const menus = readFileSync('src/lib/menus.ts', 'utf8')
  const prefixe = menus.match(/PREFIXE_BEBE = '([^']+)'/)[1]
  assert.ok(sql.includes(`like '${prefixe}%'`), 'le mot qui commence comme dans menus.ts')
  assert.match(sql, /coalesce\(a\.cat, n\.cat, ''\) = 'bebe'/)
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


test('le petit widget affiche aujourd’hui uniquement, même après l’heure du repas', () => {
  const swift = readFileSync('ios/App/NidooWidgets/VuesOrganisation.swift', 'utf8')
  const jour = swift.slice(swift.indexOf('private func repasDuJour('), swift.indexOf('private func prochainVerrou('))
  assert.match(jour, /duJour = plats.filter \{ \$0.j == aujourdHui \}/)
  assert.match(jour, /midi = duJour.filter/)
  assert.match(jour, /soir = duJour.filter/)
  assert.doesNotMatch(jour, /aServir\(/)
  assert.match(jour, /Rien de prévu aujourd’hui/)
})
