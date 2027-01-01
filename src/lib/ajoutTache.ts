import { isoDe } from './moisGrille'
import type { ListItem } from './types'
import { plat, presqueMeme } from './orthographe'

type ContexteTache = Partial<Pick<ListItem, 'echeance' | 'heure' | 'event_id' | 'visibilite' | 'visible_par' | 'created_by' | 'repete' | 'repete_origine'>>
type Tache = Pick<ListItem, 'title' | 'assigned_to' | 'aussi_a' | 'done' | 'kind'> & ContexteTache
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
const A_TOUS = new Set(['menage', 'cuisine', 'achats', 'bricolage', 'animaux', 'enfants', 'jardin', 'voiture', 'vacances', 'fetes'])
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

/** Une heure sans jour (« à 20 h ») : aujourd'hui, ou demain si elle est passée. Demain est le jour suivant du calendrier, pas 24 h plus
 *  tard : la veille du passage à l'heure d'été, à 23 h 30, « à 8 h » sautait au surlendemain (1er janv.). */
export const jourDeLHeure = (heure: string, now = new Date()): string =>
  isoDe(new Date(now.getFullYear(), now.getMonth(), now.getDate() + (heure <= `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}` ? 1 : 0)))

const heureDe = (c: ContexteTache) => c.heure?.slice(0, 5) ?? null
const visibiliteDe = (c: ContexteTache) => c.visibilite ?? 'famille'
const choisisDe = (c: ContexteTache) => [...new Set(c.visible_par ?? [])].filter(id => id !== c.created_by)
const memeCadre = (a: ContexteTache, b: ContexteTache) =>
  heureDe(a) === heureDe(b) && (a.event_id ?? null) === (b.event_id ?? null) &&
  visibiliteDe(a) === visibiliteDe(b) &&
  (visibiliteDe(a) === 'famille' || a.created_by === b.created_by) &&
  (visibiliteDe(a) !== 'selection' || memes(choisisDe(a), choisisDe(b)))
const memeOccurrence = (a: ContexteTache, b: ContexteTache) =>
  memeCadre(a, b) && (a.echeance ?? null) === (b.echeance ?? null) && (a.repete ?? null) === (b.repete ?? null)
function memeSerie(a: ContexteTache, b: ContexteTache): boolean {
  if (!a.repete || a.repete !== b.repete || !memeCadre(a, b)) return false
  const origine = a.repete_origine ?? a.echeance, date = b.echeance
  if (!origine || !date) return false
  if (a.repete === 'jour') return true
  const ecart = (Date.parse(date) - Date.parse(origine)) / 864e5
  if (a.repete === 'semaine' || a.repete === '2semaines') return ecart % (a.repete === 'semaine' ? 7 : 14) === 0
  return a.repete === 'mois' ? origine.slice(8) === date.slice(8) : origine.slice(5) === date.slice(5)
}
/** Une même tâche ouverte, à la même date, heure et avec les mêmes accès, même avant sa confirmation. */
export function doublonTache<T extends Tache>(items: readonly T[], titre: string, pour: string | readonly string[] | null, contexte?: ContexteTache, mode: 'exact' | 'conversion' | 'serie' = 'exact'): T | undefined {
  const ids = pour == null ? [] : typeof pour === 'string' ? [pour] : pour
  return items.find(i => i.kind === 'tache' && !i.done && memes(assignes(i), ids) && presqueMeme(i.title, titre) &&
    (!contexte || (mode === 'serie' ? memeSerie(i, contexte) : mode === 'conversion' ? !!contexte.repete && !i.repete && memeCadre(i, contexte) && (!i.echeance || i.echeance === contexte.echeance) : memeOccurrence(i, contexte))))
}

/** La ligne reçue doit correspondre à l'ajout, pas seulement à son texte. */
export function correspondAjout(i: ListItem, a: ListItem & { connus: Set<string> }): boolean {
  return !a.connus.has(i.id) && i.kind === a.kind && i.title === a.title && (i.created_by ?? null) === (a.created_by ?? null) && (a.kind !== 'tache' ||
    (memes(assignes(i), assignes(a)) && memeOccurrence(i, a)))
}

/** Ce qu'on a vraiment changé dans la fiche d'une tâche, depuis qu'on l'a ouverte. Le reste ne part pas : pendant ce temps, un proche
 *  a pu se la confier, la renommer ou changer son jour, et l'enregistrer tout entière remettait ce qu'elle était avant (1er janv.). */
export function seulementChange<P extends { title: string; assigned_to: string | null; aussi_a?: string[]; event_id?: string | null } & Partial<Pick<ListItem, 'visibilite' | 'visible_par'>>>(avant: Pick<ListItem, 'title' | 'assigned_to' | 'aussi_a'> & ContexteTache, p: P): Partial<P> {
  const r: Partial<P> = { ...p }
  if (p.title === avant.title) delete r.title
  if (memes(assignes(p), assignes(avant))) { delete r.assigned_to; delete r.aussi_a }
  if (p.event_id !== undefined && p.event_id === (avant.event_id ?? null)) delete r.event_id
  if (p.visibilite !== undefined && p.visibilite === visibiliteDe(avant) && memes(p.visible_par ?? [], avant.visible_par ?? [])) { delete r.visibilite; delete r.visible_par }
  return r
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
