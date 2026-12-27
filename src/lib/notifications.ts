// Les notifications : la permission, demandée à l'accueil (une page à elle, Elisa, 21 novembre).
// Dans l'appli iPhone, par le plugin des notifications locales (l'autorisation d'iOS vaut aussi pour celles qui viendront
// du serveur) ; sur le web, par le navigateur quand il sait le faire.
import { tr } from '../langues/parole'
import { Capacitor } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'
import { useSyncExternalStore } from 'react'
import { aRetenir } from './autorisation'
import { inscrirePush } from './push'

export type Reponse = 'oui' | 'non' | 'indisponible'
const CLE = 'nidoo.notifications'
/** la toute première est partie (celle de l'installation, ou le petit mot de Mochi) : elle ne revient jamais */
const CLE_MOT = 'nidoo.notifications.mot'
/** l'autorisation a changé : les écrans la relisent, les rappels se reposent (App.tsx) */
export const EVT_NOTIFICATIONS = 'nidoo-notifications'

export function reponseNotifications(): Reponse | 'plus-tard' | null {
  try {
    return localStorage.getItem(CLE) as Reponse | 'plus-tard' | null
  } catch {
    return null
  }
}

export function noterNotifications(r: Reponse | 'plus-tard' | null) {
  try {
    if (r) localStorage.setItem(CLE, r)
    else localStorage.removeItem(CLE)
  } catch {
    /* sans conséquence */
  }
  window.dispatchEvent(new Event(EVT_NOTIFICATIONS))
}

const suivre = (f: () => void) => {
  window.addEventListener(EVT_NOTIFICATIONS, f)
  return () => window.removeEventListener(EVT_NOTIFICATIONS, f)
}
/** La réponse, relue dès qu'elle change. */
export const useNotifications = () => useSyncExternalStore(suivre, reponseNotifications)

/** À l'ouverture et à chaque retour dans l'appli : coupées, ou rallumées, dans les Réglages de l'iPhone. Rien n'est envoyé pour
 *  autant (Elisa, 26 déc. : « c'est qu'une fois »). */
export async function relireNotifications() {
  if (!Capacitor.isNativePlatform()) return
  try {
    const avant = reponseNotifications(), apres = aRetenir(avant, (await LocalNotifications.checkPermissions()).display)
    // (répondu pendant qu'on demandait : cette réponse-là est la bonne)
    if (apres === avant || reponseNotifications() !== avant) return
    if (avant === 'oui') noterMot()
    noterNotifications(apres)
    if (apres === 'oui') void inscrirePush()
  } catch {
    /* une prochaine ouverture relira */
  }
}

function motDejaDit(): boolean {
  try {
    return !!localStorage.getItem(CLE_MOT)
  } catch {
    return false
  }
}
function noterMot() {
  try {
    localStorage.setItem(CLE_MOT, '1')
  } catch {
    /* sans conséquence */
  }
}

export async function demanderNotifications(): Promise<Reponse> {
  let r: Reponse = 'indisponible'
  try {
    if (Capacitor.isNativePlatform()) {
      const p = await LocalNotifications.requestPermissions()
      r = p.display === 'granted' ? 'oui' : 'non'
    } else if (typeof Notification !== 'undefined' && typeof Notification.requestPermission === 'function') {
      r = (await Notification.requestPermission()) === 'granted' ? 'oui' : 'non'
    }
  } catch {
    r = 'indisponible'
  }
  noterNotifications(r)
  // le « oui » vaut aussi pour les notifications des proches : cet iPhone s'inscrit
  if (r === 'oui') void inscrirePush()
  return r
}

/** Où en est l'autorisation, sans rien demander : « a-demander » tant qu'iOS n'a pas encore posé la question. Sur le web,
 *  pas de rappels : « indisponible ». */
export async function autorisationNotifications(): Promise<Reponse | 'a-demander'> {
  if (!Capacitor.isNativePlatform()) return 'indisponible'
  try {
    const p = await LocalNotifications.checkPermissions()
    return p.display === 'granted' ? 'oui' : p.display === 'denied' ? 'non' : 'a-demander'
  } catch {
    return 'indisponible'
  }
}

/** Juste après le « oui » : un premier petit mot de Mochi, pour voir à quoi ça ressemble. Une seule fois : couper les notifications
 *  puis les rallumer ne le fait pas revenir. */
export async function premiereNotification(nom: string) {
  // son prénom seulement : à l'inscription, certains écrivent aussi leur nom
  const prenom = nom.trim().split(/\s+/)[0]
  if (!Capacitor.isNativePlatform() || motDejaDit()) return
  noterMot()
  try {
    await LocalNotifications.schedule({
      notifications: [
        {
          id: 1,
          title: 'Mochi',
          body: tr(prenom ? `Coucou ${prenom}\u00a0! C’est comme ça que je te dirai quand un proche pense à toi.` : 'Coucou\u00a0! C’est comme ça que je te dirai quand un proche pense à toi.'),
          schedule: { at: new Date(Date.now() + 2500) },
        },
      ],
    })
  } catch {
    /* pas grave */
  }
}

/** Le premier signe de la maison (« La maison s'éveille ») : une vraie notification, tout de suite après l'accord, avec
 *  ce qu'on vient de lui dire. */
export async function premierSigne(titre: string, corps: string) {
  if (!Capacitor.isNativePlatform()) return
  noterMot()
  try {
    await LocalNotifications.schedule({ notifications: [{ id: 1, title: tr(titre), body: tr(corps), schedule: { at: new Date(Date.now() + 1300) } }] })
  } catch {
    /* pas grave */
  }
}
