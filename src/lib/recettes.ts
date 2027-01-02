// Les recettes dans la liste de courses : on choisit une recette, on dit pour combien de personnes (la famille,
// d'office ; les enfants comptent pour une plus petite part), et chaque ingrédient arrive dans la liste avec la
// bonne quantité, dans le format qu'on achète (100 g de pâtes × 4 = 400 g → 1 paquet de 500 g).

import { cle, ecrireQte, fiche, memeArticle, type Fiche } from './courses'
import { fautesMot, plusProche } from './orthographe'
import { FORMATS, PIECES, PORTIONS, RECETTES } from './recettesDonnees'
import { joursSpeciaux } from './joursSpeciaux'
import { ETIQUETTES_EXISTANTES, RECETTES_REGIMES } from './recettesRegimes'
import { RECETTES_TENDANCES } from './recettesTendances'
import { RECETTES_BOISSONS } from './recettesBoissons'
import { BRUNCH, etiquettes, grossesseDe, regimesDeduits, type Objectif, type Regime } from './regimes'
import { preparationDe, tempsDe } from './etapes'

export type Unite = 'g' | 'kg' | 'cl' | 'ml' | 'l' | 'pce' | 'tranche' | 'gousse' | 'botte' | 'rouleau' | 'boule' | 'pot' | 'cas' | 'cac' | 'boite' | 'sachet' | 'paquet' | 'barquette' | 'bouteille' | 'pincee'
export type Ingredient = { nom: string; qty?: number; unit?: Unite; placard?: boolean; base?: boolean; parTete?: boolean }
export type Categorie = 'quotidien' | 'weekend' | 'entree' | 'dessert' | 'fete' | 'liste' | 'bebe' | 'boisson'
export type Occasion = 'noel' | 'nouvelan' | 'epiphanie' | 'chandeleur' | 'saintvalentin' | 'mardigras' | 'paques' | 'parents' | 'halloween' | 'anniversaire'
export type Recette = {
  id: string; nom: string; cat: Categorie; parts: number | null; mois: number[]; emoji: string; mots: string[]; occasions: Occasion[]; pays: string[]; ingredients: Ingredient[]
  /** végétarien, vegan, sans gluten… (regimes.ts) ; l'objectif nutritionnel ; pour bébé, dès quel âge (en mois) */
  regimes: Regime[]; objectifs: Objectif[]; age: number | null
}

/** Le fond d'un plat selon sa catégorie (du haut vers le bas) : sa vignette dans l'appli, et sur son PDF. */
export const FONDS_PLATS: Record<Categorie, [string, string]> = {
  quotidien: ['#FFF3EA', '#FFDCC8'],
  weekend: ['#F5EFFD', '#E2D6F8'],
  entree: ['#EFF8F0', '#D3EAD7'],
  dessert: ['#FFF1F6', '#F9D5E2'],
  fete: ['#FFF8E5', '#FBE2A9'],
  liste: ['#F6F4FB', '#E5E0F1'],
  bebe: ['#EFF9F6', '#CDE9E2'],
  boisson: ['#FBF3EA', '#EFD9C3'],
}

export const CATEGORIES: { key: Categorie; label: string }[] = [
  { key: 'quotidien', label: 'Plats du quotidien' },
  { key: 'weekend', label: 'Plats du week-end' },
  { key: 'entree', label: 'Entrées et apéros' },
  { key: 'dessert', label: 'Desserts et goûters' },
  { key: 'fete', label: 'Plats de fête' },
  { key: 'boisson', label: 'Cafés, thés et boissons' },
]

/** Les cuisines du monde (Elisa, 21 novembre : « marocaines, algériennes, tunisiennes, françaises, belges, allemandes,
 *  africaines, ivoiriennes, congolaises, américaines… les gros plats que tout le monde connaît »), par grande région. */
export const PAYS: Record<string, { label: string; drapeau: string }> = {
  maroc: { label: 'Maroc', drapeau: '🇲🇦' }, algerie: { label: 'Algérie', drapeau: '🇩🇿' }, tunisie: { label: 'Tunisie', drapeau: '🇹🇳' },
  senegal: { label: 'Sénégal', drapeau: '🇸🇳' }, cotedivoire: { label: 'Côte d’Ivoire', drapeau: '🇨🇮' }, congo: { label: 'Congo', drapeau: '🇨🇩' },
  france: { label: 'France', drapeau: '🇫🇷' }, belgique: { label: 'Belgique', drapeau: '🇧🇪' }, allemagne: { label: 'Allemagne', drapeau: '🇩🇪' },
  italie: { label: 'Italie', drapeau: '🇮🇹' }, espagne: { label: 'Espagne', drapeau: '🇪🇸' }, uk: { label: 'Royaume-Uni', drapeau: '🇬🇧' },
  usa: { label: 'États-Unis', drapeau: '🇺🇸' }, mexique: { label: 'Mexique', drapeau: '🇲🇽' }, argentine: { label: 'Argentine', drapeau: '🇦🇷' }, bresil: { label: 'Brésil', drapeau: '🇧🇷' },
  vietnam: { label: 'Vietnam', drapeau: '🇻🇳' }, inde: { label: 'Inde', drapeau: '🇮🇳' }, thailande: { label: 'Thaïlande', drapeau: '🇹🇭' }, chine: { label: 'Chine', drapeau: '🇨🇳' },
  // avec les recettes des régimes (1ᵉʳ déc.)
  cameroun: { label: 'Cameroun', drapeau: '🇨🇲' }, grece: { label: 'Grèce', drapeau: '🇬🇷' }, perou: { label: 'Pérou', drapeau: '🇵🇪' },
  japon: { label: 'Japon', drapeau: '🇯🇵' }, coree: { label: 'Corée', drapeau: '🇰🇷' }, liban: { label: 'Liban', drapeau: '🇱🇧' }, turquie: { label: 'Turquie', drapeau: '🇹🇷' },
}
export const REGIONS: { key: string; label: string; emoji: string; pays: string[] }[] = [
  { key: 'maghreb', label: 'Maghreb', emoji: '🫖', pays: ['maroc', 'algerie', 'tunisie'] },
  { key: 'afrique', label: 'Afrique', emoji: '🌍', pays: ['senegal', 'cotedivoire', 'congo', 'cameroun'] },
  { key: 'orient', label: 'Moyen-Orient', emoji: '🫓', pays: ['liban', 'turquie'] },
  { key: 'europe', label: 'Europe', emoji: '🏰', pays: ['france', 'belgique', 'allemagne', 'italie', 'espagne', 'grece', 'uk'] },
  { key: 'ameriques', label: 'Amériques', emoji: '🌎', pays: ['usa', 'mexique', 'perou', 'argentine', 'bresil'] },
  { key: 'asie', label: 'Asie', emoji: '🥢', pays: ['vietnam', 'inde', 'thailande', 'chine', 'japon', 'coree'] },
]
/** Les recettes d'une région, rangées par pays (dans l'ordre de la région). */
export function recettesDuMonde(region: string): { pays: string; recettes: Recette[] }[] {
  const r = REGIONS.find((x) => x.key === region)
  if (!r) return []
  return r.pays.map((p) => ({ pays: p, recettes: LES_RECETTES.filter((x) => x.pays[0] === p || (x.pays.includes(p) && !r.pays.includes(x.pays[0]))) })).filter((g) => g.recettes.length)
}

/** Les occasions (Elisa, 21 novembre : « classer aussi par événement : Noël, Épiphanie, Nouvel An ») et les jours
 *  du calendrier qui les annoncent (joursSpeciaux). */
export const OCCASIONS: { key: Occasion; label: string; emoji: string; jours: string[] }[] = [
  { key: 'noel', label: 'Noël', emoji: '🎄', jours: ['Réveillon de Noël', 'Noël'] },
  { key: 'nouvelan', label: 'Nouvel An', emoji: '🥂', jours: ['Saint-Sylvestre', 'Jour de l’an'] },
  { key: 'epiphanie', label: 'Épiphanie', emoji: '👑', jours: ['Épiphanie'] },
  { key: 'chandeleur', label: 'Chandeleur', emoji: '🥞', jours: ['Chandeleur'] },
  { key: 'saintvalentin', label: 'Saint-Valentin', emoji: '❤️', jours: ['Saint-Valentin'] },
  { key: 'mardigras', label: 'Mardi gras', emoji: '🎭', jours: ['Mardi gras'] },
  { key: 'paques', label: 'Pâques', emoji: '🐣', jours: ['Pâques'] },
  { key: 'parents', label: 'Fête des mères', emoji: '💐', jours: ['Fête des mères', 'Fête des pères'] },
  { key: 'halloween', label: 'Halloween', emoji: '🎃', jours: ['Halloween'] },
  { key: 'anniversaire', label: 'Anniversaire', emoji: '🎂', jours: [] },
]

const RE_INGR = /^(.+?)(?:\s+(\d+(?:\.\d+)?)\s*(g|kg|cl|ml|l|pce|tranche|gousse|botte|rouleau|boule|pot|cas|cac))?((?:\s+[PBH])*)$/
function mois(t: string): number[] {
  const out = new Set<number>()
  for (const part of t.split(',')) {
    const [a, b] = part.trim().split('-').map(Number)
    if (!b) out.add(a)
    else for (let m = a; ; m = (m % 12) + 1) {
      out.add(m)
      if (m === b) break
    }
  }
  return [...out]
}

// le sel et le poivre (Elisa, 21 novembre : « parfois le sel n'est pas cité ») : dans le placard de tous les plats
// salés, et le sel dans les desserts à pâte (une pincée). Pas pour raclette, fondue, brunch, apéro, ni les listes.
const SANS_ASSAISONNEMENT = new Set(['W08', 'W09', 'F02', 'F04', 'F05', 'F06', 'E02'])
function assaisonner(r: Recette): Recette {
  // pour bébé : ni sel ni poivre (Santé publique France : pas de sel ajouté)
  if (r.cat === 'liste' || r.cat === 'bebe' || r.cat === 'boisson' || SANS_ASSAISONNEMENT.has(r.id)) return r
  const a = (nom: string) => r.ingredients.some((i) => cle(i.nom) === cle(nom))
  const pate = r.ingredients.some((i) => /^(farine|pate)/.test(cle(i.nom)))
  const plus: Ingredient[] = []
  if (!a('Sel') && (r.cat !== 'dessert' || pate)) plus.push({ nom: 'Sel', placard: true, base: false, parTete: false })
  if (!a('Poivre') && r.cat !== 'dessert') plus.push({ nom: 'Poivre', placard: true, base: false, parTete: false })
  return plus.length ? { ...r, ingredients: [...r.ingredients, ...plus] } : r
}

export const LES_RECETTES: Recette[] = `${RECETTES.trim()}\n\n${RECETTES_REGIMES.trim()}\n\n${RECETTES_TENDANCES.trim()}\n\n${RECETTES_BOISSONS.trim()}`
  .split(/\n(?=# )/)
  .map((bloc) => {
    const [tete, ...lignes] = bloc.trim().split('\n')
    const [id, nom, cat, base, m, emoji, mots, occ, pays, tags] = tete.replace(/^#\s*/, '').split('|').map((x) => x.trim())
    return {
      id,
      nom,
      cat: cat as Categorie,
      parts: base.startsWith('plat:') ? Number(base.slice(5)) : null,
      mois: mois(m),
      emoji,
      mots: (mots ?? '').split(',').map((x) => x.trim()).filter(Boolean),
      occasions: (occ ?? '').split(',').map((x) => x.trim()).filter(Boolean) as Occasion[],
      pays: (pays ?? '').split(',').map((x) => x.trim()).filter(Boolean),
      ingredients: lignes
        .map((l) => l.trim())
        .filter(Boolean)
        .map((l) => {
          const r = RE_INGR.exec(l)!
          const drapeaux = r[4] ?? ''
          return { nom: r[1], qty: r[2] ? Number(r[2]) : undefined, unit: r[3] as Unite | undefined, placard: drapeaux.includes('P'), base: drapeaux.includes('B'), parTete: drapeaux.includes('H') }
        }),
      regimes: [] as Regime[],
      objectifs: [] as Objectif[],
      age: null as number | null,
      tags: tags || ETIQUETTES_EXISTANTES[id] || '',
    }
  })
  .map(({ tags, ...r }) => {
    // ce que disent les ingrédients (végétarien, vegan, sans gluten, sans lactose, sans sucres ajoutés), puis les
    // étiquettes données à la main (bébé, rééquilibrage, low carb, cétogène, léger, protéines, fibres, équilibré)
    const lu = regimesDeduits(r.ingredients)
    const donne = etiquettes(tags)
    const DEDUITS: Regime[] = ['vegetarien', 'vegan', 'pescetarien', 'sansporc', 'sansgluten', 'sanslactose']
    const regimes = [...lu.regimes, ...donne.regimes.filter((x) => !DEDUITS.includes(x))]
    if (regimes.includes('keto') && !regimes.includes('lowcarb')) regimes.push('lowcarb')
    // grossesse (2 déc.) : d'après les ingrédients et la façon de cuire (œufs crus, poisson cru, viande rosée)
    if (grossesseDe(r).ok) regimes.push('grossesse')
    if (BRUNCH.has(r.id)) regimes.push('brunch')
    // anti-inflammatoire : un repère pour les grands, pas pour les recettes de bébé
    const objectifs = [...lu.objectifs.filter((x) => x !== 'antiinflammatoire' || r.cat !== 'bebe'), ...donne.objectifs.filter((x) => x !== 'sanssucre' && x !== 'antiinflammatoire')]
    return r.cat === 'liste' ? { ...r, regimes: [], objectifs: [], age: null } : { ...r, regimes, objectifs, age: donne.age }
  })
  .map(assaisonner)

type Format = { n: number; dim: 'g' | 'cl' | 'pce' | 'tranche' | 'gousse'; label: string; regle: 'sec' | 'frais' | 'creme' }
const LES_FORMATS = new Map<string, Format>(
  FORMATS.trim()
    .split('\n')
    .map((l) => {
      const [nom, c, label, regle] = l.split('|')
      const [n, dim] = c.split(' ')
      return [cle(nom), { n: Number(n), dim: dim as Format['dim'], label, regle: regle as Format['regle'] }]
    }),
)
const LES_PIECES = new Map<string, number>(PIECES.trim().split('\n').map((l) => [cle(l.split('|')[0]), Number(l.split('|')[1])]))
const formatDe = (nom: string, f: Fiche | null) => LES_FORMATS.get(cle(nom)) ?? (f ? LES_FORMATS.get(cle(f.nom)) : undefined)
const pieceDe = (nom: string, f: Fiche | null) => LES_PIECES.get(cle(nom)) ?? (f ? LES_PIECES.get(cle(f.nom)) : undefined)

// ───────── Pour combien de personnes ─────────

/** La part d'un convive selon son âge (0 adulte, 1 ado, 2 enfant, 3 tout-petit). */
export const partDe = (a: number) => (a === 0 ? PORTIONS.adulte : a === 1 ? PORTIONS.ado : a === 2 ? PORTIONS.enfant : PORTIONS.bebe)
/** La famille : combien de personnes (tout le monde compte, Elisa, 21 novembre : « on est deux ») et combien de
 *  « parts d'adulte » (les enfants et les tout-petits mangent moins). */
export function portionsFamille(ages: number[]): { personnes: number; parts: number } {
  return { personnes: Math.max(1, ages.length), parts: Math.max(1, ages.reduce((s, a) => s + partDe(a), 0)) }
}

// ───────── De la recette à la liste ─────────

export type Ligne = {
  nom: string
  /** ce qu'il faut pour la recette (« 350 g ») */
  besoin: string
  /** ce qu'on met dans la liste, dans l'unité de l'article (« 500 g », « 2 », « 1,5 kg ») */
  qte: string
  /** ce qu'on achète, en clair (« 1 paquet de 500 g ») */
  achat: string
  /** à acheter d'office ; sinon rangé dans « sûrement dans le placard » */
  coche: boolean
  placard: boolean
}

const nb = (n: number) => String(Math.round(n * 100) / 100).replace('.', ',')
/** Les quantités s'écrivent en chiffres, avec la virgule : « 4,5 pièces », « 0,5 » (Elisa, 5 déc. : « remettre les ,5
 *  au lieu de ½ » ; elle avait d'abord voulu « ½ », le 2 déc.). */
export function fraction(n: number): string {
  return nb(n)
}
// le pluriel à partir de 2 (« 1,5 pièce », « 2 pièces »)
const pluriel = (n: number, mot: string, motPluriel = `${mot}s`) => `${nb(n)} ${n >= 2 ? motPluriel : mot}`
/** En grammes, centilitres ou pièces. */
function versBase(qty: number, unit: Unite): { n: number; dim: 'g' | 'cl' | 'pce' | 'tranche' | 'gousse' } {
  switch (unit) {
    case 'kg':
      return { n: qty * 1000, dim: 'g' }
    case 'g':
      return { n: qty, dim: 'g' }
    case 'l':
      return { n: qty * 100, dim: 'cl' }
    case 'ml':
      return { n: qty / 10, dim: 'cl' }
    case 'cas':
      return { n: qty * 1.5, dim: 'cl' }
    case 'cac':
      return { n: qty * 0.5, dim: 'cl' }
    case 'cl':
      return { n: qty, dim: 'cl' }
    case 'tranche':
      return { n: qty, dim: 'tranche' }
    case 'gousse':
      return { n: qty, dim: 'gousse' }
    default:
      return { n: qty, dim: 'pce' }
  }
}
/** « 1 cuillère à soupe », « 1,5 cuillère à café », « 4 cuillères à soupe » (à la demi-cuillère près) */
export function cuilleres(n: number, unit: 'cas' | 'cac', exact = false): string {
  const a = exact ? n : Math.max(0.5, Math.round(n * 2) / 2)
  return `${nb(a)} ${a >= 2 ? 'cuillères' : 'cuillère'} à ${unit === 'cas' ? 'soupe' : 'café'}`
}
/** Au-dessus, sans compter les miettes : 4 courgettes pour 6, remises pour 6, restent 4 (0,667 × 6 = 4,002 en demandait 4 et demie). */
const entier = (n: number) => Math.ceil(n - 1e-4)
function texteBesoin(n: number, dim: string, unit: Unite, exact = false): string {
  if (dim === 'g') return n >= 1000 ? `${nb(n / 1000)} kg` : `${exact ? nb(n) : Math.round(n)} g`
  if (dim === 'cl') return n >= 100 ? `${nb(n / 100)} L` : `${nb(exact?n:Math.round(n * 10) / 10)} cl`
  if (dim === 'tranche') return pluriel(exact?n:entier(n), 'tranche')
  if (dim === 'gousse') return pluriel(exact?n:entier(n), 'gousse')
  const mot = unit === 'rouleau' ? ['rouleau', 'rouleaux'] : unit === 'boule' ? ['boule', 'boules'] : unit === 'pot' ? ['pot', 'pots'] : unit === 'botte' ? ['botte', 'bottes'] : unit==='boite'?['boîte','boîtes']:unit==='sachet'?['sachet','sachets']:unit==='paquet'?['paquet','paquets']:unit==='barquette'?['barquette','barquettes']:unit==='bouteille'?['bouteille','bouteilles']:unit==='pincee'?['pincée','pincées']:['pièce', 'pièces']
  // Une préparation pour bébé peut demander un quart d'œuf ou un huitième de légume.
  if (exact) return `${String(Math.round(n * 1000) / 1000).replace('.', ',')} ${n >= 2 ? mot[1] : mot[0]}`
  const arrondi = entier(n * 2) / 2
  return `${fraction(arrondi)} ${arrondi >= 2 ? mot[1] : mot[0]}`
}
const plafond = (x: number, pas: number) => Math.max(pas, entier(x / pas) * pas)

/** La meilleure combinaison de barquettes (350 g et 500 g de viande hachée) : au moins 90 % du besoin, le moins de surplus. */
function barquettes(g: number, tailles: number[]): number {
  let mieux = Infinity
  const viser = g * 0.9
  const essayer = (total: number, n: number) => {
    if (total >= viser) {
      if (total < mieux) mieux = total
      return
    }
    if (n >= 4) return
    for (const t of tailles) essayer(total + t, n + 1)
  }
  essayer(0, 0)
  return mieux === Infinity ? plafond(g, tailles[tailles.length - 1]) : mieux
}

/** Un ingrédient, pour tant de parts d'adulte (et tant de convives pour ce qui se sert à la pièce). */
export function ligneDe(ing: Ingredient, parts: number, convives: number, exact = false): Ligne {
  const f = fiche(ing.nom)
  if (ing.qty === undefined || !ing.unit) return { nom: ing.nom, besoin: '', qte: '', achat: '', coche: !ing.placard, placard: !!ing.placard }
  const brut = versBase(ing.qty * (ing.parTete ? convives : parts), ing.unit)
  // en cuillères, ça se dit en cuillères (Elisa, 5 déc. : « Graines de chia — 2 cl », non : « 4 cuillères à café »)
  const besoin = ing.unit === 'cas' || ing.unit === 'cac' ? cuilleres(ing.qty * (ing.parTete ? convives : parts), ing.unit,exact) : texteBesoin(brut.n, brut.dim, ing.unit, exact)
  // les produits de placard : sans quantité (on vérifie qu'il en reste)
  if (ing.placard) return { nom: ing.nom, besoin, qte: '', achat: '', coche: false, placard: true }
  // Un emballage déclaré dans la source compte en emballages, pas en pièces d'aliment.
  if(['boite','sachet','paquet','barquette','bouteille'].includes(ing.unit)) {
    const achat=texteBesoin(entier(brut.n),'pce',ing.unit,true)
    return {nom:ing.nom,besoin,qte:achat,achat,coche:true,placard:false}
  }
  // un peu de beurre, de lait, un ou deux œufs : on en a sûrement
  const peu = ing.base && ((brut.dim === 'g' && brut.n <= 30) || (brut.dim === 'cl' && brut.n <= 20) || (brut.dim === 'pce' && brut.n <= 2))
  const u = f?.u ?? ''
  const fmt = formatDe(ing.nom, f)
  const piece = pieceDe(ing.nom, f)
  let qte = ''
  let achat = besoin
  if (u === 'kg' || u === 'g') {
    // au poids : les pièces deviennent des grammes (1 oignon ≈ 100 g)
    const g = brut.dim === 'g' ? brut.n : brut.dim === 'cl' ? brut.n * 10 : brut.n * (piece ?? 100)
    if (u === 'kg') {
      const kg = plafond(g / 1000, f!.p)
      qte = ecrireQte({ n: kg, u: 'kg' })
    } else {
      const total = cle(ing.nom) === cle('viande hachée') || f?.nom === 'viande hachée' ? barquettes(g, [350, 500]) : plafond(g * 0.9, f!.p)
      qte = ecrireQte({ n: total, u: 'g' })
    }
    achat = qte
  } else if (u === 'tranche') {
    const n = plafond(brut.n, f!.p)
    qte = ecrireQte({ n, u: 'tranche' })
    achat = qte
  } else if (cle(ing.nom) === cle('œufs') || f?.nom === 'œufs') {
    const n = plafond(brut.n, 6)
    qte = String(n)
    achat = `${n} œufs`
  } else if (fmt && (fmt.dim === brut.dim || (fmt.dim === 'pce' && brut.dim === 'g' && piece) || (fmt.dim === 'g' && brut.dim === 'pce' && piece))) {
    // en paquets, pots, boîtes : combien de formats
    const besoinFmt = fmt.dim === brut.dim ? brut.n : fmt.dim === 'g' ? brut.n * piece! : brut.n / piece!
    const tolerance = fmt.regle === 'frais' ? 0.9 : fmt.regle === 'creme' ? 0.8 : 1
    const n = Math.max(1, Math.ceil((besoinFmt * tolerance) / fmt.n - 1e-9))
    qte = n === 1 ? '' : String(n)
    achat = n === 1 ? `1 ${fmt.label}` : `${n} × ${fmt.label}`
  } else {
    // à la pièce (citrons, poivrons, rouleaux de pâte, boules de mozzarella…), au pas de l'article (steaks par 2)
    const pieces = brut.dim === 'g' && piece ? brut.n / piece : brut.dim === 'g' || brut.dim === 'cl' ? 1 : brut.n
    const n = plafond(pieces, f && !f.u ? f.p : 1)
    qte = n === 1 ? '' : String(n)
    achat = brut.dim === 'g' || brut.dim === 'cl' ? (piece ? texteBesoin(n, 'pce', 'pce') : `${n}`) : texteBesoin(n, brut.dim, ing.unit)
  }
  return { nom: ing.nom, besoin, qte, achat, coche: !peu, placard: !!peu }
}

// ───────── Les quantités en clair (le mode cuisine, une relecture UX, 5 déc. : « Oignons · 1 pièce », non : « 1 oignon ») ─────────

// les noms qui ne changent pas au singulier
const INVARIABLES = new Set(['noix', 'pois', 'radis', 'ananas', 'anchois', 'maïs', 'cassis', 'jus', 'riz', 'brebis', 'os', 'merguez', 'pak'])
// les h aspirés : « de haricots », pas « d'haricots »
const H_ASPIRE = /^(haricot|hareng|hachis|homard|houmous|hampe|harissa)/
// ce que le mot seul dirait mal : un adjectif qui s'accorde, une pièce qui est une portion (le saumon : un pavé) ;
// null : on garde « 1 pièce de céleri » (branche ou boule, on ne sait pas)
const FORMES: Record<string, [string, string] | null> = {
  'Steak haché': ['steak haché', 'steaks hachés'],
  'Patate douce': ['patate douce', 'patates douces'],
  'Oignons nouveaux': ['oignon nouveau', 'oignons nouveaux'],
  'Oignon rouge': ['oignon rouge', 'oignons rouges'],
  'Poulet entier': ['poulet entier', 'poulets entiers'],
  'Citron vert': ['citron vert', 'citrons verts'],
  'Citron confit': ['citron confit', 'citrons confits'],
  Chou: ['chou', 'choux'],
  'Chou rouge': ['chou rouge', 'choux rouges'],
  'Chou vert': ['chou vert', 'choux verts'],
  'Chou-fleur': ['chou-fleur', 'choux-fleurs'],
  'Saucisses fumées': ['saucisse fumée', 'saucisses fumées'],
  'Bananes plantains': ['banane plantain', 'bananes plantains'],
  'Pain pita': ['pain pita', 'pains pita'],
  'Pains burger': ['pain burger', 'pains burger'],
  'Biscuits cuillère': ['biscuit cuillère', 'biscuits cuillère'],
  Saumon: ['pavé de saumon', 'pavés de saumon'],
  Cabillaud: ['dos de cabillaud', 'dos de cabillaud'],
  Vanille: ['gousse de vanille', 'gousses de vanille'],
  'Levure boulangère': ['sachet de levure boulangère', 'sachets de levure boulangère'],
  'Confit de canard': ['cuisse de canard confite', 'cuisses de canard confites'],
  Céleri: null,
}
/** « 1 oignon », « 2,5 oignons », « 1,5 reblochon », « 3 saucisses de Toulouse » ; null si le nom seul dirait mal */
export function auNombre(nom: string, n: number): string | null {
  if (nom in FORMES) return FORMES[nom] ? FORMES[nom]![n >= 2 ? 1 : 0] : null
  const bas = nom.charAt(0).toLowerCase() + nom.slice(1)
  const [mot, ...reste] = bas.split(' ')
  // un adjectif qu'on ne connaît pas : on n'y touche pas
  if (reste.length && !/^(de|d’|d'|à|au|aux|en)$/.test(reste[0])) return null
  const suite = reste.length ? ` ${reste.join(' ')}` : ''
  if (INVARIABLES.has(mot)) return bas
  if (n < 2) {
    if (/eaux$/.test(mot)) return mot.slice(0, -1) + suite
    if (/oux$/.test(mot)) return mot.slice(0, -1) + suite
    if (/[^s]s$/.test(mot)) return mot.slice(0, -1) + suite
    return bas
  }
  if (/[sxz]$/.test(mot)) return bas
  return `${mot}${/(eau|eu)$/.test(mot) ? 'x' : 's'}${suite}`
}
/** « de pommes de terre », « d’huile », « de haricots verts » */
export function deNom(nom: string): string {
  const bas = nom.charAt(0).toLowerCase() + nom.slice(1)
  return /^[aeiouyâàéèêîïôœh]/i.test(bas) && !H_ASPIRE.test(bas) ? `d’${bas}` : `de ${bas}`
}
/** Une quantité dite comme on la dit : `qte` en gras, puis le reste (« 1,25 kg » « de pommes de terre » ; « 1,5 »
 *  « reblochon » ; « 3 » « œufs »). Rien si la ligne n'a pas de quantité. */
export function enClair(l: Ligne): { qte: string; reste: string } | null {
  if (!l.besoin) return null
  const piece = /^(\d+(?:,\d+)?) pièces?$/.exec(l.besoin)
  const dit = piece && auNombre(l.nom, Number(piece[1].replace(',', '.')))
  if (dit) return { qte: piece![1], reste: dit }
  return { qte: l.besoin, reste: deNom(l.nom) }
}
/** Dans une liste où le nom est déjà écrit à gauche : « 1,5 » plutôt que « 1,5 pièce ». */
export const qteAcote = (l: Ligne): string => (auNombre(l.nom, 1) ? l.besoin.replace(/^(\d+(?:,\d+)?) pièces?$/, '$1') : l.besoin)

/** Toute la recette pour tant de personnes ; `ratio` : parts d'adulte par personne (les enfants mangent moins). */
export function lignesDe(r: Recette, personnes: number, ratio = 1): { lignes: Ligne[]; plats: number | null } {
  if (r.cat === 'bebe') {
    // Les quantités du catalogue sont celles d'une préparation entière.
    const facteur = personnes / (r.parts ?? 4)
    return { lignes: r.ingredients.map((i) => ligneDe(i, facteur, facteur, true)), plats: facteur }
  }
  if (r.parts) {
    // un gâteau, une quiche : des plats entiers (chaque convive, enfant compris, compte pour une part)
    // (un convive de plus que les parts : un seul plat quand même, 7 pour une quiche de 6)
    const plats = Math.max(1, Math.ceil((personnes - 1) / r.parts))
    return { lignes: r.ingredients.map((i) => ligneDe(i, plats, plats,r.id.startsWith('ajout-'))), plats }
  }
  const parts = Math.max(1, Math.ceil(personnes * ratio * 2 - 1e-9) / 2)
  return { lignes: r.ingredients.map((i) => ligneDe(i, parts, personnes,r.id.startsWith('ajout-'))), plats: null }
}

// ───────── Trouver une recette ─────────

const sansArticle = (k: string) => k.replace(/^(?:soiree|repas|diner|dejeuner|menu|recette|pack|idee|pour une|pour un|pour de|pour le|pour la|pour|des|de la|du|une|un|le|la|les)\s+/, '')

/** « Un plat de pâtes carbonara », « une assiette de lasagnes » : ce qu'il y a dedans. */
const CONTENANT = /^(?:(?:bon|bonne|petit|petite|grand|grande|gros|grosse) )?(?:(?:plat|assiette|casserole|cocotte|marmite|portion|part) (?:de la|de l|de|d|du) )?(?=.)/
/** Les petits mots qui ne changent pas le plat : « pâtes à la carbonara », « pâtes carbonara ». (Pas « et » : « du riz et du
 *  lait » n'est pas un riz au lait.) */
const PETITS = new Set(['a', 'au', 'aux', 'd', 'de', 'du', 'l', 'la', 'le', 'en', 'facon'])
/** Toutes les formes de pâtes se cuisinent pareil : « tagliatelles carbonara » est notre carbonara. */
const PATES = new Set(['spaghetti', 'tagliatelle', 'penne', 'linguine', 'farfalle', 'coquillette', 'macaroni', 'fettuccine', 'rigatoni', 'fusilli', 'torsade'])
const signature = (k: string) => [...new Set(k.split(' ').filter((m) => m && !PETITS.has(m)).map((m) => (PATES.has(m) ? 'pate' : m)))].sort().join(' ')
let parSignature: Map<string, Recette | null> | null = null
/** Les mêmes mots, dits autrement ; null si deux recettes se les partagent. */
function memeMots(k: string): Recette | null {
  if (!parSignature) {
    parSignature = new Map()
    for (const r of LES_RECETTES) for (const x of [r.nom, ...r.mots]) {
      const s = signature(cle(x)), deja = parSignature.get(s)
      parSignature.set(s, deja === undefined || deja === r ? r : null)
    }
  }
  const s = signature(k)
  return s.includes(' ') ? parSignature.get(s) ?? null : null
}

/** Dans une autre langue (src/langues/comprendre.ts) : « lasagna » est nos lasagnes, et la recherche lit les noms traduits. */
type PlatsDits = { vers: (dit: string) => string | null; dit: (nom: string) => string | null }
let plats: PlatsDits | null = null
export const parlerPlats = (p: PlatsDits | null) => { plats = p }
const nomsDe = (r: Recette): string[] => (plats ? [plats.dit(r.nom) ?? r.nom, r.nom] : [r.nom, ...r.mots])
const nomDe = (nom: string) => plats?.dit(nom) ?? nom

/** Une recette reconnue dans ce qu'on tape ou ce qu'on dit : « bolognaise », « soirée raclette », « crêpes », « un plat de
 *  pâtes à la carbonara » (Elisa, 26 déc. : dit à Siri, le plat n'était pas relié à la recette)… */
export function recetteDe(tape: string): Recette | null {
  const saisie = plats?.vers(tape) ?? tape
  const dit = sansArticle(sansArticle(cle(saisie)))
  const exacteDe = (k: string) => LES_RECETTES.find((r) => cle(r.nom) === k || r.mots.some((m) => cle(m) === k))
  const tel = exacteDe(cle(saisie))
  if (tel) return tel
  const k = exacteDe(dit) ? dit : sansArticle(dit.replace(CONTENANT, ''))
  if (k.length < 3) return null
  const exacte = exacteDe(k) ?? memeMots(k)
  if (exacte) return exacte
  // une faute de frappe (« bolognese », « tartiflete ») : la recette, si une seule lui ressemble autant
  if (k.length < 5) return null
  return plusProche(k, LES_RECETTES.flatMap((r) => [r.nom, ...r.mots].map((x) => [r, cle(x)] as const)), ([, c]) => c, (a, b) => a[0] === b[0])?.[0] ?? null
}

/** Les recettes qui commencent comme ce qu'on tape (pour la recherche) ; rien ne commence ainsi : celles dont un mot
 *  ressemble à ce qu'on a tapé, à une faute près (« lazagnes », « quiches lorene »). */
export function chercherRecettes(saisie: string): Recette[] {
  const k = cle(saisie)
  if (!k) return LES_RECETTES
  const trouvees = LES_RECETTES.filter((r) => nomsDe(r).some((x) => cle(x).includes(k)) || r.ingredients.some((i) => !i.placard && cle(nomDe(i.nom)).startsWith(k)))
  if (trouvees.length || k.length < 4) return trouvees
  const tapes = k.split(' ').filter((m) => m.length >= 4)
  const ressemble = (texte: string) => {
    const mots = cle(texte).split(' ')
    return tapes.every((t) => mots.some((m) => fautesMot(t, m) !== null || (m.length > t.length && fautesMot(t, m.slice(0, t.length)) !== null)))
  }
  return LES_RECETTES.filter((r) => nomsDe(r).some(ressemble) || r.ingredients.some((i) => !i.placard && ressemble(nomDe(i.nom))))
}

/** Les recettes de saison (raclette en hiver, salade niçoise en été…), puis quelques classiques du quotidien. */
/** `va` : seulement celles qui conviennent (les préférences de la maison) ; celles qui manquent sont remplacées. */
export function recettesDuMoment(d = new Date(), max = 6, va: (r: Recette) => boolean = () => true): Recette[] {
  const m = d.getMonth() + 1
  // les plats d'abord (les entrées et desserts de saison viennent après), du plus court de saison au plus long
  const plat = (r: Recette) => (r.cat === 'quotidien' || r.cat === 'weekend' ? 0 : 1)
  const saison = LES_RECETTES.filter((r) => r.mois.length < 12 && r.mois.includes(m) && r.cat !== 'liste' && r.cat !== 'bebe' && va(r)).sort((a, b) => plat(a) - plat(b) || a.mois.length - b.mois.length)
  const classiques = ['Q01', 'Q05', 'Q02', 'D01', 'Q04', 'Q23', 'Q24', 'D04', 'Q11', 'Q10'].map((id) => LES_RECETTES.find((r) => r.id === id)!).filter(va)
  const jour = Math.floor(d.getTime() / 86400000)
  const out: Recette[] = []
  for (const r of [...saison.slice(0, Math.ceil(max / 2)), ...classiques.map((_, i) => classiques[(i + jour) % classiques.length])]) if (!out.includes(r) && out.length < max) out.push(r)
  // beaucoup d'écartées : la suite des plats de saison, puis ceux de toute l'année
  if (out.length < max) for (const r of [...saison, ...LES_RECETTES.filter((x) => plat(x) === 0 && x.mois.includes(m) && va(x))]) if (!out.includes(r) && out.length < max) out.push(r)
  return out
}

/** Les recettes qu'on a presque déjà avec ce qu'il y a dans la liste (au moins deux ingrédients à acheter). */
export function recettesAvec(noms: string[], max = 2, va: (r: Recette) => boolean = () => true): { recette: Recette; ont: number; manque: number }[] {
  if (noms.length < 2) return []
  return LES_RECETTES.filter((r) => r.cat !== 'liste' && r.cat !== 'bebe' && va(r))
    .map((recette) => {
      const utiles = recette.ingredients.filter((i) => !i.placard && !i.base)
      const ont = utiles.filter((i) => noms.some((n) => memeArticle(n, i.nom) || (fiche(n) && fiche(n) === fiche(i.nom)))).length
      return { recette, ont, manque: utiles.length - ont, score: ont / Math.max(1, utiles.length) }
    })
    .filter((x) => x.ont >= 2 && x.manque > 0)
    .sort((a, b) => b.score - a.score || b.ont - a.ont)
    .slice(0, max)
    .map(({ recette, ont, manque }) => ({ recette, ont, manque }))
}

// ───────── Par occasion ─────────

export type OccasionDatee = { key: Occasion; label: string; emoji: string; date: Date | null; dans: number | null }
const jourNet = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
/** Les occasions, de la plus proche à la plus lointaine (aujourd'hui compris) ; l'anniversaire, sans date, à la fin. */
export function occasionsAVenir(d = new Date()): OccasionDatee[] {
  const auj = jourNet(d)
  const jours = [...joursSpeciaux(d.getFullYear()), ...joursSpeciaux(d.getFullYear() + 1)].filter((j) => jourNet(j.date) >= auj)
  return OCCASIONS.map((o) => {
    const j = jours.filter((x) => o.jours.includes(x.nom)).sort((a, b) => a.date.getTime() - b.date.getTime())[0]
    const dans = j ? Math.round((jourNet(j.date) - auj) / 86400000) : null
    // la fête des mères ou celle des pères : la prochaine des deux
    const label = o.key === 'parents' && j ? j.nom : o.label
    return { key: o.key, label, emoji: o.emoji, date: j?.date ?? null, dans }
  }).sort((a, b) => (a.dans ?? 1e9) - (b.dans ?? 1e9))
}

const ORDRE_SERVICE: Record<Categorie, number> = { entree: 0, fete: 1, weekend: 1, quotidien: 1, dessert: 2, liste: 3, bebe: 3, boisson: 2.5 }
/** Le menu d'une occasion : les entrées et apéros, puis les plats, puis les desserts. */
export function recettesDe(o: Occasion): Recette[] {
  return LES_RECETTES.filter((r) => r.occasions.includes(o)).sort((a, b) => ORDRE_SERVICE[a.cat] - ORDRE_SERVICE[b.cat])
}
/** Ce que c'est dans le menu. */
export const service = (r: Recette) => (r.cat === 'entree' ? 'Entrées et apéros' : r.cat === 'dessert' ? 'Desserts' : r.cat === 'boisson' ? 'Boissons' : r.cat === 'liste' ? 'Listes' : 'Plats')

/** « Préparons Noël », « Préparons la Chandeleur »… (la carte de la fête qui approche). */
export function preparons(o: { key: Occasion; label: string }): string {
  const de: Partial<Record<Occasion, string>> = { nouvelan: 'le Nouvel An', epiphanie: 'l’Épiphanie', chandeleur: 'la Chandeleur', saintvalentin: 'la Saint-Valentin', parents: `la ${o.label.toLowerCase()}`, anniversaire: 'un anniversaire' }
  return `Préparons ${de[o.key] ?? o.label}`
}

// ───────── Rapides ─────────

// les recettes ajoutées par la famille (recettesAjoutees.ts les inscrit ici) : leur photo, et de quoi les retrouver
// par leur id (un minuteur qui sonne, une recette choisie depuis la Maison)
const AJOUTEES = new Map<string, { recette: Recette; image: string | null }>()
export const inscrireAjoutees = (rs: { recette: Recette; image: string | null }[]) => {
  AJOUTEES.clear()
  for (const x of rs) AJOUTEES.set(x.recette.id, x)
}
/** La recette qui porte exactement ce nom, le sien ou celui de la langue de l'appli, ou une de la maison (« Qui veut quoi ? »). */
export function recetteNommee(nom: string): Recette | null {
  const k = cle(nom)
  if (!parNom || parNom.plats !== plats) {
    parNom = { plats, m: new Map() }
    for (const r of LES_RECETTES) if (r.cat !== 'liste') for (const n of [r.nom, plats?.dit(r.nom)]) if (n && !parNom.m.has(cle(n))) parNom.m.set(cle(n), r)
  }
  return parNom.m.get(k) ?? [...AJOUTEES.values()].find((x) => cle(x.recette.nom) === k)?.recette ?? null
}
let parNom: { plats: PlatsDits | null; m: Map<string, Recette> } | null = null
export const estAjoutee = (r: Recette) => r.id.startsWith('ajout-')
export const trouverRecette = (id: string): Recette | undefined => AJOUTEES.get(id)?.recette ?? LES_RECETTES.find((r) => r.id === id)
/** La photo d'une recette ajoutée par la famille (null : elle n'en a pas, ou c'est une des nôtres). */
export const photoDe = (r: Recette) => (estAjoutee(r) ? AJOUTEES.get(r.id)?.image ?? null : null)
/** Le plat en feutrine (Elisa, 27 déc. : « l'image des plats dans recette mais en mode nidoo »), détouré avec son ombre, à
 *  poser sur la couleur de sa catégorie : chacune de nos recettes a le sien (scripts/plats). */
export const platDe = (r: Recette) => (estAjoutee(r) ? null : `./art/plats/${r.id}.webp`)

/** Les recettes prêtes en 30 minutes environ (la revue des recettes, 30 nov. : un filtre « Rapide »). */
// rapide : prête en 30 min au plus, sans repos obligé (au frais, marinade, trempage), d'après sa préparation
export const estRapide = (r: Recette) => {
  const p = preparationDe(r.id)
  return !!p && p.minutes <= 30 && (!p.repos || p.reposFacultatif)
}
/** Les rapides : les plats d'abord, puis les entrées, puis les desserts. */
export function recettesRapides(): Recette[] {
  const ordre: Record<Categorie, number> = { quotidien: 0, weekend: 0, fete: 0, entree: 1, dessert: 2, liste: 3, bebe: 3, boisson: 2.5 }
  // (un expresso n'est pas un repas rapide)
  return LES_RECETTES.filter((r) => r.cat !== 'bebe' && r.cat !== 'boisson' && estRapide(r)).sort((a, b) => ordre[a.cat] - ordre[b.cat])
}

// ───────── « Ce soir, on mange quoi ? » ─────────

/** Les idées de plats pour le soir de `d` (Elisa, 2 déc. : une carte sur la Maison, « avec une recette de saison »),
 *  la première étant l'idée du jour : la même pour toute la famille, une autre chaque jour.
 *  - les soirs de semaine (du dimanche au vendredi) : les plats du quotidien qui demandent 30 min au plus aux fourneaux
 *    (le four ou la cocotte font le reste, 1h15 en tout au plus) et sans repos obligé ; le samedi,
 *    les plats du week-end aussi, qui prennent leur temps ;
 *  - d'abord ce qui est de saison ce mois-ci : on en fait le tour, un par jour, avant d'y revenir (dans un ordre qui
 *    change à chaque tour) ; puis les plats de toute l'année ; jamais un plat hors saison. */
export function ideesDuSoir(d = new Date()): Recette[] {
  const m = d.getMonth() + 1
  const jour = Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000)
  const prendSonTemps = d.getDay() === 6
  // un mélange qui ne dépend que d'un nombre et de la recette : le même ordre pour tous
  const rang = (graine: number) => (r: Recette) => {
    let h = Math.imul(graine | 0, 2654435761)
    for (const c of r.id) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
    return (h >>> 0) / 4294967296
  }
  const possibles = LES_RECETTES.filter((r) => {
    if (r.cat !== 'quotidien' && !(prendSonTemps && r.cat === 'weekend')) return false
    if (!r.mois.includes(m)) return false
    const p = preparationDe(r.id)
    if (!p) return false
    return prendSonTemps || (tempsDe(p).actif <= 30 && p.minutes <= 75 && (!p.repos || p.reposFacultatif))
  })
  const saison = possibles.filter((r) => r.mois.length < 12)
  const annee = possibles.filter((r) => r.mois.length === 12)
  if (saison.length) {
    // le tour des plats de saison : un par jour, dans l'ordre de ce tour-ci
    const tour = rang(Math.floor(jour / saison.length))
    saison.sort((a, b) => tour(a) - tour(b))
    const ou = jour % saison.length
    saison.push(...saison.splice(0, ou))
  }
  const duJour = rang(jour)
  return [...saison, ...annee.sort((a, b) => duJour(a) - duJour(b))]
}
/** La recette est-elle de saison ce mois-ci (et pas de toute l'année) ? */
export const estDeSaison = (r: Recette, d = new Date()) => r.mois.length < 12 && r.mois.includes(d.getMonth() + 1)

/** La prochaine occasion qui approche (dans moins de `jours`), s'il y en a une. */
export function occasionProche(d = new Date(), jours = 40): OccasionDatee | null {
  return occasionsAVenir(d).find((o) => o.dans !== null && o.dans <= jours) ?? null
}
