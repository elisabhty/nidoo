// Convertir (Elisa, 27 déc. : « Rien n'est converti : si on change de monnaie, 12 € deviennent 12 £. Corrige »). Les taux viennent avec l'appli
// (scripts/taux.mjs, à chaque mise en ligne) : rien ne sort du téléphone, et ça marche sans réseau. C'est un repère : la banque a le sien.
import { DEVISES, devise } from './devise'
import T from './taux.json'

const POUR_UN_EURO: Record<string, number> = { ...T.taux, EUR: 1 }
/** « 1 € = 0,84 £ » ; null : on ne sait pas. */
export const taux = (de: string, vers: string): number | null => (POUR_UN_EURO[de] && POUR_UN_EURO[vers] ? POUR_UN_EURO[vers] / POUR_UN_EURO[de] : null)
/** Une monnaie sans centimes n'a que des montants ronds. */
export const sansCentimes = (d: string) => DEVISES[d]?.d === 0
/** En centièmes, dans l'autre monnaie ; jamais zéro (une dépense de 1 dong reste une dépense). */
export function convertir(c: number, de: string, vers = devise()): number {
  const t = taux(de, vers), u = sansCentimes(vers) ? 100 : 1
  return !t || de === vers || !c ? c : Math.sign(c) * Math.max(u, Math.round((Math.abs(c) * t) / u) * u)
}
/** « 27 décembre » */
export const jourDuTaux = () => new Date(`${T.jour}T12:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })

// ───── Le prix des courses ailleurs ─────
/** Ce que coûtent les mêmes courses, à côté de la France (1), au taux de change : le niveau des prix alimentaires d'Eurostat (2025) en Europe et de
 *  la Banque mondiale (Programme de comparaison internationale, 2021) ailleurs ; la Nouvelle-Calédonie, de l'Isee (2022). Un seul nombre par
 *  monnaie : pour les francs CFA, entre Dakar, Abidjan et Bamako. Absente : comme en France. */
const COURSES: Record<string, number> = {
  GBP: 0.97, USD: 1.11, CAD: 1.18, CHF: 1.49, BRL: 0.74, MAD: 0.7, DZD: 0.55, TND: 0.61, XOF: 0.69, XAF: 0.7, XPF: 1.78, KMF: 1.25, MGA: 0.52, EGP: 0.34, LBP: 0.9, ILS: 1.54, TRY: 0.77, DKK: 1.12, SEK: 0.98, NOK: 1.32,
  PLN: 0.81, RON: 0.77, RUB: 0.5, CNY: 0.96, JPY: 1.12, INR: 0.44, VND: 0.62, AUD: 1.18, NZD: 0.99, ZAR: 0.71, SGD: 1.16, MXN: 0.96, ARS: 0.62, COP: 0.88, CLP: 0.9, PEN: 0.93, UYU: 1.37, AOA: 0.65, MZN: 0.62, CVE: 0.75,
  CDF: 0.8, GNF: 0.72, CZK: 0.87, HUF: 0.93, UAH: 0.54,
}
/** Un prix de courses en France (en euros), tel qu'on le paierait ici, en centièmes ; au-dessus de 100, deux chiffres suffisent : « 1 100 F CFA ». */
export function prixIci(euros: number, d = devise()): number {
  if (d === 'EUR') return Math.round(euros * 100)
  const x = euros * (taux('EUR', d) ?? 1) * (COURSES[d] ?? 1)
  if (x < 100 && !sansCentimes(d)) return Math.round(x * 100)
  const pas = 10 ** Math.max(0, Math.floor(Math.log10(Math.max(1, x))) - 1)
  return Math.round(x / pas) * pas * 100
}
/** Un plafond rond : « Moins de 2 € », « Moins de 900 F CFA », « Moins de 15 DH ». */
export function plafondIci(euros: number, d = devise()): number {
  if (d === 'EUR') return euros * 100
  // (arrondi au-dessus : une recette à £1.63 est bien « moins de £1.70 »)
  const x = euros * (taux('EUR', d) ?? 1) * (COURSES[d] ?? 1), pas = x < 10 && !sansCentimes(d) ? 0.1 : 10 ** Math.floor(Math.log10(Math.max(1, x))) / 2
  return Math.round(Math.ceil(x / pas - 1e-9) * pas * 100)
}
