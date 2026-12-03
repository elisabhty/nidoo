// Les règles des rappels d'événements (lib/rappelsEvenements.ts), sans le téléphone : testées à part.
import type { FamEvent } from './types'
import { nextOccurrence } from './util'

/** avant : 1 h avant (le matin à 9 h pour un événement de toute la journée) ; veille : la veille à 19 h. */
export type RappelEvt = 'avant' | 'veille'

export const libelleRappel = (r: RappelEvt | null, journee: boolean) =>
  r === 'avant' ? (journee ? 'Le matin à 9 h' : '1 h avant') : r === 'veille' ? 'La veille à 19 h' : 'Aucun'

/** L'heure du rappel pour cette fois-là de l'événement. */
export function heureDuRappel(fois: Date, journee: boolean, r: RappelEvt): Date {
  if (r === 'veille') return new Date(fois.getFullYear(), fois.getMonth(), fois.getDate() - 1, 19, 0, 0)
  if (journee) return new Date(fois.getFullYear(), fois.getMonth(), fois.getDate(), 9, 0, 0)
  return new Date(fois.getTime() - 60 * 60000)
}

/** Le numéro de la notification d'un événement (toujours le même : on la remplace, on la retire). */
export function idRappel(eventId: string): number {
  let h = 0
  for (const c of eventId) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return 8_000_000 + (h % 900_000)
}

/** Les rappels à poser maintenant : la prochaine fois de chaque événement, si son rappel n'est pas déjà passé. */
export function rappelsAPoser(events: FamEvent[], rappels: Record<string, RappelEvt>, maintenant = new Date()) {
  const r: { id: number; eventId: string; at: Date; titre: string; texte: string }[] = []
  for (const [eventId, choix] of Object.entries(rappels)) {
    const e = events.find((x) => x.id === eventId)
    if (!e) continue
    const fois = nextOccurrence(e, false, maintenant)
    const at = heureDuRappel(fois, e.all_day, choix)
    if (at <= maintenant) continue
    const heure = e.all_day ? '' : ` à ${fois.getHours()} h${fois.getMinutes() ? String(fois.getMinutes()).padStart(2, '0') : ''}`
    r.push({ id: idRappel(eventId), eventId, at, titre: e.title, texte: choix === 'veille' ? `Demain${heure}${e.lieu ? ` · ${e.lieu}` : ''}` : e.all_day ? `Aujourd’hui${e.lieu ? ` · ${e.lieu}` : ''}` : `Dans 1 h${e.lieu ? ` · ${e.lieu}` : ''}` })
  }
  return r
}
