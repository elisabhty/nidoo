// Le budget sur l'écran d'accueil (Elisa, 27 déc. : « Parfait les 4 ») : les widgets le lisent eux-mêmes, avec la clé de ce téléphone
// (ios/App/Partage/BudgetDirect.swift). La page leur dit seulement que quelque chose a changé : une dépense, le montant du mois, qui le
// voit, la monnaie de la maison. Une coque d'avant n'a pas ces widgets : rien.
import { pont, pontSait } from './pont'

export function direBudget() {
  if (pont && pontSait('budget')) void pont.budget().catch(() => undefined)
}
