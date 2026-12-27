// Le budget vivant (budgetVivant.ts), pour les écrans : le même partout, à part pour chaque membre de chaque maison.
import { useEffect, useMemo, useSyncExternalStore } from 'react'
import { creerBudget } from './budgetVivant'
import { direBudget } from './budgetDirect'
import { vuDans } from './enveloppes'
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
      l.set(cle, (x = creerBudget(api, fid, moi)))
    }
    return x
  }, [api, fid, moi])
  const vue = useSyncExternalStore(v.ecouter, v.lire)
  useEffect(() => void v.relire(), [v])
  // (le widget « Budget » suit)
  useEffect(() => { if (vue.etat) direBudget() }, [vue.etat])
  return { ...vue, noter: v.noter, retirer: v.retirer, reglerRepere: v.reglerRepere, reglerAcces: v.reglerAcces, voirMois: v.voirMois, jusqua: v.jusqua, relire: v.relire, garderEnveloppe: v.garderEnveloppe, rangerEnveloppe: v.rangerEnveloppe, supprimerEnveloppe: v.supprimerEnveloppe }
}
export type BudgetVivant = ReturnType<typeof useBudget>

/** Le même, un seul budget à la fois (null : la maison) : son total, ses dépenses, ceux qui le voient. */
export const dansBudget = (b: BudgetVivant, id: string | null): BudgetVivant => ({
  ...b, etat: b.etat && vuDans(b.etat, id),
  jusqua: async (m) => { const e = await b.jusqua(m); return e && vuDans(e, id) },
  noter: (d) => b.noter({ ...d, enveloppe: d.enveloppe === undefined ? id : d.enveloppe }),
  ...(id && {
    reglerAcces: async (acces) => { const x = b.etat?.autres?.find((y) => y.id === id); return !!x && b.garderEnveloppe({ id, nom: x.nom, image: x.image, montant: x.montant, mensuel: x.mensuel, acces }) },
  }),
})
