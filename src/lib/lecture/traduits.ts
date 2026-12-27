// Autour de la traduction d'Apple (src/lib/traduction.ts) : ce qu'on lui donne, en toutes lettres (« 2 tbsp », « w/ », « 400°F »), et ce
// qu'elle rend, dans la façon de parler de l'appli (« Assaisonnez » → « Assaisonne », « 6 minutes » → « 6 min »).
import './ancien'
import { raccourcis } from './anglais'
import { langueIci, type LangueLue } from './etranger'
import { enEtape } from './lien'
import { majuscule } from './texte'

/** « 400°F » → « 200°C », à la dizaine : les fours d'ici ne parlent pas en Fahrenheit. */
const enCelsius = (t: string) => t.replace(/(\d{3})\s?(?:°\s?F?|º\s?F?|degrees?\s?(?:F(?:ahrenheit)?)?|F)(?![\p{L}])(?!\s?C\b)/giu, (m, n: string) => (Number(n) > 260 || /f/i.test(m.replace(/degrees?/i, '')) ? `${Math.round(((Number(n) - 32) * 5) / 9 / 10) * 10}°C` : m))
const NB = String.raw`(?:(\d+(?:[.,/]\d+)?|[½¼¾])\s?)?`
/** Les abréviations des cuisines anglaises, en toutes lettres ; le point qui finit la phrase reste. */
const ABREGES: [RegExp, string, string][] = [['tbsps?|tbs', 'tablespoon', 'tablespoons'], ['tsps?', 'teaspoon', 'teaspoons'], ['mins?', 'minute', 'minutes'], ['hrs?', 'hour', 'hours'], ['lbs?', 'pound', 'pounds'], ['oz', 'ounce', 'ounces']].map(([r, un, l]) => [new RegExp(`(?<![\\p{L}])${NB}(?:${r})(?:\\.(?=\\s\\p{Ll}))?(?![\\p{L}])()`, 'giu'), un, l])
export function avantTraduction(texte: string, de: LangueLue): string {
  let t = texte.trim()
  if (de === 'en') {
    t = raccourcis(t.replace(/\bs\s?&\s?p\b/gi, 'salt & pepper'))
    t = ABREGES.reduce((x, [r, un, plusieurs]) => x.replace(r, (_, n: string | undefined, fin: string | undefined) => `${n ? `${n} ` : ''}${n && /^(?:1|½|1\/\d)$/.test(n.trim()) ? un : plusieurs}${fin ?? ''}`), t).replace(/\bapprox\.?(?=\s)/gi, 'approximately').replace(/\bs\s?(?:&|and|n|\+)\s?p\b/gi, 'salt and pepper').replace(/\bEVOO\b/gi, 'olive oil')
    if (langueIci() !== 'en') t = enCelsius(t)
  }
  return t
}
/** Ce qu'elle rend. `quoi` : une étape, ou un nom (un plat, un ingrédient). */
export function apresTraduction(texte: string, quoi: 'etape' | 'nom'): string {
  const t = texte.replace(/\s+/g, ' ').trim()
  if (quoi === 'nom') return majuscule(t.replace(/[.\s]+$/, ''))
  if (langueIci() !== 'fr') return majuscule(t)
  const dit = t.replace(/cuill[èe]res? [àa] (soupe|caf[ée])/gi, 'c. à $1').replace(/\bpendant (?=environ )/gi, '')
  // (une phrase que l'appli ne range pas dans un geste reste comme Apple l'a dite)
  return enEtape(dit) || majuscule(dit)
}
