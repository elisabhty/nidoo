import { isoDe } from './moisGrille'
import type { ListItem } from './types'
import { plat, presqueMeme } from './orthographe'

type Tache = Pick<ListItem, 'title' | 'assigned_to' | 'aussi_a' | 'done' | 'kind'>
type Confiee = Pick<ListItem, 'assigned_to' | 'aussi_a'>

/** Toutes celles à qui une tâche est confiée (Elisa, 11 déc. : « plusieurs personnes sur une tâche ») ; vide : toute la
 *  maison. */
export const assignes = (i: Confiee): string[] =>
  [i.assigned_to, ...(i.aussi_a ?? [])].filter((x, k, a): x is string => !!x && a.indexOf(x) === k)
/** Pour la base : la première dans assigned_to, les autres dans aussi_a. */
export const versAssignes = (ids: readonly string[]) => ({ assigned_to: ids[0] ?? null, aussi_a: ids.slice(1) })
/** Toucher une tête : on l'ajoute, ou on la retire. */
export const basculerDans = (ids: readonly string[], id: string) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id])
const memes = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((x) => b.includes(x))

/** Les tâches de la maison : n'importe qui peut s'en charger. */
const A_TOUS = new Set(['menage', 'cuisine', 'achats', 'bricolage', 'animaux', 'enfants'])
/** Personne n'est nommé : c'est pour moi (Elisa, 25 déc. : « j'ai dit appeler mamie lundi, normalement il doit reconnaître
 *  que c'est moi »), sauf une tâche de la maison (« Sortir les poubelles »), une de nos catégories à nous, ou un « on ».
 *  « Ranger ma chambre » est pour moi quand même. */
export function pourMoiParDefaut(phrase: string, categorie: string | null): boolean {
  const t = ` ${plat(phrase).replace(/[^a-z0-9]+/g, ' ').trim()} `
  if (/ (?:mon|ma|mes|moi) /.test(t)) return true
  // (« tous les lundis » est un rythme, pas « nous tous »)
  if (/ (?:on|nous|notre|nos|ensemble) /.test(t) || / tous (?!les )/.test(t) || / (?:la|en) famille /.test(t)) return false
  return !categorie || (!A_TOUS.has(categorie) && !categorie.startsWith('perso:'))
}

/** Une heure sans jour (« à 20 h ») : aujourd'hui, ou demain si elle est passée. */
export const jourDeLHeure = (heure: string, now = new Date()): string =>
  isoDe(new Date(now.getTime() + (heure <= `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}` ? 864e5 : 0)))

/** Une même tâche ouverte pour les mêmes personnes (ou pour tous), même avant sa confirmation. */
export function doublonTache<T extends Tache>(items: readonly T[], titre: string, pour: string | readonly string[] | null): T | undefined {
  const ids = pour == null ? [] : typeof pour === 'string' ? [pour] : pour
  return items.find(i => i.kind === 'tache' && !i.done && memes(assignes(i), ids) && presqueMeme(i.title, titre))
}

/** La ligne reçue doit correspondre à l'ajout, pas seulement à son texte. */
export function correspondAjout(i: ListItem, a: ListItem & { connus: Set<string> }): boolean {
  return !a.connus.has(i.id) && i.title === a.title && (a.kind !== 'tache' ||
    (memes(assignes(i), assignes(a)) && (i.event_id ?? null) === (a.event_id ?? null)))
}

/** Les tâches communes sont aussi à faire pour moi, comme les tâches attribuées personnellement. */
export const tachePourMoi = (i: Confiee, membre: string) => {
  const ids = assignes(i)
  return !ids.length || ids.includes(membre)
}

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

export type AnnulationTache = { jeton: symbol; titre: string; /** « revient lundi », quand elle se répète */ suite?: string | null; annuler: () => void }

/** Fermer uniquement le bandeau correspondant, jamais celui d'une autre tâche ou d'une validation plus récente. */
export function effacerAnnulationTache(
  registre: Map<string, AnnulationTache>,
  id: string,
  actualiser: () => void,
  jeton?: symbol,
): boolean {
  const a = registre.get(id)
  if (!a || (jeton !== undefined && a.jeton !== jeton)) return false
  registre.delete(id)
  actualiser()
  return true
}
