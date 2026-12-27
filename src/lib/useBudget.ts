// Le budget vivant (budgetVivant.ts), pour les écrans : le même partout, à part pour chaque membre de chaque maison.
import { useEffect, useMemo, useSyncExternalStore } from 'react'
import { direBudget } from './budgetDirect'
import { creerBudget } from './budgetVivant'
import type { Backend } from './types'

type Vivant = ReturnType<typeof creerBudget>
const vivants = new WeakMap<Backend, Map<string, Vivant>>()

export function useBudget(api: Backend, fid: string, moi: string) {
  const v = useMemo(() => {
    let l = vivants.get(api)
    if (!l) vivants.set(api, (l = new Map()))
    const cle = `${fid}|${moi}`
    let x = l.get(cle)
    if (!x) {
      // (quelqu'un d'autre s'est connecté sur ce téléphone : rien du précédent ne reste en mémoire)
      if ([...l.keys()].some((k) => k.startsWith(`${fid}|`))) l.clear()
      l.set(cle, (x = creerBudget(api, fid, moi, direBudget)))
    }
    return x
  }, [api, fid, moi])
  const vue = useSyncExternalStore(v.ecouter, v.lire)
  useEffect(() => void v.relire(), [v])
  return { ...vue, noter: v.noter, retirer: v.retirer, reglerRepere: v.reglerRepere, reglerAcces: v.reglerAcces, voirMois: v.voirMois, jusqua: v.jusqua, relire: v.relire }
}
export type BudgetVivant = ReturnType<typeof useBudget>
