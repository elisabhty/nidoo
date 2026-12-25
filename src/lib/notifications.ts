// Les notifications : la permission, demandée à l'accueil (une page à elle, Elisa, 21 novembre).
// Dans l'appli iPhone, par le plugin des notifications locales (l'autorisation d'iOS vaut aussi pour celles qui viendront
// du serveur) ; sur le web, par le navigateur quand il sait le faire.
import { enVisite } from './visite'
import { Capacitor } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'
import { inscrirePush } from './push'

export type Reponse = 'oui' | 'non' | 'indisponible'
const CLE = 'nidoo.notifications'

export function reponseNotifications(): Reponse | 'plus-tard' | null {
  try {
    return localStorage.getItem(CLE) as Reponse | 'plus-tard' | null
  } catch {
    return null
  }
}

export function noterNotifications(r: Reponse | 'plus-tard') {
  try {
    localStorage.setItem(CLE, r)
  } catch {
    /* sans conséquence */
  }
}

export async function demanderNotifications(): Promise<Reponse> {
  // la maison de démonstration ne pose aucun rappel : pas de question d'iOS pour rien
  if (enVisite()) return 'oui'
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

/** Juste après le « oui » : un premier petit mot de Panda, pour voir à quoi ça ressemble. */
export async function premiereNotification(prenom: string) {
  if (enVisite()) return
  if (!Capacitor.isNativePlatform()) return
  try {
    await LocalNotifications.schedule({
      notifications: [
        {
          id: 1,
          title: 'Panda 🐼',
          body: prenom ? `Coucou ${prenom} ! C’est comme ça que je te dirai quand un proche pense à toi 💗` : 'Coucou ! C’est comme ça que je te dirai quand un proche pense à toi 💗',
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
  try {
    await LocalNotifications.schedule({ notifications: [{ id: 1, title: titre, body: corps, schedule: { at: new Date(Date.now() + 1300) } }] })
  } catch {
    /* pas grave */
  }
}
