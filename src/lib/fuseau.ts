// En voyage : l'heure d'ici et l'heure de la maison (Elisa, 26 déc. : « si la personne est en vacances en Thaïlande, est-ce que
// ça suit ? », puis « tu sembles ne plus être sur le même fuseau horaire »). Un rendez-vous est un instant : chaque téléphone
// l'écrit à l'heure de là où il est. Ce qui manquait : savoir qu'on est ailleurs, lire l'heure de la maison à côté, et noter
// une heure de la maison depuis l'autre bout du monde. Tout se passe sur ce téléphone, rien ne change dans la base.
import ZONES from './fuseaux.json'
import { aLHeureDe, fuseauDici } from './nuits'

const CLE_MAISON = 'nidoo.fuseau.maison'
const CLE_VU = 'nidoo.fuseau.vu'
/** Le changement se sait partout : la liste, l'accueil et le formulaire relisent. */
export const EVT_FUSEAU = 'nidoo:fuseau'

const memoire: Record<string, string | null | undefined> = {}
function lire(cle: string): string | null {
  if (memoire[cle] === undefined) {
    try { memoire[cle] = localStorage.getItem(cle) } catch { memoire[cle] = null }
  }
  return memoire[cle] ?? null
}
function ecrire(cle: string, v: string | null) {
  memoire[cle] = v
  try {
    if (v) localStorage.setItem(cle, v)
    else localStorage.removeItem(cle)
  } catch { /* il vaut pour cette fois */ }
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(EVT_FUSEAU))
}

const formats = new Map<string, Intl.DateTimeFormat>()
/** Le décalage d'un fuseau avec l'heure universelle à un instant, en minutes (Paris l'hiver : 60). Inconnu : null. */
export function decalage(zone: string, d: Date): number | null {
  try {
    let f = formats.get(zone)
    if (!f) formats.set(zone, (f = new Intl.DateTimeFormat('en-GB', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' })))
    const p = Object.fromEntries(f.formatToParts(d).map((x) => [x.type, Number(x.value)]))
    return Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - Math.floor(d.getTime() / 60000) * 60000) / 60000)
  } catch {
    return null
  }
}

/** Le fuseau dont la ville est la plus proche d'une adresse (la maison de la famille, sur la Carte). */
export function fuseauPres({ lat, lon }: { lat: number; lon: number }): string | null {
  let mieux: string | null = null, min = Infinity
  const c = Math.cos((lat * Math.PI) / 180)
  for (const [region, villes] of Object.entries(ZONES as Record<string, string>)) {
    for (const v of villes.split('|')) {
      const [nom, la, lo] = v.split(' ')
      const dx = ((((lon - Number(lo) + 540) % 360) - 180) * c), dy = lat - Number(la)
      const d = dx * dx + dy * dy
      if (d < min) { min = d; mieux = `${region}/${nom}` }
    }
  }
  return mieux
}

/** La première fois, on retient où est la maison : l'adresse « Maison » de la famille si ce téléphone en est loin (l'appli
 *  arrive pendant le voyage), sinon là où il est. Ensuite, elle ne change que si on le dit. */
export function retenirMaison(endroits: readonly { nom: string; lat: number; lon: number }[] = [], ici = fuseauDici(), now = new Date()) {
  if (lire(CLE_MAISON) || !ici) return
  const la = endroits.find((e) => e.nom.trim().toLowerCase() === 'maison')
  const pres = la && Number.isFinite(la.lat) && Number.isFinite(la.lon) ? fuseauPres(la) : null
  ecrire(CLE_MAISON, pres && decalage(pres, now) !== null && decalage(pres, now) !== decalage(ici, now) ? pres : ici)
}

export type Ailleurs = { ici: string; maison: string }
/** Loin de la maison, à une autre heure qu'elle (Madrid est à l'heure de Paris : rien à dire) ; null : à la maison. */
export function ailleurs(now = new Date(), ici = fuseauDici()): Ailleurs | null {
  const maison = lire(CLE_MAISON)
  if (!maison || !ici || maison === ici) return null
  const a = decalage(ici, now), b = decalage(maison, now)
  return a === null || b === null || a === b ? null : { ici, maison }
}
/** Où on en est, en un mot : ce qui l'affiche se redessine quand il change. */
export const etatFuseau = () => { const a = ailleurs(); return a ? `${a.ici}|${a.maison}` : '' }

/** Le message a été lu pour cet endroit : il ne revient pas à chaque ouverture. De retour à la maison, on oublie (le prochain
 *  voyage le redira). */
export const dejaDit = (a: Ailleurs) => lire(CLE_VU) === `${a.ici}|${a.maison}`
export const direVu = (a: Ailleurs) => ecrire(CLE_VU, `${a.ici}|${a.maison}`)
export const oublierVu = () => { if (lire(CLE_VU)) ecrire(CLE_VU, null) }
/** « J'habite ici maintenant » */
export function maisonIci() {
  const ici = fuseauDici()
  if (!ici) return
  ecrire(CLE_VU, null)
  ecrire(CLE_MAISON, ici)
}

const VILLES: Record<string, string> = {
  Algiers: 'Alger', Athens: 'Athènes', Brussels: 'Bruxelles', Cairo: 'Le Caire', Cayenne: 'Cayenne', Copenhagen: 'Copenhague', Havana: 'La Havane', Ho_Chi_Minh: 'Hô Chi Minh-Ville',
  Saigon: 'Hô Chi Minh-Ville', Jakarta: 'Jakarta', Jerusalem: 'Jérusalem', Kolkata: 'Delhi', Calcutta: 'Delhi', Lisbon: 'Lisbonne', London: 'Londres', Mexico_City: 'Mexico', Montreal: 'Montréal',
  Moscow: 'Moscou', Noumea: 'Nouméa', Seoul: 'Séoul', Singapore: 'Singapour', Tehran: 'Téhéran', Warsaw: 'Varsovie', Vienna: 'Vienne', Rome: 'Rome', Dubai: 'Dubaï', Beirut: 'Beyrouth', Sao_Paulo: 'São Paulo',
  Addis_Ababa: 'Addis-Abeba', Kathmandu: 'Katmandou', Katmandu: 'Katmandou', Shanghai: 'Shanghai', Maldives: 'Maldives', Reykjavik: 'Reykjavik',
}
/** Une île, un pays : « en Martinique », « à La Réunion », « aux Maldives ». */
const LIEUX: Record<string, [string, string]> = {
  Martinique: ['Martinique', 'en Martinique'], Guadeloupe: ['Guadeloupe', 'en Guadeloupe'], Reunion: ['La Réunion', 'à La Réunion'], Mauritius: ['Maurice', 'à Maurice'], Tahiti: ['Tahiti', 'à Tahiti'],
  Maldives: ['Maldives', 'aux Maldives'], Cairo: ['Le Caire', 'au Caire'], Havana: ['La Havane', 'à La Havane'], Canary: ['Canaries', 'aux Canaries'], Azores: ['Açores', 'aux Açores'], Madeira: ['Madère', 'à Madère'], Mayotte: ['Mayotte', 'à Mayotte'],
}
const cleVille = (zone: string) => zone.split('/').pop() ?? zone
/** « Bangkok », « Montréal », « New York » */
export const villeDe = (zone: string) => LIEUX[cleVille(zone)]?.[0] ?? VILLES[cleVille(zone)] ?? cleVille(zone).replace(/_/g, ' ')
/** « à Bangkok », « en Martinique » */
export const aVille = (zone: string) => LIEUX[cleVille(zone)]?.[1] ?? `à ${villeDe(zone)}`

/** Une heure écrite (« 10:00 », le 5 janvier) dans un fuseau : son instant. Au changement d'heure compris. */
export function instantA(jour: string, heure: string, zone: string): Date {
  const naif = Date.parse(`${jour}T${heure}:00Z`)
  if (Number.isNaN(naif)) return new Date(NaN)
  const un = naif - (decalage(zone, new Date(naif)) ?? 0) * 60000
  return new Date(naif - (decalage(zone, new Date(un)) ?? 0) * 60000)
}

const hm = (d: Date) => `${d.getHours()}h${String(d.getMinutes()).padStart(2, '0')}`
const jourDe = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())
/** L'instant, écrit à l'heure de la maison quand on est ailleurs ; sinon tel quel. */
export const aLaMaison = (d: Date, loin = ailleurs()) => (loin ? aLHeureDe(d, loin.maison) : d)
/** « 14h00 à Paris », « 19h00 la veille à Paris » : la même heure, vue de l'autre endroit. */
export function vuDe(d: Date, zone: string, lu = d): string {
  const la = aLHeureDe(d, zone), ecart = Math.round((jourDe(la) - jourDe(lu)) / 86400000)
  return `${hm(la)}${ecart < 0 ? ' la veille' : ecart > 0 ? ' le lendemain' : ''} ${aVille(zone)}`
}
/** À la suite d'une heure, en voyage : « (14h00 à Paris) ». À la maison, ou à la même heure qu'elle ce jour-là : rien. */
export function aussiMaison(d: Date, loin = ailleurs()): string {
  if (!loin || decalage(loin.ici, d) === decalage(loin.maison, d)) return ''
  return ` (${vuDe(d, loin.maison)})`.replace(/ (?=[^(])/g, '\u00a0')
}

/** Le vrai jour d'une journée entière (Elisa, 26 déc. : un anniversaire noté à Paris le 27 se lisait le 26 à Tahiti). Elle est
 *  rangée comme un instant : 9 h du matin (ou minuit, venue du calendrier de l'iPhone) là où on l'a notée. Lue de très loin,
 *  elle changeait de jour. Notée d'ici, l'heure le dit : on la croit. Sinon, l'heure universelle suffit : 20 h et plus, c'est
 *  déjà le lendemain de l'autre côté de la Terre. */
export function vraiJour(iso: string): { a: number; m: number; j: number } {
  const d = new Date(iso)
  if (d.getMinutes() === 0 && (d.getHours() === 9 || d.getHours() === 0)) return { a: d.getFullYear(), m: d.getMonth(), j: d.getDate() }
  const u = new Date(d.getTime() + (d.getUTCHours() >= 20 ? 86400000 : 0))
  return { a: u.getUTCFullYear(), m: u.getUTCMonth(), j: u.getUTCDate() }
}
/** Les journées entières remises à leur jour sur ce téléphone. Déjà au bon jour (le cas de tout le monde ou presque) : telles quelles. */
export function auVraiJour<E extends { starts_at: string; all_day: boolean }>(e: E): E {
  if (!e.all_day) return e
  const { a, m, j } = vraiJour(e.starts_at), d = new Date(e.starts_at)
  if (Number.isNaN(a) || (d.getFullYear() === a && d.getMonth() === m && d.getDate() === j)) return e
  return { ...e, starts_at: new Date(a, m, j, 9).toISOString() }
}
