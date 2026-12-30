// Les recettes ajoutées par la famille (Elisa, 9 déc. : « les recettes qu'on ajoutera seront dans un filtre à part, mais
// visibles directement ») : une vidéo TikTok, Instagram, un site, ou un texte collé, relue puis gardée pour toute la
// famille. Une fois inscrites, ce sont des recettes comme les autres : pour combien on est, les courses, le mode
// cuisine et ses minuteurs.
import { useCallback, useEffect, useState } from 'react'
import { inscrirePreparation, oublierPreparation } from './etapes'
import { inscrireAjoutees, type Recette, type Unite } from './recettes'
import { regimesDeduits } from './regimes'
import type { Backend, RecetteAjoutee, RecetteEcrite } from './types'

const UNITES: Unite[] = ['g', 'kg', 'cl', 'ml', 'l', 'pce', 'tranche', 'gousse', 'botte', 'rouleau', 'boule', 'pot', 'cas', 'cac', 'boite', 'sachet', 'paquet', 'barquette', 'bouteille', 'pincee']

/** Une recette gardée, en recette de l'appli : par personne (ou par plat entier), toute l'année. */
export function enRecette(a: RecetteAjoutee): Recette {
  const r = a.recette
  const parts = Math.max(1, r.parts || 4)
  const ingredients = r.ingredients.map((i) => {
    const unit = UNITES.includes(i.unit as Unite) ? (i.unit as Unite) : undefined
    const qty = unit && i.qty > 0 ? (r.plat ? i.qty : Math.round((i.qty / parts) * 1e6) / 1e6) : undefined
    return { nom: i.nom, qty, unit: qty === undefined ? undefined : unit, placard: i.placard, base: false, parTete: false }
  })
  const lu = regimesDeduits(ingredients)
  return {
    id: `ajout-${a.id}`,
    nom: r.nom,
    cat: r.cat,
    parts: r.plat ? parts : null,
    mois: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
    emoji: r.emoji || '🍽️',
    mots: [],
    occasions: [],
    pays: [],
    ingredients,
    regimes: lu.regimes,
    objectifs: lu.objectifs,
    age: null,
  }
}

// la liste de chaque famille, gardée en mémoire : on la retrouve tout de suite en revenant aux recettes
const LISTES = new Map<string, RecetteAjoutee[]>()
const EVT = 'nidoo-recettes-ajoutees'
let inscrits: string[] = []

function publier(fid: string, liste: RecetteAjoutee[]) {
  LISTES.set(fid, liste)
  for (const id of inscrits) oublierPreparation(id)
  inscrits = liste.map((a) => `ajout-${a.id}`)
  inscrireAjoutees(liste.map((a) => ({ recette: enRecette(a), image: a.image })))
  for (const a of liste) inscrirePreparation(`ajout-${a.id}`, { minutes: a.recette.minutes, difficulte: a.recette.difficulte, etapes: a.recette.etapes })
  window.dispatchEvent(new Event(EVT))
}

const chargements = new Map<string, Promise<void>>()
/** Charge (une fois) les recettes de la famille ; sans réseau, on garde ce qu'on avait. */
export function chargerRecettesAjoutees(api: Backend, fid: string, forcer = false): Promise<void> {
  if (!forcer && chargements.has(fid)) return chargements.get(fid)!
  const p = api.recettesAjoutees(fid).then(
    (l) => publier(fid, l),
    () => {
      chargements.delete(fid)
    },
  )
  chargements.set(fid, p)
  return p
}

/** La ligne gardée d'une recette ajoutée (son lien, qui l'a ajoutée), d'après son id dans l'appli. */
export const ajouteeDe = (fid: string, id: string) => LISTES.get(fid)?.find((a) => `ajout-${a.id}` === id) ?? null

export function useRecettesAjoutees(api: Backend, fid: string) {
  const [liste, setListe] = useState<RecetteAjoutee[] | null>(() => LISTES.get(fid) ?? null)
  useEffect(() => {
    const maj = () => setListe(LISTES.get(fid) ?? null)
    maj()
    window.addEventListener(EVT, maj)
    void chargerRecettesAjoutees(api, fid)
    return () => window.removeEventListener(EVT, maj)
  }, [api, fid])
  const garder = useCallback(
    async (r: { recette: RecetteEcrite; image: string | null; lien: string; added_by: string }) => {
      const a = await api.garderRecette(fid, r)
      publier(fid, [a, ...(LISTES.get(fid) ?? []).filter((x) => x.id !== a.id)])
      return enRecette(a)
    },
    [api, fid],
  )
  const corriger = useCallback(
    async (id: string, recette: RecetteEcrite) => {
      await api.corrigerRecette(fid, id, recette)
      publier(fid, (LISTES.get(fid) ?? []).map((x) => (x.id === id ? { ...x, recette } : x)))
    },
    [api, fid],
  )
  const retirer = useCallback(
    async (id: string) => {
      await api.retirerRecette(fid, id)
      publier(fid, (LISTES.get(fid) ?? []).filter((x) => x.id !== id))
    },
    [api, fid],
  )
  return { liste: liste ?? [], charge: liste !== null, recettes: (liste ?? []).map(enRecette), garder, corriger, retirer }
}

// ───── Les quantités, écrites à la main dans la relecture (« 200 g », « 2 c. à soupe », « 3 ») ─────
const MOTS_UNITE: [RegExp, Unite][] = [
  [/^(?:kg|kilos?|kilogrammes?)$/, 'kg'],
  [/^(?:g|gr|grammes?)$/, 'g'],
  [/^(?:cl|centilitres?)$/, 'cl'],
  [/^(?:ml|millilitres?)$/, 'ml'],
  [/^(?:l|litres?)$/, 'l'],
  [/^(?:c\.? ?à ?s\.?|cas|càs|cs|c\.? à soupe|cuill?(?:è|e)res? à soupe|cuill?\.? à soupe)$/, 'cas'],
  [/^(?:c\.? ?à ?c\.?|cac|càc|cc|c\.? à café|cuill?(?:è|e)res? à café|cuill?\.? à café)$/, 'cac'],
  [/^tranches?$/, 'tranche'],
  [/^gousses?$/, 'gousse'],
  [/^bottes?$/, 'botte'],
  [/^rouleaux?$/, 'rouleau'],
  [/^boules?$/, 'boule'],
  [/^pots?$/, 'pot'], [/^bo[îi]tes?$/, 'boite'], [/^sachets?$/, 'sachet'], [/^paquets?$/, 'paquet'], [/^barquettes?$/, 'barquette'], [/^bouteilles?$/, 'bouteille'], [/^pinc[ée]es?$/, 'pincee'],
  [/^(?:pces?|pièces?|x)?$/, 'pce'],
]
// Équivalents usuels des unités dans les langues de l'app, sans conversion approximative.
const AUTRES_UNITES: [RegExp, Unite][] = [
  [/^(?:kilograms?|kilogramos?|quilogramas?|chilogrammi?|kilogramm)$/, 'kg'],
  [/^(?:grams?|gramos?|gramas?|grammi?|gramm)$/, 'g'],
  [/^(?:liters?|litros?|litri?|liter)$/, 'l'],
  [/^(?:milliliters?|mililitros?|millilitri?|milliliter)$/, 'ml'],
  [/^(?:centiliters?|centilitros?|centilitri?|zentiliter)$/, 'cl'],
  [/^(?:tbsp\.?|tablespoons?|cucharadas?(?: soperas?)?|colher(?:es)? de sopa|cucchiai[oa]?|el|esslöffel|eßlöffel)$/, 'cas'],
  [/^(?:tsp\.?|teaspoons?|cucharaditas?|colher(?:es)? de ch[áa]|cucchiain[oi]|tl|teelöffel)$/, 'cac'],
  [/^(?:pieces?|piezas?|peças?|pezzi|stück(?:e)?)$/, 'pce'],
  [/^(?:cans?|latas?|scatol[ae]|dosen?)$/, 'boite'],
  [/^(?:sachets?|packets?|sobres?|saquinhos?|bustin[ae]|tüten?)$/, 'sachet'],
  [/^(?:packages?|packs?|paquetes?|pacotes?|pacco|pacchi|packung(?:en)?)$/, 'paquet'],
  [/^(?:bottles?|botellas?|garrafas?|bottigli[ae]|flasche[n]?)$/, 'bouteille'],
  [/^(?:pinch(?:es)?|pizcas?|pitadas?|pizzic[oi]|prise[n]?)$/, 'pincee'],
  [/^(?:slices?|rebanadas?|fatias?|fett[ae]|scheiben?)$/, 'tranche'],
  [/^(?:cloves?|dientes?|dentes?|spicchio|spicchi|zehen?)$/, 'gousse'],
]
/** Une quantité absente est valable ; une quantité non comprise reste à corriger. */
export function analyserQuantite(texte: string): { qty: number; unit: string } | null {
  const fractions: Record<string, string> = { '¼':'1/4', '½':'1/2', '¾':'3/4', '⅓':'1/3', '⅔':'2/3', '⅕':'1/5', '⅖':'2/5', '⅗':'3/5', '⅘':'4/5', '⅙':'1/6', '⅚':'5/6', '⅛':'1/8', '⅜':'3/8', '⅝':'5/8', '⅞':'7/8' }
  const t = texte.trim().toLowerCase().replace(/⁄/g, '/').replace(/[¼½¾⅓⅔⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞]/g, c => ' ' + fractions[c]).trim()
  if (!t) return { qty: 0, unit: '' }
  const mixte = /^(\d+)\s+(\d+)\s*\/\s*(\d+)\s*(.*)$/.exec(t)
  const fraction = /^(\d+)\s*\/\s*(\d+)\s*(.*)$/.exec(t)
  const simple = /^(\d+(?:[.,]\d+)?)\s*(.*)$/.exec(t)
  if (!mixte && !fraction && !simple) return null
  const n = mixte ? Number(mixte[1]) + Number(mixte[2]) / Number(mixte[3]) : fraction ? Number(fraction[1]) / Number(fraction[2]) : Number(simple![1].replace(',', '.'))
  if (!Number.isFinite(n) || !(n > 0)) return null
  const reste = (mixte ? mixte[4] : fraction ? fraction[3] : simple![2]).replace(/\s+de$|\s+d['’]$/, '').trim()
  const u = MOTS_UNITE.find(([re]) => re.test(reste))?.[1] ?? AUTRES_UNITES.find(([re]) => re.test(reste))?.[1]
  const qty = Math.round(n * 1000) / 1000
  return u && Number.isFinite(qty) && qty > 0 ? { qty, unit: u } : null
}
/** Compatibilité avec les champs facultatifs ; l'éditeur valide avant d'enregistrer. */
export function lireQuantite(texte: string): { qty: number; unit: string } {
  return analyserQuantite(texte) ?? { qty: 0, unit: '' }
}
export function quantiteDuBrouillon(i: { qte: string; vrai?: { ditQte: string; qty: number; unit: string } }): { qty: number; unit: string } | null {
  return i.vrai && i.qte === i.vrai.ditQte ? {qty:i.vrai.qty,unit:i.vrai.unit} : analyserQuantite(i.qte)
}
const NOMS_UNITE: Record<string, [string, string]> = {
  g: ['g', 'g'], kg: ['kg', 'kg'], cl: ['cl', 'cl'], ml: ['ml', 'ml'], l: ['l', 'l'], pce: ['', ''],
  tranche: ['tranche', 'tranches'], gousse: ['gousse', 'gousses'], botte: ['botte', 'bottes'], rouleau: ['rouleau', 'rouleaux'],
  boule: ['boule', 'boules'], pot: ['pot', 'pots'], boite:['boîte','boîtes'], sachet:['sachet','sachets'], paquet:['paquet','paquets'], barquette:['barquette','barquettes'], bouteille:['bouteille','bouteilles'], pincee:['pincée','pincées'], cas: ['c. à soupe', 'c. à soupe'], cac: ['c. à café', 'c. à café'],
}
/** 200, 'g' → « 200 g » ; 0 → « » */
export function ecrireQuantite(qty: number, unit: string): string {
  if (!(qty > 0) || !unit) return ''
  const n = String(Math.round(qty * 100) / 100).replace('.', ',')
  const [un, plusieurs] = NOMS_UNITE[unit] ?? ['', '']
  const mot = qty > 1 ? plusieurs : un
  return mot ? `${n} ${mot}` : n
}
