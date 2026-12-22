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
import { autreMot, fautes, plat, plusProche, Vocabulaire } from './orthographe'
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

const sansAccent = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/œ/g, 'oe').replace(/æ/g, 'ae')
/** La forme qui sert à comparer : minuscules, sans accents, sans pluriel (« Œufs » → « oeuf », « Gâteaux » → « gateau »). */
export const cle = (nom: string) =>
  sansAccent(nom)
    .replace(/['’-]/g, ' ')
    .replace(/[^a-z0-9 ]/g, '')
    .replace(/(eau|eu|ou)x\b/g, '$1')
    .replace(/s\b/g, '')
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
/** Toutes les façons connues de nommer un article, des plus longues aux plus courtes (« lait de coco » avant « lait »). */
const TOUTES: [string, Fiche][] = [
  ...[...FICHES].map(([k, f]) => [k, f] as [string, Fiche]),
  ...[...ALIAS_MAP, ...ABREGES_MAP].map(([k, v]) => [k, FICHES.get(cle(v))] as [string, Fiche | undefined]).filter((x): x is [string, Fiche] => !!x[1]),
].sort((a, b) => b[0].length - a[0].length)
const MOTS_SEULS = [...FICHES.keys()].filter((k) => !k.includes(' ') && k.length >= 5)

/** Distance d'édition (lettres ajoutées, retirées ou changées), arrêtée au-delà de `max`. */
function distance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1
  let avant = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    const ligne = [i]
    let mini = i
    for (let j = 1; j <= b.length; j++) {
      ligne[j] = Math.min(avant[j] + 1, ligne[j - 1] + 1, avant[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
      mini = Math.min(mini, ligne[j])
    }
    if (mini > max) return max + 1
    avant = ligne
  }
  return avant[b.length]
}
/** Une faute de frappe : une lettre d'écart (deux pour les mots de 7 lettres et plus) : « carrote » → carotte. */
const presque = (a: string, b: string) => distance(a, b, a.length >= 7 ? 2 : 1) <= (a.length >= 7 ? 2 : 1)

const cache = new Map<string, Fiche | null>()
/** Ce qu'on sait d'un article : son rayon, son unité, sa quantité habituelle, son pas.
 *  Les fautes de frappe ne se rattrapent que si aucun mot du rayon ne parle déjà (« croquettes » n'est pas « roquette »). */
export function fiche(nom: string): Fiche | null {
  const k = cle(nom)
  if (!k) return null
  if (cache.has(k)) return cache.get(k)!
  const f = ficheExacte(k) ?? (motDeRayon(k) ? null : ficheFloue(k))
  cache.set(k, f)
  return f
}
function ficheExacte(k: string): Fiche | null {
  let f: Fiche | null = FICHES.get(k) ?? null
  if (!f) {
    const v = ALIAS_MAP.get(k) ?? ABREGES_MAP.get(k)
    if (v) f = FICHES.get(cle(v)) ?? null
  }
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
/** Le même article, écrit autrement (« Pommes » et « pomme », « PQ » et « Papier toilette », « Yaourts » et « Yaourt
 *  nature »), ou avec une faute (« Fromage rapee » et « Fromage râpé », « Chocapik » et « Chocapic » : Elisa, 3 déc.).
 *  Deux articles connus et différents ne se confondent jamais (« Poire » n'est pas « Poivre »). */
export function memeArticle(a: string, b: string): boolean {
  const x = cle(a)
  const y = cle(b)
  if (x === y) return true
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
function trouverCorrection(brut: string): string {
  const k = cle(brut)
  if (!k) return brut
  const meme = NOMS_PLATS.get(plat(brut))
  if (meme) return majuscule(meme)
  if (connuTelQuel(k)) return brut
  // un vrai mot n'est pas une faute : « Magazine » n'est pas « Margarine »
  const proche = plat(brut).split(' ').some((m) => VRAIS_MOTS.has(m)) ? null : plusProche(k, FICHES.entries(), ([c]) => c, (a, b) => a[1] === b[1])
  if (proche) return majuscule(proche[1].nom)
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
  { key: 'surgeles', label: 'Surgelés', emoji: '🧊', mots: ['surgele', 'glace', 'congele'] },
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

/** Ce qu'on tape : « 2 lait », « 500g de farine », « œufs x6 », « une douzaine d'œufs » → le nom et la quantité. */
export function comprendre(saisie: string): Article {
  let t = saisie.trim().replace(/\s+/g, ' ')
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
    .replace(/^(?:quelques|des|du|de la|les|le|la)\s+|^(?:de l|l)['’]\s*/i, '')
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
  let m = RE_DEBUT.exec(t)
  if (m && !/^\d+\s*(?:ans?|h|min)\b/i.test(t)) {
    nom = m[3]
    q = { n: Number(m[1].replace(',', '.')), u: m[2] ? (uniteDe(m[2]) ?? '') : '' }
  } else if ((m = RE_FIN.exec(t))) {
    nom = m[1]
    q = { n: Number(m[2].replace(',', '.')), u: uniteDe(m[3]) ?? '' }
  }
  // « lait 2 » : un petit nombre à la fin d'un article connu
  if (!q && fois === 1) {
    const fin = /^(.+?)\s+(\d{1,2})$/.exec(nom)
    // (« couches taille 4 », « lait 2e âge », « café n° 5 » : un numéro, pas une quantité)
    if (fin && Number(fin[2]) >= 1 && !/(?:^|\s)(?:taille|t|n°|numéro|numero|pointure|calibre|indice|âge|age|type|force)$/i.test(fin[1]) && ficheExacte(cle(fin[1]))) {
      nom = fin[1]
      q = { n: Number(fin[2]), u: '' }
    }
  }
  nom = nom.replace(/^(?:de |d['’]|des |du )/i, '').trim()
  // les abréviations : « pq » → « Papier toilette »
  const long = ABREGES_MAP.get(cle(nom))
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
  // bien écrit, sans attendre (« fromage rapee » → « Fromage râpé ») : la ligne tapée le montre déjà
  return { nom: corrigerArticle(majuscule(nom)), qte: q && !seul ? ecrireQte(q) : '' }
}

/** Sans quantité tapée : la quantité habituelle de l'article (« Œufs » → 12, « Pommes » → 1 kg, « Jambon » → 4 tranches). */
export function completer(a: Article): Article {
  if (a.qte) return a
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
    const reste = idees.filter((x) => !deja(x) && !vus.has(cle(x))).slice(0, 4)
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
  return k ? PRECISIONS[k](mois) : null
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
    const pareil = out.find((y) => memeArticle(y.nom, nom))
    if (pareil) {
      pareil.n += x.n
      pareil.le = Math.max(pareil.le, x.le)
    } else out.push({ nom, n: x.n, le: x.le })
  }
  return out
}

/** Une liste dite d'une traite (« du lait, six œufs et des pommes ») : un article par morceau. */
export function decouperListe(texte: string): string[] {
  return texte
    // (une virgule entre deux chiffres reste : « 1,5 kg de pommes » ; un point suivi d'un espace sépare, comme la dictée)
    .split(/\s*(?:;|,(?!\d)|\n|\.\s+)\s*|\s+(?:et|puis|plus|aussi)\s+/i)
    // (« Et 1 kg de pommes » : la dictée commence parfois une phrase par « et »)
    .map((x) => x.trim().replace(/^(?:et|puis|plus|aussi)\s+/i, '').replace(/[.!?]+$/, ''))
    .filter((x) => x.length > 1)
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
    if (estVague(nom)) continue // « Légumes », « Fruits », « Viande » : on propose du concret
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
  sauce: ['🫙', null], apero: ['🥨', null], soupe: ['🍲', null], biscuits: ['🍪', 'biscuits'], chocolat: ['🍫', 'chocolat'],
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
// là c'est le bordel, on a des répétitions ». null : pas d'icône (on garde l'emoji, et pas de tuile).
const ICONES: [string, string | null][] = ([
  ['pain de mie', 'pain-de-mie'], ['pain d epice', null], ['pain', 'baguette'], ['baguette', 'baguette'], ['croissant', 'croissant'], ['brioche', 'brioche'],
  ['lait de coco', null], ['lait', 'lait'], ['oeuf en chocolat', null], ['oeuf', 'oeufs'], ['beurre', 'beurre'], ['fromage blanc', 'yaourt'], ['fromage frai', null], ['fromage', 'fromage'],
  ['emmental', 'fromage'], ['comte', 'fromage'], ['gruyere', 'fromage'], ['raclette', 'fromage'], ['mozzarella', 'mozzarella'], ['chevre', 'mozzarella'], ['yaourt', 'yaourt'],
  ['creme de marron', null], ['creme', 'creme'], ['camembert', 'camembert'], ['brie', 'camembert'],
  ['poulet', 'poulet'], ['blanc de poulet', 'poulet'], ['cuisse de poulet', 'poulet'], ['dinde', 'poulet'], ['escalope', 'poulet'], ['chapon', 'poulet'],
  ['steak', 'steak'], ['viande hachee', 'steak'], ['boeuf', 'steak'], ['roti', 'steak'], ['veau', 'steak'], ['agneau', 'steak'], ['gigot', 'steak'], ['epaule d agneau', 'steak'],
  ['jambon', 'jambon'], ['chair a saucisse', 'steak'], ['lardon', 'lardons'], ['bacon', 'lardons'], ['saucisse', 'saucisses'], ['merguez', 'saucisses'], ['chipolata', 'saucisses'], ['saucisson', 'saucisson'], ['chorizo', 'saucisson'],
  ['saumon', 'saumon'], ['poisson', 'poisson'], ['cabillaud', 'poisson'], ['colin', 'poisson'], ['crevette', 'crevettes'], ['thon', 'thon'],
  ['pate', 'pates'], ['cannelloni', 'pates'], ['spaghetti', 'pates'], ['coquillette', 'pates'], ['penne', 'pates'], ['tagliatelle', 'pates'], ['riz', 'riz'], ['farine', 'farine'], ['sucre', 'sucre'], ['sel', 'sel'],
  ['huile', 'huile'], ['cafe', 'cafe'], ['capsule', 'cafe'], ['the', 'the'], ['cereale', 'cereales'], ['chocolat', 'chocolat'], ['biscuit', 'biscuits'], ['cookie', 'biscuits'],
  ['confiture', 'confiture'], ['miel', 'miel'], ['pate a tartiner', 'pate-a-tartiner'], ['nutella', 'pate-a-tartiner'],
  ['carotte', 'carotte'], ['poireau', 'poireau'], ['pomme de terre', 'pomme-de-terre'], ['oignon', 'oignon'], ['echalote', 'oignon'], ['ail', 'ail'], ['tomate', 'tomate'],
  ['salade', 'salade'], ['laitue', 'salade'], ['mache', 'salade'], ['courgette', 'courgette'], ['aubergine', 'aubergine'], ['poivron', 'poivron'], ['brocoli', 'brocoli'],
  ['champignon', 'champignon'], ['concombre', 'concombre'], ['haricot vert', 'haricots-verts'], ['epinard', 'epinards'], ['potiron', 'potiron'], ['courge', 'potiron'],
  ['butternut', 'potiron'], ['citrouille', 'potiron'], ['endive', 'endive'], ['asperge', 'asperges'], ['pomme', 'pomme'], ['poire', 'poire'], ['banane', 'banane'],
  ['orange', 'orange'], ['citron', 'citron'], ['fraise', 'fraise'], ['raisin', 'raisin'], ['kiwi', 'kiwi'], ['avocat', 'avocat'], ['cerise', 'cerise'], ['peche', 'peche'],
  ['nectarine', 'peche'], ['melon', 'melon'], ['eau de javel', null], ['eau', 'eau'], ['jus', 'jus-orange'], ['papier toilette', 'papier-toilette'], ['lessive', 'lessive'],
  ['liquide vaisselle', 'liquide-vaisselle'], ['eponge', 'eponge'], ['mouchoir', 'mouchoirs'], ['essuie tout', 'essuie-tout'], ['gel douche', 'gel-douche'],
  ['shampoing', 'shampoing'], ['dentifrice', 'dentifrice'], ['brosse a dent', 'dentifrice'], ['savon', 'savon'], ['couche', 'couches'], ['sac poubelle', 'sac-poubelle'],
  ['croquette', 'croquettes'], ['patee', 'croquettes'], ['biere', 'biere'], ['vin', 'vin'], ['chip', 'chips'], ['compote', 'compote'], ['glace', 'glace'],
  ['pizza', 'pizza'], ['pate a pizza', 'pizza'], ['sauce tomate', 'sauce-tomate'], ['tomate concassee', 'sauce-tomate'], ['coulis', 'sauce-tomate'], ['conserve', 'sauce-tomate'],
  ['moutarde', 'moutarde'], ['ketchup', 'ketchup'], ['petit poi', 'petits-pois'], ['radi', 'radis'], ['chou de bruxelle', 'choux-bruxelles'], ['figue', 'figue'],
  ['abricot', 'abricot'], ['pasteque', 'pasteque'], ['olive', 'olives'], ['basilic', 'basilic'], ['herbe', 'basilic'], ['persil', 'basilic'], ['coriandre', 'basilic'],
  ['epice', 'epices'], ['paprika', 'epices'], ['curry', 'epices'], ['piment', 'epices'], ['cornichon', 'cornichons'], ['soda', 'soda'], ['coca', 'soda'], ['sirop', 'sirop'],
  ['fruit rouge', 'fruits-rouges'], ['framboise', 'fruits-rouges'], ['myrtille', 'fruits-rouges'], ['mai', 'mais'], ['noix', 'noix'], ['amande', 'noix'], ['noisette', 'noix'],
  ['madeleine', 'madeleines'], ['clementine', 'clementine'], ['mandarine', 'clementine'], ['rhubarbe', 'rhubarbe'],
] as [string, string | null][])
  .map(([m, f]) => [cle(m), f] as [string, string | null])
  .sort((a, b) => b[0].length - a[0].length)

/** L'icône en feutrine d'un article (le nom du fichier dans public/art/courses), ou null. */
export function iconeDe(nom: string): string | null {
  const kk = cle(nom)
  const k = cle(fiche(nom)?.nom ?? nom)
  const debut = (x: string, m: string) => x === m || x.startsWith(m + ' ')
  // le nom écrit d'abord (« choux de Bruxelles »), puis celui du référentiel
  for (const [m, f] of ICONES) if (debut(kk, m)) return f
  for (const [m, f] of ICONES) if (debut(k, m)) return f
  const fam = fiche(nom)?.fam
  return (fam && FAMILLES[fam]?.[1]) ?? null
}
