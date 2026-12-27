// Les préférences cuisine de la maison (Elisa, 14 déc., d'après les questions des applis de menus : régimes, appareils,
// pour combien on cuisine, allergies, aliments à éviter, batch cooking). Partagées avec toute la famille (table
// `cuisine`) : une allergie saisie par l'un compte pour tous. Elles décident de ce que Nidoo propose (« Composer ma
// semaine », « Une idée »), préviennent sur une fiche ou un plat posé à la main, et filtrent les recettes (« Pour nous »).
//
// Les allergènes se reconnaissent au nom des ingrédients, avec prudence (une sauce soja compte pour le gluten, un
// bouillon pour le céleri, un pesto pour les fruits à coque) : mieux vaut écarter un plat de trop. Ce n'est pas une
// garantie : les marques varient, on vérifie toujours les étiquettes (l'écran des allergies le dit).
import { useCallback, useEffect, useSyncExternalStore } from 'react'
import { cle } from './courses'
import { listeDeNoms } from './cours'
import { preparationDe } from './etapes'
import type { Recette } from './recettes'
import { contient, convient, GLUTEN, LAITIER, PAS_LAITIER, PAS_PORC, PORC, re, SANS_GLUTEN_SUR, type Regime } from './regimes'
import type { Backend } from './types'
import { avecPersonnes, sansPersonnes, type CleAllergie, type FicheAllergies, type SaisieAllergies } from './allergies'
import { elideDe } from './elision'

export type Allergene = 'lait' | 'oeufs' | 'gluten' | 'arachides' | 'coque' | 'soja' | 'sesame' | 'crustaces' | 'poisson' | 'mollusques' | 'moutarde' | 'celeri' | 'lupin' | 'sulfites'
export type Appareil = 'four' | 'mixeur' | 'friteuse'
export type Style = 'equilibre' | 'rapide' | 'budget' | 'enfants'
export type PrefsCuisine = {
  /** le questionnaire a été rempli (par quelqu'un de la famille) */
  fait: boolean
  adultes: number
  /** de 4 à 10 ans environ : une plus petite part, des plats sans piquant ni cru */
  enfants: number
  /** les tout-petits (1 à 3 ans) : une toute petite part, et en plus pas de fruits à coque entiers */
  petits: number
  regimes: Regime[]
  /** celles de la maison, et celles de chacun (lib/allergies.ts) : ce que les repas écartent */
  allergies: CleAllergie[]
  /** celles notées pour toute la maison, sans dire qui (seules enregistrées ici) */
  maison?: CleAllergie[]
  /** qui est concerné par chaque allergie (prénoms) */
  qui?: Record<string, string[]>
  /** une clé de `EVITER`, ou « libre:Betterave » (un ingrédient écrit à la main) */
  eviter: string[]
  appareils: Appareil[]
  styles: Style[]
  batch: boolean
}
// tous les appareils cochés d'avance (Elisa, 14 déc.) : on décoche ce qu'on n'a pas
export const PREFS_DEFAUT: PrefsCuisine = { fait: false, adultes: 2, enfants: 0, petits: 0, regimes: [], allergies: [], eviter: [], appareils: ['four', 'mixeur', 'friteuse'], styles: ['equilibre'], batch: false }

/** Les régimes qu'on peut demander pour toute la maison (les autres étiquettes restent des filtres de recettes). */
export const REGIMES_MAISON: { key: Regime; label: string }[] = [
  { key: 'vegetarien', label: 'Végétarien' },
  { key: 'vegan', label: 'Végan' },
  { key: 'pescetarien', label: 'Pescétarien' },
  { key: 'sansporc', label: 'Sans porc' },
  { key: 'sansgluten', label: 'Sans gluten' },
  { key: 'sanslactose', label: 'Sans lactose' },
  { key: 'grossesse', label: 'Grossesse' },
  { key: 'lowcarb', label: 'Moins de glucides' },
]

// ───────── Les allergènes (les 14 de la liste européenne, règlement 1169/2011) ─────────

const PAS_COQUE = re('noix de coco|noix de coco rapee|noix de saint jacque|noix de muscade|pate de noix de palme|noix de veau|lait de coco|huile de coco')
const POISSONS = 'poisson|poisson fume|saumon|saumon fume|thon|thon frai|cabillaud|colin|lieu|merlu|merlan|sardine|maquereau|truite|anchoi|surimi|haddock|eglefin|dorade|daurade|bar|sole|tilapia|tarama|hareng|morue|rouget|lotte|raie|nuoc mam|sauce poisson|sauce worcestershire'
const CRUSTACES = 'crevette|gamba|langoustine|homard|crabe|ecrevisse|langouste|tourteau|pate de curry'
const MOLLUSQUES = 'moule|huitre|saint jacque|noix de saint jacque|encornet|calamar|calmar|poulpe|seiche|bulot|palourde|escargot|sauce huitre'
export const ALLERGENES: { key: Allergene; label: string; mots: RegExp; sauf?: RegExp }[] = [
  { key: 'lait', label: 'Lait', mots: new RegExp(`${LAITIER.source}|${re('pesto|pate feuilletee|pate brisee|croissant|brioche|biscuit|blini|glace|glace a la vanille|chocolat|chocolat patissier|chocolat au lait|pepite de chocolat|oeuf en chocolat|pain de mie|gnocchi|tarama').source}`), sauf: new RegExp(`${PAS_LAITIER.source}|${re('boeuf a fondue|creme de marron|sucre glace').source}`) },
  { key: 'oeufs', label: 'Œufs', mots: re('oeuf|mayonnaise|lasagne|cannelloni|biscuit|biscuit cuillere|blini|brioche|croissant|pain burger|gnocchi|glace|glace a la vanille|surimi|meringue|macaron|pate fraiche|pain d epice|tarama'), sauf: re('oeuf en chocolat|sucre glace') },
  { key: 'gluten', label: 'Gluten', mots: new RegExp(`${GLUTEN.source}|${re('sauce soja|biere|blini|croissant|pate feuilletee|pate brisee|pate a pizza|gnocchi|tortilla|feuille de brick|nouille soba|pain|pain de mie|pain burger|pain pita|pain d epice|cereale|chapelure|lasagne|cannelloni|bouillon de boeuf|bouillon de volaille|bouillon de legume|fond de veau').source}`), sauf: new RegExp(`${SANS_GLUTEN_SUR.source}|${re('farine de poi chiche|pate de tamarin').source}`) },
  { key: 'arachides', label: 'Arachides', mots: re('cacahuete|arachide|pate d arachide|beurre de cacahuete|huile d arachide|sate|satay') },
  { key: 'coque', label: 'Fruits à coque', mots: re('amande|poudre d amande|pate d amande|noix|noisette|pistache|cajou|noix de cajou|pecan|noix de pecan|macadamia|noix du bresil|praline|pralin|pate a tartiner|pesto|massepain|frangipane|nougat|amaretto|extrait d amande amere'), sauf: PAS_COQUE },
  { key: 'soja', label: 'Soja', mots: re('soja|sauce soja|tamari|tofu|edamame|pousse de soja|miso|pate miso|tempeh|lait de soja|creme de soja|yaourt au soja|gochujang|proteine de soja|gyoza') },
  { key: 'sesame', label: 'Sésame', mots: re('sesame|graine de sesame|huile de sesame|tahini|tahin|houmou|pain burger|gomasio|halva|gyoza') },
  { key: 'crustaces', label: 'Crustacés', mots: re(CRUSTACES) },
  { key: 'poisson', label: 'Poisson', mots: re(POISSONS) },
  { key: 'mollusques', label: 'Mollusques', mots: re(MOLLUSQUES) },
  { key: 'moutarde', label: 'Moutarde', mots: re('moutarde|mayonnaise|vinaigrette|sauce barbecue|curry|colombo') },
  { key: 'celeri', label: 'Céleri', mots: re('celeri|celeri rave|bouillon|bouillon de legume|bouillon de boeuf|bouillon de volaille|fond de veau') },
  { key: 'lupin', label: 'Lupin', mots: re('lupin|farine de lupin|graine de lupin') },
  // là où il y en a presque toujours (le vin, le cidre, le vinaigre, les fruits secs, les crevettes)
  { key: 'sulfites', label: 'Sulfites', mots: re('sulfite|vin|vin blanc|vin rouge|porto|madere|marsala|champagne|cidre|biere|vinaigre|vinaigrette|cornichon|moutarde|abricot sec|raisin sec|figue seche|pruneau|cranberry|fruit confit|crevette|gamba|langoustine|choucroute') },
]

// ───────── Les aliments qu'on préfère éviter ─────────

export const EVITER: { key: string; label: string; mots: RegExp; sauf?: RegExp }[] = [
  { key: 'porc', label: 'Porc', mots: PORC, sauf: PAS_PORC },
  { key: 'boeuf', label: 'Bœuf', mots: re('boeuf|steak|steak hache|viande hachee|rumsteck|roti de boeuf|plat de cote|o a moelle|bavette|entrecote|boeuf bourguignon|boeuf a fondue') },
  { key: 'agneau', label: 'Agneau', mots: re('agneau|gigot d agneau|epaule d agneau|mouton|merguez') },
  { key: 'poisson', label: 'Poisson', mots: re(POISSONS) },
  { key: 'fruitsdemer', label: 'Fruits de mer', mots: re(`${CRUSTACES}|${MOLLUSQUES}`), sauf: re('pate de curry') },
  { key: 'champignons', label: 'Champignons', mots: re('champignon|champignon de pari|cepe|girolle|shiitake|pleurote|morille') },
  { key: 'olives', label: 'Olives', mots: re('olive'), sauf: re('huile d olive') },
  { key: 'epice', label: 'Plats épicés', mots: re('piment|harissa|gochujang|pate de curry|tabasco|sriracha|piment d espelette|wasabi|epice tex mex') },
  { key: 'tofu', label: 'Tofu', mots: re('tofu') },
  { key: 'aubergine', label: 'Aubergine', mots: re('aubergine') },
  { key: 'courgette', label: 'Courgette', mots: re('courgette') },
  { key: 'choux', label: 'Choux et brocoli', mots: re('chou|chou vert|chou rouge|chou fleur|brocoli|choucroute|chou de bruxelle|pak choi') },
  { key: 'epinards', label: 'Épinards', mots: re('epinard|epinard frai') },
  { key: 'avocat', label: 'Avocat', mots: re('avocat') },
  { key: 'coco', label: 'Noix de coco', mots: re('lait de coco|noix de coco|noix de coco rapee|creme de coco|huile de coco') },
  { key: 'coriandre', label: 'Coriandre', mots: re('coriandre') },
  { key: 'chevre', label: 'Chèvre et feta', mots: re('chevre|feta|fromage de chevre|buche de chevre') },
  { key: 'alcool', label: 'Alcool', mots: re('vin blanc|vin rouge|biere|cidre|rhum|kirsch|amaretto|cognac|porto') },
]
const LIBRE = 'libre:'
export const estLibre = (k: string) => k.startsWith(LIBRE)
export const libre = (nom: string) => `${LIBRE}${nom.trim().slice(0, 30)}`
export const labelEviter = (k: string) => (estLibre(k) ? k.slice(LIBRE.length) : EVITER.find((e) => e.key === k)?.label ?? k)

// ───────── Les appareils ─────────

export const APPAREILS: { key: Appareil; label: string; aide: string }[] = [
  { key: 'four', label: 'Four', aide: 'Gratins, quiches, plats rôtis' },
  { key: 'mixeur', label: 'Mixeur ou blender', aide: 'Soupes, veloutés, houmous' },
  { key: 'friteuse', label: 'Friteuse ou air fryer', aide: 'Les frites, sans le four' },
]
const besoins = new Map<string, Appareil[]>()
/** Ce qu'il faut pour faire une recette, lu dans ses étapes : le four (sauf « au four ou à la friteuse »), un mixeur. */
export function appareilsDe(r: Recette): { four: boolean; fourOuFriteuse: boolean; mixeur: boolean } {
  const etapes = preparationDe(r.id)?.etapes ?? []
  let four = false
  let fourOuFriteuse = false
  let mixeur = false
  for (const e of etapes) {
    const t = e.toLowerCase()
    if (/au four ou à la friteuse/.test(t)) fourOuFriteuse = true
    else if (/\bfour\b|enfourne/.test(t)) four = true
    if (/\bmixe|mixeur|blender|mouline|robot/.test(t)) mixeur = true
  }
  return { four, fourOuFriteuse, mixeur }
}
function manque(r: Recette, a: Appareil[]): Appareil[] {
  const cleCache = `${r.id}|${a.join()}`
  const deja = besoins.get(cleCache)
  if (deja && !r.id.startsWith('ajout-')) return deja
  const b = appareilsDe(r)
  const m: Appareil[] = []
  if ((b.four || (b.fourOuFriteuse && !a.includes('friteuse'))) && !a.includes('four')) m.push('four')
  if (b.mixeur && !a.includes('mixeur')) m.push('mixeur')
  besoins.set(cleCache, m)
  return m
}

// ───────── Une recette convient-elle à la maison ? ─────────

const noms = (r: Recette) => r.ingredients.map((i) => cle(i.nom))
const contientMot = (n: string[], k: string) => {
  const mot = cle(k.slice(LIBRE.length))
  return !!mot && n.some((x) => ` ${x} `.includes(` ${mot} `))
}
export const nomAllergie = (k: CleAllergie): string => (estLibre(k) ? k.slice(LIBRE.length) : ALLERGENES.find((x) => x.key === k)?.label ?? k)
/** Celles, parmi `allergies`, que ces ingrédients contiennent. */
const allergiesDans = (n: string[], allergies: CleAllergie[]): CleAllergie[] =>
  allergies.filter((k) => {
    if (estLibre(k)) return contientMot(n, k)
    const a = ALLERGENES.find((x) => x.key === k)
    return !!a && contient(n, a.mots, a.sauf)
  })
/** Les allergies de la maison dans un plat : dans les ingrédients de sa recette ; sans recette, dans son nom (« gratin de crevettes »).
 *  Siri s'en sert (lib/siriCerveau.ts) : rien ne veut pas dire « sans danger », seulement qu'on n'a rien reconnu. */
export function allergiesDuPlat(r: Recette | null, titre: string, allergies: CleAllergie[]): CleAllergie[] {
  if (r) return allergiesDans(noms(r), allergies)
  const n = cle(titre)
  return allergies.filter((k) => {
    if (estLibre(k)) return contientMot([n], k)
    const a = ALLERGENES.find((x) => x.key === k)
    // (« noix de coco et amandes » : la noix de coco s'en va, les amandes restent)
    const reste = a?.sauf ? [1, 2].reduce((t) => t.replace(new RegExp(a.sauf!.source, 'g'), ' '), n) : n
    return !!a && a.mots.test(reste)
  })
}
export function allergenesDe(r: Recette): Allergene[] {
  const n = noms(r)
  return ALLERGENES.filter((a) => contient(n, a.mots, a.sauf)).map((a) => a.key)
}
function evitesDe(r: Recette, eviter: string[]): string[] {
  if (!eviter.length) return []
  const n = noms(r)
  return eviter.filter((k) => {
    if (estLibre(k)) {
      const mot = cle(k.slice(LIBRE.length))
      return !!mot && n.some((x) => ` ${x} `.includes(` ${mot} `) || x === mot)
    }
    const e = EVITER.find((x) => x.key === k)
    return !!e && contient(n, e.mots, e.sauf)
  })
}

export type Conflits = { allergies: CleAllergie[]; /** qui est concerné, par allergie */ qui?: Record<string, string[]>; eviter: string[]; regimes: Regime[]; appareils: Appareil[] }
/** Ce qui, dans une recette, ne va pas avec les préférences de la maison (rien : elle convient). */
export function conflitsDe(r: Recette, p: PrefsCuisine): Conflits {
  return {
    allergies: p.allergies.length ? allergiesDans(noms(r), p.allergies) : [],
    qui: p.qui,
    eviter: evitesDe(r, p.eviter),
    regimes: p.regimes.filter((x) => !convient(r, [x], [])),
    appareils: manque(r, p.appareils),
  }
}
export const convientALaMaison = (r: Recette, p: PrefsCuisine) => {
  const c = conflitsDe(r, p)
  return !c.allergies.length && !c.eviter.length && !c.regimes.length && !c.appareils.length
}
/** Les recettes pour bébé ont leurs propres règles (l'âge) : le régime ou les appareils de la maison ne les écartent pas ;
 *  une allergie, si. Les listes toutes prêtes (barbecue, goûter) se trient article par article : jamais écartées. */
export const vaALaMaison = (r: Recette, p: PrefsCuisine) => (r.cat === 'liste' ? true : r.cat === 'bebe' ? !conflitsDe(r, p).allergies.length : convientALaMaison(r, p))
/** « Allergie de Noé : arachides » ; sans nom quand elle est notée pour toute la maison (« Allergie : soja »). */
export function direAllergies(allergies: CleAllergie[], qui?: Record<string, string[]>): string {
  const groupes = new Map<string, string[]>()
  for (const k of allergies) {
    const n = listeDeNoms(qui?.[k] ?? [])
    groupes.set(n, [...(groupes.get(n) ?? []), nomAllergie(k).toLowerCase()])
  }
  return [...groupes].map(([n, l]) => `Allergie${n ? ` ${elideDe(n)}` : ''} : ${l.join(', ')}`).join(' · ')
}
/** Un article des courses qui contient, d'après son nom, une allergie de la maison (rien : on ne sait pas, ou pas). */
export function allergieArticle(nom: string, p: PrefsCuisine): string | null {
  const a = p.allergies.length ? allergiesDans([cle(nom)], p.allergies) : []
  return a.length ? direAllergies(a, p.qui) : null
}
/** « Contient des arachides » : l'avertissement d'un plat, le plus grave d'abord (une allergie, puis le reste). */
export function avertissement(c: Conflits): { grave: boolean; texte: string } | null {
  const liste = (l: string[]) => l.map((x) => x.toLowerCase()).join(', ')
  if (c.allergies.length) return { grave: true, texte: direAllergies(c.allergies, c.qui) }
  if (c.regimes.length) return { grave: false, texte: `Pas ${liste(c.regimes.map((x) => REGIMES_MAISON.find((y) => y.key === x)?.label ?? x))}` }
  if (c.eviter.length) return { grave: false, texte: `Avec : ${liste(c.eviter.map(labelEviter))}` }
  if (c.appareils.length) return { grave: false, texte: `Il faut un ${liste(c.appareils.map((a) => (a === 'mixeur' ? 'mixeur' : APPAREILS.find((x) => x.key === a)!.label)))}` }
  return null
}
/** A-t-on demandé quelque chose qui écarte des recettes ? */
export const aDesContraintes = (p: PrefsCuisine) => p.regimes.length + p.allergies.length + p.eviter.length > 0 || !p.appareils.includes('four') || !p.appareils.includes('mixeur')

/** Tous ceux qui mangent. */
export const personnesDe = (p: PrefsCuisine) => p.adultes + p.enfants + p.petits
/** « 2 adultes, 1 enfant, 1 tout-petit » */
export function quiEnClair(p: PrefsCuisine): string {
  return [
    `${p.adultes} adulte${p.adultes > 1 ? 's' : ''}`,
    ...(p.enfants ? [`${p.enfants} enfant${p.enfants > 1 ? 's' : ''}`] : []),
    ...(p.petits ? [`${p.petits} tout-petit${p.petits > 1 ? 's' : ''}`] : []),
  ].join(', ')
}
/** « 2 adultes, 1 enfant · végétarien · sans arachides » */
export function resume(p: PrefsCuisine): string {
  const qui = quiEnClair(p)
  const suite = [
    ...p.regimes.map((x) => (REGIMES_MAISON.find((y) => y.key === x)?.label ?? x).toLowerCase()),
    ...(p.allergies.length ? [`${p.allergies.length} allergie${p.allergies.length > 1 ? 's' : ''}`] : []),
    ...(p.eviter.length ? [`${p.eviter.length} aliment${p.eviter.length > 1 ? 's' : ''} évité${p.eviter.length > 1 ? 's' : ''}`] : []),
    ...(p.batch ? ['batch cooking'] : []),
  ]
  return [qui, ...suite].join(' · ')
}
/** « végétarien, sans arachides, sans champignons » : ce que la maison écarte, en quelques mots. */
export function contraintes(p: PrefsCuisine): string {
  const l = [
    ...p.regimes.map((x) => (REGIMES_MAISON.find((y) => y.key === x)?.label ?? x).toLowerCase()),
    ...p.allergies.map((a) => `sans ${nomAllergie(a).toLowerCase()}`),
    ...p.eviter.map((k) => `sans ${labelEviter(k).toLowerCase()}`),
    ...(p.appareils.includes('four') ? [] : ['sans four']),
    ...(p.appareils.includes('mixeur') ? [] : ['sans mixeur']),
  ]
  return l.join(', ')
}
/** Les âges de ceux qui mangent (0 adulte, 2 enfant), pour la taille des parts. */
export const agesDe = (p: PrefsCuisine): number[] => [...Array(Math.max(1, p.adultes)).fill(0), ...Array(Math.max(0, p.enfants)).fill(2), ...Array(Math.max(0, p.petits)).fill(3)]

// ───────── Les préférences, chargées une fois et tenues à jour ─────────

/** `connue` : on sait ce que la maison ne mange pas (lu à l'instant, ou gardé de la dernière fois sur ce téléphone). Tant
 *  que c'est non, Nidoo ne propose aucun plat : « je ne sais pas » n'est pas « aucune allergie » (Elisa, 17 déc.). */
type Etat = { /** avec les allergies de chacun */ prefs: PrefsCuisine; brutes: PrefsCuisine; fiches: FicheAllergies[]; charge: boolean; connue: boolean }
const GARDEES = (fid: string) => `nidoo.cuisine.${fid}`
const FICHES = (fid: string) => `nidoo.allergies.${fid}`
const relectures = new Map<string, () => Promise<void>>()
const etats = new Map<string, Etat>()
const ecoutes = new Map<string, Set<() => void>>()
const lances = new Set<string>()
const VIDE: Etat = { prefs: PREFS_DEFAUT, brutes: PREFS_DEFAUT, fiches: [], charge: false, connue: false }
const propre = (p: Partial<PrefsCuisine> | null): PrefsCuisine => {
  const liste = <T,>(l: unknown): T[] => (Array.isArray(l) ? (l as T[]) : [])
  return {
    ...PREFS_DEFAUT,
    ...(p ?? {}),
    adultes: Math.min(12, Math.max(1, Math.round(Number(p?.adultes) || PREFS_DEFAUT.adultes))),
    enfants: Math.min(12, Math.max(0, Math.round(Number(p?.enfants) || 0))),
    petits: Math.min(6, Math.max(0, Math.round(Number(p?.petits) || 0))),
    regimes: liste<Regime>(p?.regimes),
    allergies: liste<CleAllergie>(p?.allergies).filter((a) => ALLERGENES.some((x) => x.key === a)),
    eviter: liste<string>(p?.eviter).filter((x) => typeof x === 'string').slice(0, 40),
    appareils: p?.appareils ? liste<Appareil>(p.appareils) : PREFS_DEFAUT.appareils,
    styles: p?.styles ? liste<Style>(p.styles) : PREFS_DEFAUT.styles,
    fait: !!p?.fait,
    batch: !!p?.batch,
  }
}
function poser(fid: string, x: Omit<Etat, 'prefs'>) {
  const e: Etat = { ...x, prefs: avecPersonnes(x.brutes, x.fiches) }
  etats.set(fid, e)
  try {
    if (e.charge) {
      localStorage.setItem(GARDEES(fid), JSON.stringify(e.brutes))
      localStorage.setItem(FICHES(fid), JSON.stringify(e.fiches))
    }
  } catch {
    /* rien : elles se reliront */
  }
  ecoutes.get(fid)?.forEach((f) => f())
}
/** Tant que le questionnaire n'est pas rempli, on compte ceux qui vivent là (0 adulte, 1 ado, 2 enfant, 3 tout-petit) :
 *  avec un tout-petit à la maison, Nidoo proposait encore un poke bowl au saumon cru (26 déc.). */
export function prefsSelonFamille(p: PrefsCuisine, ages: number[]): PrefsCuisine {
  if (p.fait || !ages.length) return p
  return { ...p, adultes: Math.max(1, ages.filter((a) => a <= 1).length), enfants: ages.filter((a) => a === 2).length, petits: ages.filter((a) => a >= 3).length }
}

/** Les préférences de la maison, en direct. `garder` les change tout de suite ici et les envoie à la famille. */
export function useCuisine(api: Backend, fid: string) {
  const sAbonner = useCallback(
    (f: () => void) => {
      const l = ecoutes.get(fid) ?? new Set()
      ecoutes.set(fid, l)
      l.add(f)
      return () => void l.delete(f)
    },
    [fid],
  )
  const etat = useSyncExternalStore(sAbonner, () => etats.get(fid) ?? VIDE)
  useEffect(() => {
    if (lances.has(fid)) return
    lances.add(fid)
    // celles de la dernière fois, le temps que la base réponde (ou sans réseau)
    try {
      const gardees = localStorage.getItem(GARDEES(fid))
      if (gardees && !etats.has(fid)) poser(fid, { brutes: propre(JSON.parse(gardees)), fiches: JSON.parse(localStorage.getItem(FICHES(fid)) ?? '[]') as FicheAllergies[], charge: false, connue: true })
    } catch {
      /* illisibles : on attend la base */
    }
    let essai = 0
    const charger = (): Promise<void> =>
      Promise.all([api.cuisine(fid), api.allergies(fid)]).then(
        ([p, fiches]) => {
          essai = 0
          poser(fid, { brutes: propre(p), fiches, charge: true, connue: true })
        },
        () => {
          // pas de réponse : on garde ce qu'on a, et on redemande (3 s, 6 s, 12 s… une minute au plus)
          if (!etats.get(fid)?.charge) window.setTimeout(() => void charger(), Math.min(60000, 3000 * 2 ** essai++))
        },
      )
    relectures.set(fid, charger)
    void charger()
    // (la base touche cette ligne quand une fiche d'allergies change : une seule écoute pour les deux)
    api.ecouterCuisine(fid, () => void charger())
  }, [api, fid])
  const garder = useCallback(
    (x: PrefsCuisine) => {
      const avant = etats.get(fid)
      // seulement ce qui est noté pour la maison : les allergies de chacun restent sur leur fiche
      const p = propre(sansPersonnes(x))
      poser(fid, { brutes: p, fiches: avant?.fiches ?? [], charge: true, connue: true })
      return api.garderCuisine(fid, p).catch(() => {
        if (avant) poser(fid, avant)
        throw new Error('préférences non enregistrées')
      })
    },
    [api, fid],
  )
  const garderFiche = useCallback(async (membre: string, s: SaisieAllergies) => { await api.garderAllergies(membre, s); await relectures.get(fid)?.() }, [api, fid])
  const effacerFiche = useCallback(async (membre: string) => { await api.effacerAllergies(membre); await relectures.get(fid)?.() }, [api, fid])
  return { prefs: etat.prefs, /** les allergies de chacun, celles qu'on me montre */ fiches: etat.fiches, charge: etat.charge, connue: etat.connue, garder, garderFiche, effacerFiche }
}
