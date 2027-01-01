// Les courses, plus pratiques (Elisa, 21 novembre).
//
// • La quantité vit dans le nom de l'article, après un point médian : « Lait · 2 », « Farine · 500 g ». Rien ne change
//   dans la base, et le widget « À faire » l'affiche tel quel.
// • Chaque article est reconnu (environ 330 articles, leurs variantes, abréviations et marques) : son rayon,
//   son unité d'achat (kg, g, tranches, pièces…), sa quantité habituelle et le pas du − / + (« Œufs » : 12, de 6 en 6).
// • Ce qu'on tape se comprend : « 2 lait », « 500g de farine », « une douzaine d'œufs », « une livre de cerises »,
//   « jambon x4 », « 1,5 kg de pommes », « pq » (papier toilette).
// • Les idées : ce que la famille ajoute souvent (gardé sur l'appareil), ce qui va avec ce qui est déjà dans la liste
//   (environ 180 associations). Les recettes, avec leurs quantités pour la famille : recettes.ts.

import { ABREGES, ALIAS, ALIAS_PLUS, ARTICLES, AVEC, PLUS } from './coursesDonnees'
import { COINS, ICONES_ARTICLES, ICONES_RAYONS } from './coursesIcones'
import { MARQUES } from './coursesMarques'
import { sansBesoin } from './besoin'
import { autreMot, fautes, fautesMot, lettresSoeurs, nomNu, PAS_UNE_LETTRE, plat, plusProche, Vocabulaire } from './orthographe'
import { recollerQuantites } from './ponctuation'
import { VRAIS_MOTS } from './vraisMots'

export type Article = { nom: string; qte: string }

const majuscule = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s)

/** « Lait · 2 » → { nom: 'Lait', qte: '2' } ; « Pain » → { nom: 'Pain', qte: '' } */
export function lireArticle(titre: string): Article {
  const i = titre.lastIndexOf(' · ')
  if (i > 0) return { nom: titre.slice(0, i).trim(), qte: titre.slice(i + 3).trim() }
  return { nom: titre.trim(), qte: '' }
}

/** { nom, qte } → « Lait · 2 » (sans quantité, ou « 1 », juste le nom) ; 80 caractères au plus (la base). */
export function ecrireArticle(a: Article): string {
  const q = a.qte.trim()
  const nom = a.nom.trim()
  return (q && q !== '1' ? `${nom} · ${q}` : nom).slice(0, 80)
}

const sansAccent = (s: string) => lettresSoeurs(s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''))
/** Les mots dont l'accent change tout : « pâté » n'est pas « pâtes », ni « sablé » du « sable », « rosé » des « roses »,
 *  « poiré » une « poire ». */
const ACCENTS = /(^|[^a-zà-ÿ])(p[âa]t|sabl|ros|poir)és?(?![a-zà-ÿ])/g
/** La forme qui sert à comparer : minuscules, sans accents, sans pluriel (« Œufs » → « oeuf », « Gâteaux » → « gateau »),
 *  « St » écrit en entier (« St Nectaire » → « saint nectaire »). */
export const cle = (nom: string) =>
  sansAccent(nom.toLowerCase().normalize('NFC').replace(ACCENTS, (_, avant: string, mot: string) => `${avant}${mot.startsWith('p') && mot.endsWith('t') ? 'pat' : mot}eh`))
    .replace(/['’]s\b/g, 's')
    .replace(/['’-]/g, ' ')
    .replace(PAS_UNE_LETTRE, '')
    .replace(/(eau|eu|ou)x\b/g, '$1')
    .replace(/([a-z0-9]{2})s\b/g, '$1')
    .replace(/\bst(e?)\b/g, 'saint$1')
    .replace(/\s+/g, ' ')
    .trim()

// ───────── Le référentiel ─────────

export type Unite = '' | 'kg' | 'g' | 'l' | 'cl' | 'ml' | 'tranche' | 'douzaine' | (string & {})
/** fam : la famille de l'article (« fromage »), pour son icône et son émoji quand son nom ne les donne pas. */
export type Fiche = { nom: string; rayon: string; u: Unite; d: number; p: number; fam?: string }

const CODES: Record<string, string> = { FL: 'fruits', BOUL: 'boulangerie', VIA: 'boucherie', CREM: 'cremerie', TRAIT: 'traiteur', EPS: 'epicerie', EPSU: 'sucre', BOI: 'boissons', BEBE: 'bebe', HYG: 'hygiene', ENT: 'maison', ANI: 'animaux', SURG: 'surgeles' }
const UNITES_REF: Record<string, Unite> = { kg: 'kg', g: 'g', l: 'l', tr: 'tranche', dz: 'douzaine', '': '' }

const FICHES = new Map<string, Fiche>()
for (const ligne of ARTICLES.trim().split('\n')) {
  const [nom, code, u, d, p] = ligne.split('|')
  FICHES.set(cle(nom), { nom, rayon: CODES[code] ?? 'autres', u: UNITES_REF[u] ?? '', d: Number(d), p: Number(p) })
}
/** Les articles de tous les jours : ceux qu'on montre d'abord dans un rayon. */
const COURANTS = new Set(FICHES.values())
const lireCorrespondances = (texte: string) => {
  const m = new Map<string, string>()
  for (const ligne of texte.trim().split('\n')) {
    const [gauche, droite] = ligne.split('=')
    for (const x of gauche.split(',')) m.set(cle(x), droite.trim())
  }
  return m
}
const ALIAS_MAP = lireCorrespondances(`${ALIAS.trim()}\n${ALIAS_PLUS.trim()}`)
const ABREGES_MAP = lireCorrespondances(ABREGES)
// Le référentiel élargi : un article déjà connu garde sa fiche (« !nom » le change de rayon), un autre nom d'un article
// (un alias) reste un alias.
for (const ligne of PLUS.trim().split('\n')) {
  const m = /^([A-Z]+)(?:\s+([a-z-]+))?\s*:\s*(.+)$/.exec(ligne.trim())
  if (!m) continue
  const [, code, fam, liste] = m
  const rayon = CODES[code] ?? 'autres'
  for (const brut of liste.split(',')) {
    let x = brut.trim()
    if (!x) continue
    const force = x.startsWith('!')
    if (force) x = x.slice(1)
    const [nom, mesure = ''] = x.split('=')
    const k = cle(nom)
    const avant = FICHES.get(k)
    if (avant) {
      if (force) FICHES.set(k, { ...avant, rayon, fam: fam ?? avant.fam })
      else if (fam && !avant.fam) avant.fam = fam
      continue
    }
    // un autre nom d'un autre article (« laitue » : salade) le reste ; un alias qui écrit le même nom autrement n'empêche rien
    const vers = ALIAS_MAP.get(k) ?? ABREGES_MAP.get(k)
    if (vers && cle(vers) !== k) continue
    const [u = '', d = '1', pas = '1'] = mesure.split('/')
    FICHES.set(k, { nom: nom.trim(), rayon, u: UNITES_REF[u] ?? '', d: Number(d) || 1, p: Number(pas) || 1, fam })
  }
}
/** Tout le référentiel, un article par nom. */
export const CATALOGUE: readonly Fiche[] = [...FICHES.values()]
// Les marques (coursesMarques.ts) : un autre nom de l'article, qui l'emporte sur les alias, jamais sur un article (« Canard »
// est un canard, « Canard WC » un nettoyant). Avec une étoile, elle ne vaut que seule.
const MARQUES_VERS = new Map<string, string>()
const MARQUES_SEULES = new Set<string>()
/** Les marques qui se disent avec un « et » : une liste dictée ne les coupe pas en deux. */
const MARQUES_ET: string[] = CATALOGUE.map((f) => f.nom).filter((n) => n.includes(' et '))
/** Les marques comme on les écrit (« nutella »), sauf les trop courtes : pour rattraper une faute, ou finir un mot. */
const MARQUES_ECRITES = new Map<string, string>()
for (const ligne of MARQUES.trim().split('\n')) {
  const i = ligne.lastIndexOf('=')
  if (i < 0) continue
  for (const x of ligne.slice(0, i).split(',')) {
    const k = cle(x)
    if (!k || FICHES.has(k)) continue
    MARQUES_VERS.set(k, ligne.slice(i + 1))
    ALIAS_MAP.set(k, ligne.slice(i + 1))
    if (x.endsWith('*')) MARQUES_SEULES.add(k)
    else if (k.length > 3 && !MARQUES_ECRITES.has(k)) MARQUES_ECRITES.set(k, x)
    if (/ (?:et|&) /.test(x)) MARQUES_ET.push(x.replace('*', ''))
  }
}
/** Ce qui se vend sous toutes les marques : après une marque, c'est lui qui dit ce que c'est (« Barilla sauce tomate »).
 *  Un goût, non : « Milka noisette » reste du chocolat, « Fanta citron » un soda. */
const APRES_MARQUE = /^(?:biscuit|gateau|cookie|madeleine|brownie|muffin|confiture|compote|soupe|veloute|pizza|quiche|lasagne|sauce|pesto|ketchup|mayonnaise|moutarde|vinaigrette|beurre|yaourt|creme|mousse|glace|sorbet|pate|spaghetti|coquillette|penne|riz|semoule|puree|gnocchi|ravioli|jambon|lardon|saucisse|saucisson|nugget|cordon|poisson|frite|pain|brioche|biscotte|cereale|muesli|granola|chip|cracker|lessive|adoucissant|assouplissant|shampoing|apres shampoing|gel douche|deodorant|dentifrice|savon|couche|lingette|serviette|mouchoir|papier|croquette|patee|litiere|cafe moulu|cafe en grain|cafe soluble|capsule|infusion|tisane|sirop|jus|eau|biere|haricot|petit pois|mais|thon|sardine|maquereau|bouillon|farine|levure|sucre|huile|vinaigre|fromage|camembert|emmental|mozzarella|liquide|eponge|sac|spray|gourde|tablette|barre|bonbon|chewing gum|lait demi|lait entier|lait ecreme|lait infantile|lait corps)(?: |$)/
/** La plus longue marque au début d'un nom (« fanta citron vert » → « fanta citron »). */
function marqueDevant(k: string): string | null {
  const mots = k.split(' ')
  for (let n = Math.min(mots.length, 6); n > 0; n--) {
    const m = mots.slice(0, n).join(' ')
    if (MARQUES_VERS.has(m) && (n === mots.length || !MARQUES_SEULES.has(m))) return m
  }
  return null
}
/** « barilla sauce tomate » → « sauce tomate » ; null : la marque dit déjà tout, ou il n'y en a pas. */
function apresMarque(k: string): string | null {
  const m = FICHES.has(k) ? null : marqueDevant(k)
  const reste = m && k.slice(m.length + 1)
  return reste && APRES_MARQUE.test(reste) ? reste : null
}
/** Toutes les façons connues de nommer un article, des plus longues aux plus courtes (« lait de coco » avant « lait »). */
const TOUTES: [string, Fiche][] = [
  ...[...FICHES].map(([k, f]) => [k, f] as [string, Fiche]),
  ...[...ALIAS_MAP, ...ABREGES_MAP].map(([k, v]) => [k, FICHES.get(cle(v))] as [string, Fiche | undefined]).filter((x): x is [string, Fiche] => !!x[1]),
].filter(([k]) => !MARQUES_SEULES.has(k)).sort((a, b) => b[0].length - a[0].length)
const MOTS_SEULS = [...FICHES.keys()].filter((k) => !k.includes(' ') && k.length >= 5)

/** Une faute de frappe (les règles d'orthographe.ts) sans toucher à la première lettre, qu'on tape presque toujours juste :
 *  « carrote » → carotte, mais « langue » n'est pas une mangue, ni « rattes » des dattes. */
const presque = (a: string, b: string) => a[0] === b[0] && fautesMot(a, b) !== null

// ───────── Dans une autre langue (src/langues/courses.ts) ─────────

/** Ce que l'appli sait des courses quand elle ne parle pas français. */
export type Lexique = {
  /** le nom français de ce produit (« Milk » → « Lait ») */ vers: (nom: string) => string | null
  /** celui du plus long produit qu'il contient (« organic milk ») */ dedans: (nom: string) => string | null
  /** son nom français a une traduction */ connait: (nom: string) => boolean
  dit: (nom: string) => string | null
  /** 0 : le même, 1 : commence par, 2 : contient, -1 : rien à voir */ pareil: (a: string, b: string) => number
  /** nombres et unités ramenés au français (« two bottles of milk » → « 2 bouteille de milk ») */ preparer: (saisie: string) => string
  couper: (morceau: string) => string[]
  /** « I need a razor » → « rasoir » ; tel quel s'il n'y a pas de phrase autour */ phrase?: (t: string) => string
}
let lexique: Lexique | null = null
export function parlerCourses(l: Lexique | null) {
  lexique = l
  for (const c of [cache, corrections, icones, parRayon]) c.clear()
}
/** On ne propose que ce qu'on sait dire dans la langue de l'appli. */
const dicible = (nom: string) => !lexique || lexique.connait(nom) || !connuTelQuel(cle(nom))
/** Combien d'articles on sait ranger, dans cette langue. */
export const nombreArticles = () => (lexique ? CATALOGUE.filter((f) => lexique!.connait(f.nom)).length : CATALOGUE.length)

const cache = new Map<string, Fiche | null>()
/** Ce qu'on sait d'un article : son rayon, son unité, sa quantité habituelle, son pas.
 *  Les fautes de frappe ne se rattrapent que si aucun mot du rayon ne parle déjà (« croquettes » n'est pas « roquette »). */
export function fiche(nom: string): Fiche | null {
  const k = cle(nom)
  if (!k) return null
  if (cache.has(k)) return cache.get(k)!
  // (« manzana » : une pomme en espagnol, une liqueur ailleurs)
  let f = lexique && (!connuTelQuel(k) || MARQUES_VERS.has(k)) ? ficheAutreLangue(lexique, nom, k) ?? ficheExacte(k) : ficheExacte(k)
  if (!f && !lexique && !motDeRayon(k) && !D_AILLEURS.test(nom)) {
    // une faute de frappe : le nom corrigé d'abord (« Epinnards »), sinon un mot qui ressemble
    const mieux = cle(corrigerArticle(nom))
    f = (mieux !== k ? ficheExacte(mieux) : null) ?? ficheFloue(k)
  }
  cache.set(k, f)
  return f
}
/** Dans une autre langue : son nom, sinon la marque par laquelle il commence (« Fanta lemon » : pas un citron), sinon le plus
 *  long produit qu'il contient. Après une marque, ce qui dit ce que c'est l'emporte là aussi (« Barilla tomato sauce »). */
function ficheAutreLangue(l: Lexique, nom: string, k: string): Fiche | null {
  const direct = l.vers(nom)
  if (direct) return ficheDirecte(cle(direct))
  const m = marqueDevant(k)
  if (m) {
    const apres = l.vers(k.slice(m.length + 1))
    return ficheDirecte(apres && APRES_MARQUE.test(cle(apres)) ? cle(apres) : m)
  }
  const n = l.dedans(nom)
  return n ? ficheDirecte(cle(n)) : null
}
function ficheExacte(k: string): Fiche | null {
  let f: Fiche | null = FICHES.get(k) ?? null
  if (!f) {
    const v = ALIAS_MAP.get(k) ?? ABREGES_MAP.get(k)
    // (« pate en croute », sans ses accents : c'est bien du pâté)
    f = FICHES.get(cle(v ?? '')) ?? FICHES.get(k.replace(/\bpate\b/, 'pateh')) ?? null
  }
  const apres = f ? null : apresMarque(k)
  if (apres) return ficheExacte(apres)
  if (!f) {
    // un article connu dans le nom : le premier qui vient (en français, le nom d'abord : « Yaourt à la fraise » est un
    // yaourt, « Tarte aux pommes » une tarte), et à égalité le plus long (« crème fraîche » plutôt que « crème »)
    const n = ` ${k} `
    let pos = Infinity
    let long = 0
    for (const [c, fi] of TOUTES) {
      const i = n.indexOf(` ${c} `)
      if (i >= 0 && (i < pos || (i === pos && c.length > long))) {
        f = fi
        pos = i
        long = c.length
      }
    }
  }
  return f
}
/** Le nom tel quel est-il un article (ou un autre nom d'un article) ? */
const connuTelQuel = (k: string) => FICHES.has(k) || ALIAS_MAP.has(k) || ABREGES_MAP.has(k)
/** L'article d'un nom connu tel quel (ou d'un autre nom de cet article). */
const ficheDirecte = (k: string) => FICHES.get(k) ?? FICHES.get(cle(ALIAS_MAP.get(k) ?? ABREGES_MAP.get(k) ?? '')) ?? null
/** Une marque sans ce qui change d'une main à l'autre : « La Vache qui rit », « Vache qui rit » ; « Coca », « Coca-Cola » ; « 7up », « Seven up ». */
const marqueNue = (m: string) => m.replace(/^(?:la|le|les|l) /, '').replace(/^coca ?cola/, 'coca').replace(/^seven/, '7').replace(/ /g, '')
/** Le même article, écrit autrement (« Pommes » et « pomme », « PQ » et « Papier toilette », « Yaourts » et « Yaourt
 *  nature »), ou avec une faute (« Fromage rapee » et « Fromage râpé », « Chocapik » et « Chocapic » : Elisa, 3 déc.).
 *  Deux articles connus et différents ne se confondent jamais (« Poire » n'est pas « Poivre »). */
export function memeArticle(a: string, b: string): boolean {
  const x = cle(a)
  const y = cle(b)
  if (x === y) return nomNu(x, a) === nomNu(y, b)
  // deux marques d'un même produit ne se remplacent pas (« Coca », « Pepsi »)
  const mx = MARQUES_VERS.has(x) || !connuTelQuel(x) ? marqueDevant(x) : null
  const my = MARQUES_VERS.has(y) || !connuTelQuel(y) ? marqueDevant(y) : null
  if (mx && my && marqueNue(mx) !== marqueNue(my)) return false
  const fx = ficheDirecte(x)
  const fy = ficheDirecte(y)
  if (fx && fy) return fx === fy
  const cx = cle(corrigerArticle(a))
  const cy = cle(corrigerArticle(b))
  if (cx === cy) return true
  const gx = ficheDirecte(cx)
  const gy = ficheDirecte(cy)
  if (gx && gy) return gx === gy
  return fautes(cx, cy) !== null && !autreMot(plat(a), plat(b))
}

/** Le même article, et la même marque si l'un des deux en dit une : « Pepsi » s'ajoute à côté de « Coca », « Activia » à côté
 *  de « Yaourt nature ». Pour ce qu'on écrit soi-même ; une recette qui demande un soda se contente du Coca (memeArticle). */
export function memeAchat(a: string, b: string): boolean {
  if (!memeArticle(a, b)) return false
  return !marqueDevant(cle(a)) === !marqueDevant(cle(b))
}
/** La ligne de la liste dont on parle : le même achat d'abord (« le soda » : la ligne « Soda »), sinon ce qui s'en approche (« Coca »). */
export const trouverAchat = <T,>(liste: readonly T[], nom: string, de: (x: T) => string): T | undefined => liste.find((x) => memeAchat(de(x), nom)) ?? liste.find((x) => memeArticle(de(x), nom))

// ───────── Les fautes (Elisa, 3 déc. : « il faut que l'app soit intelligente ») ─────────

/** Les noms des articles par leur forme plate (« fromage rape » → « fromage râpé »), pour leur rendre leurs accents. */
const NOMS_PLATS = new Map<string, string | null>()
for (const f of FICHES.values()) {
  const p = plat(f.nom)
  NOMS_PLATS.set(p, NOMS_PLATS.has(p) && NOMS_PLATS.get(p) !== f.nom ? null : f.nom)
}
/** Les mots des articles, bien écrits (« râpé », « crème », « fraîche ») : chaque mot d'un article inconnu y reprend
 *  ses accents, ou sa bonne orthographe. */
const VOCAB = new Vocabulaire([...FICHES.values()].map((f) => f.nom))
const corrections = new Map<string, string>()

/** Le nom bien écrit (Elisa, 3 déc. : « au lieu de fromage râpe, mettre fromage râpé ») :
 *  • un article connu écrit sans ses accents reprend les siens (« Fromage rape », « oeufs ») ;
 *  • écrit autrement mais connu (un pluriel, un autre nom) : on garde ce qu'on a écrit ;
 *  • avec une faute de frappe (« Fromage rapee », « Mozarela », « Carrote ») : le nom de l'article, si un seul lui
 *    ressemble autant ;
 *  • sinon, mot par mot : chaque mot reprend ses accents ou sa bonne orthographe, s'il est connu (« Yaourt à la frase »). */
export function corrigerArticle(nom: string): string {
  const brut = nom.trim().replace(/\s+/g, ' ')
  if (!brut) return nom
  const deja = corrections.get(brut)
  if (deja !== undefined) return deja
  const bon = trouverCorrection(brut)
  corrections.set(brut, bon)
  return bon
}
/** Des lettres que le français n'a pas. */
const D_AILLEURS = /[áíóúñãõìòäößøåłąęśźżćńčšžřěůđğışőűțșăā]/i
function trouverCorrection(brut: string): string {
  const k = cle(brut)
  if (!k) return brut
  const meme = NOMS_PLATS.get(plat(brut))
  if (meme) return majuscule(meme)
  if (connuTelQuel(k)) return brut
  // dans une autre langue, les fautes de français n'en sont pas : son nom français s'il est connu, sinon comme on l'a écrit
  if (lexique) return majuscule(lexique.vers(brut) ?? brut)
  // « Sandía », « Öl », « Maçã » : écrit dans une autre langue, ce n'est pas du français mal écrit (1er janv.)
  if (D_AILLEURS.test(brut)) return brut
  // un vrai mot n'est pas une faute : « Magazine » n'est pas « Margarine »
  if (!plat(brut).split(' ').some((m) => VRAIS_MOTS.has(m))) {
    const proche = plusProche(k, FICHES.entries(), ([c]) => c, (a, b) => a[1] === b[1])
    // une marque mal écrite (« Nutela », « Orangena ») : elle l'emporte si elle ressemble plus que l'article
    const marque = plusProche(k, [...MARQUES_ECRITES].filter(([c]) => c.length > 4), ([c]) => c, (a, b) => MARQUES_VERS.get(a[0]) === MARQUES_VERS.get(b[0]))
    const loin = marque && fautes(plat(k), plat(marque[0]))
    if (marque && loin !== null && ![...FICHES.keys()].some((c) => (fautes(plat(k), plat(c)) ?? 9) <= loin)) return majuscule(marque[1])
    if (proche) return majuscule(proche[1].nom)
  }
  // une marque, avec une faute ou devant autre chose : elle reste comme on l'a écrite
  if (marqueDevant(k)) return brut
  return majuscule(VOCAB.phrase(brut))
}
function ficheFloue(k: string): Fiche | null {
  for (const mot of k.split(' ')) {
    if (mot.length < 5 || VRAIS_MOTS.has(mot)) continue
    const m = MOTS_SEULS.find((x) => presque(mot, x))
    if (m) return FICHES.get(m)!
  }
  return null
}

// ───────── Les rayons ─────────

export type Rayon = { key: string; label: string; emoji: string; mots: string[] }
/** Dans l'ordre d'un tour de magasin (les surgelés en dernier, pour garder le froid). Les mots : en secours,
 *  pour ce que le référentiel ne connaît pas (« tarte aux pommes » → fruits et légumes). */
export const RAYONS: Rayon[] = [
  { key: 'fruits', label: 'Fruits et légumes', emoji: '🍎', mots: ['fruit', 'legume', 'pomme', 'poire', 'banane', 'orange', 'citron', 'fraise', 'raisin', 'tomate', 'salade', 'carotte', 'courgette', 'oignon', 'ail', 'champignon', 'chou', 'herbe', 'potiron', 'courge'] },
  { key: 'boulangerie', label: 'Boulangerie', emoji: '🥖', mots: ['pain', 'baguette', 'viennoiserie', 'wrap', 'tarte', 'brioche', 'patisserie'] },
  { key: 'boucherie', label: 'Viande et poisson', emoji: '🥩', mots: ['viande', 'boeuf', 'porc', 'veau', 'agneau', 'canard', 'poisson', 'charcuterie', 'saucisse', 'filet', 'roti', 'bacon', 'escalope'] },
  { key: 'cremerie', label: 'Crèmerie', emoji: '🥛', mots: ['lait', 'fromage', 'yaourt', 'creme', 'oeuf', 'dessert', 'kefir', 'tomme', 'brebis', 'chevre'] },
  { key: 'traiteur', label: 'Traiteur', emoji: '🥗', mots: ['traiteur', 'quiche', 'plat cuisine', 'plat prepare', 'sushi', 'salade composee'] },
  { key: 'epicerie', label: 'Épicerie salée', emoji: '🥫', mots: ['sauce', 'conserve', 'boite', 'epice', 'huile', 'pate', 'riz', 'apero', 'soupe', 'bocal'] },
  { key: 'sucre', label: 'Épicerie sucrée', emoji: '🍪', mots: ['chocolat', 'biscuit', 'gateau', 'gouter', 'cafe', 'the', 'sucre', 'bonbon', 'confiserie'] },
  { key: 'boissons', label: 'Boissons', emoji: '🧃', mots: ['eau', 'jus', 'boisson', 'vin', 'biere', 'limonade', 'sirop'] },
  { key: 'bebe', label: 'Bébé', emoji: '🍼', mots: ['bebe', 'tetine', 'biberon'] },
  { key: 'hygiene', label: 'Hygiène et beauté', emoji: '🧴', mots: ['savon', 'douche', 'shampoing', 'dent', 'deodorant', 'coton', 'rasoir', 'creme visage', 'maquillage', 'vernis', 'brosse'] },
  { key: 'maison', label: 'Entretien et maison', emoji: '🧽', mots: ['nettoyant', 'menage', 'lessive', 'vaisselle', 'poubelle', 'ampoule', 'pile', 'sac', 'produit', 'detergent', 'desinfectant'] },
  { key: 'animaux', label: 'Animaux', emoji: '🐾', mots: ['chat', 'chien', 'croquette', 'litiere', 'patee', 'oiseau', 'poisson rouge'] },
  { key: 'surgeles', label: 'Surgelés', emoji: '🧊', mots: ['surgele', 'glace', 'congele', 'picard'] },
]
export const AUTRES: Rayon = { key: 'autres', label: 'Autres', emoji: '🛒', mots: [] }

/** Le rayon d'un article : celui du référentiel, sinon le mot le plus long trouvé. */
export function rayonDe(nom: string): Rayon {
  // « Steak haché surgelé », « Haricots en conserve » : le mot qui dit où il se range l'emporte (sauf article connu tel quel)
  const k = cle(nom)
  if (!connuTelQuel(k)) {
    const n = ` ${k} `
    if (/ (surgelee?|congelee?) /.test(n)) return RAYONS.find((r) => r.key === 'surgeles')!
    if (/ en (conserve|boite|bocal) /.test(n)) return RAYONS.find((r) => r.key === 'epicerie')!
  }
  const f = fiche(nom)
  if (f) return RAYONS.find((r) => r.key === f.rayon) ?? AUTRES
  return motDeRayon(cle(nom)) ?? AUTRES
}
/** Le rayon d'après le mot le plus long trouvé (« tarte aux pommes » → fruits et légumes). */
function motDeRayon(k: string): Rayon | null {
  const n = ` ${k} `
  let best: { r: Rayon; l: number } | null = null
  for (const r of RAYONS)
    for (const mot of r.mots) {
      const m = cle(mot)
      if (n.includes(` ${m}`) && (!best || m.length > best.l)) best = { r, l: m.length }
    }
  return best?.r ?? null
}

// ───────── Les quantités ─────────

export type Quantite = { n: number; u: Unite }
const MESURES = ['kg', 'g', 'l', 'cl', 'ml']
const SINGULIERS: Record<string, Unite> = {
  kg: 'kg', kilo: 'kg', kilos: 'kg', kilogramme: 'kg', kilogrammes: 'kg', g: 'g', gr: 'g', gramme: 'g', grammes: 'g',
  l: 'l', litre: 'l', litres: 'l', cl: 'cl', ml: 'ml', tranche: 'tranche', tranches: 'tranche', tr: 'tranche',
  douzaine: 'douzaine', douzaines: 'douzaine', piece: '', pieces: '', pièce: '', pièces: '', unite: '', unites: '', unité: '', unités: '',
  boite: 'boîte', boites: 'boîte', boîte: 'boîte', boîtes: 'boîte', bocal: 'bocal', bocaux: 'bocal', rouleau: 'rouleau', rouleaux: 'rouleau',
  tete: 'tête', tetes: 'tête', tête: 'tête', têtes: 'tête',
}
/** « bouteilles » → « bouteille », « kilos » → « kg » ; inconnu : null. */
function uniteDe(mot: string): Unite | null {
  const m = mot.toLowerCase().replace(/\.$/, '')
  if (m in SINGULIERS) return SINGULIERS[m]
  const s = m.replace(/s$/, '')
  if (/^(paquet|sachet|pot|brique|bouteille|canette|pack|lot|barquette|botte|filet|tube|flacon|tablette|plaquette|bidon|sac|boule|gousse|part|livre|verre|portion|pavé|pave|bouquet|carton|bombe|recharge|dosette|capsule)$/.test(s)) return s === 'pave' ? 'pavé' : s
  return null
}
const PLURIEL: Record<string, string> = { bocal: 'bocaux', rouleau: 'rouleaux', 'boîte': 'boîtes', 'tête': 'têtes' }
const pluriel = (u: string) => PLURIEL[u] ?? (/[sx]$/.test(u) ? u : `${u}s`)
const nombreTexte = (n: number) => String(Math.round(n * 100) / 100).replace('.', ',')

/** « 1,5 kg », « 500 g », « 4 tranches », « 2 » ; vide : un seul. Ce qu'on ne sait pas lire : null. */
export function lireQte(qte: string): Quantite | null {
  const t = qte.trim()
  if (!t) return { n: 1, u: '' }
  const m = /^(\d+(?:[.,]\d+)?)\s*([a-zàâçéèêëîïôûü.]*)$/i.exec(t)
  if (!m) return null
  const n = Number(m[1].replace(',', '.'))
  if (!m[2]) return { n, u: '' }
  const u = uniteDe(m[2])
  return u === null ? null : { n, u }
}

export function ecrireQte(q: Quantite): string {
  const nb = nombreTexte(q.n)
  if (!q.u) return nb
  if (MESURES.includes(q.u)) return `${nb} ${q.u}`
  return `${nb} ${q.n > 1 ? pluriel(q.u) : q.u}`
}

/** Pour l'œil seulement : « 1000 g » se lit « 1 kg », « 150 cl » « 1,5 l ». Ce qui est rangé ne change pas (le − / + garde son pas). */
function grande(q: Quantite): string | null {
  if (q.u === 'g' && q.n >= 1000) return `${nombreTexte(q.n / 1000)} kg`
  if (q.u === 'ml' && q.n >= 1000) return `${nombreTexte(q.n / 1000)} l`
  if (q.u === 'cl' && q.n >= 100) return `${nombreTexte(q.n / 100)} l`
  return null
}
export function qteLisible(qte: string): string {
  const q = lireQte(qte)
  return (q && grande(q)) ?? qte
}

/** La quantité en court, pour le − / + : « 1,5 kg », « 4 tr. », « 12 ». */
export function qteCourte(q: Quantite): string {
  const g = grande(q)
  if (g) return g
  const nb = nombreTexte(q.n)
  if (!q.u) return nb
  if (MESURES.includes(q.u)) return `${nb} ${q.u}`
  const court: Record<string, string> = { tranche: 'tr.', douzaine: 'douz.', bouteille: 'bout.', paquet: 'paq.', barquette: 'barq.', 'boîte': 'bte', sachet: 'sach.', brique: 'briq.', rouleau: 'roul.', plaquette: 'plaq.', tablette: 'tabl.', canette: 'can.' }
  return `${nb} ${court[q.u] ?? (q.n > 1 ? pluriel(q.u) : q.u)}`
}

/** De combien monte et descend le − / + : celui de l'article (œufs : 6, pommes : 0,5 kg), sinon selon l'unité. */
export function pasDe(nom: string, q: Quantite): number {
  const f = fiche(nom)
  if (f && f.u === q.u) return f.p
  switch (q.u) {
    case 'kg':
    case 'l':
      return 0.5
    case 'g':
      return q.n <= 250 ? 50 : q.n <= 1000 ? 100 : 250
    case 'cl':
      return 25
    case 'ml':
      return 50
    case 'tranche':
      return 2
    default:
      return 1
  }
}
const MAX: Record<string, number> = { kg: 50, g: 20000, l: 50, cl: 500, ml: 5000 }
/** + : la quantité suivante (texte). */
export function plusUn(nom: string, qte: string): string | null {
  const q = lireQte(qte)
  if (!q) return null
  const n = Math.min(MAX[q.u] ?? 99, Math.round((q.n + pasDe(nom, q)) * 100) / 100)
  return ecrireQte({ n, u: q.u })
}
/** − : la quantité d'avant, ou null quand il n'y en aurait plus (on retire alors l'article). */
export function moinsUn(nom: string, qte: string): string | null {
  const q = lireQte(qte)
  if (!q) return null
  const pas = pasDe(nom, q)
  // en dessous d'un pas (6 œufs, 0,5 kg, 1 paquet) : l'article part de la liste
  let n = Math.round((q.n - pas) * 100) / 100
  if (n < pas - 1e-9) {
    if (q.n > pas + 1e-9) n = pas
    else return null
  }
  return ecrireQte({ n, u: q.u })
}

/** Une quantité qu'on peut faire monter et descendre d'un toucher : un nombre seul (« 2 »), ou rien (1). */
export function nombre(qte: string): number | null {
  if (!qte) return 1
  return /^\d+$/.test(qte) ? Number(qte) : null
}

/** Deux quantités du même article, additionnées (500 g + 1 kg = 1 500 g). null : unités qui ne s'ajoutent pas. */
export function additionner(a: string, b: string): string | null {
  const x = lireQte(a)
  const y = lireQte(b)
  if (!x || !y) return null
  const base: Record<string, [string, number]> = { kg: ['g', 1000], g: ['g', 1], l: ['ml', 1000], cl: ['ml', 10], ml: ['ml', 1] }
  if (x.u === y.u) return ecrireQte({ n: Math.round((x.n + y.n) * 100) / 100, u: x.u })
  const bx = base[x.u]
  const by = base[y.u]
  if (bx && by && bx[0] === by[0]) {
    const total = x.n * bx[1] + y.n * by[1]
    return ecrireQte({ n: Math.round((total / bx[1]) * 100) / 100, u: x.u })
  }
  return null
}

// ───────── Comprendre ce qu'on tape ─────────

const NOMBRES: Record<string, number> = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, onze: 11, douze: 12, quinze: 15, vingt: 20, trente: 30 }
const MOT_UNITE = '(?:kg|kilos?|kilogrammes?|g|gr|grammes?|l|litres?|cl|ml|paquets?|sachets?|bo[iî]tes?|pots?|briques?|bouteilles?|canettes?|packs?|lots?|barquettes?|bottes?|filets?|tranches?|rouleaux?|tubes?|flacons?|bocal|bocaux|tablettes?|plaquettes?|bidons?|sacs?|boules?|t[eê]tes?|gousses?|parts?|pi[eè]ces?|unit[eé]s?|douzaines?|livres?|verres?|portions?|pav[eé]s?|bouquets?|cartons?)'
// un nombre, puis une unité collée ou non (« 500g », « 2 kg ») ou un espace ; « 2 lait » n'est pas « 2 l » de « ait »
const RE_DEBUT = new RegExp(`^(\\d+(?:[.,]\\d+)?)(?:\\s*(${MOT_UNITE})\\.?(?=\\s|d['’]|$)|(?=\\s))\\s*(?:de\\s+|d['’]\\s*|des\\s+|du\\s+)?(.+)$`, 'i')
const RE_FIN = new RegExp(`^(.+?)\\s+(\\d+(?:[.,]\\d+)?)\\s*(${MOT_UNITE})\\.?$`, 'i')
const RE_FOIS = /(?:^|\s)(?:[x×*]\s?(\d+)|(\d+)\s?[x×*]|\((\d+)\)|(\d+)\s?fois)(?=\s|$)/i
const RE_PACK = /(\d+)\s?[x×]\s?(\d+(?:[.,]\d+)?)\s?(l|cl|g|kg)\b/i

/** Un produit qu'on connaît, avec ou sans son petit mot devant (« du pain »). */
const estProduit = (x: string) => !!fiche(x.replace(/^(?:(?:une?|le|la|les|des|du|de la|\d+)\s+|de l’|l’|d’|de )/i, ''))
/** « J'ai besoin d'un rasoir », dit au micro du clavier : « un rasoir » (besoin.ts). */
export const sansPhrase = (t: string): string => (connuTelQuel(cle(t)) ? t : lexique ? (lexique.phrase?.(t) ?? t) : sansBesoin(t, estProduit))

/** Ce qu'on tape : « 2 lait », « 500g de farine », « œufs x6 », « une douzaine d'œufs » → le nom et la quantité. */
export function comprendre(saisie: string): Article {
  const dit = sansPhrase(saisie)
  let t = (lexique ? lexique.preparer(dit) : dit).trim().replace(/\s+/g, ' ')
  const deja = lireArticle(t)
  if (deja.qte) return { nom: corrigerArticle(majuscule(deja.nom)), qte: deja.qte }
  // « pack 6x1,5L » : le format reste dans le nom
  if (RE_PACK.test(t)) return { nom: majuscule(t.replace(RE_PACK, (_, a, b, u) => `${a} × ${b.replace('.', ',')} ${u.toUpperCase() === 'L' ? 'L' : u}`)), qte: '' }
  // les façons de dire une quantité, ramenées à des chiffres
  t = t
    .replace(/^(?:un |une )?demi[- ]kilos?\b/i, '0,5 kg')
    .replace(/^1\/2\s*(kg|l)\b/i, '0,5 $1')
    .replace(/^(?:une )?demi[- ]douzaines?\b/i, '0,5 douzaine')
    .replace(/^(\d+)\s+ou\s+(\d+)\b/, '$2')
  // (« Le Chat », « L’Or », « La Vache qui rit » : l'article fait partie de la marque)
  if (!MARQUES_VERS.has(cle(t))) t = t.replace(/^(?:quelques|des|du|de la|les|le|la)\s+|^(?:de l|l)['’]\s*/i, '')
  const mot = /^([a-zéè]+)\b/i.exec(t)?.[1]?.toLowerCase()
  if (mot && mot in NOMBRES && t.length > mot.length + 1) t = `${NOMBRES[mot]}${t.slice(mot.length)}`
  // un multiplicateur : x2, 2x, ×2, (2), 2 fois
  let fois = 1
  const f = RE_FOIS.exec(t)
  if (f) {
    fois = Number(f[1] ?? f[2] ?? f[3] ?? f[4])
    t = (t.slice(0, f.index) + t.slice(f.index + f[0].length)).trim()
  }
  let nom = t
  let q: Quantite | null = null
  // « Pastis 51 », « 7 up », « 1664 » : le chiffre est dans la marque
  const chiffree = /\d/.test(t) && MARQUES_VERS.has(cle(t))
  let m = chiffree ? null : RE_DEBUT.exec(t)
  if (m && !/^\d+\s*(?:ans?|h|min)\b/i.test(t)) {
    nom = m[3]
    q = { n: Number(m[1].replace(',', '.')), u: m[2] ? (uniteDe(m[2]) ?? '') : '' }
  } else if (!chiffree && (m = RE_FIN.exec(t))) {
    nom = m[1]
    q = { n: Number(m[2].replace(',', '.')), u: uniteDe(m[3]) ?? '' }
  }
  // « lait 2 » : un petit nombre à la fin d'un article connu
  if (!q && fois === 1 && !chiffree) {
    const fin = /^(.+?)\s+(\d{1,2})$/.exec(nom)
    // (« couches taille 4 », « lait 2e âge », « café n° 5 » : un numéro, pas une quantité)
    if (fin && Number(fin[2]) >= 1 && !/(?:^|\s)(?:taille|t|n°|numéro|numero|pointure|calibre|indice|âge|age|type|force)$/i.test(fin[1]) && ficheExacte(cle(fin[1]))) {
      nom = fin[1]
      q = { n: Number(fin[2]), u: '' }
    }
  }
  nom = nom.replace(/^(?:de |d['’]|des |du )/i, '').trim()
  // les abréviations : « pq » → « Papier toilette » ; dans une autre langue, le nom français du produit
  const long = lexique ? lexique.vers(nom) : ABREGES_MAP.get(cle(nom))
  if (long) nom = long
  // un nombre seul pour ce qui s'achète en tranches (« jambon x4 ») : des tranches
  const parTranches = fiche(nom)?.u === 'tranche'
  if (q) {
    // une livre = 500 g ; une douzaine = 12 (sauf pour ce qui se compte à la douzaine : les huîtres)
    if (q.u === 'livre') q = { n: q.n * 500, u: 'g' }
    if (q.u === 'douzaine' && fiche(nom)?.u !== 'douzaine') q = { n: q.n * 12, u: '' }
    q = { n: q.n * fois, u: !q.u && parTranches ? 'tranche' : q.u }
  } else if (fois > 1) q = { n: fois, u: parTranches ? 'tranche' : '' }
  if (!nom) return { nom: majuscule(t), qte: '' }
  // « un paquet », « une bouteille » : un seul, ça va sans dire
  const seul = q && q.n === 1 && !MESURES.includes(q.u) && q.u !== 'tranche' && q.u !== 'douzaine'
  // sauf pour ce qu'on prend d'habitude en plus grand : « une carotte » n'est pas 1 kg, ni « un œuf » une douzaine (Elisa, 27 déc.)
  const f1 = seul ? fiche(nom) : null
  const unSeul = !!f1 && (f1.d !== 1 || !!f1.u)
  // bien écrit, sans attendre (« fromage rapee » → « Fromage râpé ») : la ligne tapée le montre déjà
  return { nom: corrigerArticle(majuscule(nom)), qte: q && (!seul || unSeul) ? ecrireQte(q) || '1' : '' }
}

/** Sans quantité tapée : la quantité habituelle de l'article (« Œufs » → 12, « Pommes » → 1 kg, « Jambon » → 4 tranches). */
export function completer(a: Article): Article {
  // « 1/2 baguette » : la quantité est déjà dans le nom
  if (a.qte || /^\d+\/\d/.test(a.nom)) return a
  const f = fiche(a.nom)
  if (!f || (f.d === 1 && !f.u)) return a
  return { nom: a.nom, qte: ecrireQte({ n: f.d, u: f.u }) }
}

// ───────── Ce qui va avec ─────────

const AVEC_MAP = new Map<string, string[]>(
  AVEC.trim()
    .split('\n')
    .map((l) => {
      const [k, v] = l.split('=')
      return [cle(k), v.split(',').map((x) => x.trim())]
    }),
)

/** Les idées « pour aller avec » ce qu'il y a déjà dans la liste (les derniers ajoutés d'abord ; pas ce qui y est déjà). */
export function pourAllerAvec(noms: string[], max = 2): { avec: string; idees: string[] }[] {
  const presents = new Set<string>()
  for (const n of noms) {
    presents.add(cle(n))
    const f = fiche(n)
    if (f) presents.add(cle(f.nom))
  }
  const tout = ` ${noms.map(cle).join(' ')} `
  const deja = (x: string) => {
    const k = cle(x)
    const f = fiche(x)
    return presents.has(k) || (!!f && presents.has(cle(f.nom))) || tout.includes(` ${k} `)
  }
  const vus = new Set<string>()
  const out: { avec: string; idees: string[] }[] = []
  for (const nom of [...noms].reverse()) {
    const f = fiche(nom)
    const idees = AVEC_MAP.get(cle(f?.nom ?? nom)) ?? AVEC_MAP.get(cle(nom)) ?? []
    const reste = idees.filter((x) => dicible(x) && !deja(x) && !vus.has(cle(x))).slice(0, 4)
    if (!reste.length) continue
    reste.forEach((x) => vus.add(cle(x)))
    out.push({ avec: nom, idees: reste })
    if (out.length >= max) break
  }
  return out
}

// ───────── Ce que la famille ajoute souvent ─────────

// ───────── Préciser (Elisa, 21 novembre : « toujours préciser les légumes ») ─────────

const saisonDe = (m: number) => (m === 12 || m <= 2 ? 0 : m <= 5 ? 1 : m <= 8 ? 2 : 3) // hiver, printemps, été, automne
const LEGUMES_SAISON = [
  ['Carottes', 'Poireaux', 'Endives', 'Potiron', 'Choux de Bruxelles', 'Pommes de terre'],
  ['Asperges', 'Radis', 'Petits pois', 'Épinards', 'Carottes', 'Salade'],
  ['Tomates', 'Courgettes', 'Aubergines', 'Poivrons', 'Haricots verts', 'Concombre'],
  ['Potiron', 'Champignons', 'Poireaux', 'Brocolis', 'Carottes', 'Courge butternut'],
]
/** Ceux qu'on achète toute l'année (Elisa, 21 novembre : « mes avocats, mes carottes, mais pas légumes »). */
const LEGUMES_TOUJOURS = ['Tomates', 'Courgettes', 'Salade', 'Concombre', 'Oignons', 'Pommes de terre']
const FRUITS_SAISON = [
  ['Clémentines', 'Oranges', 'Pommes', 'Poires', 'Kiwis', 'Bananes'],
  ['Fraises', 'Pommes', 'Bananes', 'Kiwis', 'Rhubarbe', 'Citrons'],
  ['Pêches', 'Abricots', 'Melon', 'Pastèque', 'Cerises', 'Fraises'],
  ['Pommes', 'Poires', 'Raisin', 'Clémentines', 'Figues', 'Bananes'],
]
const FRUITS_TOUJOURS = ['Bananes', 'Pommes', 'Citrons', 'Kiwis']
const sansDouble = (l: string[]) => l.filter((x, n) => l.findIndex((y) => cle(y) === cle(x)) === n)
/** Les mots trop généraux pour une liste de courses, et ce qu'on propose à la place : du concret, chacun avec sa vraie
 *  icône (de saison pour les fruits et légumes). Jamais « Légumes », « Viande », « Surgelés »… dans les suggestions. */
const GENERAUX: [string[], (m: number) => string[]][] = [
  [['légumes', 'légume'], (m) => sansDouble(['Carottes', 'Avocats', ...LEGUMES_SAISON[saisonDe(m)], ...LEGUMES_TOUJOURS]).slice(0, 10)],
  [['fruits', 'fruit'], (m) => sansDouble([...FRUITS_SAISON[saisonDe(m)], ...FRUITS_TOUJOURS]).slice(0, 8)],
  [['légumes surgelés'], () => ['Haricots verts surgelés', 'Épinards surgelés', 'Petits pois surgelés', 'Brocolis surgelés']],
  [['viande', 'viandes'], () => ['Poulet', 'Viande hachée', 'Saucisses', 'Lardons', 'Jambon']],
  [['poisson', 'poissons'], () => ['Saumon', 'Cabillaud', 'Thon', 'Crevettes']],
  [['fromage', 'fromages'], () => ['Emmental', 'Mozzarella', 'Camembert', 'Comté']],
  [['charcuterie'], () => ['Jambon', 'Saucisson', 'Lardons', 'Saucisses']],
  [['boisson', 'boissons'], () => ['Eau', 'Jus d’orange', 'Lait', 'Sirop', 'Thé']],
  [['surgelés', 'surgelé'], () => ['Haricots verts surgelés', 'Épinards surgelés', 'Petits pois surgelés', 'Pizza surgelée', 'Glace']],
  [['conserves', 'conserve'], () => ['Thon', 'Maïs', 'Tomates concassées']],
  [['desserts', 'dessert'], () => ['Yaourts', 'Compote', 'Crème dessert', 'Glace']],
  [['produits laitiers', 'laitages', 'laitage'], () => ['Lait', 'Yaourts', 'Beurre', 'Crème fraîche', 'Emmental']],
  [['féculents', 'féculent'], () => ['Pâtes', 'Riz', 'Pommes de terre']],
  [['crudités', 'crudité'], () => ['Carottes', 'Concombre', 'Tomates cerises', 'Radis']],
]
const PRECISIONS: Record<string, (m: number) => string[]> = Object.fromEntries(GENERAUX.flatMap(([noms, f]) => noms.map((n) => [cle(n), f])))
/** « Légumes verts », « Fruits de saison » : rangés avec les légumes ou les fruits, tout aussi généraux. */
function cleGenerale(nom: string): string | null {
  const k = cle(nom)
  if (PRECISIONS[k]) return k
  if (!/^(legume|fruit)\b/.test(k)) return null
  const f = fiche(nom)
  const kf = f ? cle(f.nom) : ''
  return kf === 'legume' || kf === 'fruit' ? kf : null
}
/** Un nom trop général (« Légumes ») : ce qu'on propose à la place ; sinon null. */
export function precisions(nom: string, mois = new Date().getMonth() + 1): string[] | null {
  const k = cleGenerale(nom)
  return k ? PRECISIONS[k](mois).filter(dicible) : null
}
export const estVague = (nom: string) => !!cleGenerale(nom)

/** Les idées de départ : du concret, de saison (plus de « Fruits » ni de « Légumes »). */
export function ideesCourses(mois = new Date().getMonth() + 1): string[] {
  const s = saisonDe(mois)
  return ['Pain', 'Lait', 'Œufs', FRUITS_SAISON[s][0], LEGUMES_SAISON[s][0], 'Beurre', 'Fromage râpé', 'Yaourts', 'Café', 'Pâtes', 'Riz', FRUITS_SAISON[s][1], LEGUMES_SAISON[s][1], 'Papier toilette', 'Lessive']
}
export const IDEES_COURSES = ideesCourses()

type Histo = Record<string, { nom: string; n: number; le: number }>
const HISTO = (famille: string) => `nidoo.courses.${famille}`

function lireHisto(famille: string): Histo {
  try {
    return JSON.parse(localStorage.getItem(HISTO(famille)) ?? '{}') as Histo
  } catch {
    return {}
  }
}

/** On retient ce que la famille ajoute (sur cet appareil), pour le proposer en premier. */
export function retenir(famille: string, nom: string) {
  const h = lireHisto(famille)
  const k = cle(nom)
  if (!k) return
  h[k] = { nom, n: (h[k]?.n ?? 0) + 1, le: Date.now() }
  try {
    localStorage.setItem(HISTO(famille), JSON.stringify(h))
  } catch {
    /* sans conséquence */
  }
}

/** L'historique des courses (sur cet appareil) : ce que la famille a déjà ajouté, combien de fois, et quand pour la
 *  dernière fois ; le plus récent d'abord, ou le plus fréquent. */
export function historique(famille: string, ordre: 'recents' | 'frequents' = 'recents'): { nom: string; n: number; le: number }[] {
  return fusionner(Object.values(lireHisto(famille)))
    .filter((x) => !estVague(x.nom))
    .sort((a, b) => (ordre === 'frequents' ? b.n - a.n || b.le - a.le : b.le - a.le))
}

/** Un article retenu plusieurs fois sous des noms un peu différents (« Fromage râpé », « Fromage rapee ») n'est
 *  qu'une ligne, au nom bien écrit, avec toutes ses fois (Elisa, 3 déc. : « fusionner tout »). */
function fusionner(liste: { nom: string; n: number; le: number }[]): { nom: string; n: number; le: number }[] {
  const out: { nom: string; n: number; le: number }[] = []
  for (const x of [...liste].sort((a, b) => b.n - a.n || b.le - a.le)) {
    if (!x.nom) continue
    const nom = corrigerArticle(x.nom)
    const pareil = out.find((y) => memeAchat(y.nom, nom))
    if (pareil) {
      pareil.n += x.n
      pareil.le = Math.max(pareil.le, x.le)
    } else out.push({ nom, n: x.n, le: x.le })
  }
  return out
}

/** « Michel et Augustin », « Ben and Jerry's » : le mot du milieu, dans la langue où on l'a dit. */
const RE_MARQUES_ET = new RegExp(`(^|[^a-zà-ÿ])(${MARQUES_ET.map((x) => x.split(/ (?:et|&) /).map((m) => m.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/[’']/g, '[’\']')).join('\\s+(?:et|and|y|e|und|&)\\s+')).join('|')})(?![a-zà-ÿ])`, 'gi')
/** « Pizza jambon et fromage », « yaourt fraise et framboise » : un seul article, avec deux goûts. */
const A_GOUTS = /^(?:(?:une?|des|du|de la|le|la|les|\d+)\s+)?(?:pizzas?|raviolis?|tortellinis?|quiches?|sandwichs?|yaourts?|glaces?|soupes?|velout[ée]s?|chips|tartes?|confitures?|jus|salades?|sauces?|cakes?|gratins?|compotes?|smoothies?|sirops?|infusions?|lasagnes?|cr[êe]pes?|wraps?|chocolats?|muesli|barres?|gnocchis?|nems?|croquettes?|omelettes?)\s+(?:.+\s)?(\S+)$/i
const DE_BASE = new Set(['lait', 'beurre', 'pain', 'oeuf', 'sucre', 'sel', 'eau', 'cafe', 'riz', 'pate', 'farine', 'huile'])
const deuxGouts = (a: string, b: string) => { const m = A_GOUTS.exec(a); return !!m && connuTelQuel(cle(m[1])) && connuTelQuel(cle(b)) && !DE_BASE.has(cle(b)) }
/** « du lait et du pain, plus un rasoir » : un morceau par « et » (« plus de beurre » n'en est pas un : il n'y en a plus). */
function couperEt(entier: string): string[] {
  const t = sansPhrase(entier)
  if (connuTelQuel(cle(t))) return [t]
  const m = t.split(/\s+(et|ni|puis|plus(?!\s+(?:de\s(?!la\s|l['’])|d['’]))|aussi)\s+/i)
  const out = [m[0]]
  for (let i = 1; i < m.length; i += 2) {
    const avant = out[out.length - 1]
    if (/^et$/i.test(m[i]) && deuxGouts(avant, m[i + 1])) out[out.length - 1] = `${avant} et ${m[i + 1]}`
    else out.push(m[i + 1])
  }
  // « besoin de lait de beurre et d'œufs » : chaque « de » en est un, si tout est connu (« lait de coco » reste entier)
  if (t === entier || !/(?:besoin|plus|pas|court|manqu\S*|envie) d/i.test(entier)) return out
  return out.flatMap((x) => { const p = x.replace(/^(?:de\s|d['’])/i, '').split(/\s+(?:de\s+|d['’])/i); return p.length > 1 && !connuTelQuel(cle(x)) && p.every((y) => connuTelQuel(cle(y))) ? p : [x] })
}
/** « Du lait, y en a plus » : la fin de phrase n'est pas un article. */
const RESTE = /^(?:(?:il|on|j['’])\s?)?(?:n['’])?(?:y\s)?en (?:a|ai|reste) (?:presque |bient[ôo]t )?plus$/i
/** Une liste dite d'une traite (« du lait, six œufs et des pommes ») : un article par morceau. */
export function decouperListe(texte: string): string[] {
  return texte
    .replace(RE_MARQUES_ET, (_, avant: string, m: string) => avant + m.replace(/\s+(\S+)\s+/, '\u0001$1\u0001'))
    // (une virgule entre deux chiffres reste : « 1,5 kg de pommes » ; un point suivi d'un espace sépare, comme la dictée)
    .split(/\s*(?:;|,(?!\d)|\n|\.\s+)\s*/)
    // la phrase autour d'abord : « j'ai besoin d'un rasoir et de mousse » en fait deux
    .filter((x) => !RESTE.test(x.trim()))
    .flatMap((x) => couperEt(x.trim()))
    // (« Et 1 kg de pommes » : la dictée commence parfois une phrase par « et »)
    .flatMap((x) => (lexique ? lexique.couper(x) : x))
    .map((x) => sansPhrase(x.trim().replace(/^(?:et|puis|plus(?!\s+(?:de\s|d['’]))|aussi)\s+/i, '').replace(/[.!?]+$/, '')).replace(/\u0001/g, ' '))
    .filter((x) => x.length > 1)
}
/** Ce qu'on a écrit ou dicté dans le champ des courses, article par article, comme ils arriveront. Au micro du clavier, on ne dit
 *  pas les virgules : « et » suffit, si chaque morceau est un produit qu'on connaît (« cadeau Tom et Léa » reste entier). */
export function articlesEcrits(ecrit: string, dicte = false): string[] {
  // (« Deux kilos », une pause, « de pommes » : un seul article)
  const texte = recollerQuantites(ecrit)
  const l = decouperParle(texte)
  return l.length < 2 || dicte || /;|,(?!\d)|\n/.test(texte) || l.every((x) => rayonDe(comprendre(x).nom).key !== 'autres') ? l : [texte.trim()]
}

/** Un article du catalogue, exactement (« pain », « crème fraîche ») : pas une ressemblance. */
const auCatalogue = (nom: string) => connuTelQuel(cle(nom))
// (« lait » ne commence pas par « la »)
const DEVANT = /^(?:(?:de la|du|des|une?|le|la|les|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|douze|\d+)\s+|(?:de l’|l’)\s*)/i
/** À voix haute, on ne dit pas les virgules (Elisa, 26 déc.) : « du pain de l'huile d'olive du lait », « pain beurre confiture ».
 *  Coupé seulement si chaque morceau est un article connu : « confiture de fraises des bois » reste entière. */
export function decouperParle(texte: string): string[] {
  return decouperListe(texte.replace(/[ʼ']/g, '’')).flatMap((x) => {
    if (auCatalogue(x.replace(DEVANT, ''))) return [x]
    if (DEVANT.test(x)) {
      const l = x.split(/\s+(?!(?:des (?:bois|champs|îles|iles|alpes)|du (?:jardin|pays|jour|terroir|marché)|de la (?:mer|ferme|maison)|de l’océan)(?=\s|$))(?=(?:de la|du|des|une?|deux|trois|quatre|cinq|six|\d+)\s|de l’)/i).filter(Boolean)
      if (l.length > 1 && l.every((y) => { const n = comprendre(y.replace(/^(?:de la|de l’|du|des|une?)\s*/i, '')).nom; return n.split(' ').length <= 4 && (auCatalogue(n) || auCatalogue(n.replace(/s$/, ''))) })) return l
      return [x]
    }
    const m = x.split(/\s+/)
    if (m.length < 3 || m.length > 9) return [x]
    // le moins de morceaux possible, tous connus : « crème fraîche lait œufs » en fait trois
    const mieux: (string[] | null)[] = [[]]
    for (let i = 1; i <= m.length; i++) {
      mieux[i] = null
      for (let n = Math.min(3, i); n > 0; n--) {
        const avant = mieux[i - n], nom = m.slice(i - n, i).join(' ')
        if (avant && auCatalogue(nom) && (!mieux[i] || avant.length + 1 < mieux[i]!.length)) mieux[i] = [...avant, nom]
      }
    }
    const l = mieux[m.length]
    return l && l.length > 2 ? l : [x]
  })
}

/** Les idées du moment : d'abord ce qu'on ajoute souvent (et ce qui vient d'être acheté), puis les classiques. */
export function souvent(famille: string, dansLaListe: string[], achetes: string[], max = 10): string[] {
  const presents = new Set(dansLaListe.flatMap((n) => [cle(n), cle(fiche(n)?.nom ?? n)]))
  const frequents = fusionner(Object.values(lireHisto(famille)))
    .sort((a, b) => b.n - a.n || b.le - a.le)
    .map((x) => x.nom)
  const out: string[] = []
  for (const nom of [...frequents, ...achetes, ...ideesCourses()]) {
    const k = cle(nom)
    if (estVague(nom) || !dicible(nom)) continue // « Légumes », « Fruits », « Viande » : on propose du concret
    if (!k || presents.has(k) || presents.has(cle(fiche(nom)?.nom ?? nom)) || out.some((x) => cle(x) === k)) continue
    out.push(nom)
    if (out.length >= max) break
  }
  return out
}

// ───────── L'émoji d'un article (les tuiles de suggestions) ─────────

/** Un émoji par article courant (clé « à la cle() » → émoji) ; sinon celui de son rayon. */
const EMOJIS: [string, string][] = ([
  ['pain de mie', '🍞'], ['pain', '🥖'], ['baguette', '🥖'], ['brioche', '🍞'], ['croissant', '🥐'], ['viennoiserie', '🥐'], ['wrap', '🌯'], ['tortilla', '🌮'],
  ['lait', '🥛'], ['oeuf', '🥚'], ['beurre', '🧈'], ['fromage', '🧀'], ['mozzarella', '🧀'], ['parmesan', '🧀'], ['emmental', '🧀'], ['raclette', '🧀'], ['yaourt', '🥄'], ['creme', '🥛'],
  ['poulet', '🍗'], ['dinde', '🍗'], ['viande hachee', '🥩'], ['steak', '🥩'], ['boeuf', '🥩'], ['veau', '🥩'], ['porc', '🥩'], ['agneau', '🥩'], ['jambon', '🍖'], ['lardon', '🥓'], ['bacon', '🥓'],
  ['saucisse', '🌭'], ['merguez', '🌭'], ['saumon', '🐟'], ['thon', '🐟'], ['poisson', '🐟'], ['crevette', '🦐'], ['moule', '🦪'], ['huitre', '🦪'],
  ['pate', '🍝'], ['spaghetti', '🍝'], ['lasagne', '🍝'], ['riz', '🍚'], ['farine', '🌾'], ['semoule', '🌾'], ['cereale', '🥣'], ['sucre', '🍬'], ['sel', '🧂'], ['poivre', '🧂'],
  ['huile', '🫒'], ['olive', '🫒'], ['vinaigre', '🫙'], ['moutarde', '🫙'], ['mayonnaise', '🫙'], ['ketchup', '🍅'], ['sauce tomate', '🥫'], ['tomate concassee', '🥫'], ['conserve', '🥫'],
  ['haricot', '🫘'], ['lentille', '🫘'], ['pois chiche', '🫘'], ['sauce soja', '🍶'], ['bouillon', '🍲'], ['epice', '🌶️'], ['piment', '🌶️'], ['herbe', '🌿'], ['basilic', '🌿'], ['persil', '🌿'],
  ['tomate', '🍅'], ['carotte', '🥕'], ['pomme de terre', '🥔'], ['oignon', '🧅'], ['ail', '🧄'], ['echalote', '🧅'], ['salade', '🥬'], ['poireau', '🥬'], ['chou', '🥬'], ['epinard', '🥬'],
  ['concombre', '🥒'], ['courgette', '🥒'], ['poivron', '🫑'], ['aubergine', '🍆'], ['champignon', '🍄'], ['brocoli', '🥦'], ['mai', '🌽'], ['avocat', '🥑'], ['potiron', '🎃'], ['courge', '🎃'],
  ['gingembre', '🫚'], ['citron', '🍋'], ['pomme', '🍎'], ['poire', '🍐'], ['banane', '🍌'], ['orange', '🍊'], ['clementine', '🍊'], ['mandarine', '🍊'], ['fraise', '🍓'], ['raisin', '🍇'],
  ['cerise', '🍒'], ['peche', '🍑'], ['abricot', '🍑'], ['ananas', '🍍'], ['mangue', '🥭'], ['kiwi', '🥝'], ['melon', '🍈'], ['pasteque', '🍉'], ['noix de coco', '🥥'], ['fruit', '🍎'], ['legume surgele', '🥦'], ['legume', '🥕'],
  ['cafe', '☕'], ['the', '🍵'], ['chocolat', '🍫'], ['biscuit', '🍪'], ['cookie', '🍪'], ['gateau', '🍰'], ['miel', '🍯'], ['confiture', '🍯'], ['pate a tartiner', '🍫'], ['bonbon', '🍬'], ['chip', '🥔'],
  ['noix', '🥜'], ['cacahuete', '🥜'], ['amande', '🥜'], ['glace', '🍨'], ['pizza', '🍕'], ['frite', '🍟'], ['surgele', '🧊'],
  ['eau', '💧'], ['jus', '🧃'], ['soda', '🥤'], ['coca', '🥤'], ['biere', '🍺'], ['vin', '🍷'], ['champagne', '🍾'], ['sirop', '🧃'],
  ['lessive', '🧺'], ['adoucissant', '🧺'], ['liquide vaisselle', '🧽'], ['pastille lave vaisselle', '🧽'], ['eponge', '🧽'], ['papier toilette', '🧻'], ['essuie tout', '🧻'], ['mouchoir', '🧻'], ['sac poubelle', '🗑️'],
  ['savon', '🧼'], ['gel douche', '🧴'], ['shampoing', '🧴'], ['dentifrice', '🪥'], ['brosse a dent', '🪥'], ['coton', '☁️'], ['couche', '👶'], ['lingette', '🧻'], ['petit pot', '🍼'], ['lait infantile', '🍼'],
  ['croquette', '🐾'], ['patee', '🐾'], ['litiere', '🐈'],
] as [string, string][]).sort((a, b) => b[0].length - a[0].length)

/** Les familles du référentiel élargi : leur émoji et leur icône en feutrine (null : pas d'icône). */
const FAMILLES: Record<string, [string, string | null]> = {
  fromage: ['🧀', 'fromage'], fruit: ['🍎', null], legume: ['🥕', null], pain: ['🥖', 'baguette'], gateau: ['🍰', null],
  lait: ['🥛', 'lait'], yaourt: ['🥄', 'yaourt'], creme: ['🥛', 'creme'], steak: ['🥩', 'steak'], poulet: ['🍗', 'poulet'],
  jambon: ['🍖', 'jambon'], poisson: ['🐟', 'poisson'], pates: ['🍝', 'pates'], riz: ['🍚', 'riz'], conserve: ['🥫', null],
  sauce: ['🫙', null], epices: ['🌶️', 'epices'], herbe: ['🌿', 'basilic'], apero: ['🥨', null], soupe: ['🍲', null], biscuits: ['🍪', 'biscuits'], chocolat: ['🍫', 'chocolat'],
}
export function emojiDe(nom: string): string {
  const f = fiche(nom)
  const k = cle(f?.nom ?? nom)
  const kk = cle(nom)
  const debut = (x: string, m: string) => x === m || x.startsWith(m + ' ')
  for (const [m, e] of EMOJIS) if (debut(k, m) || debut(kk, m)) return e
  return (f?.fam && FAMILLES[f.fam]?.[0]) || rayonDe(nom).emoji
}

// Les vraies icônes (des articles en feutrine, public/art/courses) : Elisa, 21 novembre, « faire des vrais icônes,
// là c'est le bordel, on a des répétitions ». Tout le référentiel en a une (coursesIcones.ts).
const ICONES = new Map<string, string>()
/** Le premier nom de sa ligne : celui que l'icône montre vraiment. */
const NOM_ICONE = new Map<string, string>()
for (const ligne of ICONES_ARTICLES.trim().split('\n')) {
  const [fichier, noms] = ligne.split(': ')
  for (const n of noms.split(',')) ICONES.set(cle(n), fichier)
  NOM_ICONE.set(fichier, cle(noms.split(',')[0]))
}
/** Le début le plus long d'un nom qui a son icône : « noix de muscade moulue » → « noix de muscade » (jamais « noix »). */
function iconeDuDebut(k: string): string | null {
  const mots = k.split(' ')
  for (let n = mots.length; n > 0; n--) {
    const f = ICONES.get(mots.slice(0, n).join(' '))
    if (f) return f
  }
  return null
}
const icones = new Map<string, string>()
/** L'icône en feutrine d'un article (le nom du fichier dans public/art/courses). Le nom écrit d'abord (« choux de Bruxelles »),
 *  puis celui du référentiel, puis sa famille ; sinon l'icône de son rayon, et un sac de courses pour ce qu'on ne connaît pas. */
export function iconeDe(nom: string): string {
  const kk = cle(nom)
  const deja = icones.get(kk)
  if (deja) return deja
  const fi = fiche(nom)
  // une marque prend l'image de ce que c'est : « Canard WC » n'est pas un magret, ni « Carte d'Or » une enveloppe
  const marque = FICHES.has(kk) || ICONES.has(kk) ? null : marqueDevant(kk)
  // un autre nom d'un article non plus ne se juge pas à son premier mot : « Noix coco » n'est pas une noix, ni « Pain hamburger » un pain
  const autreNom = !FICHES.has(kk) && !ICONES.has(kk) && connuTelQuel(kk)
  const debut = marque ? iconeDuDebut(apresMarque(kk) ?? '') : autreNom ? null : iconeDuDebut(kk)
  const f = debut ?? (fi && (iconeDuDebut(cle(fi.nom)) ?? (fi.fam && FAMILLES[fi.fam]?.[1]))) ?? ICONES_RAYONS[rayonDe(nom).key]
  icones.set(kk, f || ICONES_RAYONS.autres)
  return f || ICONES_RAYONS.autres
}
export const iconeDuRayon = (cleRayon: string): string => ICONES_RAYONS[cleRayon] ?? ICONES_RAYONS.autres

// ───────── Tous les rayons (Elisa, 23 décembre : « une page sur les courses, est-ce que tout est catégorisé ? ») ─────────

/** Un article du référentiel, prêt à montrer. `courant` : un article de tous les jours, ou celui qui donne son nom à l'icône. */
export type ArticleRayon = { nom: string; icone: string; courant: boolean }
export type CoinDeRayon = { titre: string; articles: ArticleRayon[] }
const parRayon = new Map<string, CoinDeRayon[]>()
/** Tout ce qu'on trouve dans un rayon, coin par coin : dans l'ordre des icônes, les articles de tous les jours d'abord. */
export function coinsDuRayon(cleRayon: string): CoinDeRayon[] {
  const deja = parRayon.get(cleRayon)
  if (deja) return deja
  const ici = CATALOGUE.filter((f) => f.rayon === cleRayon && dicible(f.nom)).map((f) => ({ f, icone: iconeDe(f.nom) }))
  // l'article qui donne son nom à l'icône (« Betterave »), sinon le premier qui la porte dans ce rayon
  const simple = new Map<string, Fiche>()
  for (const { f, icone } of ici) if (!simple.has(icone) || cle(f.nom) === NOM_ICONE.get(icone)) simple.set(icone, f)
  const articles = ici.map(({ f, icone }) => ({ nom: majuscule(f.nom), icone, courant: COURANTS.has(f) || simple.get(icone) === f }))
  const plan = (COINS[cleRayon] ?? [['', '*']]).map(([titre, icones]) => ({ titre, icones: icones.split(' ') }))
  const range = (i: string) => plan.findIndex((c) => c.icones.includes(i))
  const reste = range('*')
  const coins = plan.map(({ titre, icones }, n) => {
    const place = (a: ArticleRayon) => { const i = icones.indexOf(a.icone); return i < 0 ? icones.length : i }
    return {
      titre,
      articles: articles
        .filter((a) => { const r = range(a.icone); return r === n || (r < 0 && n === reste) })
        // dans l'ordre du coin ; ce qui se ressemble reste ensemble, le nom le plus simple en premier
        .sort((a, b) => place(a) - place(b) || a.icone.localeCompare(b.icone) || Number(cle(b.nom) === NOM_ICONE.get(b.icone)) - Number(cle(a.nom) === NOM_ICONE.get(a.icone)) || Number(b.courant) - Number(a.courant) || a.nom.length - b.nom.length),
    }
  })
  const out = coins.filter((c) => c.articles.length)
  parRayon.set(cleRayon, out)
  return out
}

/** Chercher dans tout le référentiel : les noms qui commencent par ce qu'on tape, puis ceux qui le contiennent. Un autre
 *  nom d'un article (« Doritos ») se trouve aussi, sous le nom qu'on a écrit. */
export function chercherArticles(texte: string, max = 40): { nom: string; rayon: Rayon }[] {
  const k = cle(texte)
  if (k.length < 2) return []
  if (lexique) {
    const l = lexique
    return CATALOGUE.map((f) => ({ f, dit: l.dit(f.nom) })).filter((x) => x.dit).map(({ f, dit }) => ({ f, n: l.pareil(dit!, texte), long: dit!.length })).filter((x) => x.n >= 0)
      .sort((a, b) => a.n - b.n || a.long - b.long).slice(0, max).map(({ f }) => ({ nom: majuscule(f.nom), rayon: rayonDe(f.nom) }))
  }
  const note = (c: string) => (c === k ? 0 : c.startsWith(k) ? 1 : c.includes(` ${k}`) ? 2 : -1)
  const trouves: { nom: string; rang: number }[] = []
  for (const [c, f] of FICHES) {
    const n = note(c)
    if (n >= 0) trouves.push({ nom: majuscule(f.nom), rang: n * 100 + (COURANTS.has(f) ? 0 : 40) + Math.min(c.length, 39) })
  }
  if (!FICHES.has(k) && ALIAS_MAP.has(k)) trouves.push({ nom: majuscule(texte.trim()), rang: -1 })
  // une marque pas encore finie (« fant » : Fanta, Fanta citron) : quelques-unes, une par produit
  if (k.length > 2) {
    const vues = new Set(ALIAS_MAP.has(k) ? [`${k.split(' ')[0]} ${ALIAS_MAP.get(k)}`, marqueNue(k)] : [])
    for (const [c, m] of MARQUES_ECRITES) {
      const n = `${c.split(' ')[0]} ${MARQUES_VERS.get(c)}`
      if (vues.size < 9 && c.startsWith(k) && !vues.has(n) && !vues.has(marqueNue(c))) (vues.add(n).add(marqueNue(c)), trouves.push({ nom: majuscule(m), rang: 140 + Math.min(c.length, 39) }))
    }
  }
  return trouves.sort((a, b) => a.rang - b.rang).slice(0, max).map(({ nom }) => ({ nom, rayon: rayonDe(nom) }))
}
