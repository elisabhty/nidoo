// L'appli comprend les fautes (Elisa, 3 déc. : « il faut que l'app soit intelligente : une faute d'orthographe, une
// erreur de frappe, elle capte direct ; au lieu de fromage râpe, mettre fromage râpé et fusionner tout »).
// Les mêmes règles partout (les courses, les tâches, les catégories de l'agenda, les recettes) :
// • on compare des formes « plates » : sans accents, sans majuscules, sans ponctuation (« Râpé » = « rape ») ;
// • une faute de frappe se pardonne mot par mot : une lettre en trop, en moins, changée, ou deux lettres inversées ;
//   aucune sur un mot de moins de 5 lettres (« riz » n'est pas « ris », « pain » n'est pas « bain »), sauf deux
//   lettres inversées (« lati » est « lait ») ; une jusqu'à 7 lettres ; deux au-delà ;
// • on ne corrige que si un seul mot connu ressemble autant : dans le doute, on laisse ce qu'on a écrit ;
// • un vrai mot n'est pas une faute (« magazine » n'est pas « margarine ») : vraisMots.ts.

import { VRAIS_MOTS } from './vraisMots'

/** Ce qui reste d'un nom quand on ne garde que ses lettres et ses chiffres, dans toutes les écritures (l'essai international du
 *  1er janv. : « حليب » et « خبز », « Молоко » et « Хлеб », ne laissaient rien, donc se ressemblaient tous, et la liste de courses n'en
 *  gardait qu'un). Les signes des autres écritures comptent (« が » n'est pas « か ») ; les voyelles de l'arabe, qu'on écrit ou pas, non. */
export const PAS_UNE_LETTRE = /[^\p{L}\p{M}\p{N} ]|[\u064b-\u065f\u0670\u0640]/gu
/** Un nom fait seulement d'émojis ou de signes (« 🍎 ») n'a pas de lettres : il ne se compare qu'à lui-même. */
export const nomNu = (propre: string, brut: string) => propre || brut.trim().toLowerCase()

/** Les lettres latines que l'accent ne dit pas (« Weißbrot » et « Weissbrot », « Smør », « Masło ») : ramenées aux nôtres. */
const SOEURS: Record<string, string> = { ß: 'ss', œ: 'oe', æ: 'ae', ø: 'o', ł: 'l', đ: 'd', ı: 'i', þ: 'th', ð: 'd' }
export const lettresSoeurs = (s: string) => s.replace(/[ßœæøłđıþð]/g, (x) => SOEURS[x])

/** Minuscules, sans accents ni ligatures, sans ponctuation : « Fromage Râpé ! » → « fromage rape ». */
export function plat(s: string): string {
  return lettresSoeurs(s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''))
    .replace(/['’\-_/]/g, ' ')
    .replace(PAS_UNE_LETTRE, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Le nombre de fautes de frappe entre deux mots (une lettre ajoutée, retirée, changée, ou deux lettres voisines
 *  inversées comptent chacune pour une). On arrête de compter au-delà de `max` (on renvoie max + 1). */
export function ecart(a: string, b: string, max = 3): number {
  if (a === b) return 0
  if (Math.abs(a.length - b.length) > max) return max + 1
  let avantAvant: number[] = []
  let avant = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    const ligne = [i]
    let mini = i
    for (let j = 1; j <= b.length; j++) {
      const cout = a[i - 1] === b[j - 1] ? 0 : 1
      let v = Math.min(avant[j] + 1, ligne[j - 1] + 1, avant[j - 1] + cout)
      // deux lettres voisines inversées : « lati » / « lait »
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, avantAvant[j - 2] + 1)
      ligne[j] = v
      mini = Math.min(mini, v)
    }
    if (mini > max) return max + 1
    avantAvant = avant
    avant = ligne
  }
  return avant[b.length]
}

/** Combien de fautes on pardonne à un mot de cette longueur. */
export const tolerance = (n: number) => (n < 5 ? 0 : n < 8 ? 1 : 2)

/** Deux lettres voisines inversées, et rien d'autre (« lati » / « lait »). */
const inversion = (a: string, b: string) => {
  if (a.length !== b.length || a.length < 3) return false
  const i = [...a].findIndex((c, k) => c !== b[k])
  return i >= 0 && i < a.length - 1 && a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2)
}

/** Les lettres doublées ramenées à une (« carrote » et « carotte » → « carote ») : la faute la plus courante. */
const sansDoubles = (s: string) => s.replace(/(.)\1+/g, '$1')

/** Les fautes entre deux mots (formes plates), si elles se pardonnent ; null sinon. Une lettre doublée ou pas
 *  (« carrote », « mozarella ») compte pour une seule faute, quel que soit le nombre de lettres en cause. */
export function fautesMot(a: string, b: string): number | null {
  if (a === b) return 0
  if (/\d/.test(a) || /\d/.test(b)) return null // « 2 » n'est pas « 3 »
  // une autre écriture : on n'a pas ses mots pour savoir si c'est une faute (« малина » la framboise, « калина » la viorne)
  if (/[^a-z]/.test(a) || /[^a-z]/.test(b)) return null
  const t = tolerance(Math.max(a.length, b.length))
  if (!t) return inversion(a, b) ? 1 : null
  const doubles = sansDoubles(a) !== a || sansDoubles(b) !== b ? ecart(sansDoubles(a), sansDoubles(b), t) + 1 : Infinity
  const e = Math.min(ecart(a, b, t), doubles)
  return e <= t ? e : null
}

/** Les fautes entre deux noms de plusieurs mots (formes plates), mot par mot ; null si un mot ne se pardonne pas. */
export function fautes(a: string, b: string): number | null {
  if (a === b) return 0
  const x = a.split(' ')
  const y = b.split(' ')
  if (x.length !== y.length) return null
  let total = 0
  for (let i = 0; i < x.length; i++) {
    const f = fautesMot(x[i], y[i])
    if (f === null) return null
    total += f
  }
  return total
}

/** Un mot de l'un est un vrai mot, et l'autre en a un différent à sa place : deux choses (« cartes » et « tartes »). */
export function autreMot(a: string, b: string): boolean {
  const x = a.split(' ')
  const y = b.split(' ')
  return x.length === y.length && x.some((m, i) => m !== y[i] && (VRAIS_MOTS.has(m) || VRAIS_MOTS.has(y[i])))
}

/** Le même nom, à quelques fautes de frappe près. */
export const presqueMeme = (a: string, b: string) => {
  const [x, y] = [nomNu(plat(a), a), nomNu(plat(b), b)]
  return fautes(x, y) !== null && !autreMot(x, y)
}

/** Parmi des candidats, celui qu'on a voulu écrire : le plus proche, s'il est seul à cette distance (deux candidats
 *  différents aussi proches : on ne choisit pas). `cleDe` : la forme plate d'un candidat ; `pareil` : deux candidats
 *  qui reviennent au même (deux façons d'écrire le même article). */
export function plusProche<T>(saisie: string, candidats: Iterable<T>, cleDe: (x: T) => string, pareil: (a: T, b: T) => boolean = (a, b) => a === b): T | null {
  const k = plat(saisie)
  if (!k) return null
  let meilleur: T | null = null
  let fautesMin = Infinity
  let doute = false
  for (const c of candidats) {
    const f = fautes(k, cleDe(c))
    if (f === null || f > fautesMin) continue
    if (f < fautesMin) {
      meilleur = c
      fautesMin = f
      doute = false
    } else if (meilleur !== null && !pareil(meilleur, c)) doute = true
  }
  return doute ? null : meilleur
}

/** Un vocabulaire de mots bien écrits (« râpé », « crème ») : chaque mot d'une saisie y reprend ses accents, et un mot
 *  mal tapé y trouve le bon (« frase » → « fraise »), s'il est seul à lui ressembler. Les mots de moins de 4 lettres
 *  ne changent pas (« a » peut être « à »). */
export class Vocabulaire {
  // (null : deux mots bien écrits qui ne diffèrent que par leurs accents, « pâte » et « pâté » : on n'en choisit aucun)
  private parForme = new Map<string, string | null>()
  private parLongueur = new Map<number, string[]>()

  constructor(textes: Iterable<string>) {
    for (const t of textes) {
      for (const mot of t.toLowerCase().split(/[\s'’\-,()/]+/)) {
        const k = plat(mot)
        if (k.length < 4 || /\d/.test(k)) continue
        const propre = mot.replace(/[^a-zà-ÿœæ]/g, '')
        if (this.parForme.has(k)) {
          if (this.parForme.get(k) !== propre) this.parForme.set(k, null)
          continue
        }
        this.parForme.set(k, propre)
        const l = this.parLongueur.get(k.length) ?? []
        l.push(k)
        this.parLongueur.set(k.length, l)
      }
    }
  }

  /** Le mot bien écrit, ou null si on ne sait pas (un nom propre, une marque…). `nomPropre` : on lui rend ses accents, mais
   *  on n'y cherche pas de faute de frappe (« Biscuits Prince », « Moules de Bouchot »). */
  mot(saisi: string, nomPropre = false): string | null {
    const k = plat(saisi)
    if (k.length < 4) return null
    if (this.parForme.has(k)) {
      const connu = this.parForme.get(k) ?? null
      // « truffé » n'est pas « truffe », ni « briochés » des « brioches » : ce qui finit par é est un autre mot
      return connu && /ée?s?$/i.test(saisi) && !/ée?s?$/.test(connu) ? null : connu
    }
    if (nomPropre || VRAIS_MOTS.has(k)) return null
    const proches: string[] = []
    for (let n = k.length - 2; n <= k.length + 2; n++) for (const x of this.parLongueur.get(n) ?? []) if (fautesMot(k, x) !== null) proches.push(x)
    if (!proches.length) return null
    const min = Math.min(...proches.map((x) => ecart(k, x, 3)))
    const meilleurs = proches.filter((x) => ecart(k, x, 3) === min)
    if (meilleurs.length !== 1) return null
    // le même mot au pluriel ou au singulier (« Disque dur », « Chaussons ») : il garde son nombre, et prend ses accents
    const bon = this.parForme.get(meilleurs[0]) ?? null
    if (bon && k === `${meilleurs[0]}s`) return `${bon}s`
    if (bon && meilleurs[0] === `${k}s`) return bon.slice(0, -1)
    return bon
  }

  /** Une saisie, mot par mot (la ponctuation et les petits mots ne bougent pas) ; la majuscule du début est gardée. */
  phrase(saisie: string): string {
    const out = saisie.replace(/[A-Za-zÀ-ÿŒœÆæ]+/g, (m, ou: number) => {
      const bon = this.mot(m, ou > 0 && /^[A-ZÀ-ÝŒ][a-zà-ÿœ]/.test(m))
      if (!bon || plat(bon) === plat(m) && bon.toLowerCase() === m.toLowerCase()) return m
      return m[0] === m[0].toUpperCase() && m[0] !== m[0].toLowerCase() ? bon.charAt(0).toUpperCase() + bon.slice(1) : bon
    })
    return out
  }
}
