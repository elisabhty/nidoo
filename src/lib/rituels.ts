// Les rituels de la famille (réunion UX du 29 novembre) : la question du jour arrive chaque soir à la même heure
// (19 h), avec la question elle-même ; et le dimanche, « La semaine de la famille » fait le point.
// Des notifications locales, posées sur ce téléphone pour les 7 jours qui viennent et reposées à chaque ouverture :
// celle d'aujourd'hui saute quand on a déjà répondu. Rien ne part si les notifications ne sont pas autorisées.
import { enVisite } from './visite'
import { Capacitor } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'
import { questionOfDay } from './data'

export type Rituel = 'question' | 'semaine'

export const HEURE_QUESTION = 19
const HEURE_SEMAINE = 18
const CLE = 'nidoo.rituel'
const IDS_QUESTION = Array.from({ length: 7 }, (_, i) => 7100 + i)
const ID_SEMAINE = 7200

/** Le rappel du soir (oui par défaut ; on peut le couper dans Famille › Réglages). */
export function rituelActif(): boolean {
  try {
    return localStorage.getItem(CLE) !== 'off'
  } catch {
    return true
  }
}

export function reglerRituel(on: boolean, reponduAujourdhui = false) {
  try {
    localStorage.setItem(CLE, on ? 'on' : 'off')
  } catch {
    /* tant pis */
  }
  void planifierRituels(reponduAujourdhui)
}

async function autorise(): Promise<boolean> {
  try {
    return (await LocalNotifications.checkPermissions()).display === 'granted'
  } catch {
    return false
  }
}

let enCours: Promise<void> | null = null
/** Repose les rappels des 7 prochains jours (et celui de dimanche). */
export function planifierRituels(reponduAujourdhui: boolean): Promise<void> {
  if (enVisite() || !Capacitor.isNativePlatform()) return Promise.resolve()
  const suite = (enCours ?? Promise.resolve()).then(() => poser(reponduAujourdhui))
  enCours = suite.catch(() => undefined)
  return enCours
}

async function poser(reponduAujourdhui: boolean) {
  await LocalNotifications.cancel({ notifications: [...IDS_QUESTION, ID_SEMAINE].map((id) => ({ id })) }).catch(() => undefined)
  if (!rituelActif() || !(await autorise())) return
  const maintenant = new Date()
  const notifications = []
  for (let i = 0; i < 7; i++) {
    const jour = new Date(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate() + i, HEURE_QUESTION, 0, 0)
    if (jour <= maintenant || (i === 0 && reponduAujourdhui)) continue
    notifications.push({
      id: IDS_QUESTION[i],
      title: 'La question du jour 💬',
      body: questionOfDay(jour).text,
      schedule: { at: jour, allowWhileIdle: true },
      extra: { ouvrir: 'question' as Rituel },
    })
  }
  const dimanche = new Date(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate() + ((7 - maintenant.getDay()) % 7), HEURE_SEMAINE, 0, 0)
  if (dimanche <= maintenant) dimanche.setDate(dimanche.getDate() + 7)
  notifications.push({
    id: ID_SEMAINE,
    title: 'La semaine de la famille 🏡',
    body: 'Photos, câlins, nouvelles : ce que vous avez vécu ensemble cette semaine.',
    schedule: { at: dimanche, allowWhileIdle: true },
    extra: { ouvrir: 'semaine' as Rituel },
  })
  await LocalNotifications.schedule({ notifications }).catch(() => undefined)
}

// Toucher un rappel : l'accueil ouvre la question (ou la semaine). L'accueil n'est pas toujours prêt
// (l'appli démarre depuis la notification) : la demande attend qu'il l'écoute.
let attente: Rituel | null = null
const ecouteurs = new Set<(r: Rituel) => void>()
function demander(r: Rituel) {
  if (ecouteurs.size) ecouteurs.forEach((f) => f(r))
  else attente = r
}

let installe = false
export function ecouterRituels(surAccueil: () => void) {
  if (installe || !Capacitor.isNativePlatform()) return
  installe = true
  void LocalNotifications.addListener('localNotificationActionPerformed', (a) => {
    const r = (a.notification.extra as { ouvrir?: Rituel } | undefined)?.ouvrir
    if (r !== 'question' && r !== 'semaine') return
    surAccueil()
    demander(r)
  }).catch(() => undefined)
}

/** L'accueil écoute les rappels touchés (et prend celui qui attendait). */
export function surRituel(f: (r: Rituel) => void): () => void {
  ecouteurs.add(f)
  if (attente) {
    const r = attente
    attente = null
    window.setTimeout(() => f(r), 0)
  }
  return () => void ecouteurs.delete(f)
}
