// Comment Siri dit un jour, une heure, une liste. Écrit à la main : l'iPhone lit ceci sans page (siriCerveau.ts), on ne compte pas
// sur ses réglages de langue.
import { heureLocale } from '../langues/dates'
import { aVille, decalage, lireA } from './fuseau'

export const NB = '\u00a0'
/** (« iPhone », « eBay » : la majuscule est déjà où il faut) */
export const majuscule = (t: string) => (t && !/^[a-zé][A-Z]/.test(t) ? t[0].toLocaleUpperCase('fr-FR') + t.slice(1) : t)
/** (« AirPods » et « LEGO » gardent leurs lettres) */
export const minuscule = (t: string) => (/^\S*[a-zà-ÿ][A-ZÀ-Ý]/.test(t) ? t : /^[A-ZÀ-Ý][a-zà-ÿ'’]/.test(t) || /^[ÀÂÉÈÊÎÔŒ][a-zà-ÿ]/.test(t) ? t[0].toLocaleLowerCase('fr-FR') + t.slice(1) : t)
export const liste = (l: string[]) => (l.length < 2 ? l[0] ?? '' : `${l.slice(0, -1).join(', ')} et ${l[l.length - 1]}`)

const deux = (n: number) => String(n).padStart(2, '0')
export const jourISO = (d: Date) => `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}`
export const deISO = (v: string) => { const [a, m, j] = v.split('-').map(Number); return new Date(a, m - 1, j) }
export const heureISO = (d: Date) => `${deux(d.getHours())}:${deux(d.getMinutes())}`
export const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi']
export const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']

/** Dans combien de jours (négatif : passé). */
export const ecartJours = (v: string, now: Date) => Math.round((deISO(v).getTime() - deISO(jourISO(now)).getTime()) / 864e5)
/** « demain », « samedi », « mardi 12 janvier », « le 3 mars 2028 » : comme on le dit. */
export function jourDit(v: string, now: Date): string {
  const d = deISO(v), ecart = ecartJours(v, now)
  if (ecart === 0) return 'aujourd’hui'
  if (ecart === 1) return 'demain'
  if (ecart === 2) return 'après-demain'
  const date = `${JOURS[d.getDay()]} ${d.getDate() === 1 ? '1er' : d.getDate()} ${MOIS[d.getMonth()]}`
  return ecart > 330 || ecart < -330 ? `${date} ${d.getFullYear()}` : date
}
export const heureDite = (h: string) => heureLocale(+h.slice(0, 2), +h.slice(3, 5)) ?? `${Number(h.slice(0, 2))}${NB}h${h.slice(3) === '00' ? '' : `${NB}${h.slice(3)}`}`

/** « à 10 h » ; l'heure d'un autre endroit, ou en voyage : les deux, « à 10 h à Paris, 16 h ici » (Elisa, 26 déc.). `zone` : le fuseau
 *  de l'heure dite. */
export function aHeure(heure: string, le: Date, zone: string | null, ici: string | null, maison: string | null): string {
  const dite = `à ${heureDite(heure)}`
  if (!ici) return dite
  const autre = zone && decalage(zone, le) !== decalage(ici, le) ? ici : maison && decalage(maison, le) !== decalage(ici, le) ? maison : null
  if (!autre) return dite
  const la = lireA(le, autre), dit = lireA(le, zone ?? ici)
  const ecart = Date.UTC(la.getFullYear(), la.getMonth(), la.getDate()) - Date.UTC(dit.getFullYear(), dit.getMonth(), dit.getDate())
  return `${dite} ${autre === ici ? aVille(zone!) : 'ici'}, ${heureDite(heureISO(la))}${ecart < 0 ? ' la veille' : ecart > 0 ? ' le lendemain' : ''} ${autre === ici ? 'ici' : aVille(autre)}`
}
/** « Dentiste », entre guillemets, sans que le nom s'en sépare. */
export const LE_TITRE = (t: string) => `«${'\u00a0'}${t}${'\u00a0'}»`
