// Les rappels d'un enfant qui a deux maisons, posés sur cet iPhone (les règles : rappelsMaisonsRegles.ts) : ils ne passent pas par le
// serveur, et marchent sans réseau. Reposés à chaque lecture du planning : une date changée d'un commun accord ne sonne plus à
// l'ancien jour.
import { Capacitor } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'
import type { Deux } from './deuxMaisons'
import { rappelsDesMaisons } from './rappelsMaisonsRegles'

const CLE = 'nidoo.rappels.maisons'
export function rappelsMaisonsActifs(): boolean {
  try { return localStorage.getItem(CLE) !== 'off' } catch { return true }
}
export function reglerRappelsMaisons(oui: boolean) {
  try { if (oui) localStorage.removeItem(CLE); else localStorage.setItem(CLE, 'off') } catch { /* tant pis */ }
}

// cent numéros par maison Nidoo : ouvrir une autre de mes maisons n'efface pas les rappels de celle-ci
const DEBUT = 7_100_000, MAISONS = 900
const bloc = (maison: string) => { let h = 0; for (const c of maison) h = (h * 31 + c.charCodeAt(0)) >>> 0; return DEBUT + (h % MAISONS) * 100 }
const poses = async (de: number, a: number) => (await LocalNotifications.getPending()).notifications.filter((n) => n.id >= de && n.id < a).map((n) => ({ id: n.id }))

const vus = new Map<string, string>()
let enCours: Promise<void> = Promise.resolve()
export function planifierRappelsMaisons(maison: string, liste: readonly Deux[]): Promise<void> {
  if (!Capacitor.isNativePlatform()) return Promise.resolve()
  const l = rappelsMaisonsActifs() ? rappelsDesMaisons(liste) : [], signature = JSON.stringify(l)
  if (vus.get(maison) === signature) return enCours
  vus.set(maison, signature)
  enCours = enCours.then(async () => {
    const de = bloc(maison), anciens = await poses(de, de + 100)
    if (anciens.length) await LocalNotifications.cancel({ notifications: anciens })
    if (!l.length) return
    // pas encore autorisées : on réessaiera à la prochaine lecture
    if ((await LocalNotifications.checkPermissions()).display !== 'granted') return void vus.delete(maison)
    await LocalNotifications.schedule({ notifications: l.map((r, k) => ({ id: de + k, title: r.titre, body: r.texte, schedule: { at: r.at, allowWhileIdle: true }, extra: { ouvrir: 'deux', enfant: r.enfant, maison } })) })
  }).catch(() => void vus.delete(maison))
  return enCours
}

/** Je me déconnecte : le planning d'un enfant ne sonne pas sur un iPhone qui n'est plus le mien. */
export async function oublierRappelsMaisons() {
  if (!Capacitor.isNativePlatform()) return
  vus.clear()
  const l = await poses(DEBUT, DEBUT + MAISONS * 100).catch(() => [])
  if (l.length) await LocalNotifications.cancel({ notifications: l }).catch(() => undefined)
}
