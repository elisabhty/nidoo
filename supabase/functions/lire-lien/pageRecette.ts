// Ce qu'une page de recette dit d'elle-même, même écrite de travers (Elisa, 16 déc. : « si on met une recette, est-ce qu'il
// reprend bien les ingrédients ? »). Les sites ne rangent pas tous leur recette pareil : un JSON avec une virgule en trop,
// les ingrédients en un seul texte, d'anciens noms de champs, des microdonnées, ou rien du tout — et la recette tout en
// bas d'un long article. tests/pageRecette.test.mjs : une page par façon de faire.
type Objet = Record<string, unknown>

const ENTITES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', laquo: '«', raquo: '»', hellip: '…', eacute: 'é', egrave: 'è', agrave: 'à', ccedil: 'ç', ecirc: 'ê', ocirc: 'ô', icirc: 'î', iuml: 'ï', acirc: 'â', ucirc: 'û', ugrave: 'ù', euro: '€', oelig: 'œ', OElig: 'Œ', Eacute: 'É', deg: '°', frac12: '½', frac14: '¼', frac34: '¾', ndash: '–', mdash: '—', times: '×' }
export const decoder = (s: string) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+\d*);/gi, (m, e: string) => {
    if (e[0] === '#') {
      const n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : m
    }
    return ENTITES[e] ?? ENTITES[e.toLowerCase()] ?? m
  })
/** Du HTML en lignes de texte. */
const enLignes = (html: string) =>
  decoder(html.replace(/<(script|style|noscript|svg|template|iframe|head|nav|footer|select|button)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<br\s*\/?>|<\/(p|li|h[1-6]|div|tr|dd|dt|section|article)>/gi, '\n').replace(/<[^>]+>/g, ' '))
    .replace(/[ \t\f\r\u00a0]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{2,}/g, '\n')
    .trim()

/** Un bloc JSON-LD, réparé quand il est mal formé : commentaires autour, retours à la ligne dans les textes, virgule en trop. */
export function lireJson(brut: string): unknown {
  const t = brut.replace(/^\s*(?:<!--|\/\*\s*<!\[CDATA\[\s*\*\/|<!\[CDATA\[|\/\/\s*<!\[CDATA\[)/, '').replace(/(?:-->|\/\*\s*\]\]>\s*\*\/|\/\/\s*\]\]>|\]\]>)\s*;?\s*$/, '').trim().replace(/;$/, '')
  try {
    return JSON.parse(t)
  } catch {
    // deno-lint-ignore no-control-regex
    return JSON.parse(t.replace(/"(?:[^"\\]|\\[\s\S])*"/g, (x) => x.replace(/[\u0000-\u001f]+/g, ' ')).replace(/,\s*([\]}])/g, '$1'))
  }
}
/** Tous les objets JSON-LD de la page, à plat. */
export function donnees(html: string): Objet[] {
  const out: Objet[] = []
  const aplatir = (x: unknown) => {
    if (Array.isArray(x)) x.forEach(aplatir)
    else if (x && typeof x === 'object') {
      const o = x as Objet
      out.push(o)
      for (const k of ['@graph', 'mainEntity', 'hasVariant']) if (o[k]) aplatir(o[k])
    }
  }
  for (const m of html.matchAll(/<script\b[^>]*\btype\s*=\s*["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      aplatir(lireJson(m[1]))
    } catch {
      /* illisible pour de bon : le texte de la page prendra le relais */
    }
  }
  return out
}
/** « Recipe », « http://schema.org/Recipe », ou une liste de types. */
export const estDeType = (o: Objet, t: string) => [o['@type']].flat().some((x) => typeof x === 'string' && (x.split(/[/#:]/).pop() ?? '').toLowerCase() === t.toLowerCase())

const lignesDe = (x: unknown, max: number): string[] => {
  if (typeof x === 'string') return enLignes(x).split('\n').map((l) => l.replace(/^[\s•\-–*·▢☐]+/, '').trim().slice(0, max)).filter(Boolean)
  if (Array.isArray(x)) return x.flatMap((y) => lignesDe(y, max))
  if (x && typeof x === 'object') {
    const o = x as Objet
    // une section (« Pour la pâte ») ou une étape ; certains sites n'écrivent l'étape que dans son nom
    return o.itemListElement ? lignesDe(o.itemListElement, max) : lignesDe(o.text ?? o.name ?? o.item ?? '', max)
  }
  return []
}
/** Les valeurs d'un itemprop dans la page (les microdonnées), du HTML de chaque balise. */
const microdonnees = (html: string, prop: string): string[] =>
  [...html.matchAll(new RegExp(`<(\\w+)\\b[^>]*\\bitemprop\\s*=\\s*["']?${prop}\\b["']?[^>]*>([\\s\\S]*?)<\\/\\1>`, 'gi'))].map((m) => m[2])

export type RecettePage = { nom: string; ingredients: string[]; etapes: string[]; parts: string; objet: Objet | undefined }
/** La recette telle que la page la range ; des listes vides quand elle ne le fait pas. */
export function recetteDeLaPage(html: string, objets: Objet[] = donnees(html)): RecettePage {
  // plusieurs recettes sur la page (des suggestions) : celle qui en dit le plus
  const toutes = objets.filter((x) => estDeType(x, 'Recipe'))
  const o = toutes.sort((a, b) => JSON.stringify(b).length - JSON.stringify(a).length)[0]
  let ingredients = lignesDe(o?.recipeIngredient ?? o?.ingredients, 160)
  // (un seul texte, séparé par des virgules ou des points-virgules)
  if (ingredients.length === 1 && /[,;].*[,;]/.test(ingredients[0])) ingredients = ingredients[0].split(/;|,(?!\d)/).map((x) => x.trim()).filter(Boolean)
  if (!ingredients.length) ingredients = microdonnees(html, '(?:recipeIngredient|ingredients)').flatMap((x) => lignesDe(x, 160))
  let etapes = lignesDe(o?.recipeInstructions, 4000)
  if (!etapes.length) etapes = microdonnees(html, 'recipeInstructions').flatMap((x) => lignesDe(x, 4000))
  const parts = [o?.recipeYield ?? o?.yield].flat().map((x) => (typeof x === 'string' || typeof x === 'number' ? String(x) : '')).find((x) => /\d/.test(x)) ?? ''
  return { nom: typeof o?.name === 'string' ? o.name : '', ingredients: ingredients.slice(0, 60), etapes: etapes.slice(0, 40), parts: parts.slice(0, 60), objet: o }
}

/** Le texte de la page, là où il compte : autour des ingrédients quand il y en a (sur un blog, la recette arrive après des
 *  pages de récit), sinon depuis le début. */
export function texteUtile(html: string, max = 7000): string {
  const t = enLignes(html)
  if (t.length <= max) return t
  // un titre « Ingrédients » : une ligne courte, suivie de quantités ; le sommaire en haut de la page n'en a pas
  let mieux = -1, note = 0
  for (const m of t.matchAll(/(?:^|\n)[^\n]{0,40}\bingr[ée]dients?\b[^\n]{0,60}(?=\n)/gi)) {
    const suite = t.slice(m.index, m.index + 1200)
    const n = (suite.match(/(?:^|\n)[^\n]{0,6}(?:\d|½|¼|¾|une?\b)[^\n]{0,80}/gi) ?? []).length
    if (n > note) (note = n, mieux = m.index)
  }
  if (mieux < 0) return t.slice(0, max)
  const debut = t.slice(0, 500)
  return `${debut}\n[…]\n${t.slice(Math.max(0, mieux - 700), mieux - 700 + max - 520)}`
}

// ───── Sans l'IA (elle ne répond pas) : la recette du site, telle quelle ─────
const UNITE: [RegExp, string][] = [[/^(?:kilos?|kilogrammes?|kg)\b/i, 'kg'], [/^(?:grammes?|gr?)\b/i, 'g'], [/^(?:millilitres?|ml)\b/i, 'ml'], [/^(?:centilitres?|cl)\b/i, 'cl'], [/^(?:litres?|l)\b/i, 'l'],
  [/^(?:c(?:uill[èe]res?|uil)?\.?\s*(?:à|a)\.?\s*s(?:oupe)?\.?|cs|càs|cas)(?=\s|$)/i, 'cas'], [/^(?:c(?:uill[èe]res?|uil)?\.?\s*(?:à|a)\.?\s*c(?:af[ée])?\.?|cc|càc|cac)(?=\s|$)/i, 'cac'],
  [/^gousses?\b/i, 'gousse'], [/^tranches?\b/i, 'tranche'], [/^bottes?\b/i, 'botte'], [/^rouleaux?\b/i, 'rouleau'], [/^boules?\b/i, 'boule'], [/^pots?\b/i, 'pot']]
const FRACTIONS: Record<string, number> = { '½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 0.33, '⅔': 0.67 }
const PLACARD = /\b(?:sel|poivre|huile|sucre|farine|levure|vinaigre|cannelle|cumin|paprika|curry|muscade|[ée]pices?)\b/i
export function ingredientSimple(ligne: string): { nom: string; qty: number; unit: string; placard: boolean } {
  let t = ligne.trim()
  let qty = 0
  const m = t.match(/^(\d+(?:[.,]\d+)?(?!\d*\/\d))?\s*([½¼¾⅓⅔]|\d\/\d)?\s*(?:(?:à|-)\s*\d+(?:[.,]\d+)?\s*)?/)
  if (m && (m[1] || m[2])) {
    const f = m[2] ? FRACTIONS[m[2]] ?? Number(m[2][0]) / (Number(m[2][2]) || 1) : 0
    qty = Math.round(((m[1] ? Number(m[1].replace(',', '.')) : 0) + f) * 100) / 100
    t = t.slice(m[0].length)
  }
  let unit = ''
  if (qty) for (const [r, u] of UNITE) if (r.test(t)) { unit = u; t = t.replace(r, '').trim(); break }
  if (qty && !unit) unit = 'pce'
  t = t.replace(/^(?:de |d['’]|du |des )\s*/i, '').trim()
  return { nom: (t.charAt(0).toUpperCase() + t.slice(1)).slice(0, 60), qty, unit, placard: PLACARD.test(t) }
}
