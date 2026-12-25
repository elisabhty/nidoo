// Un rappel pour un événement (Elisa, 3 déc. : « Rappel » dans la fiche « Nouvel événement »). Une notification
// locale, posée sur ce téléphone pour la prochaine fois de l'événement, et reposée à chaque ouverture de l'appli
// (un événement qui revient chaque semaine, un événement déplacé ou supprimé). Le choix reste sur ce téléphone :
// c'est mon rappel, pas celui de toute la famille.
import { Capacitor } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'
import { commeListe, idRappel, idRappelAncien, rappelsAPoser, trierRappels, type RappelEvt } from './rappelsRegles'
import type { FamEvent } from './types'
import { enVisite } from './visite'

export { libelleRappel, RAPPELS_HEURE, RAPPELS_JOURNEE, resumeRappels, type RappelEvt } from './rappelsRegles'

const CLE = 'nidoo.rappels.evenements'

/** Mes rappels : un seul (gardé avant les rappels multiples) ou plusieurs par événement. */
export function lireRappels(): Record<string, RappelEvt | RappelEvt[]> {
  try {
    return JSON.parse(localStorage.getItem(CLE) ?? '{}') as Record<string, RappelEvt | RappelEvt[]>
  } catch {
    return {}
  }
}

/** Les rappels d'un événement (une liste, vide s'il n'en a pas). */
export const rappelsDe = (eventId: string | undefined): RappelEvt[] => (eventId ? commeListe(lireRappels()[eventId]) : [])

/** Le rappel proposé pour un nouvel événement (Famille › Réglages › Rappels d'événements, Elisa, 3 déc.). */
const CLE_DEFAUT = 'nidoo.rappels.defaut'
export function rappelParDefaut(): RappelEvt | null {
  try {
    const v = localStorage.getItem(CLE_DEFAUT)
    return v === 'avant' || v === 'veille' ? v : null
  } catch {
    return null
  }
}
export function reglerRappelParDefaut(r: RappelEvt | null) {
  try {
    if (r) localStorage.setItem(CLE_DEFAUT, r)
    else localStorage.removeItem(CLE_DEFAUT)
  } catch {
    /* tant pis : aucun par défaut */
  }
}

export function ecrireRappels(eventId: string, rs: readonly RappelEvt[]) {
  if (enVisite()) return
  const tous = lireRappels()
  if (rs.length) tous[eventId] = trierRappels(rs)
  else delete tous[eventId]
  try {
    localStorage.setItem(CLE, JSON.stringify(tous))
  } catch {
    /* tant pis : pas de rappel */
  }
}

let enCours: Promise<void> = Promise.resolve()
/** Repose tous mes rappels d'événements (à l'ouverture, et après un ajout ou une modification). */
export function planifierRappels(events: FamEvent[]): Promise<void> {
  if (enVisite() || !Capacitor.isNativePlatform()) return Promise.resolve()
  enCours = enCours.then(async () => {
    const rappels = lireRappels()
    // les événements disparus : leur rappel aussi
    const connus = Object.keys(rappels).filter((id) => events.some((e) => e.id === id))
    if (connus.length !== Object.keys(rappels).length) {
      const garde = Object.fromEntries(connus.map((id) => [id, rappels[id]]))
      try {
        localStorage.setItem(CLE, JSON.stringify(garde))
      } catch {
        /* tant pis */
      }
    }
    // tous les numéros possibles (huit par événement), et ceux d'avant les rappels multiples
    const tous = Object.keys(rappels).flatMap((id) => [idRappelAncien(id), ...Array.from({ length: 8 }, (_, k) => idRappel(id, k))]).map((id) => ({ id }))
    if (tous.length) await LocalNotifications.cancel({ notifications: tous }).catch(() => undefined)
    const aPoser = rappelsAPoser(events, rappels)
    if (!aPoser.length) return
    try {
      if ((await LocalNotifications.checkPermissions()).display !== 'granted') return
    } catch {
      return
    }
    await LocalNotifications.schedule({
      notifications: aPoser.map((x) => ({ id: x.id, title: x.titre, body: x.texte, schedule: { at: x.at, allowWhileIdle: true }, extra: { ouvrir: 'agenda', evt: x.eventId } })),
    }).catch(() => undefined)
  }).catch(() => undefined)
  return enCours
}
