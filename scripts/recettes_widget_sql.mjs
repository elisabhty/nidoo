// Les recettes de Nidoo (src/lib/recettesDonnees.ts et src/lib/recettesRegimes.ts, recettesTendances.ts, recettesBoissons.ts, comme LES_RECETTES dans recettes.ts)
// pour le widget « Repas de la semaine » : leur nom, leur émoji et leur catégorie (le widget laisse de côté les plats
// pour bébé, comme l'onglet Repas), en lignes SQL (fonction private.recette_nidoo).
// À relancer quand on ajoute une recette : node scripts/recettes_widget_sql.mjs
// tests/widgetRepas.test.mjs dit quand la liste de la base n'est plus celle de l'appli.
import { readFileSync } from 'node:fs'

const FICHIERS = ['recettesDonnees.ts', 'recettesRegimes.ts', 'recettesTendances.ts', 'recettesBoissons.ts']

export function recettesNidoo() {
  return FICHIERS.flatMap((f) => {
    const src = readFileSync(new URL(`../src/lib/${f}`, import.meta.url), 'utf8')
    return [...src.matchAll(/^# ([A-Z0-9]+) \| ([^|]+?) \| ([^|]*?) \| [^|]*\| [^|]*\| ([^|]*?) \|/gm)]
      .map((m) => ({ id: m[1], nom: m[2].trim(), cat: m[3].trim(), emoji: m[4].trim() }))
  })
}

const q = (s) => `'${s.replace(/'/g, "''")}'`
export const ligneSql = (r) => `(${q(r.id)}, ${q(r.nom)}, ${r.emoji ? q(r.emoji) : 'null'}, ${q(r.cat)})`

export function lignesSql() {
  return recettesNidoo().map((r) => `    ${ligneSql(r)}`).join(',\n')
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) console.log(lignesSql())
