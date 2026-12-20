// Les recettes de Nidoo (src/lib/recettesDonnees.ts) pour le widget « Repas de la semaine » : leur nom et leur émoji,
// en lignes SQL (fonction private.recette_nidoo). À relancer quand on ajoute une recette : node scripts/recettes_widget_sql.mjs
// tests/widgetRepas.test.mjs dit quand la liste de la base n'est plus celle de l'appli.
import { readFileSync } from 'node:fs'

export function recettesNidoo() {
  const src = readFileSync(new URL('../src/lib/recettesDonnees.ts', import.meta.url), 'utf8')
  return [...src.matchAll(/^# ([A-Z0-9]+) \| ([^|]+?) \| [^|]*\| [^|]*\| [^|]*\| ([^|]*?) \|/gm)].map((m) => ({ id: m[1], nom: m[2].trim(), emoji: m[3].trim() }))
}

export function lignesSql() {
  const q = (s) => `'${s.replace(/'/g, "''")}'`
  return recettesNidoo().map((r) => `    (${q(r.id)}, ${q(r.nom)}, ${r.emoji ? q(r.emoji) : 'null'})`).join(',\n')
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) console.log(lignesSql())
