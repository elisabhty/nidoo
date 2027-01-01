// La quantité d'un biberon, en millilitres ou en onces. Dans la base, toujours en millilitres. Pur ;
// l’unité choisie sur ce téléphone est dans lib/uniteBiberon.ts.
import { virgule } from '../langues/dates'

export type UniteBiberon = 'ml' | 'oz'
/** Une once vaut 30 ml, comme sur les biberons eux-mêmes (« 4 oz / 120 ml »), et pas 29,57 : on relit toujours ce qu'on a écrit. */
const ML_PAR_ONCE = 30
/** Ce que la base accepte (nuit_reveils.ml). */
const MAX = 9999

/** Ce qu'on a choisi ; sinon, des onces aux États-Unis (et là où l'on paie en dollars comme eux), des millilitres partout ailleurs. */
export const uniteParDefaut = (choix: string | null, monnaie: string): UniteBiberon => (choix === 'ml' || choix === 'oz' ? choix : monnaie === 'USD' ? 'oz' : 'ml')

/** Le nombre seul : « 120 », « 4 », « 3,5 ». */
export const chiffresBiberon = (ml: number, u: UniteBiberon) => (u === 'ml' ? String(ml) : String(Math.round((ml / ML_PAR_ONCE) * 10) / 10).replace('.', virgule()))
/** « 120 ml », « 3,5 oz » : jamais coupé en bout de ligne. */
export const quantiteDite = (ml: number, u: UniteBiberon) => `${chiffresBiberon(ml, u)}\u00a0${u}`

/** Ce qu'on garde de ce qui est tapé : des chiffres, et une décimale pour les onces. */
export const saisieBiberon = (t: string, u: UniteBiberon) => (u === 'ml' ? t.replace(/\D/g, '').slice(0, 4) : /^\d{0,2}(?:[.,]\d?)?/.exec(t.replace(/[^\d.,]/g, ''))![0])
/** En millilitres ; null : rien d'écrit, ou zéro. */
export function mlEcrits(t: string, u: UniteBiberon): number | null {
  const n = Number(t.replace(',', '.'))
  return n > 0 ? Math.min(MAX, Math.round(u === 'oz' ? n * ML_PAR_ONCE : n)) || null : null
}
/** On change d'unité avec un nombre déjà tapé. « 120 » ml devient 4 oz ; mais « 4 », c'était déjà des onces : il reste 4. */
export function mlEnChangeant(t: string, de: UniteBiberon, vers: UniteBiberon): number | null {
  const n = Number(t.replace(',', '.'))
  return mlEcrits(t, n > 0 && (de === 'ml' ? n <= 12 : n > 12) ? vers : de)
}
