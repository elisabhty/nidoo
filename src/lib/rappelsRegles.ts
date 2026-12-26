// Les règles des rappels de tâches (lib/rappelsTaches.ts), sans le téléphone : testées à part. Un événement, lui, ne sonne plus
// (Elisa, 26 déc. : « pas de notifications pour les événements ») : un compte à rebours, deux heures avant (lib/direct.ts), et le
// widget « Dates ».
import type { ListItem } from './types'

const hache = (cle: string) => {
  let h = 0
  for (const c of cle) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return h
}

/** Les tâches à rappeler : celles qui me reviennent (confiées à moi, ou écrites par moi et confiées à personne), pas
 *  encore faites, avec un jour limite à venir. Le matin du jour, à 9 h ; celles du même jour en une seule notification
 *  (cinq tâches le lundi : un rappel, pas cinq). iOS garde 64 notifications au plus : les 20 prochains jours suffisent. */
export function tachesARappeler(items: readonly ListItem[], moi: string, maintenant = new Date(), maison = '') {
  const parJour = new Map<string, ListItem[]>()
  for (const t of items) {
    if (t.kind !== 'tache' || t.done || !t.echeance) continue
    const pourMoi = t.assigned_to ? t.assigned_to === moi || !!t.aussi_a?.includes(moi) : t.created_by === moi
    if (!pourMoi) continue
    const jour = t.echeance.slice(0, 10)
    parJour.set(jour, [...(parJour.get(jour) ?? []), t])
  }
  return [...parJour]
    .map(([jour, l]) => {
      const [a, m, j] = jour.split('-').map(Number)
      const noms = l.map((t) => t.title)
      return {
        // (un numéro par jour et par maison : celles de deux maisons ne se remplacent pas)
        id: 9_000_000 + (hache(maison + jour) % 900_000),
        at: new Date(a, m - 1, j, 9, 0, 0),
        titre: l.length === 1 ? 'À faire aujourd’hui' : `${l.length} tâches à faire aujourd’hui`,
        texte: l.length === 1 ? noms[0] : `${noms.slice(0, 3).join(', ')}${noms.length > 3 ? '…' : ''}`,
      }
    })
    .filter((x) => x.at > maintenant)
    .sort((x, y) => x.at.getTime() - y.at.getTime())
    .slice(0, 20)
}

type Posee = { id: number; extra?: { maison?: unknown } | null }
/** Les notifications à retirer : celles d'une maison où je n'habite plus ; sans maison du tout, toutes. */
export const aRetirer = (posees: readonly Posee[], maisons: readonly string[]) =>
  posees.filter((n) => !maisons.length || (typeof n.extra?.maison === 'string' && !maisons.includes(n.extra.maison))).map((n) => ({ id: n.id }))
/** Les rappels de tâches déjà posés pour cette maison (ou par une version d'avant, qui ne disait pas laquelle). */
export const tachesPosees = (posees: readonly Posee[], maison: string) =>
  posees.filter((n) => n.id >= 9_000_000 && n.id < 9_900_000 && (n.extra?.maison ?? maison) === maison).map((n) => ({ id: n.id }))
