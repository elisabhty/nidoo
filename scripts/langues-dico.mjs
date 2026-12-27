// Les dictionnaires : src/langues/textes/*.tsv (français, anglais, espagnol, portugais, italien, allemand, séparés par des
// tabulations ; « \n » pour un retour à la ligne) deviennent un fichier par langue, chargé seulement si on la parle.
import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'

export const DOSSIER = resolve(fileURLToPath(import.meta.url), '../../src/langues/textes')
export const COLONNES = ['en', 'es', 'pt', 'it', 'de']
const lire = (t) => t.replace(/\\n/g, '\n')
export function lignes() {
  const l = []
  for (const f of readdirSync(DOSSIER).filter((x) => x.endsWith('.tsv')).sort()) for (const x of readFileSync(`${DOSSIER}/${f}`, 'utf8').split('\n')) if (x && !x.startsWith('#')) l.push({ f, c: x.split('\t') })
  return l
}
export function dictionnaire(code) {
  const i = COLONNES.indexOf(code) + 1, d = {}
  for (const { c } of lignes()) if (c[i]) d[lire(c[0])] = lire(c[i])
  if (code === 'de') {
    // (les points de suspension ne commencent jamais une ligne)
    for (const k in d) d[k] = d[k].replace(/ …/g, '\u00a0…')
    d['#noms'] = noms(d)
  }
  return d
}
const FORMATS = /^\{0\} (?:paquet|sachet|pot|brique|bouteille|canette|pack|barquette|botte|filet|tube|tablette|bidon|sac|gousse|tranche|douzaine|boîte|bocal|bocaux|rouleaux?|tête|pièce)s?$/
/** Ce que Siri embarque (scripts/siri_cerveau.mjs) : ses réponses (src/langues/siri.tsv), les produits et les plats de l'appli
 *  (`noms`), et leurs formats, dans les cinq langues à la fois ; et les noms communs de l'allemand, pour leur majuscule. */
export function tablesSiri(produits) {
  const propre = (t) => t.replace(/ …/g, '\u00a0…'), seul = (x) => x.toLowerCase().split(' ').map((m) => (m.length > 3 ? m.replace(/[sx]$/, '') : m)).join(' '), garde = new Set(produits.map(seul)), connu = (x) => garde.has(seul(x))
  const l = [...lignes().filter(({ f, c }) => f === 'courses.tsv' || connu(c[0]) || FORMATS.test(c[0])).map(({ c }) => c),
    ...readFileSync(resolve(DOSSIER, '../siri.tsv'), 'utf8').split('\n').filter((x) => x && !x.startsWith('#')).map((x) => x.split('\t'))]
  // « 2 bouteilles de lait », « 500 g de farine »
  const DE = [' of ', ' de ', ' de ', ' di ', ' ']
  for (const c of [...l.filter((x) => FORMATS.test(x[0])), ...['kg', 'g', 'l', 'cl', 'ml'].map((u) => Array(6).fill(`{0} ${u}`))]) for (const de of [' de ', ' d’']) l.push([`${c[0]}${de}{1}`, ...DE.map((x, i) => `${c[i + 1]}${x}{1}`)])
  const communs = new Set(dictionnaire('de')['#noms'].split(' '))
  const m = new Map(l.map((c) => [c[0], c.slice(0, 6).map((x) => propre(lire(x)))]))
  return { langues: COLONNES, lignes: [...m.values()], noms: [...new Set([...m.values()].flatMap((c) => (c[5] ?? '').match(/\p{Lu}[\p{L}-]+/gu) ?? []))].filter((x) => communs.has(x)).join(' ') }
}
/** En allemand, un nom garde sa majuscule : ceux qu'on trouve écrits ainsi au milieu d'une phrase (src/langues/majuscules.ts). */
function noms(d) {
  const l = new Map()
  for (const t of Object.values(d)) for (const m of t.matchAll(/([\p{L}\d,;'’)-]) (\p{Lu}[\p{L}-]+)/gu)) l.set(m[2], 1)
  return [...l.keys()].join(' ')
}
/** Les étapes et les astuces des recettes (src/langues/recettes.tsv), dans une langue. */
export const RECETTES = resolve(DOSSIER, '../recettes.tsv')
export const lignesRecettes = () => readFileSync(RECETTES, 'utf8').split('\n').filter((x) => x && !x.startsWith('#')).map((x) => x.split('\t'))
export const recettesDites = (code) => Object.fromEntries(lignesRecettes().map((c) => [c[0], c[COLONNES.indexOf(code) + 1]]))
/** Les produits des courses et les plats, du français vers les cinq langues d'un coup : pour lire une recette étrangère
 *  (src/langues/lectureLangue.ts). */
export function alimentsDits() {
  const seul = (x) => x.toLowerCase().replace(/’/g, "'").split(' ').map((m) => (m.length > 3 ? m.replace(/[sx]$/, '') : m)).join(' ')
  const manges = new Set([...readFileSync(resolve(DOSSIER, '../../lib/coursesDonnees.ts'), 'utf8').matchAll(/^([^|\n=]+)\|(?:FL|BOUL|VIA|CREM|EPS|EPSU|BOI|SURG)\|/gm)].map((m) => seul(m[1].trim())))
  return Object.fromEntries(lignes().filter(({ c }) => c[5] && c[0].length < 40 && manges.has(seul(c[0]))).map(({ c }) => [lire(c[0]), c.slice(1, 6)]))
}
/** Les modules « virtual:langue/en » et « virtual:recettes/en » (vite.config.ts). */
export const langues = () => ({
  name: 'nidoo-langues',
  resolveId: (id) => (/^virtual:(?:(?:langue|recettes)\/|aliments$)/.test(id) ? `\0${id}` : null),
  load(id) {
    if (id === '\0virtual:aliments') {
      return `export default JSON.parse(${JSON.stringify(JSON.stringify(alimentsDits()))})`
    }
    if (id.startsWith('\0virtual:recettes/')) {
      this.addWatchFile(RECETTES)
      return `export default JSON.parse(${JSON.stringify(JSON.stringify(recettesDites(id.slice(18))))})`
    }
    if (!id.startsWith('\0virtual:langue/')) return null
    for (const f of readdirSync(DOSSIER)) this.addWatchFile(`${DOSSIER}/${f}`)
    // (essai : tout ce qui est relevé dans le code s'affiche entre ‹ › ; ce qui reste nu n'est pas traduisible)
    if (process.env.NIDOO_ESSAI_LANGUES) return `export default ${JSON.stringify(Object.fromEntries(JSON.parse(readFileSync(process.env.NIDOO_ESSAI_LANGUES, 'utf8')).map((t) => [t, `‹${t}›`])))}`
    return `export default JSON.parse(${JSON.stringify(JSON.stringify(dictionnaire(id.slice(16))))})`
  },
})
