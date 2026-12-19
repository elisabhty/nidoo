import type { Acces } from './accesTaches'
import type { FamEvent, ListItem } from './types'

type Droit = Pick<FamEvent, 'visibilite' | 'visible_par' | 'created_by'>
export const familial = (e: Pick<Droit, 'visibilite'>) => (e.visibilite ?? 'famille') === 'famille'

/** L'auteur reste lecteur. Participer à une activité n'ouvre aucun droit. */
export function evenementVisible(e: Droit, moi: string) {
  return familial(e) || e.created_by === moi || (e.visibilite === 'selection' && !!e.visible_par?.includes(moi))
}

/** Un préparatif doit aussi inclure l'auteur de l'événement lorsque quelqu'un d'autre l'ajoute. */
export function accesAgenda(e: Droit, moi: string): Acces {
  if (familial(e)) return { visibilite: 'famille', visible_par: [] }
  const autres = [e.created_by, ...(e.visibilite === 'selection' ? e.visible_par ?? [] : [])]
    .filter((id): id is string => !!id && id !== moi)
  return { visibilite: autres.length ? 'selection' : 'prive', visible_par: [...new Set(autres)] }
}

/** Une sélection vide ne doit jamais rouvrir l'événement à toute la maison. */
export function accesCreation(a: Acces, moi: string): Acces {
  return accesAgenda({ ...a, created_by: moi }, moi)
}

export function preparatifAutorise(e: Droit, t: Pick<ListItem, 'created_by' | 'visibilite' | 'visible_par' | 'assigned_to' | 'aussi_a'>) {
  if (familial(e)) return true
  return !familial(t) && [t.created_by, t.assigned_to, ...(t.aussi_a ?? []), ...(t.visible_par ?? [])]
    .every(id => !id || evenementVisible(e, id))
}

export const libelleAcces = (a: Acces, nom: (id: string) => string | undefined) => {
  if (familial(a)) return 'Toute la maison'
  const noms = a.visible_par.map(nom).filter(Boolean)
  if (a.visibilite === 'prive' || !noms.length) return 'Moi uniquement'
  return noms.length <= 2 ? ['Moi', ...noms].join(', ') : `Moi et ${noms.length} proches`
}
