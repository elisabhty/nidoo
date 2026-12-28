// Le ciel de la maison suit le vrai soleil, là où on habite (Elisa, 15 déc. : « que ça se fasse automatiquement en
// fonction de l'heure de la journée, en fonction de là où la personne habite, avec le fuseau horaire »). Plus rien à
// choisir : à Paris la nuit tombe vers 17 h 30 en décembre et vers 22 h 40 en juin.
//
// Où on habite, sans jamais demander la position : le fuseau horaire du téléphone donne une ville de référence
// (Europe/Paris : Paris) ; si la famille a enregistré l'adresse « Maison » (la Carte), c'est elle qui compte, tant que
// le téléphone est dans le même coin du monde. En voyage, c'est le ciel de là où on est.
import { cle } from './endroits'
import ZONES from './fuseaux.json'

export type Ciel = 'matin' | 'jour' | 'soir' | 'nuit'
export type Lieu = { lat: number; lon: number }

const MIN = 60000
/** Le crépuscule commence un peu avant le coucher du soleil, quand la lumière devient dorée. */
const AVANT_COUCHER = 45 * MIN
/** Le matin dure au moins une heure après le lever (l'hiver dans le Nord, il se lève après 10 h). */
const APRES_LEVER = 60 * MIN

/** La ville de référence d'un fuseau (fuseaux.json, tiré de la base tz : « Paris 48.9 2.3|… » par région). */
export function lieuDuFuseau(zone: string): Lieu | null {
  const i = zone.indexOf('/')
  const villes = i > 0 ? (ZONES as Record<string, string>)[zone.slice(0, i)] : undefined
  const ligne = villes?.split('|').find((v) => v.startsWith(`${zone.slice(i + 1)} `))
  if (!ligne) return null
  const [, lat, lon] = ligne.split(' ')
  return { lat: Number(lat), lon: Number(lon) }
}

function fuseauDuTelephone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone ?? ''
  } catch {
    return ''
  }
}

const ecart = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180)

/** L'adresse « Maison » de la famille, arrondie à une dizaine de kilomètres (le soleil n'en demande pas plus) : ce que l'appli en
 *  dit aux widgets (ios/App/Partage/Soleil.swift). Vide : pas d'adresse. */
export function maisonDuCiel(endroits: { nom: string; lat: number; lon: number }[] = []): string {
  const m = endroits.find((e) => cle(e.nom) === 'maison')
  return m ? `${m.lat.toFixed(1)},${m.lon.toFixed(1)}` : ''
}

/** Là où on regarde le ciel : la maison si le téléphone est dans les parages, sinon la ville de son fuseau. */
export function lieuDuCiel(endroits: { nom: string; lat: number; lon: number }[] = [], zone = fuseauDuTelephone()): Lieu | null {
  const ville = lieuDuFuseau(zone)
  const maison = endroits.find((e) => cle(e.nom) === 'maison')
  if (maison && (!ville || (Math.abs(maison.lat - ville.lat) <= 10 && ecart(maison.lon, ville.lon) <= 10))) return { lat: maison.lat, lon: maison.lon }
  return ville
}

/** La maison est-elle au sud de l'équateur ? (là-bas, Noël est en été) : son adresse, sinon la ville du téléphone. */
export function auSud(endroits: { nom: string; lat: number; lon: number }[] = [], zone = fuseauDuTelephone()): boolean {
  return ((endroits.find((e) => cle(e.nom) === 'maison') ?? lieuDuFuseau(zone))?.lat ?? 0) < 0
}

/** Les moments du soleil autour d'un instant (à une ou deux minutes près) : l'aube et la tombée de la nuit (soleil
 *  6° sous l'horizon), son lever, le milieu du jour, son coucher. Près des pôles, un soleil qui ne se couche pas (ou ne
 *  se lève pas) ramène ces moments au milieu de la nuit (ou du jour) : la suite n'a pas de cas à part. */
export function soleil(d: Date, { lat, lon }: Lieu) {
  const R = Math.PI / 180
  const J2000 = 2451545 - 2440587.5 // en jours, depuis 1970
  const n = Math.round(d.getTime() / 86400000 - J2000 - 0.0009 + lon / 360)
  const m = n + 0.0009 - lon / 360
  const M = R * (357.5291 + 0.98560028 * m)
  const L = M + R * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M)) + R * 282.9372
  const midi = m + 0.0053 * Math.sin(M) - 0.0069 * Math.sin(2 * L)
  const decl = Math.asin(Math.sin(L) * Math.sin(R * 23.44))
  const demi = (hauteur: number) => {
    const c = (Math.sin(R * hauteur) - Math.sin(R * lat) * Math.sin(decl)) / (Math.cos(R * lat) * Math.cos(decl))
    return Math.acos(Math.max(-1, Math.min(1, c))) / (2 * Math.PI)
  }
  const ms = (j: number) => (j + J2000) * 86400000
  const jour = demi(-0.833)
  const civil = demi(-6)
  return { aube: ms(midi - civil), lever: ms(midi - jour), midi: ms(midi), coucher: ms(midi + jour), nuit: ms(midi + civil) }
}

/** Le ciel d'un instant : la nuit, le matin (jusqu'à 10 h au moins), le jour, le crépuscule. Fuseau inconnu : à l'heure
 *  de la montre. */
export function cielDe(d: Date, lieu: Lieu | null): Ciel {
  const h = d.getHours()
  if (!lieu) return h >= 6 && h < 10 ? 'matin' : h >= 10 && h < 18 ? 'jour' : h >= 18 && h < 21 ? 'soir' : 'nuit'
  const s = soleil(d, lieu)
  const t = d.getTime()
  if (t < s.aube || t >= s.nuit) return 'nuit'
  if (t < s.midi) return h < 10 || t < s.lever + APRES_LEVER ? 'matin' : 'jour'
  return t >= s.coucher - AVANT_COUCHER ? 'soir' : 'jour'
}
