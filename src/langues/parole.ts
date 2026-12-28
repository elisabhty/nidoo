// La langue de l'appli, sur ce téléphone : reconnue toute seule au premier lancement (celle de l'iPhone), changeable à
// l'accueil et dans Réglages › Langue. Chacun la sienne : dans une même maison, Papa peut lire en français et Mamie en
// portugais. Le moteur est dans moteur.ts, les textes dans textes/*.tsv.
import { traducteur, traduireProps, type Dico, type Langue, type Traducteur } from './moteur'
import { datesDites, heureLocale } from './dates'
import { apprendreNoms, sansMajuscule } from './majuscules'
import { paysReconnu } from '../lib/pays'

export { heureLocale }
export type { Langue }
/** Chaque langue dans ses propres mots. */
export const LANGUES: readonly { code: Langue; nom: string }[] = [
  { code: 'fr', nom: 'Français' },
  { code: 'en', nom: 'English' },
  { code: 'es', nom: 'Español' },
  { code: 'pt', nom: 'Português' },
  { code: 'it', nom: 'Italiano' },
  { code: 'de', nom: 'Deutsch' },
]
const CLE = 'nidoo.langue'
const connue = (c: string | null | undefined): Langue | null => LANGUES.find((l) => l.code === c)?.code ?? null

/** Là où l'on parle une des nôtres, quand le téléphone est dans une langue que NIDOO ne parle pas encore (l'arabe au Maroc). */
const DU_PAYS: Record<string, Langue> = Object.fromEntries((Object.entries({
  fr: 'FR GP GF MQ NC PF RE BE LU MC CM CI ML SN MG KM HT DZ MA TN LB', es: 'ES', pt: 'BR PT', it: 'IT', de: 'DE AT CH',
}) as [Langue, string][]).flatMap(([l, p]) => p.split(' ').map((c) => [c, l])))
/** La langue du téléphone : la première de sa liste que NIDOO parle ; sinon, celle du pays où il est ; sinon, l'anglais. */
export function langueDuTelephone(liste: readonly string[] = navigator.languages?.length ? navigator.languages : [navigator.language], fuseau: string | undefined = Intl.DateTimeFormat().resolvedOptions().timeZone): Langue {
  const l = liste.filter(Boolean)
  for (const x of l) { const c = connue(x.slice(0, 2).toLowerCase()); if (c) return c }
  return DU_PAYS[paysReconnu(fuseau, l[0])?.code ?? ''] ?? (l.length ? 'en' : 'fr')
}
/** Celle qui a été choisie ici ; null : jamais, on suit le téléphone. */
export function langueChoisie(): Langue | null {
  try { return connue(localStorage.getItem(CLE)) } catch { return null }
}

let courante: Langue = 'fr'
let mots: Traducteur | null = null
const propres = new Set<string>()
const abonnes = new Set<() => void>()

export const langue = (): Langue => courante
/** Un texte français, dans la langue de l'appli : pour ce qui sort de l'écran (un partage, un PDF, un rappel). */
export const tr = (t: string): string => (mots ? mots.tr(t) : t)
/** Un mot qui a deux sens en français (« À toi » : ton tour, ou ta chose) : la ligne « À toi|boutique » du dictionnaire. */
export const sens = (t: string, quoi: string): string => (mots ? mots.sens(t, quoi) : t)
/** Une phrase dans la langue de l'appli, seulement si on la connaît. */
export const exact = (t: string): string | null => (mots ? mots.phrase(t) : null)
/** L M M J V S D, dans la langue de l'appli : à partir du lundi, ou du premier jour de la semaine (7 : le dimanche). */
export const initialesJours = (premier = 1): string[] => { const l = sept(); return [...l.slice(premier - 1), ...l.slice(0, premier - 1)] }
const sept = (): string[] => (courante === 'fr' ? [...'LMMJVSD'] : [5, 6, 7, 8, 9, 10, 11].map((j) => new Intl.DateTimeFormat(locale(), { weekday: 'narrow' }).format(new Date(2026, 0, j, 12))))
/** « 1er », « 2e » : le petit signe après le nombre (« 1st », « 2nd », « 1. », « 1.º »). */
export function rangDe(n: number, feminin = false): string {
  if (courante === 'fr') return n === 1 ? (feminin ? 're' : 'er') : 'e'
  if (courante === 'en') return n % 10 === 1 && n % 100 !== 11 ? 'st' : n % 10 === 2 && n % 100 !== 12 ? 'nd' : n % 10 === 3 && n % 100 !== 13 ? 'rd' : 'th'
  return courante === 'de' ? '.' : feminin ? 'ª' : 'º'
}
/** Les noms de la maison ne se traduisent jamais (« Rose », « Olive »). */
export function garderLesNoms(noms: readonly (string | null | undefined)[]) {
  const avant = propres.size
  for (const n of noms) { const x = n?.trim(), f = /^famille\s+(.+)$/i.exec(x ?? ''); if (x) propres.add(x); if (f) propres.add(f[1]) /* « la famille des Tilleuls » */ }
  if (propres.size !== avant) { mots?.oublier(); nomsNeufs?.() }
}
/** Les noms connus, pour les widgets (lib/langueIphone.ts) ; et qui prévenir quand il en arrive. */
export const lesNoms = (): string[] => [...propres]
let nomsNeufs: (() => void) | null = null
export const surNoms = (f: () => void) => { nomsNeufs = f }
/** Ce que les gens ont écrit dans la maison (un message, une tâche, un souvenir) reste dans leurs mots : on ne traduit que ce
 *  que l'appli connaît mot pour mot (« Dentiste », « Sortir les poubelles »). */
const dits = new Set<string>()
let vus = new WeakSet<object>()
const ECRITS = /^(?:title|titre|text|texte|body|message|description|note|lieu|contenu|question|reponse|answer|answers|legende|caption|options|label|comment|name|nom)$/
export function garderLesMots(x: unknown, cle = '') {
  if (!mots) return
  if (typeof x === 'string') { if (ECRITS.test(cle) && x.length < 600 && /\S\s+\S/.test(x)) for (const y of [x, ...(x.length < 90 ? x.split(', ') : [])]) if (/\S\s+\S/.test(y)) dits.add(y.replace(/[\s\u00a0\u202f]+/g, ' ').replace(/'/g, '’').trim()) }
  else if (Array.isArray(x)) { if (vus.has(x)) return; vus.add(x); for (const y of x) garderLesMots(y, cle) }
  else if (x && typeof x === 'object') { if (vus.has(x)) return; vus.add(x); for (const k in x) garderLesMots((x as Record<string, unknown>)[k], k) }
}
/** Le rendu de React (lib/typo) passe par ici. */
export const parler = <P,>(type: unknown, props: P): P => (mots ? traduireProps(type, props, mots) : props)

const DICOS: Record<Exclude<Langue, 'fr'>, () => Promise<{ default: Dico }>> = {
  en: () => import('virtual:langue/en'),
  es: () => import('virtual:langue/es'),
  pt: () => import('virtual:langue/pt'),
  it: () => import('virtual:langue/it'),
  de: () => import('virtual:langue/de'),
}
/** Le pays donne la façon d'écrire une date et une heure : « 3:00 PM » à New York, « 15:00 » à Londres. */
export function locale(l: Langue = courante): string {
  if (l === 'fr') return 'fr-FR'
  const region = /[-_]([A-Z]{2})\b/.exec(navigator.language ?? '')
  const memeLangue = navigator.language?.slice(0, 2).toLowerCase() === l
  if (memeLangue && region) return `${l}-${region[1]}`
  return { en: 'en-GB', es: 'es-ES', pt: 'pt-BR', it: 'it-IT', de: 'de-DE' }[l]
}

/** Ce qui se charge avec la langue, pour qui en a besoin (les recettes, src/langues/cuisine.ts). */
const avecLaLangue: ((l: Langue) => Promise<void>)[] = []
export const enPlus = (f: (l: Langue) => Promise<void>) => void avecLaLangue.push(f)
/** « 3 février à 6:38 PM » : une heure déjà dite à l'américaine redevient « 18 h 38 », que les dates savent lire. */
const AMPM = /(à[ \u00a0\u202f])(\d{1,2}):(\d{2})[ \u00a0\u202f]?([ap])\.?[ \u00a0\u202f]?m\b\.?/gi
const enFrancais = (t: string) => (/m\b/i.test(t) && t.includes('à') ? t.replace(AMPM, (_, a: string, h: string, m: string, x: string) => `${a}${(+h % 12) + (/p/i.test(x) ? 12 : 0)} h${m === '00' ? '' : ` ${m}`}`) : t)
const heuresAmericaines = (x: Traducteur): Traducteur => ({ ...x, tr: (t) => { const f = enFrancais(t); if (f === t) return x.tr(t); const r = x.tr(f); return r === f ? t : r }, phrase: (t) => x.phrase(enFrancais(t)) })
/** Lit les mots d'une langue ; ce qu'elle rend les met en place, d'un coup. */
async function lire(l: Langue): Promise<() => void> {
  const [dico] = await Promise.all([l === 'fr' ? null : DICOS[l](), ...avecLaLangue.map((f) => f(l))])
  return () => {
    if (!dico) { mots = null; datesDites(null) }
    else {
      const { '#noms': noms, ...d } = dico.default
      if (noms) apprendreNoms(noms)
      const loc = locale(l)
      mots = heuresAmericaines(traducteur(d, () => propres, datesDites(loc), (t) => sansMajuscule(t, l), () => dits, (t) => (l === 'es' ? `«${t}»` : l === 'de' ? `„${t}“` : `“${t}”`)))
    }
    courante = l
    vus = new WeakSet()
    document.documentElement.lang = l
  }
}
const mettre = async (l: Langue) => (await lire(l))()
/** Avant le premier affichage : le dictionnaire est là, rien ne clignote d'une langue à l'autre. */
export async function preparerLangue(telephone: () => Promise<string[]> = async () => []): Promise<void> {
  const l = new URLSearchParams(location.search).get('langue')
  try {
    const choisie = connue(l) ?? langueChoisie(), siennes = choisie ? [] : await telephone()
    await mettre(choisie ?? (siennes.length ? langueDuTelephone(siennes) : langueDuTelephone()))
    // (ce qui s'est branché avant, courses, plats et phrases tapées, l'apprend aussi : src/langues/comprendre.ts)
    if (courante !== 'fr') abonnes.forEach((f) => f())
  } catch { courante = 'fr'; mots = null }
}
/** `montrer` : comment tout se réaffiche une fois les mots là (en fondu : lib/passage.ts). Rien ne change à l'écran avant. */
export async function changerLangue(l: Langue, montrer: (f: () => void) => unknown = (f) => f()): Promise<void> {
  try { localStorage.setItem(CLE, l) } catch { /* elle vaut pour cette fois */ }
  if (l === courante) return
  const poser = await lire(l)
  await montrer(() => { poser(); abonnes.forEach((f) => f()) })
}
export const suivre = (f: () => void) => { abonnes.add(f); return () => void abonnes.delete(f) }
/** Prévenir l'iPhone (widgets, Siri, activités) : appelé au départ, puis à chaque changement. */
export function surLangue(f: (l: Langue) => void) { f(courante); suivre(() => f(courante)) }
/** Ce que le dictionnaire ne connaît pas encore (scripts/langues.mjs s'en sert). */
export const manquants = (): [string, number][] => (mots ? [...mots.manques] : [])
if (typeof window !== 'undefined') (window as unknown as { __langues?: unknown }).__langues = { manquants, tr }
