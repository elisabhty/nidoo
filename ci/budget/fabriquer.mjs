// Les cas de ci/budget/cas.json : comment l'appli écrit un montant (src/lib/devise.ts, `prix`) et ce qu'on peut dépenser d'ici la fin du mois
// (src/lib/budget.ts, `rythme`), pour vérifier que les widgets du budget (ios/App/Partage/Monnaie.swift, BudgetDirect.swift) disent la même
// chose. À relancer quand elles changent :  node ci/budget/fabriquer.mjs
// tests/widgetBudget.test.mjs vérifie qu'il est à jour ; .github/workflows/ios.yml, que le Swift dit pareil.
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { loadTs } from '../../tests/loadTs.mjs'

export async function fabriquer() {
  const D = await loadTs('src/lib/devise.ts'), B = await loadTs('src/lib/budget.ts'), montants = []
  const lisse = (t) => t.replace(/[\u00a0\u202f]/g, ' ')
  for (const d of [...Object.keys(D.DEVISES), 'ZZZ']) for (const l of ['fr', 'en', 'pt', 'de']) for (const [c, exact] of [[340, true], [1800, true], [64000, false], [-4249, false], [123456789, true], [49, false], [-30, false]]) {
    montants.push([d, l, c, exact, lisse(D.prix(c, !exact || c % 100 === 0, d, l))])
  }
  const rythmes = []
  for (const reste of [64000, 163500, 125600, 99, 100, 699, 700, 1, 0, -500, 41_00, 1_999_999]) for (const j of [1, 9, 16, 24, 25, 26, 30, 31]) {
    const r = B.rythme(reste, `2026-12-${String(j).padStart(2, '0')}`)
    rythmes.push([reste, 31 - j + 1, r ? r.c : null, r ? r.par : null])
  }
  return JSON.stringify({ montants, rythmes }) + '\n'
}
export const FICHIER = fileURLToPath(new URL('cas.json', import.meta.url))
if (process.argv[1] === fileURLToPath(import.meta.url)) writeFileSync(FICHIER, await fabriquer())
