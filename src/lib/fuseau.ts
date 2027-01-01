// En voyage : l'heure d'ici et l'heure de la maison (Elisa, 26 déc. : « si la personne est en vacances en Thaïlande, est-ce que
// ça suit ? », puis « tu sembles ne plus être sur le même fuseau horaire »). Un rendez-vous est un instant : chaque téléphone
// l'écrit à l'heure de là où il est. Ce qui manquait : savoir qu'on est ailleurs, lire l'heure de la maison à côté, et noter
// une heure de la maison depuis l'autre bout du monde. Tout se passe sur ce téléphone, rien ne change dans la base.
import { autreJour, enVille, heureLocale, langueDite } from '../langues/dates'
import { fuseauDici } from './nuits'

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
const morceaux = (zone: string, d: Date) => {
  let f = formats.get(zone)
  if (!f) formats.set(zone, (f = new Intl.DateTimeFormat('en-GB', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' })))
  return Object.fromEntries(f.formatToParts(d).map((x) => [x.type, Number(x.value)]))
}
/** Le décalage d'un fuseau avec l'heure universelle à un instant, en minutes (Paris l'hiver : 60). Inconnu : null. */
export function decalage(zone: string, d: Date): number | null {
  try {
    const p = morceaux(zone, d)
    return Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - Math.floor(d.getTime() / 60000) * 60000) / 60000)
  } catch {
    return null
  }
}
/** Un instant, écrit avec le jour et l'heure qu'il est dans un fuseau (inconnu : ceux d'ici). */
export function lireA(d: Date, zone: string | null | undefined): Date {
  if (!zone || Number.isNaN(d.getTime())) return d
  try {
    const p = morceaux(zone, d)
    return new Date(p.year, p.month - 1, p.day, p.hour, p.minute)
  } catch {
    return d
  }
}

export type Ailleurs = { ici: string; maison: string }
/** Où est la maison, d'après ce téléphone (Siri l'apprend : src/lib/siri.ts) ; trouvée par src/lib/ouEstLaMaison.ts. */
export const fuseauPerso = () => lire(CLE_MAISON)
/** Celui de la maison ouverte (families.fuseau). Dans plusieurs maisons Nidoo, l'une à Paris et l'autre au Maroc, chacune a le sien :
 *  avant, la seconde prenait l'heure de la première (l'audit du 28 déc.). */
let deFamille: string | null = null, aPlusieurs = false
export const mettreFuseau = (zone: string | null, plusieurs: boolean) => { deFamille = zone && decalage(zone, new Date()) !== null ? zone : null; aPlusieurs = plusieurs }
/** L'heure à laquelle la base compte la journée de cette maison (supabase/migrations/20261228230000_fuseau_maison.sql). */
export const fuseauFamille = () => deFamille ?? 'Europe/Paris'
export const fuseauMaison = () => (aPlusieurs && deFamille) || fuseauPerso()
export const garderMaison = (zone: string) => ecrire(CLE_MAISON, zone)
/** Loin de la maison, à une autre heure qu'elle (Madrid est à l'heure de Paris : rien à dire) ; null : à la maison. */
export function ailleurs(now = new Date(), ici = fuseauDici(), maison = fuseauMaison()): Ailleurs | null {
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
  Bucharest: 'Bucarest', Damascus: 'Damas', Riyadh: 'Riyad', Kuwait: 'Koweït', Baghdad: 'Bagdad', Manila: 'Manille', Nicosia: 'Nicosie', Santo_Domingo: 'Saint-Domingue',
}
/** Une île, un pays : « en Martinique », « à La Réunion », « aux Maldives ». */
const LIEUX: Record<string, [string, string]> = {
  Martinique: ['Martinique', 'en Martinique'], Guadeloupe: ['Guadeloupe', 'en Guadeloupe'], Reunion: ['La Réunion', 'à La Réunion'], Mauritius: ['Maurice', 'à Maurice'], Tahiti: ['Tahiti', 'à Tahiti'],
  Maldives: ['Maldives', 'aux Maldives'], Cairo: ['Le Caire', 'au Caire'], Havana: ['La Havane', 'à La Havane'], Canary: ['Canaries', 'aux Canaries'], Azores: ['Açores', 'aux Açores'], Madeira: ['Madère', 'à Madère'], Mayotte: ['Mayotte', 'à Mayotte'],
  Makassar: ['Bali', 'à Bali'],
}
const cleVille = (zone: string) => zone.split('/').pop() ?? zone
/** « Bangkok », « Montréal », « New York » */
export const villeDe = (zone: string) => LIEUX[cleVille(zone)]?.[0] ?? VILLES[cleVille(zone)] ?? cleVille(zone).replace(/_/g, ' ')
/** Son nom dans la langue de l'appli (l'anglais garde celui du fuseau : « Brussels » ; les autres passent par le dictionnaire). */
export const villeDite = (zone: string) => (langueDite() === 'en' ? cleVille(zone).replace(/_/g, ' ') : villeDe(zone))
/** « à Bangkok », « en Martinique » */
export const aVille = (zone: string) => enVille(villeDe(zone), cleVille(zone).replace(/_/g, ' ')) ?? LIEUX[cleVille(zone)]?.[1] ?? `à ${villeDe(zone)}`

/** Une heure écrite (« 10:00 », le 5 janvier) dans un fuseau : son instant. Au changement d'heure compris. */
export function instantA(jour: string, heure: string, zone: string): Date {
  const naif = Date.parse(`${jour}T${heure}:00Z`)
  if (Number.isNaN(naif)) return new Date(NaN)
  const un = naif - (decalage(zone, new Date(naif)) ?? 0) * 60000
  return new Date(naif - (decalage(zone, new Date(un)) ?? 0) * 60000)
}

const deux = (n: number) => String(n).padStart(2, '0')
/** Le retour de lireA : ce jour et cette heure-là, dans ce fuseau. */
export const ecrireA = (d: Date, zone: string) => instantA(`${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}`, `${deux(d.getHours())}:${deux(d.getMinutes())}`, zone)

const hm = (d: Date) => heureLocale(d.getHours(), d.getMinutes()) ?? `${d.getHours()}h${String(d.getMinutes()).padStart(2, '0')}`
const jourDe = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())
/** L'instant, écrit à l'heure de la maison quand on est ailleurs ; sinon tel quel. */
export const aLaMaison = (d: Date, loin = ailleurs()) => (loin ? lireA(d, loin.maison) : d)
/** « 14h00 à Paris », « 19h00 la veille à Paris » : la même heure, vue de l'autre endroit. */
export function vuDe(d: Date, zone: string, lu = d): string {
  const la = lireA(d, zone), ecart = Math.round((jourDe(la) - jourDe(lu)) / 86400000)
  return `${hm(la)}${autreJour(ecart) ?? (ecart < 0 ? ' la veille' : ecart > 0 ? ' le lendemain' : '')} ${aVille(zone)}`
}
/** À la suite d'une heure, la même vue d'ailleurs : « (14h00 à Paris) ». D'ailleurs, c'est la maison quand on en est loin, et là
 *  où l'événement a été noté (`de`) : la famille restée à Paris lit « 14h00 (20h00 à Bangkok) » (Elisa, 26 déc. : « est-ce que les
 *  personnes voient à quelle heure aussi l'événement ? »). À la même heure qu'ici ce jour-là : rien. */
export function aussiMaison(d: Date, de?: string | null, loin = ailleurs(), ici = fuseauDici()): string {
  if (!ici || Number.isNaN(d.getTime())) return ''
  const vus = new Set([decalage(ici, d)]), dits: string[] = []
  for (const zone of [loin?.maison, de]) {
    const n = zone ? decalage(zone, d) : null
    if (n === null || vus.has(n)) continue
    vus.add(n)
    dits.push(vuDe(d, zone!))
  }
  return dits.length ? ` (${dits.join(', ')})`.replace(/ (?=[^(])/g, '\u00a0').replace(/,\u00a0/g, ', ').replace(/(lendemain|veille)\u00a0/g, '$1 ') : ''
}
/** L'horloge d'un événement qui revient : celle de là où il a été noté, sinon celle de la maison. Le judo de 14 h à Paris reste à
 *  14 h à Paris toute l'année ; à Bangkok, où l'heure ne change pas au printemps, il passe de 20 h à 19 h. null : l'heure d'ici. */
export function horlogeDe(de?: string | null, loin = ailleurs(), ici = fuseauDici()): string | null {
  const zone = de && decalage(de, new Date()) !== null ? de : loin?.maison
  return zone && zone !== ici ? zone : null
}

/** Le vrai jour d'une journée entière (Elisa, 26 déc. : un anniversaire noté à Paris le 27 se lisait le 26 à Tahiti). Elle est
 *  rangée comme un instant : 9 h du matin là où on l'a notée. Lue de très loin, elle changeait de jour. Notée d'ici, l'heure le
 *  dit : on la croit. Sinon, l'heure universelle suffit : 20 h et plus, c'est déjà le lendemain de l'autre côté de la Terre.
 *  (Minuit ici ne dit rien, l'essai international du 1er janv. : 9 h à Los Angeles, c'est minuit à Manille ou à Hanoï, et
 *  l'anniversaire y passait au lendemain. Tout s'écrit à 9 h, même ce qui vient du calendrier de l'iPhone.) */
export function vraiJour(iso: string): { a: number; m: number; j: number } {
  const d = new Date(iso)
  if (d.getMinutes() === 0 && d.getHours() === 9) return { a: d.getFullYear(), m: d.getMonth(), j: d.getDate() }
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
