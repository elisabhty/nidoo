// Les notifications déjà posées sur cet iPhone pour une maison où je n'habite plus (quittée, compte supprimé, déconnectée, retirée
// par un responsable) : elles sonnaient encore, avec le nom des tâches (26 déc.).
import { Capacitor } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'
import { arreterTous } from './minuteurs'
import { aRetirer } from './rappelsRegles'
import { reposerRappelsMaisons } from './rappelsMaisons'

export async function rangerRappels(maisons: readonly string[]) {
  if (!Capacitor.isNativePlatform()) return
  if (!maisons.length) arreterTous()
  try {
    const l = aRetirer((await LocalNotifications.getPending()).notifications, maisons)
    if (!l.length) return
    await LocalNotifications.cancel({ notifications: l })
    reposerRappelsMaisons()
  } catch {
    /* la prochaine ouverture rangera */
  }
}
