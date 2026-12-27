// Les cas de ci/budget/cas.json : ce que répond la page Budget (src/lib/budget.ts, src/lib/devise.ts), pour vérifier que le widget
// « Budget » (ios/App/Partage/BudgetRegles.swift) répond la même chose. À relancer quand elles changent :  node ci/budget/fabriquer.mjs
// tests/widgetBudget.test.mjs vérifie qu'il est à jour ; .github/workflows/ios.yml, que le Swift dit pareil.
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { loadTs } from '../../tests/loadTs.mjs'

export const FICHIER = fileURLToPath(new URL('./cas.json', import.meta.url))
export async function fabriquer() {
  const D = await loadTs('src/lib/devise.ts'), B = await loadTs('src/lib/budget.ts')
  const prix = []
  for (const devise of Object.keys(D.DEVISES)) for (const langue of ['fr', 'en', 'pt']) for (const c of devise === 'EUR' || devise === 'GBP' ? [0, 1, 49, 50, 100, 1240, 57600, 99950, 124000, 123456789, -4000, -20] : [57600, 1234567])
    prix.push({ c, devise, langue, rond: D.prix(c, true, devise, langue), exact: D.prix(c, false, devise, langue) })
  const allures = []
  for (const auj of ['2026-12-01', '2026-12-24', '2026-12-25', '2026-12-27', '2026-12-30', '2026-12-31', '2027-02-21', '2027-02-22', '2028-02-22', '2027-04-23']) for (const reste of [28800, 99, 500, 1, 0, 1234567]) {
    const r = reste > 0 ? B.rythme(reste, auj) : null
    allures.push({ auj, reste, c: r?.c ?? null, semaine: r ? r.par === 'semaine' : null })
  }
  return `${JSON.stringify({ prix, allures })}\n`
}
if (process.argv[1] === fileURLToPath(import.meta.url)) writeFileSync(FICHIER, await fabriquer())
