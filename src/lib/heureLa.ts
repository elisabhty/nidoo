// L'heure d'un autre pays, pour la garde alternée (Elisa, 28 déc. : « gérer les parents vivant dans deux pays ou fuseaux horaires
// différents ») : un relais « à 18 h » est à 18 h là où il se fait. Pour le parent qui vit ailleurs, on compte les jours et les heures de
// là-bas, et on lui dit aussi les siennes.
import { decalage, instantA, lireA } from './fuseau'

export const fuseauConnu = (z: string | null | undefined): z is string => !!z && decalage(z, new Date()) !== null
const deux = (n: number) => String(n).padStart(2, '0')
const jour = (d: Date) => `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}`
/** Ce que montre une horloge là-bas, lu comme une heure d'ici (pour les calculs qui lisent l'heure du téléphone). */
export const horlogeLa = (d: Date, z: string | null | undefined): Date => (fuseauConnu(z) ? lireA(d, z) : d)
/** Le jour qu'il est là-bas, « AAAA-MM-JJ » (sans fuseau : ici). */
export const jourLa = (z: string | null | undefined, d = new Date()): string => jour(horlogeLa(d, z))
/** « UTC−5 », « UTC+5:30 », « UTC » */
export function utcDe(z: string, d: Date): string { const n = decalage(z, d) ?? 0, a = Math.abs(n); return n ? `UTC${n < 0 ? '−' : '+'}${Math.floor(a / 60)}${a % 60 ? `:${deux(a % 60)}` : ''}` : 'UTC' }
/** Ces deux fuseaux n'ont pas la même heure, au moins une partie de l'année (Paris et Bruxelles, si ; Paris et Lagos, l'été seulement). */
export const heuresDifferentes = (a: string | null | undefined, b: string | null | undefined, d = new Date()): boolean => fuseauConnu(a) && fuseauConnu(b) && a !== b && [0, 91, 182, 273].some((n) => { const x = new Date(d.getTime() + n * 86400000); return decalage(a, x) !== decalage(b, x) })
/** Un relais de là-bas, sur l'horloge d'ici : le jour (il peut changer) et l'heure. */
export function iciPour(j: string, heure: string, la: string, ici: string): { jour: string; heure: string } {
  const d = lireA(instantA(j, heure, la), ici)
  return { jour: jour(d), heure: `${deux(d.getHours())}:${deux(d.getMinutes())}` }
}
