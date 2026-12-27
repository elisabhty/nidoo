// Les règles des rappels de tâches (lib/rappelsTaches.ts), sans le téléphone : testées à part. Un événement, lui, ne sonne plus
// (Elisa, 26 déc. : « pas de notifications pour les événements ») : un compte à rebours, deux heures avant (lib/direct.ts), et le
// widget « Dates ».
import { heureLocale } from '../langues/dates'
import type { ListItem } from './types'

const hache = (cle: string) => {
  let h = 0
  for (const c of cle) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return h
}

/** Le numéro du rappel d'une tâche qui a son heure. Le même dans l'iPhone (ios/App/Partage/RappelTache.swift) : Siri pose ce rappel
 *  sans ouvrir l'appli, et l'appli le repose ou le retire. */
export const numeroRappel = (maison: string, tache: string) => 9_000_000 + (hache(`${maison}|${tache.toLowerCase()}`) % 900_000)

/** Les tâches à rappeler : celles qui me reviennent (confiées à moi, ou écrites par moi et confiées à personne), pas
 *  encore faites, avec un jour limite à venir. Le matin du jour, à 9 h ; celles du même jour en une seule notification
 *  (cinq tâches le lundi : un rappel, pas cinq). Celle qui a son heure sonne à cette heure-là, toute seule (Elisa, 26 déc. : « rappelle-moi
 *  à 18 h »). iOS garde 64 notifications au plus : les 20 prochaines suffisent. */
export function tachesARappeler(items: readonly ListItem[], moi: string, maintenant = new Date(), maison = '') {
  const parJour = new Map<string, ListItem[]>()
  const aLHeure: ListItem[] = []
  for (const t of items) {
    if (t.kind !== 'tache' || t.done || !t.echeance) continue
    const pourMoi = t.assigned_to ? t.assigned_to === moi || !!t.aussi_a?.includes(moi) : t.created_by === moi
    if (!pourMoi) continue
    if (t.heure) { aLHeure.push(t); continue }
    const jour = t.echeance.slice(0, 10)
    parJour.set(jour, [...(parJour.get(jour) ?? []), t])
  }
  const seules = aLHeure.map((t) => {
    const [a, m, j] = t.echeance!.slice(0, 10).split('-').map(Number), [h, mn] = t.heure!.split(':').map(Number)
    return { id: numeroRappel(maison, t.id), at: new Date(a, m - 1, j, h, mn, 0), titre: t.title, texte: `C’est l’heure : ${heureLocale(h, mn) ?? `${h}h${String(mn).padStart(2, '0')}`}` }
  })
  return [...seules, ...[...parJour]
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
    })]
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
