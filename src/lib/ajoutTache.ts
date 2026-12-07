import type { ListItem } from './types'
import { presqueMeme } from './orthographe'

type Tache = Pick<ListItem, 'title' | 'assigned_to' | 'done' | 'kind'>

/** Une même tâche ouverte pour la même personne (ou pour tous), même avant sa confirmation. */
export function doublonTache<T extends Tache>(items: readonly T[], titre: string, pour: string | null): T | undefined {
  return items.find(i => i.kind === 'tache' && !i.done && (i.assigned_to ?? null) === pour && presqueMeme(i.title, titre))
}

/** La ligne reçue doit correspondre à l'ajout, pas seulement à son texte. */
export function correspondAjout(i: ListItem, a: ListItem & { connus: Set<string> }): boolean {
  return !a.connus.has(i.id) && i.title === a.title && (a.kind !== 'tache' ||
    ((i.assigned_to ?? null) === (a.assigned_to ?? null) && (i.event_id ?? null) === (a.event_id ?? null)))
}

/** Les tâches communes sont aussi à faire pour moi, comme les tâches attribuées personnellement. */
export const tachePourMoi = (i: Pick<ListItem, 'assigned_to'>, membre: string) =>
  i.assigned_to == null || i.assigned_to === membre

/** Une annulation ne peut partir qu'après la réussite de la validation correspondante. */
export async function annulerApresValidation(validation: Promise<boolean>, rouvrir: () => void): Promise<void> {
  if (await validation) rouvrir()
}
