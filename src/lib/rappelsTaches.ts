// Le rappel d'une tâche (Elisa, 17 déc. : les notifications « vont servir au rappel de tâches ») : le matin du jour
// limite, à 9 h, une notification locale pour les tâches qui me reviennent. Posées sur ce téléphone et reposées à
// chaque changement de la liste : une tâche cochée, confiée à quelqu'un d'autre ou décalée ne sonne plus.
import { enVisite } from './visite'
import { Capacitor } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'
import { tachesARappeler } from './rappelsRegles'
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

const estLeMien = (id: number) => id >= 9_000_000 && id < 9_900_000

let enCours: Promise<void> = Promise.resolve()
export function planifierRappelsTaches(items: readonly ListItem[], moi: string): Promise<void> {
  if (enVisite() || !Capacitor.isNativePlatform()) return Promise.resolve()
  enCours = enCours.then(async () => {
    // ceux déjà posés, quels qu'ils soient : la tâche a pu être cochée ou supprimée depuis un autre téléphone
    const poses = (await LocalNotifications.getPending()).notifications.filter((n) => estLeMien(n.id)).map((n) => ({ id: n.id }))
    if (poses.length) await LocalNotifications.cancel({ notifications: poses })
    const aPoser = rappelsTachesActifs() ? tachesARappeler(items, moi) : []
    if (!aPoser.length || (await LocalNotifications.checkPermissions()).display !== 'granted') return
    await LocalNotifications.schedule({
      notifications: aPoser.map((x) => ({ id: x.id, title: x.titre, body: x.texte, schedule: { at: x.at, allowWhileIdle: true }, extra: { ouvrir: 'afaire' } })),
    })
  }).catch(() => undefined)
  return enCours
}
