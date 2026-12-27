// Les recettes dans la langue des réglages (Elisa, 27 déc. : « Pareil pour étapes recettes ») : les étapes et les astuces de
// recettes.tsv, à part des autres textes. Le français reste la référence (le feu, le four, les minuteurs et les quantités s'y
// lisent, lib/etapes) ; ici, seulement ce qui s'affiche, se dit à voix haute et s'imprime. Une recette ajoutée par la famille
// reste dans ses mots.
import { enPlus, langue, tr, type Langue } from './parole'
import type { Dico } from './moteur'
import { duree } from '../lib/etapes'

const TEXTES: Record<Exclude<Langue, 'fr'>, () => Promise<{ default: Dico }>> = {
  en: () => import('virtual:recettes/en'),
  es: () => import('virtual:recettes/es'),
  pt: () => import('virtual:recettes/pt'),
  it: () => import('virtual:recettes/it'),
  de: () => import('virtual:recettes/de'),
}
let mots: Map<string, string> | null = null
/** Chargées avec la langue, avant l'affichage. Sans elles (hors ligne sur le site), les recettes restent en français. */
export const chargerRecettes = async (l: Langue) => {
  mots = l === 'fr' ? null : await TEXTES[l]().then((m) => new Map(Object.entries(m.default)), () => null)
}
enPlus(chargerRecettes)

const cle = (t: string) => t.replace(/[\s\u00a0\u202f]+/g, ' ').replace(/’/g, "'").trim()
/** « 1h30 », « 10 à 12 min », « 1h30 à 2h », « 45 min à 1h15 », « 1 à 2h », « 200 °C » : écrits comme en français dans les cinq langues. */
const DUREE = /(\d+(?:h(?:\d{2})?|\smin)?\sà\s\d+(?:h(?:\d{2})?|\smin)\b|\d+(?:h(?:\d{2})?|\smin)\b|\d+\s°C)/
const A: Record<Langue, string> = { fr: ' à ', en: ' to ', es: ' a ', pt: ' a ', it: '-', de: ' bis ' }
const MOTS: Record<Langue, [string, string, string, string, string]> = {
  fr: ['heure', 'heures', 'minute', 'minutes', 'degrés'], en: ['hour', 'hours', 'minute', 'minutes', 'degrees'], es: ['hora', 'horas', 'minuto', 'minutos', 'grados'],
  pt: ['hora', 'horas', 'minuto', 'minutos', 'graus'], it: ['ora', 'ore', 'minuto', 'minuti', 'gradi'], de: ['Stunde', 'Stunden', 'Minute', 'Minuten', 'Grad'],
}
/** Une durée d'une recette, dans la langue : « 1h30 à 2h » → « 1 h 30 min to 2 h » ; à voix haute, en toutes lettres. */
export function dureeDite(t: string, voix = false): string {
  const l = langue()
  if (l === 'fr') return t
  const [H, HS, M, MS, C] = MOTS[l], h = (n: string) => (voix ? ` ${n === '1' ? H : HS}` : l === 'de' ? '\u00a0Std.' : '\u00a0h'), m = (n: string) => (voix ? ` ${n === '1' ? M : MS}` : l === 'de' ? '\u00a0Min.' : '\u00a0min')
  return t.split(/\sà\s/).map((x) => {
    const d = /^(\d+)h(\d{2})?$/.exec(x), min = /^(\d+)\smin$/.exec(x), c = /^(\d+)\s°C$/.exec(x)
    return d ? `${d[1]}${h(d[1])}${d[2] ? ` ${Number(d[2])}${m(String(Number(d[2])))}` : ''}` : min ? `${min[1]}${m(min[1])}` : c ? (voix ? `${c[1]} ${C}` : `${c[1]}\u00a0°C`) : x
  }).join(A[l] === '-' && voix ? ' a ' : A[l])
}
/** Des minutes, comme elles s'écrivent dans la langue : « 1h30 », « 1 h 30 min », « 1 Std. 30 Min. ». */
export const dureeVue = (min: number) => dureeDite(duree(min))
/** La même au milieu d'un cadran : une fourchette sur deux lignes (« 2 h- / 2 h 30 min »), l'allemand aussi (« 1 Std. / 15 Min. »). */
export function dureeEnLignes(t: string): string {
  const [a, b] = t.split(/\sà\s/).map((x) => dureeDite(x))
  return b ? `${/\d$/.test(a) ? dureeDite(t) : `${a}${A[langue()].trimEnd()}\n${b}`}` : langue() === 'de' ? a.replace('Std. ', 'Std.\n') : a
}
const connue = (t: string) => mots?.get(cle(t)) ?? null
/** (« … 5 Min. » en fin de phrase : un seul point) */
const point = (t: string) => t.replace(/(Std|Min)\.\./g, '$1.')
const entier = (t: string) => t.replace(/[[\]]/g, '')

/** Une étape ou une astuce en morceaux, ses durées à part (elles s'écrivent en gras) ; null : on ne la connaît pas (en français, ou
 *  écrite par la famille), elle s'affiche comme elle est. */
export function morceaux(t: string): { t: string; gras: boolean }[] | null {
  const d = connue(t)
  if (d === null) return null
  const l = entier(d).replace(/'/g, '’').split(DUREE).map((x, i) => ({ t: i % 2 ? dureeDite(x) : x, gras: i % 2 === 1 }))
  return l.map((x, i) => (!x.gras && i && /\.$/.test(l[i - 1].t) ? { ...x, t: x.t.replace(/^\./, '') } : x)).filter((x) => x.t)
}
/** La même, d'un seul tenant : pour un lecteur d'écran, un résumé, la voix. */
export function etapeDite(t: string, voix = false): string {
  const d = connue(t)
  return d === null ? t : point(entier(d).replace(/'/g, '’').split(DUREE).map((x, i) => (i % 2 ? dureeDite(x, voix) : x)).join(''))
}
/** L'étape sans sa durée, déjà en grand au-dessus : « Bake. » (`sans` : la même, en français, lib/etapes). */
export function etapeSans(t: string, sans: string): string {
  const d = connue(t)
  if (d === null) return sans
  const s = d.replace(/ \[[^\]]*[^\] ]\]|\[[^\]]*\]/g, '').replace(/'/g, '’').trim()
  return point((s.charAt(0).toUpperCase() + s.slice(1)).split(DUREE).map((x, i) => (i % 2 ? dureeDite(x) : x)).join(''))
}
/** La première phrase à voix haute, avec le nom de la recette (dans ses mots, si la famille l'a ajoutée). */
const AVANT: Record<Langue, (n: string) => string> = {
  fr: (n) => `Avant de commencer, prépare tes ingrédients pour ${n}.`,
  en: (n) => `Before you start, get your ingredients ready for ${n}.`,
  es: (n) => `Antes de empezar, prepara tus ingredientes para ${n}.`,
  pt: (n) => `Antes de começar, prepare seus ingredientes para ${n}.`,
  it: (n) => `Prima di iniziare, prepara gli ingredienti per ${n}.`,
  de: (n) => `Bevor du anfängst, leg deine Zutaten bereit für ${n}.`,
}
export const avantDeCuisiner = (nom: string) => AVANT[langue()](direAussi(nom))
/** Ce qui s'ajoute autour, à voix haute (« Il te faut : », le nom d'un ingrédient, sa quantité). */
export const direAussi = (t: string) => (langue() === 'fr' ? t : tr(t))
