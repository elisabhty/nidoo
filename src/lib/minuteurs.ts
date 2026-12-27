// Les minuteurs des recettes (Elisa, 2 déc. : la mijotation) : lancés d'un toucher sur une étape d'attente, ils
// continuent si on ferme la fiche ou l'appli (l'heure de fin est gardée), et une notification dit « c'est l'heure ».
import { tr } from '../langues/parole'
import { Capacitor } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { demanderNotifications, reponseNotifications } from './notifications'

/** fin : l'heure de fin (ms) ; total : la durée (ms) ; reste : en pause, ce qu'il restait (ms). */
export type Minuteur = { fin: number; total: number; reste?: number }
const CLE = 'nidoo.minuteurs'

function lire(): Record<string, Minuteur> {
  try {
    const tous = JSON.parse(localStorage.getItem(CLE) || '{}') as Record<string, Minuteur>
    // les minuteurs finis depuis plus de 6 h s'en vont
    return Object.fromEntries(Object.entries(tous).filter(([, m]) => m.reste !== undefined || m.fin > Date.now() - 6 * 3600e3))
  } catch {
    return {}
  }
}
let etat = lire()
const abonnes = new Set<() => void>()
function changer(suivant: Record<string, Minuteur>) {
  etat = suivant
  try {
    localStorage.setItem(CLE, JSON.stringify(etat))
  } catch {
    /* tant pis : il vit le temps de la session */
  }
  abonnes.forEach((f) => f())
}

// un numéro de notification par minuteur (6000 à 6899), stable. Rien d'autre ne s'y pose : à partir de 7000, il pouvait tomber sur
// celui de la question du jour (7100 à 7106) ou de la semaine en famille (7200, lib/rituels.ts), et l'effacer (26 déc.)
const idDe = (cle: string) => 6000 + (Math.abs([...cle].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7)) % 900)

async function annoncer(cle: string, fin: number, titre: string, texte: string) {
  if (!Capacitor.isNativePlatform()) return
  try {
    // la permission, demandée au bon moment : quand on lance son premier minuteur
    if (!reponseNotifications() || reponseNotifications() === 'plus-tard') await demanderNotifications()
    if ((await LocalNotifications.checkPermissions()).display !== 'granted') return
    await LocalNotifications.schedule({
      notifications: [{ id: idDe(cle), title: tr(titre), body: tr(texte), schedule: { at: new Date(fin), allowWhileIdle: true }, extra: { ouvrir: 'recette', recette: cle.split(':')[0] } }],
    })
  } catch {
    /* le minuteur marche quand même dans l'appli */
  }
}
function oublier(cle: string) {
  if (!Capacitor.isNativePlatform()) return
  void LocalNotifications.cancel({ notifications: [{ id: idDe(cle) }] }).catch(() => undefined)
}

export function lancer(cle: string, minutes: number, titre: string, texte: string) {
  const fin = Date.now() + minutes * 60e3
  changer({ ...etat, [cle]: { fin, total: minutes * 60e3 } })
  void annoncer(cle, fin, titre, texte)
}
export function mettreEnPause(cle: string) {
  const m = etat[cle]
  if (!m || m.reste !== undefined) return
  changer({ ...etat, [cle]: { ...m, reste: Math.max(0, m.fin - Date.now()) } })
  oublier(cle)
}
export function reprendre(cle: string, titre: string, texte: string) {
  const m = etat[cle]
  if (!m || m.reste === undefined) return
  const fin = Date.now() + m.reste
  changer({ ...etat, [cle]: { fin, total: m.total } })
  void annoncer(cle, fin, titre, texte)
}
export function arreter(cle: string) {
  const suivant = { ...etat }
  delete suivant[cle]
  changer(suivant)
  oublier(cle)
}

/** Plus de maison sur ce téléphone : aucun minuteur ne sonne pour une recette qu'on ne voit plus. */
export function arreterTous() {
  Object.keys(etat).forEach(oublier)
  if (Object.keys(etat).length) changer({})
}

const abonner = (f: () => void) => (abonnes.add(f), () => void abonnes.delete(f))
/** tous les minuteurs (pour les pastilles « en cours ») */
export const useMinuteurs = () => useSyncExternalStore(abonner, () => etat)
export function useMinuteur(cle: string): Minuteur | undefined {
  const tous = useMinuteurs()
  const m = tous[cle]
  // une seconde de plus, tant qu'il tourne
  useTic(!!m && m.reste === undefined && m.fin > Date.now())
  return m
}

/**
 * Une seule horloge pour tous les minuteurs affichés (Elisa, 12 déc. : « 24:54 » dans l'étape et « 24:55 » en bas,
 * pour le même minuteur) : chaque affichage avait sa minuterie d'une seconde, lancée à son propre moment, et ils se
 * décalaient. Elle bat tous les quarts de seconde, et tous les affichages se redessinent ensemble : le même minuteur
 * montre partout le même temps, au quart de seconde près du vrai changement.
 */
const battements = new Set<() => void>()
let horloge = 0
export function useTic(actif: boolean) {
  const [, setTic] = useState(0)
  useEffect(() => {
    if (!actif) return
    const f = () => setTic((n) => n + 1)
    battements.add(f)
    if (!horloge) horloge = window.setInterval(() => battements.forEach((g) => g()), 250)
    return () => {
      battements.delete(f)
      if (!battements.size) {
        window.clearInterval(horloge)
        horloge = 0
      }
    }
  }, [actif])
}

export const resteDe = (m: Minuteur) => (m.reste !== undefined ? m.reste : Math.max(0, m.fin - Date.now()))

/** Toucher la notification « c'est l'heure » (Elisa, 2 déc.) : l'appli ouvre la recette, sur sa préparation. */
let installe = false
export function ecouterMinuteurs(ouvrir: (recette: string) => void) {
  if (installe || !Capacitor.isNativePlatform()) return
  installe = true
  void LocalNotifications.addListener('localNotificationActionPerformed', (a) => {
    const x = a.notification.extra as { ouvrir?: string; recette?: string } | undefined
    if (x?.ouvrir === 'recette' && x.recette) ouvrir(x.recette)
  }).catch(() => undefined)
}
