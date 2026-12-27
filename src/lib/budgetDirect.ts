// « Budget » sur l'écran d'accueil (Elisa, 27 déc. : « il n'y a pas de widgets pour les budgets ») : le widget lit les budgets lui-même,
// avec la clé de ce téléphone (ios/App/Partage/BudgetDirect.swift). La page lui dit seulement que quelque chose a changé : une dépense
// notée, un montant, un nouveau budget. Une coque d'avant ne le sait pas : rien.
import { pont, pontSait } from './pont'

let attente: ReturnType<typeof setTimeout> | undefined
/** (la dépense s'affiche avant d'être partie : on laisse au serveur le temps de l'écrire, et plusieurs changements n'en font qu'un) */
export function direBudget(delai = 1200) {
  if (!pont || !pontSait('budget')) return
  clearTimeout(attente)
  // (une coque qui a aussi les widgets du mois : elle relit tout en une fois)
  attente = setTimeout(() => void (pontSait('budgetMois') ? pont!.budgetMois() : pont!.budget()).catch(() => undefined), delai)
}
