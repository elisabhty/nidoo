// Les notifications des proches (Elisa, 4 déc., après la réunion des testeurs) : une tâche qu'on te confie, un
// commentaire sur ta publication, une réponse à ton commentaire. Elles viennent du serveur (supabase/functions/notifier),
// par Apple : cet iPhone s'inscrit (son jeton est gardé avec mon compte), et un toucher ouvre le bon écran.
// L'autorisation est la même que celle des rappels (une seule question d'iOS, posée par lib/notifications.ts).
// Rien sur le web, ni dans une appli iPhone qui n'a pas encore le module (version d'avant) : tout reste sans effet.
import { Capacitor } from '@capacitor/core'
import { PushNotifications } from '@capacitor/push-notifications'

/** Où mène une notification touchée : la liste « À faire », ou la publication commentée. */
/** demandes : quelqu'un demande à rejoindre la maison (aux responsables) : Réglages › Demandes en attente ;
 *  recus : le câlin qu'on vient de me faire ; attention : la photo ou le dessin qu'on m'a envoyé */
export type OuvrirPush = { geste?: string; ecran?: 'cours' | 'afaire' | 'fil' | 'jeux' | 'demandes' | 'deux' | 'recus' | 'attention' | 'partages' | /** les nuits d'un bébé, à ses deux parents */ 'nuits' | /** ma demande vient d'être acceptée */ 'bienvenue'; maison?: string; /** la photo reçue */ attention?: string; /** l'enfant aux deux maisons, dont la fiche est partagée, ou le bébé des nuits */ enfant?: string; publication?: string; /** la salle du jeu où l'on est invité */ jeu?: string; /** le widget d'une autre maison : où il mène, une fois chez elle */ chemin?: string }

const disponible = () => Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('PushNotifications')

let branche = false
let enregistrer: ((jeton: string) => void) | null = null
let surOuvrir: ((o: OuvrirPush) => void) | null = null
let enAttente: OuvrirPush | null = null

/** Une fois connecté : on écoute le jeton d'Apple et les notifications touchées, puis on inscrit cet iPhone si les
 *  notifications sont déjà autorisées. */
export function brancherPush(options: { enregistrer: (jeton: string) => Promise<void>; ouvrir: (o: OuvrirPush) => void }): () => void {
  if (!disponible()) return () => undefined
  enregistrer = (jeton) => void options.enregistrer(jeton).catch(() => undefined)
  surOuvrir = options.ouvrir
  if (enAttente) {
    // l'appli a démarré depuis la notification : elle attendait l'écran
    const o = enAttente
    enAttente = null
    window.setTimeout(() => options.ouvrir(o), 0)
  }
  if (!branche) {
    branche = true
    void PushNotifications.addListener('registration', (t) => enregistrer?.(t.value)).catch(() => undefined)
    void PushNotifications.addListener('pushNotificationActionPerformed', (a) => {
      const o = (a.notification.data as { nidoo?: OuvrirPush } | undefined)?.nidoo
      if (!o) return
      if (surOuvrir) surOuvrir(o)
      else enAttente = o
    }).catch(() => undefined)
  }
  void inscrirePush()
  window.addEventListener('online', inscrirePush)
  return () => {
    window.removeEventListener('online', inscrirePush)
    enregistrer = null
    surOuvrir = null
  }
}

/** Un rappel posé par ce téléphone, touché : le même chemin, dans la maison d'où il vient. Faux si rien n'écoute (une appli iPhone
 *  d'avant) : l'appelant ouvre alors l'écran lui-même. */
export function ouvrirCommeUnPush(o: OuvrirPush): boolean {
  if (!disponible()) return false
  if (surOuvrir) surOuvrir(o)
  else enAttente = o
  return true
}

/** Les notifications sont autorisées : cet iPhone s'inscrit auprès d'Apple (le jeton arrive par « registration »). */
export async function inscrirePush() {
  if (!disponible()) return
  try {
    const p = await PushNotifications.checkPermissions()
    if (p.receive === 'granted') await PushNotifications.register()
  } catch {
    /* une prochaine ouverture réessaiera */
  }
}

/** Les réglages « Quand un proche… » ont un sens ici : sur l'iPhone qui sait les recevoir, ou sur le web (ils valent
 *  pour le compte, donc pour l'iPhone). Pas dans une appli iPhone d'avant, qui ne les recevrait pas. */
export const reglagesPushVisibles = () => !Capacitor.isNativePlatform() || disponible()
