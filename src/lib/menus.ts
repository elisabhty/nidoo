// Les menus de la semaine (Elisa, 14 déc. : « un onglet pour planifier les plats de la semaine → batch cooking, par
// rapport aux filtres (grossesse, enfant, repas équilibré), on peut mettre dans le planning aussi les plats ajoutés,
// drag and drop, changer de place »). Ici : la semaine et ses plats, l'équilibre (repères du PNNS), « Composer ma
// semaine » selon les profils de la maison, le plan d'une session de batch cooking et les courses de toute la semaine.
import { useCallback, useEffect, useRef, useState } from 'react'
import { cle, memeArticle } from './courses'
import { isoJour, lundi, plusJours } from './cours'
import { preparationDe, tempsDe } from './etapes'
import { estDeSaison, ideesDuSoir, LES_RECETTES, ligneDe, portionsFamille, trouverRecette, type Ingredient, type Ligne, type Recette, type Unite } from './recettes'
import { convient } from './regimes'
import { conflitsDe, convientALaMaison, type PrefsCuisine } from './cuisine'
import { minutesDe, moinsDe, poidsPiece, reperesSurs } from './reperesRecettes'
import type { Backend } from './types'

export type Repas = 'midi' | 'soir'
export type Menu = {
  id: string
  family_id: string
  /** AAAA-MM-JJ */
  jour: string
  repas: Repas
  /** l'identifiant d'une recette de l'appli (« Q01 », « ajout-… ») ; sinon un simple mot (`titre`) */
  recette: string | null
  titre: string | null
  ordre: number
  /** Convives du plat familial, ou portions du plat bébé. Par défaut, la famille ou une portion bébé. */
  portions: number | null
  /** cuisiné à l'avance, pendant la session de batch cooking */
  batch: boolean
  /** un plat du batch : c'est cuisiné, il n'y a plus qu'à le réchauffer (Elisa, 14 déc. : « comment signifier qu'on a
   *  fini la préparation ? » ; supabase/migrations/20261214160000_menus_pret.sql) */
  pret?: boolean
  /** où ranger ce plat du batch, quand on l'a choisi (20261214233000_menus_conservation.sql) ; sinon Nidoo décide
   *  d'après le jour où on le mange */
  conservation?: 'frigo' | 'congelateur' | null
  added_by: string | null
  created_at?: string
}

/** Un identifiant au format UUID (la base l'exige), même sans crypto.randomUUID. */
export function idMenu(): string {
  const c = globalThis.crypto as Crypto & { randomUUID?: () => string }
  if (c.randomUUID) return c.randomUUID()
  const o = new Uint8Array(16)
  c.getRandomValues(o)
  o[6] = (o[6] & 0x0f) | 0x40
  o[8] = (o[8] & 0x3f) | 0x80
  const h = [...o].map((b) => b.toString(16).padStart(2, '0')).join('')
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}
/** Prévient les autres écrans de la semaine (une recette planifiée depuis sa fiche). */
export const EVT_MENUS = 'nidoo-menus'

export const JOURS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche']
export const JOURS_COURTS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim']
/** Les sept jours d'une semaine (du lundi), en AAAA-MM-JJ. */
export const joursDe = (debut: Date) => Array.from({ length: 7 }, (_, i) => isoJour(plusJours(debut, i)))
export const lundiDe = (d = new Date()) => lundi(d)
export const dateDe = (jour: string) => {
  const [a, m, j] = jour.split('-').map(Number)
  return new Date(a, m - 1, j)
}
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']
/** « Semaine du 14 décembre » */
export const titreSemaine = (debut: Date) => `Semaine du ${debut.getDate() === 1 ? '1er' : debut.getDate()} ${MOIS[debut.getMonth()]}`

// ───────── Les repas qu'on planifie (réglage de la maison, sur ce téléphone) ─────────

/** Par défaut : le dîner tous les jours, le déjeuner le week-end (en semaine, on mange souvent à l'école ou au travail). */
export type Creneaux = { soirSemaine: boolean; soirWeekend: boolean; midiSemaine: boolean; midiWeekend: boolean }
export const CRENEAUX_DEFAUT: Creneaux = { soirSemaine: true, soirWeekend: true, midiSemaine: false, midiWeekend: true }
const CLE_CRENEAUX = (fid: string) => `nidoo.menus.creneaux.${fid}`
export function lireCreneaux(fid: string): Creneaux {
  try {
    return { ...CRENEAUX_DEFAUT, ...JSON.parse(localStorage.getItem(CLE_CRENEAUX(fid)) ?? '{}') }
  } catch {
    return CRENEAUX_DEFAUT
  }
}
export function garderCreneaux(fid: string, c: Creneaux) {
  try {
    localStorage.setItem(CLE_CRENEAUX(fid), JSON.stringify(c))
  } catch {
    /* sans conséquence */
  }
}
/** « Tous les dîners, les midis du week-end » : les repas qu'on planifie, en clair. */
export function creneauxEnClair(c: Creneaux): string {
  const un = (semaine: boolean, weekend: boolean, tous: string, enSemaine: string, leWeekend: string) => (semaine && weekend ? tous : semaine ? enSemaine : weekend ? leWeekend : null)
  const l = [un(c.soirSemaine, c.soirWeekend, 'Tous les dîners', 'Dîners en semaine', 'Dîners du week-end'), un(c.midiSemaine, c.midiWeekend, 'tous les midis', 'midis en semaine', 'midis du week-end')].filter(Boolean) as string[]
  if (!l.length) return 'Aucun repas'
  const t = l.join(' · ')
  return t.charAt(0).toUpperCase() + t.slice(1)
}
export const creneauOuvert = (c: Creneaux, jourDeSemaine: number, repas: Repas) => {
  const we = jourDeSemaine >= 5
  return repas === 'soir' ? (we ? c.soirWeekend : c.soirSemaine) : we ? c.midiWeekend : c.midiSemaine
}

// ───────── La semaine, partagée avec la famille ─────────

/** Les plats de la semaine, en direct : ce qu'on change s'affiche tout de suite (et revient comme avant si le serveur
 *  refuse) ; ce qu'un proche change arrive tout seul. */
// les semaines déjà vues : en y revenant, elles s'affichent tout de suite (et se mettent à jour derrière), au lieu de
// montrer des cases vides le temps de relire
const vues = new Map<string, Menu[]>()
export function useMenus(api: Backend, fid: string, debut: Date) {
  const jours = joursDe(debut)
  const du = jours[0]
  const au = jours[6]
  const cleVue = `${fid}|${du}`
  const [tous, setTous] = useState<{ cle: string; l: Menu[] | null }>(() => ({ cle: cleVue, l: vues.get(cleVue) ?? null }))
  const menus = tous.cle === cleVue ? tous.l : vues.get(cleVue) ?? null
  const semaineVue = useRef(cleVue)
  semaineVue.current = cleVue
  // (une réponse arrivée après qu'on a changé de semaine ne remplace pas celle qu'on regarde)
  const setMenus = useCallback((f: Menu[] | null | ((m: Menu[] | null) => Menu[] | null)) => {
    if (semaineVue.current !== cleVue) return
    setTous((t) => ({ cle: cleVue, l: typeof f === 'function' ? f(t.cle === cleVue ? t.l : vues.get(cleVue) ?? null) : f }))
  }, [cleVue])
  const [erreur, setErreur] = useState(false)
  useEffect(() => {
    if (menus && !erreur) vues.set(cleVue, menus)
  }, [cleVue, menus, erreur])
  const courant = useRef(menus)
  courant.current = menus
  /** Un changement d'ici : à l'écran, et dans les semaines déjà vues (on suit parfois le plat dans la semaine d'à côté dans
   *  le même geste : elle s'affichait un instant sans lui, et la page sautait). */
  const retenir = useCallback((f: (m: Menu[]) => Menu[]) => {
    const l = vues.get(cleVue)
    if (l) vues.set(cleVue, f(l))
    setMenus((m) => f(m ?? []))
  }, [cleVue, setMenus])
  // Pendant qu'on écrit (deux repas du même plat, l'un après l'autre), une relecture partie trop tôt remontrerait un instant
  // ce qu'on vient de changer comme avant (Elisa, 16 déc. : « frigo et congélo, ça bugge ») : on relit quand tout est écrit.
  const enVol = useRef(0)
  const ecrits = useRef(0)
  const aRelire = useRef(false)
  const charger = useCallback(async () => {
    if (enVol.current) return void (aRelire.current = true)
    const n = ecrits.current
    try {
      const l = await api.menus(fid, du, au)
      if (n !== ecrits.current) {
        // lu avant un changement : on ne le montre pas, on relit (tout de suite, ou quand il sera écrit)
        if (enVol.current) aRelire.current = true
        else void charger()
        return
      }
      setMenus(l)
      setErreur(false)
    } catch {
      setErreur(true)
      setMenus((m) => m ?? [])
    }
  }, [api, fid, du, au, setMenus])
  // la semaine qu'on regarde maintenant : un plat suivi dans une autre semaine pendant qu'il s'enregistre, c'est celle-là
  // qu'il faut relire (sinon elle restait vide)
  const relire = useRef(charger)
  relire.current = charger
  useEffect(() => {
    void charger()
    const stop = api.ecouterMenus(fid, () => void charger())
    const maj = (e: Event) => { if ((e as CustomEvent).detail !== courant) void charger() }
    window.addEventListener(EVT_MENUS, maj)
    return () => {
      stop()
      window.removeEventListener(EVT_MENUS, maj)
    }
  }, [api, fid, charger])
  const essayer = useCallback(
    async (avant: Menu[] | null, op: () => Promise<void>) => {
      enVol.current++
      ecrits.current++
      try {
        await op().finally(() => enVol.current--)
        // les autres écrans qui montrent les repas (la Maison, « Repas », le rappel des Courses) se mettent à jour
        window.dispatchEvent(new CustomEvent(EVT_MENUS, { detail: courant }))
      } catch {
        setMenus(avant)
        setErreur(true)
        // (un plat refusé a pu s'afficher aussi dans la semaine d'à côté)
        window.dispatchEvent(new CustomEvent(EVT_MENUS, { detail: courant }))
        window.setTimeout(() => void relire.current(), 1500)
      }
      if (!enVol.current && aRelire.current) {
        aRelire.current = false
        void relire.current()
      }
    },
    [setMenus],
  )
  const poser = useCallback(
    (plats: Omit<Menu, 'id' | 'family_id' | 'added_by'>[], moi: string) => {
      const avant = courant.current
      const neufs: Menu[] = plats.map((p) => ({ ...p, id: idMenu(), family_id: fid, added_by: moi }))
      retenir((m) => [...m, ...neufs])
      void essayer(avant, () => api.poserMenus(fid, neufs))
      return neufs.map((n) => n.id)
    },
    [api, fid, essayer, retenir],
  )
  const changer = useCallback(
    (id: string, o: Partial<Pick<Menu, 'jour' | 'repas' | 'ordre' | 'portions' | 'batch' | 'pret' | 'conservation'>>, /** un détail qui accompagne un autre changement : refusé, il ne défait rien à l'écran */ accessoire = false) => {
      const avant = courant.current
      // (parti dans une autre semaine, il n'est plus dans celle-ci)
      retenir((m) => m.map((x) => (x.id === id ? { ...x, ...o } : x)).filter((x) => x.jour >= du && x.jour <= au))
      void essayer(avant, () => (accessoire ? api.changerMenu(fid, id, o).catch(() => undefined) : api.changerMenu(fid, id, o)))
    },
    [api, fid, essayer, retenir, du, au],
  )
  /** Un plat arrive de la semaine d'à côté : il s'affiche tout de suite, c'est elle qui l'enregistre. */
  const accueillir = useCallback((m: Menu) => {
    ecrits.current++
    retenir((l) => [...l.filter((x) => x.id !== m.id), m])
  }, [retenir])
  const retirer = useCallback(
    (ids: string[]) => {
      const avant = courant.current
      retenir((m) => m.filter((x) => !ids.includes(x.id)))
      void essayer(avant, () => api.retirerMenus(fid, ids))
    },
    [api, fid, essayer, retenir],
  )
  return { jours, menus: menus ?? [], charge: menus !== null, erreur, poser, changer, retirer, accueillir, recharger: charger }
}
export type Semaine = ReturnType<typeof useMenus>
/** Déplace un plat, dans sa semaine ou vers celle d'à côté. `cote` : la semaine, parmi celles à l'écran, qui contient ce jour. */
export function bouger(cote: (jour: string) => Semaine, { m, vers }: Trajet) {
  const de = cote(m.jour)
  const a = cote(vers.jour)
  de.changer(m.id, vers)
  if (a !== de) a.accueillir({ ...m, ...vers })
}

/** Les plats d'un créneau, dans l'ordre. */
export const platsDu = (menus: Menu[], jour: string, repas: Repas) => menus.filter((m) => m.jour === jour && m.repas === repas).sort((a, b) => a.ordre - b.ordre)
/** Pour combien de personnes est un repas : le nombre choisi pour ses plats (sinon toute la maison) ; null quand ils ne
 *  sont pas tous pour le même nombre (chacun dit alors le sien). */
export function couvertsDu(plats: Menu[], personnes: number): number | null {
  const famille = plats.filter((m) => !estBebe(m))
  if (plats.length && !famille.length) return null
  const n = new Set(famille.map((m) => m.portions ?? personnes))
  return n.size > 1 ? null : [...n][0] ?? personnes
}
/** Où en est une journée (le point sous le jour) : rien de prévu, des repas prévus, ou tout est cuisiné (un simple mot,
 *  « Resto », ne se cuisine pas). */
export type EtatJour = 'vide' | 'prevu' | 'fait'
export function etatDuJour(menus: Menu[], jour: string): EtatJour {
  const l = menus.filter((m) => m.jour === jour)
  const plats = l.filter((m) => m.recette || estBebe(m))
  return !l.length ? 'vide' : plats.length && plats.every((m) => m.pret) ? 'fait' : 'prevu'
}
/** Le repas qu'on montre en touchant un jour : le dîner, sauf s'il n'y a qu'un déjeuner de prévu. */
export const repasAMontrer = (menus: Menu[], jour: string): Repas => (!platsDu(menus, jour, 'soir').length && platsDu(menus, jour, 'midi').length ? 'midi' : 'soir')
export const recetteDe = (m: Menu): Recette | null => (m.recette ? trouverRecette(m.recette) ?? null : null)
// Une recette garde sa catégorie. Pour un plat écrit à la main, le libellé reste
// lisible sur les anciens téléphones comme dans les exports.
export const PREFIXE_BEBE = 'Pour bébé · '
export const estBebe = (m: Pick<Menu, 'titre' | 'recette'>) =>
  m.recette ? trouverRecette(m.recette)?.cat === 'bebe' : !!m.titre?.startsWith(PREFIXE_BEBE)
export const nomBebe = (m: Menu) => recetteDe(m)?.nom ?? m.titre?.slice(PREFIXE_BEBE.length) ?? ''
export const portionsDe = (m: Menu, personnes: number) => m.portions ?? (estBebe(m) ? 1 : personnes)
export const nbPortions = (n: number) => n + (n === 1 ? ' portion' : ' portions')
export const pourLaFamille = (m: Menu) => !estBebe(m)
export function portionsRemplacement(m: Menu, r: Recette) {
  if (r.cat === 'bebe') return estBebe(m) ? portionsDe(m, 1) : 1
  return estBebe(m) ? null : m.portions
}

// Une purée et une compote au même repas correspondent à un seul tout-petit.
// Les convives réglés à la main restent prioritaires. Aucune déduction sur les
// adultes ni sur les autres repas, même en cas de déplacement du plat.
/** Les âges de ceux qui mangent : toujours les mêmes, ou selon le repas (un enfant chez l'autre parent, lib/tablee.ts). */
export type Ages = number[] | ((c: Creneau) => number[])
export function agesAuRepas(menus: Menu[], c: Creneau, tous: Ages) {
  const ages = typeof tous === 'function' ? tous(c) : tous
  const i = ages.indexOf(3)
  if (i < 0 || !menus.some((m) => m.jour === c.jour && m.repas === c.repas && estBebe(m))) return ages
  return ages.filter((_, j) => i !== j)
}
export function nombreAuRepas(menus: Menu[], c: Creneau, ages: Ages) {
  return Math.max(1, agesAuRepas(menus, c, ages).length)
}


// ───────── L'ordre d'un repas ─────────
// Elisa, 17 déc., devant un dîner où « Fromage » précédait « Salade verte » et où les yaourts n'étaient pas avec le dessert :
// « je ne comprends pas l'ordre ». Un repas se lit comme on le mange : l'entrée, le plat et ce qui va avec, le fromage, le
// dessert ; pas dans l'ordre où on l'a ajouté. Un mot (« Yaourt ») sait aussi où il va.

export type Service = 'entree' | 'plat' | 'avec' | 'fromage' | 'dessert' | 'boisson'
const RANG: Record<Service, number> = { entree: 0, plat: 1, avec: 2, fromage: 3, dessert: 4, boisson: 5 }
const MOT_DESSERT = /^(yaourt|yahourt|fruit|salade de fruit|compote|glace|sorbet|gateau|dessert|mousse|flan|biscuit|cookie|creme (dessert|brulee|caramel)|fromage blanc|petit suisse|riz au lait|chocolat|pomme$|poire|banane|orange|clementine|mandarine|kiwi|raisin|ananas|mangue|fraise|framboise|tarte aux? (pomme|poire|fruit|citron|fraise|chocolat))/
const MOT_FROMAGE = /^(fromage|plateau de fromage|camembert|comte|chevre|brie|roquefort|emmental)/
const MOT_ENTREE = /^(entree|crudite|charcuterie|salade de |salade compose|carotte rapee|betterave|radis|melon|avocat|oeuf mimosa|taboule)/
const MOT_AVEC = /^(salade( verte)?$|pain|baguette|riz|frite|puree|legume|haricot|semoule|quinoa|pomme de terre|ratatouille)/
const MOT_SOUPE = /^(soupe|veloute|potage|bouillon)/
/** Ce qu'est un plat dans son repas. */
export function serviceDe(m: Menu): Service {
  const r = recetteDe(m)
  if (r) return r.cat === 'entree' || r.cat === 'dessert' || r.cat === 'boisson' ? r.cat : 'plat'
  const k = cle(m.titre ?? '')
  return MOT_DESSERT.test(k) ? 'dessert' : MOT_FROMAGE.test(k) ? 'fromage' : MOT_ENTREE.test(k) ? 'entree' : MOT_AVEC.test(k) ? 'avec' : 'plat'
}
/** Le plat du repas, celui qu'on montre en grand : une recette, sinon ce qu'on a écrit, sinon ce qu'il y a. */
export const principalDe = (plats: Menu[]): Menu | undefined => {
  const famille = plats.filter(pourLaFamille)
  if (famille.length) plats = famille
  const l = plats.filter((m) => serviceDe(m) === 'plat')
  return l.find((m) => m.recette) ?? l[0] ?? plats[0]
}
/** Les plats d'un repas, dans l'ordre où on les mange. */
export function enOrdre(plats: Menu[]): { m: Menu; service: Service }[] {
  const p = principalDe(plats)
  return plats
    .map((m) => {
      const s = serviceDe(m)
      // un mot qu'on ne connaît pas, à côté d'une recette : il va avec elle ; une soupe, elle, la précède
      const mot = s === 'plat' && m !== p && !m.recette && !!p?.recette
      return { m, service: !mot ? s : MOT_SOUPE.test(cle(m.titre ?? '')) ? ('entree' as const) : ('avec' as const) }
    })
    .sort((a, b) => RANG[a.service] - RANG[b.service] || Number(b.m === p) - Number(a.m === p) || a.m.ordre - b.m.ordre)
}
/** L'image d'un repas écrit à la main (« Fromage », « Resto », « Restes : … ») : tous avaient la même assiette. */
const IMAGES: [RegExp, string][] = [
  [/^reste/, '🥡'], [/^salade de fruit/, '🍓'], [/^salade( verte)?$/, '🥬'], [/^salade/, '🥗'], [/^(pain|baguette)/, '🥖'], [/^(fromage blanc|petit suisse|yaourt|yahourt)/, '🥛'], [/^(fromage|plateau de fromage|camembert|comte|chevre|brie)/, '🧀'],
  [/^(compote|pomme$)/, '🍏'], [/^fruit/, '🍎'], [/^(glace|sorbet)/, '🍨'], [/^(gateau|dessert|tarte)/, '🍰'], [/^(biscuit|cookie)/, '🍪'], [/^chocolat/, '🍫'], [/^(flan|creme|mousse)/, '🍮'],
  [/^pizza/, '🍕'], [/^(sandwich|croque)/, '🥪'], [/^burger/, '🍔'], [/^(soupe|veloute|potage|bouillon)/, '🥣'], [/^(crudite|carotte)/, '🥕'], [/^charcuterie/, '🥓'], [/^frite/, '🍟'], [/^riz/, '🍚'], [/^(pate|spaghetti)/, '🍝'],
  [/^(omelette|oeuf)/, '🍳'], [/^(crepe|galette)/, '🥞'], [/^(pique nique|piquenique)/, '🧺'], [/^(chez|invite)/, '🏡'], [/^(legume|haricot)/, '🥦'], [/^(sushi|maki)/, '🍣'], [/^raclette/, '🫕'],
  // un plat écrit en entier (« Saumon laqué, riz et brocoli », Elisa, 27 déc.) : sa façon, sinon ce qu'il y a dedans
  [/\b(tacos?|fajitas?|burritos?|enchiladas?|quesadillas?)\b/, '🌮'], [/\b(burgers?)\b/, '🍔'], [/\b(pizzas?)\b/, '🍕'], [/\b(wraps?|kebabs?|galettes?)\b/, '🌯'], [/\b(ramen|nouilles?|pho|pad thai)\b/, '🍜'], [/\b(curry|dahl|dal|colombo|massala|masala)\b/, '🍛'], [/\b(mafe|tajine|couscous|ragout|blanquette|bourguignon|chili|pot au feu)\b/, '🍲'], [/\b(lasagnes?|gnocchis?|orzo|carbonara|bolognaise|spaghettis?|tagliatelles?|pates)\b/, '🍝'], [/\b(quiche|tourte)\b/, '🥧'], [/\b(bowl|buddha|poke)\b/, '🥗'], [/\b(crevettes?|gambas)\b/, '🦐'], [/\b(saumon|cabillaud|colin|thon|truite|poisson|dorade|merlu)\b/, '🐟'], [/\b(poulet|dinde|canard|volaille)\b/, '🍗'], [/\b(boeuf|steaks?|viande|agneau|veau|porc|boulettes?)\b/, '🥩'], [/\b(oeufs?|omelette)\b/, '🍳'], [/\b(risotto|riz)\b/, '🍚'], [/\b(soupe|veloute)\b/, '🥣'], [/\b(gratin|parmentier|hachis)\b/, '🍲'], [/\b(legumes?|brocolis?|courgettes?|aubergines?|tofu|lentilles?|pois chiches?|epinards?)\b/, '🥦'],
]
export const emojiDuMot = (titre: string) => IMAGES.find(([re]) => re.test(cle(titre)))?.[1] ?? '🍽️'

// ───────── Ce qu'il y a dans l'assiette ─────────

const RE_POISSON = /\b(saumon|cabillaud|colin|thon|sardine|maquereau|truite|bar|dorade|merlu|lieu|poisson|crevette|moule|encornet|calamar|saint jacques|huitre|tarama)/
const RE_VIANDE_ROUGE = /\b(boeuf|steak|viande hachee|agneau|veau|rumsteck|plat de cotes|merguez|gigot|epaule|bourguignon|os a moelle)/
const RE_VOLAILLE = /\b(poulet|dinde|canard|chapon|pintade|volaille|magret|confit de canard)/
const RE_PORC = /\b(porc|jambon|lardon|lard|saucisse|chipolata|chorizo|bacon|rosette|saucisson|chair a saucisse|travers)/
const RE_LEGUMINEUSE = /\b(lentille|pois chiche|haricot rouge|haricot blanc|haricot noir|flageolet|edamame|feve|tofu)/
const RE_LEGUME = /\b(carotte|courgette|tomate|poivron|aubergine|brocoli|epinard|poireau|chou|haricot vert|petits pois|salade|concombre|butternut|potiron|patate douce|navet|endive|champignon|celeri|pak choi|oignon)/
export type Proteine = 'poisson' | 'viande-rouge' | 'volaille' | 'porc' | 'vegetarien'
export function proteineDe(r: Recette): Proteine {
  const noms = r.ingredients.filter((i) => !i.placard).map((i) => ` ${cle(i.nom)} `)
  const a = (re: RegExp) => noms.some((n) => re.test(n))
  return a(RE_POISSON) ? 'poisson' : a(RE_VIANDE_ROUGE) ? 'viande-rouge' : a(RE_VOLAILLE) ? 'volaille' : a(RE_PORC) ? 'porc' : 'vegetarien'
}
const avecLegumineuses = (r: Recette) => r.ingredients.some((i) => RE_LEGUMINEUSE.test(` ${cle(i.nom)} `))
const avecLegumes = (r: Recette) => r.ingredients.filter((i) => !i.placard && i.qty !== undefined).some((i) => RE_LEGUME.test(` ${cle(i.nom)} `))

/** Un plat que les enfants mangent volontiers : ni piquant, ni alcool qui ne cuit pas, ni poisson cru, simple à faire. */
const RE_PAS_ENFANTS = /\b(piment|harissa|gochujang|pate de curry|wasabi|tabasco|rhum|kirsch|amaretto|saumon cru|tartare|huitre)/
/** Sans rien de piquant, de cru ni d'alcool : ce qu'on écarte d'office dès qu'un enfant mange à la maison. */
export const douxPourEnfants = (r: Recette) =>
  r.cat !== 'bebe' && !r.ingredients.some((i) => RE_PAS_ENFANTS.test(` ${cle(i.nom)} `)) && !/tartare|ceviche|carpaccio|poke|sushi|maki/.test(cle(r.nom))
/** Pour un tout-petit (moins de 4 ans), en plus : pas de fruits à coque ni de cacahuètes entiers (risque de fausse
 *  route ; en poudre ou en pâte, oui). */
const RE_COQUE_ENTIERE = /^(cacahuete|noix|amande|noisette|pistache|noix de cajou|noix de pecan)$/
export const pourToutPetits = (r: Recette) => douxPourEnfants(r) && !r.ingredients.some((i) => RE_COQUE_ENTIERE.test(cle(i.nom)))
/** « Les enfants adorent » : doux, et simple à faire (75 min au plus). */
export const pourEnfants = (r: Recette) => douxPourEnfants(r) && (minutesDe(r) ?? 60) <= 75

/** Un plat qui se garde bien au frais (ou au congélateur) : mijotés, plats au four, currys, soupes, gratins. */
const RE_SE_GARDE = /(curry|chili|mijot|bourguignon|blanquette|tajine|couscous|daube|gratin|lasagne|hachis|soupe|veloute|dahl|dal|ragout|boulette|cannelloni|mafe|yassa|colombo|navarin|potee|parmentier|moussaka|bolognaise|tarte|quiche|cake)/
export function seGarde(r: Recette): boolean {
  if (proteineDe(r) === 'poisson') return false
  if (r.cat === 'bebe') return /^(puree|compote)/.test(cle(r.nom))
  if (RE_SE_GARDE.test(cle(r.nom))) return true
  const p = preparationDe(r.id)
  if (!p) return false
  const t = tempsDe(p)
  return t.genre === 'mijote' || t.genre === 'four'
}

// ───────── Les profils de la maison ─────────

export type Profil = 'equilibre' | 'enfants' | 'grossesse' | 'vegetarien' | 'budget' | 'rapide'
export const PROFILS: { key: Profil; label: string; emoji: string; aide: string }[] = [
  { key: 'equilibre', label: 'Repas équilibrés', emoji: '🥗', aide: 'Poisson 2 fois, légumineuses, viande rouge sans excès (repères du PNNS)' },
  { key: 'enfants', label: 'Avec des enfants', emoji: '🧒', aide: 'Rien de piquant, des plats simples qu’ils aiment' },
  { key: 'grossesse', label: 'Grossesse', emoji: '🤰', aide: 'Sans aliments à éviter enceinte' },
  { key: 'vegetarien', label: 'Végétarien', emoji: '🌱', aide: 'Sans viande ni poisson' },
  { key: 'budget', label: 'Petit budget', emoji: '🪙', get aide() { return `${moinsDe(2)} par personne` } },
  { key: 'rapide', label: 'Rapide en semaine', emoji: '⚡', aide: '30 min au plus du lundi au vendredi' },
]
const PLATS: Recette['cat'][] = ['quotidien', 'weekend']
export function convientAuxProfils(r: Recette, profils: Profil[]): boolean {
  if (r.cat === 'liste' || r.cat === 'bebe') return false
  if (profils.includes('grossesse') && !convient(r, ['grossesse'], [])) return false
  if (profils.includes('vegetarien') && !convient(r, ['vegetarien'], [])) return false
  if (profils.includes('enfants') && !pourEnfants(r)) return false
  if (profils.includes('budget')) {
    const x = reperesSurs(r)
    if (!x || x.prix >= 2) return false
  }
  return true
}

// ───────── Le bilan de la semaine ─────────

export type Bilan = {
  /** combien de repas (un plat, son entrée et son dessert : un seul) */
  repas: number
  /** pour toute la maison, en euros */
  budget: number
  /** par personne et par repas, en moyenne */
  kcal: number | null
  poisson: number
  viandeRouge: number
  vegetarien: number
  legumineuses: number
  legumes: number
  minutes: number
}
export function bilanDe(menus: Menu[], personnes: number): Bilan {
  menus = menus.filter(pourLaFamille)
  const rs = menus.map((m) => ({ m, r: recetteDe(m) })).filter((x): x is { m: Menu; r: Recette } => !!x.r && x.r.cat !== 'dessert' && x.r.cat !== 'entree' && x.r.cat !== 'boisson')
  const reps = rs.map((x) => ({ ...x, rep: reperesSurs(x.r) }))
  const avecKcal = reps.filter((x) => x.rep)
  const p = (r: Recette) => proteineDe(r)
  // le budget et les calories comptent tout le repas, l'entrée et le dessert compris ; « par repas », seulement ceux dont on
  // connaît le plat
  const tout = menus.map((m) => ({ m, rep: recetteDe(m) ? reperesSurs(recetteDe(m)!) : null }))
  const cleRepas = (m: Menu) => `${m.jour}|${m.repas}`
  const connus = new Set(avecKcal.map((x) => cleRepas(x.m)))
  return {
    repas: new Set(menus.map(cleRepas)).size,
    budget: Math.round(tout.reduce((s, x) => s + (x.rep?.prix ?? 0) * (x.m.portions ?? personnes), 0)),
    kcal: connus.size ? Math.round(tout.filter((x) => connus.has(cleRepas(x.m))).reduce((s, x) => s + (x.rep?.kcal ?? 0), 0) / connus.size) : null,
    poisson: rs.filter((x) => p(x.r) === 'poisson').length,
    viandeRouge: rs.filter((x) => p(x.r) === 'viande-rouge').length,
    vegetarien: rs.filter((x) => p(x.r) === 'vegetarien').length,
    legumineuses: rs.filter((x) => avecLegumineuses(x.r)).length,
    legumes: rs.filter((x) => avecLegumes(x.r)).length,
    minutes: rs.filter((x) => !x.m.batch).reduce((s, x) => s + (minutesDe(x.r) ?? 0), 0),
  }
}

// ───────── Composer ma semaine ─────────

/** `prefs` : les préférences cuisine de la maison (allergies, aliments évités, régimes, appareils) : rien de ce qui
 *  ne leur convient n'est proposé. */
export type Demande = { profils: Profil[]; creneaux: Creneaux; batch: boolean; personnes: number; prefs?: PrefsCuisine; /** des recettes à ne pas proposer */ sans?: (string | null)[]; /** des titres saisis à la main à ne pas reproposer */ sansNoms?: string[]; /** pour remplacer un plat sans consommer d’autres créneaux */ seulement?: Creneau }
export type Proposition = Omit<Menu, 'id' | 'family_id' | 'added_by'>

/** Les créneaux réellement libres de la semaine, sans compter les repas de bébé comme des repas familiaux. */
export function repasAComposer(jours: string[], deja: Menu[], creneaux: Creneaux, maintenant = new Date()): (Creneau & { semaine: boolean })[] {
  const famille = deja.filter(pourLaFamille)
  const libres: (Creneau & { semaine: boolean })[] = []
  jours.forEach((jour, i) => {
    for (const repas of ['midi', 'soir'] as Repas[]) {
      if (!repasPasse({ jour, repas }, maintenant) && creneauOuvert(creneaux, i, repas) && !platsDu(famille, jour, repas).length) libres.push({ jour, repas, semaine: i < 5 })
    }
  })
  return libres
}

/**
 * Remplit les créneaux vides de la semaine : des plats de saison qui conviennent à tous les profils choisis, variés
 * (pas deux fois la même viande d'affilée, pas deux fois le même plat), rapides les soirs de semaine. « Repas
 * équilibrés » vise au moins deux fois du poisson, deux plats avec des légumineuses et pas plus de deux viandes rouges
 * (repères du PNNS). En batch cooking seulement, les plats peuvent servir deux fois au maximum, jamais à la suite.
 */
export function composer(jours: string[], deja: Menu[], d: Demande, hasard = Math.random): Proposition[] {
  const maintenant = new Date()
  deja = deja.filter(pourLaFamille)
  // des enfants à table : d'office, rien de piquant ni de cru ; un tout-petit : pas de fruits à coque entiers non plus
  const enfants = d.prefs ? d.prefs.enfants + d.prefs.petits > 0 : false
  const petits = !!d.prefs?.petits
  const candidats = LES_RECETTES.filter(
    (r) => PLATS.includes(r.cat) && convientAuxProfils(r, d.profils) && (!d.prefs || convientALaMaison(r, d.prefs)) && (!enfants || douxPourEnfants(r)) && (!petits || pourToutPetits(r)),
  )
  const libres = repasAComposer(jours, deja, d.creneaux, maintenant).filter((l) => !d.seulement || (l.jour === d.seulement.jour && l.repas === d.seulement.repas))
  if (!libres.length || !candidats.length) return []
  const pris = new Set([...deja.map((m) => m.recette), ...(d.sans ?? [])].filter(Boolean) as string[])
  // Un plat écrit à la main, ou importé sous un autre identifiant, doit aussi compter dans la variété.
  const prisNoms = new Set([...deja.map((m) => recetteDe(m)?.nom ?? m.titre ?? ''), ...(d.sans ?? []).map((id) => id ? trouverRecette(id)?.nom ?? '' : ''), ...(d.sansNoms ?? [])].map(cle).filter(Boolean))
  const compte = { poisson: 0, 'viande-rouge': 0, legumineuses: 0 } as Record<string, number>
  for (const m of deja) {
    const r = recetteDe(m)
    if (!r) continue
    compte[proteineDe(r)] = (compte[proteineDe(r)] ?? 0) + 1
    if (avecLegumineuses(r)) compte.legumineuses++
  }
  const equilibre = d.profils.includes('equilibre')
  const score = (r: Recette, l: { semaine: boolean; jour: string }, precedente: Proteine | null) => {
    const mois = dateDe(l.jour).getMonth() + 1
    let s = hasard() * 3
    if (r.mois.length < 12 && r.mois.includes(mois)) s += 2.5
    else if (!r.mois.includes(mois)) s -= 4
    const min = minutesDe(r) ?? 45
    if (l.semaine) s += min <= 30 ? 2 : min <= 45 ? 0.5 : -3
    const p = proteineDe(r)
    if (p === precedente) s -= 3
    if (equilibre) {
      if (p === 'poisson' && compte.poisson < 2) s += 4
      if (avecLegumineuses(r) && compte.legumineuses < 2) s += 3
      if (p === 'viande-rouge' && compte['viande-rouge'] >= 2) s -= 8
      if (avecLegumes(r)) s += 1.5
      const x = reperesSurs(r)
      if (x && (x.kcal > 900 || x.kcal < 300)) s -= 2
    }
    if (d.profils.includes('budget')) s += 2 - (reperesSurs(r)?.prix ?? 2)
    return s
  }
  const choisir = (pool: Recette[], l: { semaine: boolean; jour: string }, precedente: Proteine | null) => {
    let mieux: Recette | null = null
    let max = -Infinity
    for (const r of pool) {
      if (pris.has(r.id) || prisNoms.has(cle(r.nom))) continue
      // « 30 min au plus » est un filtre, pas un score : un créneau peut rester vide si rien ne convient.
      if (l.semaine && d.profils.includes('rapide') && (minutesDe(r) ?? Infinity) > 30) continue
      const s = score(r, l, precedente)
      if (s > max) {
        max = s
        mieux = r
      }
    }
    if (mieux) {
      pris.add(mieux.id)
      prisNoms.add(cle(mieux.nom))
      const p = proteineDe(mieux)
      compte[p] = (compte[p] ?? 0) + 1
      if (avecLegumineuses(mieux)) compte.legumineuses++
    }
    return mieux
  }

  const props: Proposition[] = []
  let restants = libres
  // Le batch concerne midi et soir en semaine. Prévoir assez de plats différents pour ne jamais dépasser deux services.
  if (d.batch) {
    const soirs = libres.filter((l) => l.semaine)
    const nb = Math.ceil(soirs.length / 2)
    // une session de batch reste raisonnable : pas de plat de plus de 2 h 30 (s'il reste assez de choix)
    const quiSeGardent = candidats.filter(seGarde)
    const courts = quiSeGardent.filter((r) => (minutesDe(r) ?? 60) <= 150)
    const pool = courts.length >= nb + 2 ? courts : quiSeGardent
    const plats: Recette[] = []
    for (let i = 0; i < nb; i++) {
      // un plat servi deux fois compte double : en « repas équilibrés », pas de viande rouge pour ceux-là
      const deuxFois = soirs.length - i > nb
      const sansRouge = equilibre && deuxFois ? pool.filter((r) => proteineDe(r) !== 'viande-rouge') : pool
      const l = { semaine: false, jour: soirs[i].jour } // cuisiné à l’avance, pas un repas à préparer en semaine
      const r = choisir(sansRouge, l, plats[i - 1] ? proteineDe(plats[i - 1]) : null) ?? choisir(pool, l, null)
      if (r) plats.push(r)
    }
    // Une seconde tournée seulement, et uniquement s'il y a de la variété. Un seul plat compatible ne devient pas dix repas.
    const ordre = [...plats]
    if (plats.length > 1) for (const r of plats) {
      if (ordre.length >= soirs.length) break
      if (ordre[ordre.length - 1]?.id === r.id || (equilibre && proteineDe(r) === 'viande-rouge')) continue
      ordre.push(r)
    }
    const affectes = new Set<Creneau>()
    soirs.slice(0, ordre.length).forEach((l, i) => {
      const r = ordre[i]
      if (i >= plats.length) {
        compte[proteineDe(r)] = (compte[proteineDe(r)] ?? 0) + 1
        if (avecLegumineuses(r)) compte.legumineuses++
      }
      props.push({ jour: l.jour, repas: l.repas, recette: r.id, titre: null, ordre: 0, portions: null, batch: true })
      affectes.add(l)
    })
    // Les autres places restent disponibles pour un plat frais différent ; sinon, elles restent à prévoir.
    restants = libres.filter((l) => !affectes.has(l))
  }
  let precedente: Proteine | null = null
  for (const l of restants) {
    const r = choisir(candidats, l, precedente)
    if (!r) continue
    precedente = proteineDe(r)
    props.push({ jour: l.jour, repas: l.repas, recette: r.id, titre: null, ordre: 0, portions: null, batch: false })
  }
  return props
}

/** Une entrée ou un dessert pour ce jour-là : de saison, qui va à la maison, vite fait si possible. La première change
 *  chaque jour, la même pour toute la famille. */
export function ideesDuGenre(cat: 'entree' | 'dessert', jour: string, prefs: PrefsCuisine): Recette[] {
  const d = dateDe(jour)
  const l = LES_RECETTES.filter((r) => r.cat === cat && r.mois.includes(d.getMonth() + 1) && convientALaMaison(r, prefs) && (!(prefs.enfants + prefs.petits) || douxPourEnfants(r)) && (!prefs.petits || pourToutPetits(r)))
  const vite = l.filter((r) => (minutesDe(r) ?? 60) <= 45)
  const choix = vite.length >= 3 ? vite : l
  const n = choix.length ? Math.round(d.getTime() / 86400000) % choix.length : 0
  return [...choix.slice(n), ...choix.slice(0, n)]
}

/** Un autre plat pour ce créneau (même profils), différent de ceux de la semaine ; une entrée se change pour une entrée,
 *  un dessert pour un dessert. */
export function autrePlat(jours: string[], menus: Menu[], m: Menu, profils: Profil[], prefs?: PrefsCuisine): Recette | null {
  const actuel = recetteDe(m)
  if (prefs && (actuel?.cat === 'entree' || actuel?.cat === 'dessert')) {
    const l = ideesDuGenre(actuel.cat, m.jour, prefs)
    const k = l.findIndex((r) => r.id === actuel.id)
    return [...l.slice(k + 1), ...l.slice(0, k + 1)].find((r) => !menus.some((x) => x.recette === r.id)) ?? null
  }
  const i = jours.indexOf(m.jour)
  const props = composer(jours, menus.filter((x) => x.id !== m.id && !(x.jour === m.jour && x.repas === m.repas)), {
    profils,
    creneaux: { soirSemaine: false, soirWeekend: false, midiSemaine: false, midiWeekend: false, ...{ [`${m.repas}${i >= 5 ? 'Weekend' : 'Semaine'}`]: true } } as Creneaux,
    batch: false,
    personnes: 1,
    prefs,
    // jamais le plat qu'on change, ni un autre de ce même repas
    sans: menus.map((x) => x.recette),
    sansNoms: menus.map((x) => x.titre ?? ''),
    seulement: { jour: m.jour, repas: m.repas },
  })
  const p = props.find((x) => x.jour === m.jour && x.repas === m.repas)
  return p?.recette ? trouverRecette(p.recette) ?? null : null
}

// ───────── Une allergie notée après coup ─────────
// Composer ne propose jamais un plat avec un allergène de la maison ; mais une semaine composée lundi gardait ses plats
// quand l'allergie était notée mardi (Elisa, 17 déc. : « pourquoi proposer ce plat si allergie soja »). On les retrouve,
// et on choisit par quoi les remplacer dans les recettes.

/** Les plats à venir, pas encore cuisinés, qui contiennent un allergène de la maison. */
export const platsAllergie = (menus: Menu[], prefs: PrefsCuisine, maintenant: Date): Menu[] =>
  prefs.allergies.length ? menus.filter((m) => {
    const r = !repasPasse(m, maintenant) && !m.pret ? recetteDe(m) : null
    return !!r && conflitsDe(r, prefs).allergies.length > 0
  }).sort((a, b) => a.jour.localeCompare(b.jour) || a.repas.localeCompare(b.repas) || a.ordre - b.ordre) : []

// ───────── Ce qui est passé, et où un plat peut aller ─────────
// Elisa, 17 déc., un soir : « il nous dit remonter au déjeuner. Ben non, on peut pas, c'est le jour même, c'est déjà passé.
// Soit le déjeuner du lendemain, soit le soir du lendemain, soit le déplacer dans la semaine ». Un seul endroit dit si un
// repas est derrière nous ; tout ce qui pose, propose ou déplace un plat le lui demande.

/** Un repas de la semaine : un jour, midi ou soir. */
export type Creneau = { jour: string; repas: Repas }
/** Derrière nous : un jour passé ; aujourd'hui, le déjeuner dès 15 h et le dîner dès 22 h. (La carte de la Maison, elle,
 *  passe au repas suivant un peu plus tôt, voir prochainRepas : à 14 h 30, on peut encore être à table.) */
export function repasPasse({ jour, repas }: Creneau, d: Date): boolean {
  const auj = isoJour(d)
  return jour < auj || (jour === auj && d.getHours() >= (repas === 'midi' ? 15 : 22))
}
/** Les repas à venir que personne n'a encore prévus, parmi ceux que la maison planifie (le plat de bébé ne prend pas la place). */
export function creneauxLibres(menus: Menu[], c: Creneaux, d: Date, jours = 14): Creneau[] {
  const debut = premierJourOuvert(d)
  return Array.from({ length: jours }, (_, i) => plusJours(debut, i)).flatMap((j) => (['midi', 'soir'] as const).map((repas) => ({ jour: isoJour(j), repas, dow: (j.getDay() + 6) % 7 })))
    // (à midi passé, on n'organise plus le déjeuner du jour)
    .filter((x) => creneauOuvert(c, x.dow, x.repas) && !repasPasse(x, d) && !(x.repas === 'midi' && x.jour === isoJour(d) && d.getHours() > 11) && !platsDu(menus, x.jour, x.repas).some(pourLaFamille)).map(({ jour, repas }) => ({ jour, repas }))
}
/** Des repas, chacun à sa place : celui dont on sait le jour (0 : lundi) d'abord, les autres dans l'ordre des repas libres. null : on
 *  n'en veut pas, ou il n'y a plus de place. */
export function placerRepas(plats: ({ jour?: number; repas?: Repas } | null)[], libres: Creneau[]): (Creneau | null)[] {
  const pris = new Set<Creneau>(), ou = plats.map(() => null as Creneau | null)
  const prendre = (i: number, va: (c: Creneau) => boolean) => { const c = libres.find((x) => !pris.has(x) && va(x)); if (c) { pris.add(c); ou[i] = c } }
  // Réserver d'abord les deux indications explicites (jour et déjeuner/dîner) pour que les idées
  // sans créneau ne les délogent pas.
  plats.forEach((p,i)=>{if(p?.jour!==undefined&&p.repas) prendre(i,c=>(dateDe(c.jour).getDay()+6)%7===p.jour&&c.repas===p.repas)})
  plats.forEach((p, i) => { if (p?.jour !== undefined && !p.repas) prendre(i, (c) => (dateDe(c.jour).getDay() + 6) % 7 === p.jour && c.repas === 'soir') })
  plats.forEach((p,i)=>{if(p&&p.jour===undefined&&p.repas&&!ou[i]) prendre(i,c=>c.repas===p.repas)})
  plats.forEach((p, i) => { if (p && !p.repas && !ou[i]) prendre(i, () => true) })
  return ou
}
/** Le premier jour où il reste un repas à prendre : aujourd'hui, ou demain une fois le dîner passé. */
export const premierJourOuvert = (d: Date) => (repasPasse({ jour: isoJour(d), repas: 'soir' }, d) ? plusJours(d, 1) : d)
/** Les sept jours où un plat peut aller : à partir de maintenant (le dimanche soir, c'est donc la semaine d'après) ; pour
 *  un plat d'une semaine à venir, les jours de cette semaine-là. */
export function joursOuPoser(jour: string, d: Date): string[] {
  const lundiDuPlat = lundi(dateDe(jour))
  const ouvert = premierJourOuvert(d)
  return joursDe(isoJour(lundiDuPlat) > isoJour(ouvert) ? lundiDuPlat : ouvert)
}
const apres = (a: Creneau, b: Creneau) => a.jour > b.jour || (a.jour === b.jour && a.repas === 'soir' && b.repas === 'midi')
const estPlat = (m: Menu) => !estBebe(m) && serviceDe(m) === 'plat'

/** Un plat change de repas : ce qui bouge, et où. `lot` : un plat, ou tout un repas (l'entrée et le dessert suivent).
 *  Le repas est déjà pris : les deux plats s'échangent, sauf si celui d'où l'on vient est passé (on n'envoie rien dans le
 *  passé : ils sont alors ensemble) ; une entrée ou un dessert s'ajoute, sans rien déloger. */
export type Trajet = { m: Menu; vers: Creneau & { ordre: number } }
export function trajets(menus: Menu[], lot: Menu[], vers: Creneau, d: Date): Trajet[] {
  const de = lot[0]
  if (!de || repasPasse(vers, d) || (de.jour === vers.jour && de.repas === vers.repas)) return []
  const pris = (x: Menu) => lot.some((y) => y.id === x.id)
  const ici = platsDu(menus, de.jour, de.repas)
  const la = platsDu(menus, vers.jour, vers.repas).filter((x) => !pris(x))
  const echange = !repasPasse(de, d) && lot.some(estPlat) && la.some(estPlat)
  // tout le repas contre tout le repas ; un plat sorti de son repas, contre le plat d'en face
  const partent = !echange ? [] : ici.filter(pourLaFamille).every(pris)
    ? la.filter((m) => !estBebe(m) || lot.some(estBebe))
    : la.filter(estPlat).slice(0, 1)
  const apresEux = (l: Menu[]) => Math.max(-1, ...l.map((x) => x.ordre)) + 1
  const oLa = apresEux(la.filter((x) => !partent.includes(x)))
  const oIci = apresEux(ici.filter((x) => !pris(x)))
  return [
    ...lot.map((m, i) => ({ m, vers: { ...vers, ordre: oLa + i } })),
    ...partent.map((m, i) => ({ m, vers: { jour: de.jour, repas: de.repas, ordre: oIci + i } })),
  ]
}

/** « Restes : Pad thaï aux crevettes » */
export const titreRestes = (m: Menu) => `Restes : ${recetteDe(m)?.nom ?? m.titre ?? ''}`.slice(0, 80)
/** Quand finir les restes d'un plat : après lui, jamais avant (Elisa, 17 déc. : « les restes, ça sera pas pour la matinée,
 *  ça sera que pour le lendemain ») ; le soir même pour un déjeuner ; trois jours au plus au frigo (repère Anses, comme
 *  pour le batch). */
export function creneauxRestes(m: Menu, d: Date): Creneau[] {
  if (!m.recette) return []
  return Array.from({ length: 4 }, (_, i) => isoJour(plusJours(dateDe(m.jour), i)))
    .flatMap((jour) => (['midi', 'soir'] as Repas[]).map((repas) => ({ jour, repas })))
    .filter((c) => apres(c, m) && !repasPasse(c, d))
}
/** Ses restes sont déjà au menu. */
export const restesPrevus = (menus: Menu[], m: Menu) => menus.some((x) => !x.recette && x.titre === titreRestes(m) && apres(x, m))
/** Le plat dont on peut finir les restes à ce repas : celui du repas d'avant (le dîner de la veille pour un déjeuner ; le
 *  déjeuner du jour, sinon la veille au soir, pour un dîner), si ses restes ne sont pas déjà prévus. */
export function resteAFinir(menus: Menu[], { jour, repas }: Creneau): Menu | null {
  const plat = (j: string, r: Repas) => platsDu(menus, j, r).find((m) => m.recette && estPlat(m))
  const midi = repas === 'soir' ? plat(jour, 'midi') : undefined
  const m = midi ?? plat(isoJour(plusJours(dateDe(jour), -1)), 'soir')
  return m && !restesPrevus(menus, m) ? m : null
}

// ───────── « Ce soir, on mange quoi ? » (la Maison) ─────────

export type ProchainRepas = { jour: string; repas: Repas; /** « ce midi », « ce soir », « demain midi », « demain soir » */ quand: string }
/** Le jour dont on parle : aujourd'hui, ou demain dès 21 h (le dîner est derrière nous). */
export const jourDuProchainRepas = (d: Date) => (d.getHours() >= 21 ? plusJours(d, 1) : d)
/**
 * Le prochain repas (Elisa, 15 déc. : « nom dynamique, genre cette aprem / ce soir on mange quoi ») : ce midi jusqu'à
 * 14 h, ce soir jusqu'à 21 h, puis demain. Dans la journée, le repas déjà prévu passe toujours devant celui qui ne l'est
 * pas (Elisa, 16 déc. : « pourquoi c'est pas le prochain repas qu'on va manger ? » : le dîner était au menu, la carte
 * proposait une idée pour le midi), que la maison planifie ses midis ou non.
 */
export function prochainRepas(d: Date, menus: Menu[]): ProchainRepas {
  const demain = d.getHours() >= 21
  const jour = isoJour(jourDuProchainRepas(d))
  const prevu = (r: Repas) => platsDu(menus, jour, r).length > 0
  const midi = (demain || d.getHours() < 14) && (prevu('midi') || !prevu('soir'))
  return { jour, repas: midi ? 'midi' : 'soir', quand: `${demain ? 'demain' : 'ce'} ${midi ? 'midi' : 'soir'}` }
}
const ecart = (jour: string, aujourdHui: string) => Math.round((dateDe(jour).getTime() - dateDe(aujourdHui).getTime()) / 86400000)
/** « ce midi », « demain soir », « jeudi midi », et au-delà de six jours « mardi 22 midi » */
export function creneauEnClair({ jour, repas }: Creneau, d: Date): string {
  const dans = ecart(jour, isoJour(d))
  const x = dateDe(jour)
  const nom = JOURS[(x.getDay() + 6) % 7].toLowerCase()
  return `${dans === 0 ? 'ce' : dans === 1 ? 'demain' : dans > 1 && dans < 7 ? nom : `${nom} ${x.getDate()}`} ${repas}`
}
/**
 * Les idées pour ce repas : celles du jour (les mêmes pour toute la famille), sans ce que la maison ne mange pas
 * (allergies, régimes, aliments évités, appareils qu'on n'a pas) ni ce qui est déjà au menu de la semaine. Le midi ne
 * propose pas la même chose que le soir. Aucune du jour ne convient : on cherche dans tous les plats de saison ; jamais
 * un plat qui ne va pas avec les préférences.
 */
export function ideesPourLaMaison(jour: string, repas: Repas, prefs: PrefsCuisine, dejaAuMenu: (string | null)[] = []): Recette[] {
  const d = dateDe(jour)
  d.setHours(19)
  const va = (r: Recette) => !dejaAuMenu.includes(r.id) && convientALaMaison(r, prefs) && (!(prefs.enfants + prefs.petits) || douxPourEnfants(r)) && (!prefs.petits || pourToutPetits(r))
  const duJour = ideesDuSoir(d).filter(va)
  const auStyle = duJour.filter((r) => convientAuxProfils(r, prefs.styles as Profil[]))
  const l = auStyle.length ? auStyle : duJour.length ? duJour : LES_RECETTES.filter((r) => PLATS.includes(r.cat) && r.mois.includes(d.getMonth() + 1) && va(r))
  const saison = l.filter((r) => estDeSaison(r, d))
  const annee = l.filter((r) => !estDeSaison(r, d))
  const ou = repas === 'midi' ? Math.floor(saison.length / 2) : 0
  return [...saison.slice(ou), ...saison.slice(0, ou), ...annee]
}

// ───────── La session de batch cooking ─────────

export type EtapeBatch = { recette: Recette; portions: number; repas: Menu[]; actif: number; passif: number; genre: string | null }
export type SessionBatch = {
  etapes: EtapeBatch[]
  /** temps passé en cuisine (les cuissons longues se chevauchent) */
  enCuisine: number
  /** du début à la fin */
  total: number
  /** les repas à congeler, selon le plat, la date et le choix de la famille */
  congeler: Menu[]
  /** limite utilisée pour les plats familiaux, hors bébé */
  limite: string
}
/** Le plan du dimanche : d'abord ce qui cuit longtemps (on le lance et on passe au suivant), puis le reste ; ce qui
 *  sera mangé plus de 3 jours après la session part au congélateur (repères Anses : 3 jours au frais, à 4 °C). */
export function sessionBatch(menus: Menu[], personnes: number, jourSession: string): SessionBatch {
  const batch = menus.filter((m) => m.batch && m.recette)
  const parRecette = new Map<string, Menu[]>()
  for (const m of batch) parRecette.set(m.recette!, [...(parRecette.get(m.recette!) ?? []), m])
  const etapes: EtapeBatch[] = []
  for (const [id, repas] of parRecette) {
    const r = trouverRecette(id)
    const p = r ? preparationDe(r.id) : null
    if (!r) continue
    const t = p ? tempsDe(p) : { actif: 30, passif: 0, genre: null }
    etapes.push({ recette: r, portions: repas.reduce((s, m) => s + portionsDe(m, personnes), 0), repas: repas.sort((a, b) => a.jour.localeCompare(b.jour)), actif: t.actif, passif: t.passif, genre: t.genre })
  }
  etapes.sort((a, b) => b.passif - a.passif || b.actif - a.actif)
  // en cuisine : on enchaîne les préparations ; une cuisson longue continue pendant qu'on prépare la suite
  let horloge = 0
  let fin = 0
  for (const e of etapes) {
    horloge += e.actif
    fin = Math.max(fin, horloge + e.passif)
  }
  const limite = isoJour(plusJours(dateDe(jourSession), 3))
  return { etapes, enCuisine: horloge, total: Math.max(fin, horloge), congeler: batch.filter((m) => (m.conservation ? m.conservation === 'congelateur' : m.jour > (estBebe(m) ? jourSession : limite))), limite }
}

// ───────── Les courses de la semaine ─────────

const CLE_ENVOYEES = (fid: string) => `nidoo.menus.courses.${fid}`
/** Les plats dont les courses sont parties de ce téléphone. */
export function coursesEnvoyees(fid: string): string[] {
  try {
    const l = JSON.parse(localStorage.getItem(CLE_ENVOYEES(fid)) ?? '[]')
    return Array.isArray(l) ? l : []
  } catch {
    return []
  }
}
export function noterCoursesEnvoyees(fid: string, id: string) {
  try {
    localStorage.setItem(CLE_ENVOYEES(fid), JSON.stringify([...coursesEnvoyees(fid).filter((x) => x !== id), id].slice(-60)))
  } catch {
    /* sans conséquence */
  }
}
/** Où en sont les courses d'un plat, d'après la liste de la famille : à y mettre, déjà dedans, ou faites. On ne sait pas
 *  ce qu'il y a dans les placards : on ne dit donc jamais qu'il « manque » quelque chose. `envoyees` : elles sont parties
 *  de ce téléphone (ce qu'on a décoché, on l'a déjà ; et la liste a pu être vidée depuis). null : rien à acheter. */
export type EtatCourses = 'a-mettre' | 'dans-la-liste' | 'faites'
export function etatCourses(aAcheter: string[], liste: { nom: string; fait: boolean }[], envoyees = false): EtatCourses | null {
  if (!aAcheter.length) return null
  const dans = (fait: boolean) => aAcheter.filter((n) => liste.some((x) => x.fait === fait && memeArticle(x.nom, n))).length
  const attendus = dans(false)
  // un oignon déjà sur la liste pour autre chose ne fait pas les courses du plat : il en faut au moins la moitié
  if (!envoyees && (attendus + dans(true)) * 2 < aAcheter.length) return 'a-mettre'
  return attendus ? 'dans-la-liste' : 'faites'
}

type Base = { n: number; unit: Unite }
function enBase(qty: number, unit: Unite): Base {
  switch (unit) {
    case 'kg': return { n: qty * 1000, unit: 'g' }
    case 'l': return { n: qty * 100, unit: 'cl' }
    case 'ml': return { n: qty / 10, unit: 'cl' }
    default: return { n: qty, unit }
  }
}
/** Tous les ingrédients des plats de la semaine, additionnés (3 recettes avec des oignons : une seule ligne), puis
 *  arrondis aux formats du magasin, comme pour une recette seule. */
export function coursesDeLaSemaine(menus: Menu[], ages: Ages, planning = menus): Ligne[] {
  const precis = new Set<string>()
  const total = new Map<string, { ing: Ingredient; n: number; unit?: Unite; nom: string }>()
  for (const m of menus) {
    const r = recetteDe(m)
    if (!r || r.cat === 'liste') continue
    const famille = portionsFamille(agesAuRepas(planning, m, ages))
    const personnes = portionsDe(m, famille.personnes)
    const parts = r.cat === 'bebe' ? personnes / (r.parts ?? 4) : r.parts ? Math.max(1, Math.ceil((personnes - 1) / r.parts)) : Math.max(1, (personnes * famille.parts) / famille.personnes)
    for (const i of r.ingredients) {
      const k = cle(i.nom)
      if (i.qty === undefined || !i.unit) {
        if (!total.has(k)) total.set(k, { ing: i, n: 0, nom: i.nom })
        continue
      }
      const b = enBase(i.qty * (r.parts ? parts : i.parTete ? personnes : parts), i.unit)
      const cleU = `${k}|${b.unit}`
      if (r.cat === 'bebe') precis.add(cleU)
      const x = total.get(cleU)
      if (x) x.n += b.n
      else total.set(cleU, { ing: i, n: b.n, unit: b.unit, nom: i.nom })
    }
  }
  // le même ingrédient en pièces dans une recette et en grammes dans une autre (un pavé de saumon, 300 g de saumon) :
  // les pièces passent en grammes, une seule ligne
  for (const [k, x] of [...total.entries()]) {
    if (!x.unit || x.unit === 'g') continue
    const nom = k.split('|')[0]
    const enG = total.get(`${nom}|g`)
    const piece = poidsPiece(x.nom)
    if (enG && piece && ['pce', 'tranche', 'boule', 'rouleau', 'pot', 'gousse', 'botte'].includes(x.unit)) {
      enG.n += x.n * piece
      total.delete(k)
    }
  }
  const avecQte = new Set([...total.entries()].filter(([, x]) => x.unit).map(([k]) => k.split('|')[0]))
  return [...total.entries()].filter(([k, x]) => x.unit || !avecQte.has(k)).map(([k, x]) =>
    x.unit ? ligneDe({ nom: x.nom, qty: x.n, unit: x.unit, placard: x.ing.placard, base: x.ing.base, parTete: false }, 1, 1, precis.has(k)) : ligneDe(x.ing, 1, 1),
  )
}
