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

/** Verrou par identifiant, partagé par validation, modification et suppression.
 * L'acquisition d'un groupe est atomique : aucune tâche n'est verrouillée si l'une l'est déjà. */
export function verrouillerTaches(occupees: Set<string>, ids: readonly string[]): boolean {
  if (ids.some(id => occupees.has(id))) return false
  ids.forEach(id => occupees.add(id))
  return true
}

export type AnnulationTache = { jeton: symbol; idToast: number }

/** Fermer uniquement le bandeau correspondant, jamais celui d'une autre tâche ou d'une validation plus récente. */
export function effacerAnnulationTache(
  registre: Map<string, AnnulationTache>,
  id: string,
  fermerToast: (idToast: number) => void,
  jeton?: symbol,
): boolean {
  const a = registre.get(id)
  if (!a || (jeton !== undefined && a.jeton !== jeton)) return false
  registre.delete(id)
  fermerToast(a.idToast)
  return true
}
