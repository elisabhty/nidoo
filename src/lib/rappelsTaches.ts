// Le rappel d'une tâche (Elisa, 17 déc. : les notifications « vont servir au rappel de tâches ») : le matin du jour
// limite, à 9 h, une notification locale pour les tâches qui me reviennent. Posées sur ce téléphone et reposées à
// chaque changement de la liste : une tâche cochée, confiée à quelqu'un d'autre ou décalée ne sonne plus.
import { tr } from '../langues/parole'
import { Capacitor } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'
import { tachesARappeler, tachesPosees } from './rappelsRegles'
import type { ListItem } from './types'

const CLE = 'nidoo.rappels.taches'

/** Les rappels de tâches (oui par défaut ; on peut les couper dans Famille › Réglages › Notifications). */
export function rappelsTachesActifs(): boolean {
  try {
    return localStorage.getItem(CLE) !== 'off'
  } catch {
    return true
  }
}
export function reglerRappelsTaches(oui: boolean) {
  try {
    if (oui) localStorage.removeItem(CLE)
    else localStorage.setItem(CLE, 'off')
  } catch {
    /* tant pis */
  }
}

let enCours: Promise<void> = Promise.resolve()
export function planifierRappelsTaches(maison: string, items: readonly ListItem[], moi: string): Promise<void> {
  if (!Capacitor.isNativePlatform()) return Promise.resolve()
  enCours = enCours.then(async () => {
    // ceux déjà posés pour cette maison, quels qu'ils soient : la tâche a pu être cochée ou supprimée depuis un autre téléphone. Ceux
    // de mes autres maisons restent : les ouvrir tour à tour les effaçait (26 déc.)
    const poses = tachesPosees((await LocalNotifications.getPending()).notifications, maison)
    if (poses.length) await LocalNotifications.cancel({ notifications: poses })
    const aPoser = rappelsTachesActifs() ? tachesARappeler(items, moi, new Date(), maison) : []
    if (!aPoser.length || (await LocalNotifications.checkPermissions()).display !== 'granted') return
    await LocalNotifications.schedule({
      notifications: aPoser.map((x) => ({ id: x.id, title: tr(x.titre), body: tr(x.texte), schedule: { at: x.at, allowWhileIdle: true }, extra: { ouvrir: 'afaire', maison } })),
    })
  }).catch(() => undefined)
  return enCours
}
