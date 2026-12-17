// Les règles des rappels d'événements (lib/rappelsEvenements.ts), sans le téléphone : testées à part.
// Plusieurs rappels par événement, au choix (Elisa, 3 déc. : « des rappels multiples et personnalisables ») : la veille
// et une heure avant, par exemple.
import { lieuCourt } from './lieuEvenement'
import type { FamEvent, ListItem } from './types'
import { nextOccurrence } from './util'

/** 10min, 30min, avant (1 h ; le matin à 9 h pour un événement de toute la journée), 2h, matin (le jour même à 9 h),
 *  veille (19 h), 2jours (deux jours avant, 19 h), semaine (une semaine avant, 9 h). */
export type RappelEvt = '10min' | '30min' | 'avant' | '2h' | 'matin' | 'veille' | '2jours' | 'semaine'

/** Ceux qu'on propose : avec une heure, puis pour toute la journée. */
export const RAPPELS_HEURE: readonly RappelEvt[] = ['10min', '30min', 'avant', '2h', 'matin', 'veille', '2jours']
export const RAPPELS_JOURNEE: readonly RappelEvt[] = ['matin', 'veille', '2jours', 'semaine']

const LIBELLES: Record<RappelEvt, string> = {
  '10min': '10 min avant', '30min': '30 min avant', avant: '1 h avant', '2h': '2 h avant', matin: 'Le matin à 9 h',
  veille: 'La veille à 19 h', '2jours': '2 jours avant', semaine: '1 semaine avant',
}
const COURTS: Record<RappelEvt, string> = {
  '10min': '10 min', '30min': '30 min', avant: '1 h', '2h': '2 h', matin: 'Le matin', veille: 'La veille', '2jours': '2 jours', semaine: '1 semaine',
}

export const libelleRappel = (r: RappelEvt | null, journee: boolean) => (!r ? 'Aucun' : r === 'avant' && journee ? 'Le matin à 9 h' : LIBELLES[r])

/** Ce qui se lit sur la ligne « Rappel » : « La veille, 1 h ». */
export function resumeRappels(rs: readonly RappelEvt[], journee: boolean): string {
  if (!rs.length) return ''
  if (rs.length === 1) return libelleRappel(rs[0], journee)
  return trierRappels(rs).map((r) => (r === 'avant' && journee ? 'Le matin' : COURTS[r])).join(', ')
}

/** Du plus tôt au plus tard (la semaine avant, puis la veille… puis 10 min avant). */
const ORDRE: RappelEvt[] = ['semaine', '2jours', 'veille', 'matin', '2h', 'avant', '30min', '10min']
export const trierRappels = (rs: readonly RappelEvt[]) => [...new Set(rs)].sort((a, b) => ORDRE.indexOf(a) - ORDRE.indexOf(b))

/** L'heure du rappel pour cette fois-là de l'événement. */
export function heureDuRappel(fois: Date, journee: boolean, r: RappelEvt): Date {
  const jour = (d: number, h: number) => new Date(fois.getFullYear(), fois.getMonth(), fois.getDate() - d, h, 0, 0)
  if (r === 'veille') return jour(1, 19)
  if (r === '2jours') return jour(2, 19)
  if (r === 'semaine') return jour(7, 9)
  if (r === 'matin' || journee) return jour(0, 9)
  const minutes = { '10min': 10, '30min': 30, avant: 60, '2h': 120 }[r]
  return new Date(fois.getTime() - minutes * 60000)
}

const hache = (eventId: string) => {
  let h = 0
  for (const c of eventId) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return h
}

/** Le numéro de la notification d'un rappel (toujours le même : on la remplace, on la retire) ; jusqu'à huit par
 *  événement. */
export function idRappel(eventId: string, k = 0): number {
  return 8_000_000 + (hache(eventId) % 112_500) * 8 + (k % 8)
}
/** Le numéro des rappels posés avant les rappels multiples (pour les retirer). */
export const idRappelAncien = (eventId: string) => 8_000_000 + (hache(eventId) % 900_000)

/** Les rappels gardés : un seul (avant) ou plusieurs. */
export const commeListe = (v: RappelEvt | RappelEvt[] | null | undefined): RappelEvt[] => (!v ? [] : Array.isArray(v) ? v : [v])

/** Le texte de la notification : « Demain à 14 h · Cabinet ». */
function texteRappel(e: FamEvent, fois: Date, r: RappelEvt): string {
  const heure = e.all_day ? '' : ` à ${fois.getHours()} h${fois.getMinutes() ? String(fois.getMinutes()).padStart(2, '0') : ''}`
  const ou = e.lieu ? ` · ${lieuCourt(e.lieu)}` : ''
  if (r === 'veille') return `Demain${heure}${ou}`
  if (r === '2jours') return `Après-demain${heure}${ou}`
  if (r === 'semaine') return `Dans une semaine${heure}${ou}`
  if (r === 'matin' || e.all_day) return `Aujourd’hui${heure}${ou}`
  return `${{ '10min': 'Dans 10 min', '30min': 'Dans 30 min', avant: 'Dans 1 h', '2h': 'Dans 2 h' }[r]}${ou}`
}

/** Les rappels à poser maintenant : la prochaine fois de chaque événement, si le rappel n'est pas déjà passé. */
export function rappelsAPoser(events: FamEvent[], rappels: Record<string, RappelEvt | RappelEvt[]>, maintenant = new Date()) {
  const r: { id: number; eventId: string; at: Date; titre: string; texte: string }[] = []
  for (const [eventId, choix] of Object.entries(rappels)) {
    const e = events.find((x) => x.id === eventId)
    if (!e) continue
    const fois = nextOccurrence(e, false, maintenant)
    trierRappels(commeListe(choix)).forEach((c, k) => {
      const at = heureDuRappel(fois, e.all_day, c)
      if (at > maintenant) r.push({ id: idRappel(eventId, k), eventId, at, titre: e.title, texte: texteRappel(e, fois, c) })
    })
  }
  return r
}

/** Les tâches à rappeler : celles qui me reviennent (confiées à moi, ou écrites par moi et confiées à personne), pas
 *  encore faites, avec un jour limite à venir. Le matin du jour, à 9 h ; celles du même jour en une seule notification
 *  (cinq tâches le lundi : un rappel, pas cinq). iOS garde 64 notifications au plus : les 20 prochains jours suffisent. */
export function tachesARappeler(items: readonly ListItem[], moi: string, maintenant = new Date()) {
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
        id: 9_000_000 + (hache(jour) % 900_000),
        at: new Date(a, m - 1, j, 9, 0, 0),
        titre: l.length === 1 ? noms[0] : `${l.length} choses à faire aujourd’hui`,
        texte: l.length === 1 ? 'À faire aujourd’hui' : `${noms.slice(0, 3).join(', ')}${noms.length > 3 ? '…' : ''}`,
      }
    })
    .filter((x) => x.at > maintenant)
    .sort((x, y) => x.at.getTime() - y.at.getTime())
    .slice(0, 20)
}
