// Qui voit une tâche (Elisa, 11 déc. : « pareil pour les tâches, définir un niveau d'accès privé, choisir ou tout le
// monde ») : toute la maison (par défaut, comme avant), son auteur seulement, ou les personnes qu'il choisit. La personne
// à qui elle est confiée la voit toujours. Les règles sont dans la base (20261211130000_taches_acces.sql) : ici, les
// mêmes, pour la démo et pour cacher ce qu'elle refuserait.
import { listeDeNoms } from './cours'

export type AccesTache = 'famille' | 'prive' | 'selection'
export type Acces = { visibilite: AccesTache; visible_par: string[] }

type T = { created_by: string | null; assigned_to: string | null; aussi_a?: string[] | null; visibilite?: AccesTache | null; visible_par?: string[] | null }

export const accesDe = (t: T): AccesTache => t.visibilite ?? 'famille'

/** Toute la maison ; sinon son auteur, la personne à qui elle est confiée, et celles qu'il a choisies. */
export function tacheVisible(t: T, moi: string): boolean {
  const a = accesDe(t)
  return a === 'famille' || t.created_by === moi || t.assigned_to === moi || (t.aussi_a ?? []).includes(moi) || (a === 'selection' && (t.visible_par ?? []).includes(moi))
}

/** Ceux qui voient une tâche qui n'est pas à toute la maison : leurs têtes, au bout de la ligne. */
export function quiVoitTache<M extends { id: string }>(t: T, members: readonly M[]): M[] {
  const ids = [t.created_by, t.assigned_to, ...(t.aussi_a ?? []), ...(accesDe(t) === 'selection' ? t.visible_par ?? [] : [])].filter((x): x is string => !!x)
  return [...new Set(ids)].map((id) => members.find((m) => m.id === id)).filter((m): m is M => !!m)
}

/** Seul son auteur règle qui la voit. */
export const peutReglerAcces = (t: T, moi: string) => t.created_by === moi

/** Renommer, relier à un événement, retirer : toute la maison pour une tâche de toute la maison ; sinon son auteur (ou,
 *  s'il a quitté la maison, ceux qui la voient). Cocher et la prendre pour soi : tous ceux qui la voient. */
export const peutModifierTache = (t: T, moi: string) => accesDe(t) === 'famille' || t.created_by === moi || (t.created_by === null && tacheVisible(t, moi))

/** « Toute la maison », « Privée », « Avec Papa », « Avec Papa et Léa », « Avec 3 personnes » (ceux qui ont quitté la
 *  maison ne comptent pas). */
export function accesDit(a: Acces | T, nom: (id: string) => string | undefined): string {
  const v = 'visibilite' in a && a.visibilite ? a.visibilite : 'famille'
  if (v === 'famille') return 'Toute la maison'
  const noms = v === 'selection' ? (a.visible_par ?? []).map(nom).filter((x): x is string => !!x) : []
  if (!noms.length) return 'Privée'
  return noms.length <= 2 ? `Avec ${listeDeNoms(noms)}` : `Avec ${noms.length} personnes`
}

/** Celle à qui on confie une tâche privée (ou partagée sans elle) la voit quand même : on le dit sous le choix. */
export function aussiPour(a: Acces, pour: string | null, moi: string): string | null {
  if (a.visibilite === 'famille' || !pour || pour === moi) return null
  return a.visibilite === 'selection' && a.visible_par.includes(pour) ? null : pour
}

/** Qui voit la tâche, en quelques mots, sur la ligne « Qui peut voir ? » de sa fiche (réglée par son auteur, donc
 *  « moi ») : « Toute la maison », « Moi uniquement », « Moi et Léa », « Moi, Léa et Papa », « Moi et 3 proches ». Ceux à
 *  qui elle est confiée la voient toujours : ils comptent aussi. */
export function accesResume(acces: Acces, members: { id: string; display_name: string }[], moi: string, pour: string[]): string {
  if (acces.visibilite === 'famille') return 'Toute la maison'
  const ids = acces.visibilite === 'selection' ? [...acces.visible_par, ...pour] : pour
  const noms = members.filter((m) => m.id !== moi && ids.includes(m.id)).map((m) => m.display_name)
  if (!noms.length) return 'Moi uniquement'
  return noms.length <= 2 ? listeDeNoms(['Moi', ...noms]) : `Moi et ${noms.length} proches`
}

/** Dans le sélecteur, nommer aussi les personnes qui ont accès par attribution. */
export function indicationsAccesTache(acces: Acces, members: { id: string; display_name: string }[], moi: string, pour: string[]) {
  const affectes = members.filter(m => m.id !== moi && pour.includes(m.id))
  const aussi = affectes.filter(m => aussiPour(acces, m.id, moi)).map(m => m.display_name)
  const prive = !affectes.length ? 'Moi uniquement' : affectes.length === 1 ? `Moi et ${affectes[0].display_name}` : `Moi et ${affectes.length} proches`
  return { prive, aussi }
}
