// Un événement ne sonne plus (Elisa, 26 déc. : « pas de notifications pour les événements ») : un compte à rebours sur l'écran
// verrouillé et dans l'île dynamique, deux heures avant (lib/direct.ts), et le widget « Dates ». Les notifications qu'une version
// d'avant avait déjà posées sur cet iPhone (jusqu'à une semaine à l'avance) sont retirées à l'ouverture.
import { Capacitor } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'

const FAIT = 'nidoo.rappels.evenements.retires'
const estLeur = (id: number) => id >= 8_000_000 && id < 8_900_000

export async function retirerRappelsEvenements() {
  try {
    if (!Capacitor.isNativePlatform() || localStorage.getItem(FAIT)) return
    const poses = (await LocalNotifications.getPending()).notifications.filter((n) => estLeur(n.id)).map((n) => ({ id: n.id }))
    if (poses.length) await LocalNotifications.cancel({ notifications: poses })
    localStorage.setItem(FAIT, '1')
    localStorage.removeItem('nidoo.rappels.evenements')
    localStorage.removeItem('nidoo.rappels.defaut')
  } catch {
    /* à la prochaine ouverture */
  }
}
