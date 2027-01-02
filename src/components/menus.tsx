import { Tournee } from './tournee'
// « Ma semaine » : les menus de la semaine, pour toute la famille (Elisa, 14 déc.). Les jours, le midi et le soir ;
// un plat se pose depuis les recettes (de Nidoo ou ajoutées par la famille), se remplace par une autre idée, se
// déplace vers un autre repas (« Déplacer », ou un appui long et un glissé : deplacerRepas.tsx). « Composer ma
// semaine » remplit les trous selon les profils de la maison ; le batch cooking prépare le plan du dimanche ; les
// courses de toute la semaine arrivent dans la liste en une fois.
import { MochiVide } from './mochiVide'
import { Baby, ArrowRight, BookOpen, Trash2, CalendarClock, CalendarDays, CalendarPlus, Check, ChevronLeft, ChevronRight, CookingPot, Droplet, Dumbbell, FileDown, Flame, Minus, Moon, MoreHorizontal, Plus, RefreshCw, Refrigerator, ShoppingBasket, SlidersHorizontal, Sun, TriangleAlert, Snowflake, Sparkles, Users, Wheat, X } from 'lucide-react'
import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { choc, select, success, tap } from '../lib/haptic'
import { couleurPuce } from '../lib/puces'
import { enGlissant, passerContenu } from '../lib/mouvement'
import { useIconesPretes } from './iconeArticle'
import { useHome } from '../lib/store'
import { isoJour, plusJours } from '../lib/cours'
import { lireArticle, memeArticle } from '../lib/courses'
import { duree } from '../lib/etapes'
import { desAge } from '../lib/regimes'
import { LES_RECETTES, photoDe, platDe, type Recette } from '../lib/recettes'
import { euros, minutesDe, moinsDe, reperesSurs } from '../lib/reperesRecettes'
import {
  estBebe, nomBebe, nbPortions, nombreAuRepas, portionsDe, portionsRemplacement, pourLaFamille, PREFIXE_BEBE,
  autrePlat, bilanDe, composer, repasAComposer, couvertsDu, creneauxEnClair, emojiDuMot, enOrdre, etatDuJour, EVT_MENUS, ideesDuGenre, noterCoursesEnvoyees, idMenu, coursesDeLaSemaine, creneauOuvert, dateDe, garderCreneaux, JOURS, JOURS_COURTS, lireCreneaux, lundiDe, platsDu,
  recetteDe, seGarde, sessionBatch, titreSemaine, useMenus, type Creneaux, type Menu, type Profil, type Repas, platsAllergie,
  bouger, creneauEnClair, creneauxRestes, joursOuPoser, premierJourOuvert, principalDe, repasPasse, resteAFinir, restesPrevus, titreRestes, serviceDe, trajets, type Creneau, type Service, type Ages,
} from '../lib/menus'
import { Btn, choisir, focusSansDefiler, Nombre, Segments, Sheet, Switch } from './ui'
import { Ronds } from './ronds'
import { FONDS, RecettesPage, useConvives } from './recettes'
import { APPAREILS, avertissement, conflitsDe, direAllergies, labelEviter, nomAllergie, personnesDe, quiEnClair, REGIMES_MAISON, resume, useCuisine, vaALaMaison, type PrefsCuisine, type Style } from '../lib/cuisine'
import { direAbsents, useTablee } from '../lib/useTablee'
import { avecPersonnes, sansPersonnes } from '../lib/allergies'
import { partagerFichier } from '../lib/pdfPartage'
import { QuestionsCuisine, type EtapeCuisine } from './cuisinePrefs'
import { DeplacerSheet, PlatSouleve, useGlisser } from './deplacerRepas'
import { BoutonAnnuler } from './gestes'
import { useMaintenant } from './nuits'
import { surEcran } from './surEcran'

/** Les questions de la cuisine se posent d'elles-mêmes la première fois qu'on ouvre « Ma semaine » (une fois par
 *  téléphone, tant que personne de la famille n'y a répondu). */
const QUESTIONS_VUES = (fid: string) => `nidoo.cuisine.vu.${fid}`
const STYLES_COMPOSER: { key: Style; label: string; emoji: string; aide: string }[] = [
  { key: 'equilibre', label: 'Repas équilibrés', emoji: '🥗', aide: 'Poisson 2 fois, légumineuses, viande rouge sans excès (repères du PNNS)' },
  { key: 'rapide', label: 'Rapide en semaine', emoji: '⚡', aide: '30 min au plus du lundi au vendredi' },
  { key: 'budget', label: 'Petit budget', emoji: '🪙', get aide() { return `${moinsDe(2)} par personne` } },
  { key: 'enfants', label: 'Les enfants adorent', emoji: '🧒', aide: 'Rien de piquant, des plats simples' },
]

/** Ce qu'on fait de la semaine : un peu plus de temps qu'ailleurs, on relit où le plat est allé. */
const REPENTIR_SEMAINE = 8000
const LIBELLE_REPAS: Record<Repas, string> = { midi: 'Déjeuner', soir: 'Dîner' }
const jourEnClair = (jour: string) => {
  const d = dateDe(jour)
  return `${JOURS[(d.getDay() + 6) % 7].toLowerCase()} ${d.getDate()}`
}

const ROND_COUVERTS = 'presse cible grid h-8 w-8 shrink-0 place-items-center rounded-full bg-carte text-teinte-fonce shadow-[0_1px_3px_rgba(43,30,70,0.12)] disabled:opacity-40'
const CHIFFRE = 'inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-fond px-2 py-[3px] text-mini font-semibold text-encre/80'

/** Le jour, comme on le dit : « aujourd'hui », « demain », sinon « lundi 14 ». */
const auJour = (jour: string, aujourdHui: string) => (jour === aujourdHui ? 'aujourd’hui' : jour === isoJour(plusJours(dateDe(aujourdHui), 1)) ? 'demain' : jourEnClair(jour))

/** La vignette d'un plat : en feutrine sur la couleur de son genre ; une recette de la famille, sa photo, sinon son emoji. */
export function Vignette({ r, taille = 46, titre, batch = false, pret = false, grand = false, aSavoir = false }: { r: Recette | null; taille?: number; titre?: string | null; /** l'emoji remplit mieux sa case (la carte de l'accueil) */ grand?: boolean; batch?: boolean; /** un plat du batch déjà cuisiné : la cocotte devient une coche verte */ pret?: boolean; /** un « à savoir » sur ce plat (il faut un four…) : un petit point d'exclamation sur le coin */ aSavoir?: boolean }) {
  const photo = r ? photoDe(r) : null
  const plat = r ? platDe(r) : null
  return (
    <span className="relative block shrink-0" style={{ width: taille, height: taille }} aria-hidden="true">
      <span className="absolute inset-0 grid place-items-center overflow-hidden" style={{ borderRadius: taille >= 76 ? 20 : taille >= 64 ? 18 : taille >= 54 ? 15 : 13, background: r ? FONDS[r.cat] : 'linear-gradient(160deg,#F6F4FB,#E5E0F1)' }}>
        {photo ? <img src={photo} alt="" loading="lazy" decoding="async" draggable={false} className="absolute inset-0 h-full w-full object-cover" /> : plat ? <img src={plat} alt="" loading="lazy" decoding="async" draggable={false} className="absolute inset-[5%] h-[90%] w-[90%] object-contain" /> : <span style={{ fontSize: taille * (grand ? 0.62 : 0.5) }} className="leading-none">{r?.emoji ?? (titre ? emojiDuMot(titre) : '')}</span>}
      </span>
      {/* un plat du batch cooking : une petite cocotte posée sur le coin de sa vignette (Elisa, 14 déc. : l'étiquette
          « Batch » était collée sous le temps) */}
      {batch && (
        <span key={String(pret)} className={`anim-pop absolute -bottom-1.5 -right-1.5 grid h-[22px] w-[22px] place-items-center rounded-full text-white shadow-[0_0_0_2.5px_var(--color-fond,#F8F7FC)] ${pret ? 'bg-[#2E9E6B]' : 'bg-[#E2703A]'}`}>
          {pret ? <Check size={13} strokeWidth={3.4} /> : <CookingPot size={12} strokeWidth={2.8} />}
        </span>
      )}
      {/* un « à savoir » (il faut un four, un aliment qu'on évite, un régime) : un petit « ! » ambre sur le coin d'en haut,
          à la place d'une ligne de texte (Elisa, 14 déc. : « ça fait trop ») ; la fiche de la recette dit pourquoi */}
      {aSavoir && (
        <span className="anim-pop absolute -left-1.5 -top-1.5 grid h-[18px] w-[18px] place-items-center rounded-full bg-[#E9A21B] text-[12px] font-extrabold leading-none text-white shadow-[0_0_0_2.5px_var(--color-fond,#F8F7FC)]">!</span>
      )}
    </span>
  )
}

// ───────── La semaine ─────────

// les plats qu'on garde malgré une allergie (la personne allergique mange autre chose ce soir-là) : sur ce téléphone ; le
// plat, lui, reste marqué en rouge
const LAISSES = (fid: string) => `nidoo.cuisine.laisses.${fid}`
function lireLaisses(fid: string): string[] {
  try {
    const l: unknown = JSON.parse(localStorage.getItem(LAISSES(fid)) ?? '[]')
    return Array.isArray(l) ? l.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}
function garderLaisses(fid: string, l: string[]) {
  try {
    localStorage.setItem(LAISSES(fid), JSON.stringify(l))
  } catch {
    /* rien */
  }
}

export function MenusSemaine({ ouvrirRecette, onCourses, demande }: { /** la Maison demande un jour précis (« Mes repas ») */ demande?: { jour?: string }; /** `pour` : le nombre de personnes choisi pour ce repas, la fiche s'ouvre dessus */ ouvrirRecette: (r: Recette, pour?: number) => void; onCourses?: (articles: { nom: string; qte: string }[]) => void }) {
  const { state, api, toast } = useHome()
  const fid = state.family.id
  const moi = state.me.id
  const convives = useConvives()
  // les préférences cuisine de la maison (partagées) : pour combien on cuisine, ce qu'on écarte, le style des repas
  const cuisine = useCuisine(api, fid)
  // un enfant chez l'autre parent n'est pas à table : les parts et les courses suivent (Elisa, 27 déc.)
  const { prefs, ages, absents } = useTablee(cuisine.prefs, convives)
  const personnes = prefs.fait ? personnesDe(prefs) : Math.max(1, state.members.length)
  const profils = prefs.styles as Profil[]
  const [debut, setDebut] = useState(() => lundiDe())
  const semaine = useMenus(api, fid, debut)
  const { jours, menus } = semaine
  const portionsBebe = (m: Menu, seul: boolean) => <CompteurPortions clair={seul} large={!seul} nom={nomBebe(m)} n={quantite(m)} changer={(portions) => (select(), semaine.changer(m.id, { portions }))} />
  const convivesDu = (c: Creneau) => nombreAuRepas(menus, c, ages)
  const quantite = (m: Menu) => portionsDe(m, convivesDu(m))
  const maintenant = useMaintenant()
  // la semaine d'à côté, où un plat peut aller aussi (le dimanche soir, il ne reste qu'elle) : celle d'après ; depuis une
  // semaine passée, celle d'aujourd'hui
  const voisine = useMenus(api, fid, jours[6] < isoJour(premierJourOuvert(maintenant)) ? lundiDe(premierJourOuvert(maintenant)) : plusJours(debut, 7))
  const deux = useMemo(() => [...menus, ...voisine.menus], [menus, voisine.menus])
  const cote = (j: string) => (voisine.jours.includes(j) ? voisine : semaine)
  const aPortee = (j: string) => jours.includes(j) || voisine.jours.includes(j)
  const [creneaux, setCreneaux] = useState<Creneaux>(() => lireCreneaux(fid))
  const [feuille, setFeuille] = useState<null | 'composer' | 'courses' | 'batch' | 'repas'>(null)
  // les questions de la cuisine : tout le parcours (la première fois), ou une seule question qu'on vient changer
  const [questions, setQuestions] = useState<null | 'parcours' | EtapeCuisine>(null)
  const [ecrire, setEcrire] = useState<{ jour: string; repas: Repas } | null>(null)
  const [choixPour, setChoixPour] = useState<{ jour: string; repas: Repas; /** le plat qu'on remplace (partout où il est, pour un plat du batch) : il reste au menu tant qu'on n'a pas choisi l'autre */ remplace?: Menu[]; haut?: boolean; /** le repas a son plat : on choisit ce qui le complète */ complement?: 'entree' | 'dessert' } | null>(null)
  const [annuler, setAnnuler] = useState<{ ids: string[]; n: number; /** quand : un nouveau « Composer » repart d'un anneau plein */ t: number } | null>(null)
  const [arrive, setArrive] = useState<string[]>([])
  const aujourdHui = isoJour(maintenant)
  // « Qui veut quoi ? » propose d'abord ce qui est déjà au menu : aujourd'hui, puis les jours d'après
  const prevusAuMenu = useMemo(() => deux.filter((m) => m.jour >= aujourdHui && pourLaFamille(m) && !m.titre?.startsWith('Restes')).sort((a, b) => a.jour.localeCompare(b.jour) || (a.repas === b.repas ? a.ordre - b.ordre : a.repas === 'midi' ? -1 : 1))
    .map((m) => recetteDe(m) ?? m.titre?.trim() ?? '').filter(Boolean), [deux, aujourdHui])
  const cetteSemaine = isoJour(lundiDe()) === jours[0]
  const bilan = bilanDe(menus.map((m) => ({ ...m, portions: quantite(m) })), personnes)

  useEffect(() => {
    if (!annuler) return
    const t = window.setTimeout(() => setAnnuler(null), REPENTIR_SEMAINE)
    return () => window.clearTimeout(t)
  }, [annuler])
  // Un jour à la fois (Elisa, 14 déc. : « la bande des 7 jours », « le bouton Changer », « les chiffres du jour », et
  // des finitions claires aux coins bien ronds) : aujourd'hui en arrivant ; en changeant de semaine, le même jour.
  const [iJour, setIJour] = useState(() => (new Date().getDay() + 6) % 7)
  // ce qui est sous ces boutons change avec le jour
  const actionsSemaine = useRef<HTMLDivElement>(null)
  // un plat posé, changé ou retiré : les repas, les chiffres et le bilan se replacent en glissant
  const racine = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!demande?.jour) return
    const d = dateDe(demande.jour)
    setDebut(lundiDe(d))
    setIJour((d.getDay() + 6) % 7)
  }, [demande])
  // « Changer » : une autre idée de Nidoo à la place du plat, et de quoi revenir en arrière
  const [change, poserChange] = useState<{ t: number; anciens: Menu[]; nouveaux: string[]; /** rien à barrer : des restes, posés en plus */ de: string | null; /** rien à la place : un plat retiré */ vers: string | null; ou: string; /** à quel repas : la réponse se pose juste dessous, là où on vient de toucher */ repas: Repas; icone?: React.ReactNode; /** un plat déplacé, retiré, des restes : leur retour en arrière à eux */ defaire?: () => void; /** fait depuis le bandeau des allergies : la réponse prend sa place, en haut */ haut?: boolean } | null>(null)
  const setChange = (c: Omit<NonNullable<typeof change>, 't'> | null) => poserChange(c && { ...c, t: Date.now() })
  useEffect(() => {
    if (!change) return
    const t = window.setTimeout(() => poserChange(null), REPENTIR_SEMAINE)
    return () => window.clearTimeout(t)
  }, [change])

  const ordreSuivant = (jour: string, repas: Repas, sans?: string) => Math.max(-1, ...platsDu(menus, jour, repas).filter((x) => x.id !== sans).map((x) => x.ordre)) + 1
  const poser = (r: Recette | null, jour: string, repas: Repas, titre: string | null = null) => {
    success()
    // un plat de plus à ce repas : pour autant de personnes que les autres
    const deja = platsDu(menus, jour, repas)
    const base = convivesDu({ jour, repas })
    const bebe = estBebe({ recette: r?.id ?? null, titre })
    const n = couvertsDu(deja, base)
    enGlissant(racine.current, () => setArrive(semaine.poser([{ jour, repas, recette: r?.id ?? null, titre: r ? null : titre, ordre: ordreSuivant(jour, repas), portions: bebe ? 1 : n === base ? null : n, batch: false }], moi)))
  }
  // ───── Déplacer un plat, garder les restes ─────
  /** « Déplacer » (un plat, ou tout le repas) ou « Garder les restes » : la petite semaine, à toucher */
  const [versOu, setVersOu] = useState<{ lot: Menu[]; restes?: boolean } | null>(null)
  const voirJour = (c: Creneau) => {
    const d = dateDe(c.jour)
    setDebut((x) => (isoJour(x) === isoJour(lundiDe(d)) ? x : lundiDe(d)))
    setIJour((d.getDay() + 6) % 7)
  }
  const nomDuPlat = (m: Menu) => recetteDe(m)?.nom ?? m.titre ?? 'Le plat'
  // (« Annuler » se touche plus tard, parfois sur une autre semaine : il se sert des semaines alors à l'écran)
  const deplacerPour = useRef<(l: { m: Menu; vers: Creneau & { ordre: number } }[]) => void>(() => undefined)
  deplacerPour.current = (l) => l.forEach((t) => bouger(cote, t))
  const allerA = (lot: Menu[], c: Creneau) => {
    const l = trajets(deux, lot, c, maintenant)
    if (!l.length) return choc()
    success()
    const de = { jour: lot[0].jour, repas: lot[0].repas }
    const enFace = principalDe(l.slice(lot.length).map((t) => t.m))
    const faire = () => {
      deplacerPour.current(l)
      setArrive(l.filter((t) => t.vers.jour === c.jour).map((t) => t.m.id))
      setAnnuler(null)
      setChange({
        anciens: [], nouveaux: lot.map((m) => m.id), de: creneauEnClair(de, maintenant), vers: creneauEnClair(c, maintenant),
        repas: c.repas,
        ou: `${nomDuPlat(principalDe(lot)!)}${enFace ? `, échangé avec ${nomDuPlat(enFace)}` : ''}`,
        defaire: () => {
          deplacerPour.current(l.map(({ m, vers }) => ({ m: { ...m, ...vers }, vers: { jour: m.jour, repas: m.repas, ordre: m.ordre } })))
          setArrive(l.map((t) => t.m.id))
          voirJour(de)
        },
      })
    }
    // le même jour, les deux repas glissent l'un vers l'autre ; un autre jour, on y va
    if (c.jour === jour) return enGlissant(racine.current, faire)
    faire()
    voirJour(c)
  }
  const garderRestes = (m: Menu, c: Creneau) => {
    success()
    const ordre = Math.max(-1, ...platsDu(deux, c.jour, c.repas).map((x) => x.ordre)) + 1
    const ids = cote(c.jour).poser([{ ...c, recette: null, titre: titreRestes(m), ordre, portions: m.portions, batch: false }], moi)
    setArrive(ids)
    setAnnuler(null)
    setChange({ anciens: [], nouveaux: ids, de: null, vers: titreRestes(m), repas: m.repas, icone: <Refrigerator size={16} strokeWidth={2.4} className="shrink-0 text-teinte-fonce" aria-hidden="true" />, ou: `Au menu ${creneauEnClair(c, maintenant)}`, defaire: () => retirerRef.current(c.jour, ids) })
  }
  const retirerRef = useRef<(j: string, ids: string[]) => void>(() => undefined)
  retirerRef.current = (j, ids) => cote(j).retirer(ids)
  const restesDe = (m: Menu) => !estBebe(m) && creneauxRestes(m, maintenant).some((c) => aPortee(c.jour)) && !restesPrevus(deux, m)
  const { glisse, proprietes } = useGlisser(racine, {
    ouvert: (c) => !repasPasse(c, maintenant),
    deposer: (m, c) => allerA([m], c),
    surPlace: (m) => setVersOu({ lot: [m] }),
  })

  /** Des plats du batch sont cuisinés (ou finalement pas) : la coche vaut pour toute la famille. */
  const marquerPret = (ids: string[], pret: boolean) => {
    ids.forEach((id) => {
      semaine.changer(id, { pret })
      // cuisiné : sa place est fixée ce jour-là. Plus tard dans la semaine, le compte des 3 jours au frais partirait sinon
      // d'un autre jour, et une boîte congelée dimanche passerait pour « au frigo » mercredi
      const m = menus.find((x) => x.id === id)
      if (pret && m && !m.conservation) semaine.changer(id, { conservation: batch.congeler.some((x) => x.id === id) ? 'congelateur' : 'frigo' }, true)
    })
    if (pret) success()
    else tap()
  }
  /** On ne sait pas encore ce que la maison ne mange pas (pas de réseau, première ouverture) : rien n'est proposé. */
  const pasEncore = () => {
    if (cuisine.connue) return false
    choc()
    toast('Impossible de vérifier les allergies de la maison. Réessaie dans un instant.', 'err')
    return true
  }
  // des plats posés avant qu'une allergie soit notée : on le dit, et on choisit par quoi les remplacer (Elisa, 17 déc.)
  const [laisses, setLaisses] = useState<string[]>(() => lireLaisses(fid))
  const allergiques = useMemo(() => (cuisine.connue ? platsAllergie(menus, prefs, maintenant).filter((m) => !laisses.includes(m.id)) : []), [cuisine.connue, menus, prefs, maintenant, laisses])
  // un plat du batch servi deux fois : une seule ligne, remplacé partout par le même
  const aRemplacer = [...allergiques.reduce((l, m) => {
    const k = m.batch ? `batch|${m.recette}` : m.id
    return l.set(k, [...(l.get(k) ?? []), m])
  }, new Map<string, Menu[]>()).values()]
  const laisserAllergiques = () => {
    tap()
    const avant = laisses
    const n = aRemplacer.length
    const l = [...laisses, ...allergiques.map((m) => m.id)].slice(-60)
    const garder = (x: string[]) => (setLaisses(x), garderLaisses(fid, x))
    enGlissant(racine.current, () => {
      garder(l)
      setChange({ anciens: [], nouveaux: [], de: null, vers: n > 1 ? `${n} plats laissés au menu` : 'Laissé au menu', repas: 'soir', haut: true, icone: <TriangleAlert size={16} strokeWidth={2.4} className="shrink-0 text-[#C0392B]" aria-hidden="true" />, ou: 'L’allergie reste écrite en rouge', defaire: () => garder(avant) })
    })
  }
  const changerPlat = (m: Menu) => {
    if (pasEncore()) return
    const n = autrePlat(jours, menus, m, profils, prefs)
    if (!n) return choc()
    success()
    enGlissant(racine.current, () => {
      semaine.retirer([m.id])
      const ids = semaine.poser([{ ...m, recette: n.id, titre: null, pret: false }], moi)
      setArrive(ids)
      setAnnuler(null)
      setChange({ anciens: [m], nouveaux: ids, de: recetteDe(m)?.nom ?? m.titre ?? 'Le plat', vers: null, repas: m.repas, ou: `Remplacé par ${n.nom}` })
    })
  }
  /** Un plat choisi à la place d'un autre : au même endroit, pour autant de personnes ; on voit ce qui a changé, et on peut
   *  revenir en arrière. `haut` : depuis le bandeau des allergies, la réponse prend sa place (et on va au jour du plat). */
  const remplacer = (anciens: Menu[], r: Recette, haut = false) => {
    const m = anciens[0]
    if (!m || r.id === m.recette) return
    success()
    enGlissant(racine.current, () => {
      semaine.retirer(anciens.map((x) => x.id))
      const ids = semaine.poser(anciens.map((x) => ({ ...x, recette: r.id, titre: null, portions: portionsRemplacement(x, r), batch: x.batch && seGarde(r), pret: false, conservation: null })), moi)
      setArrive(ids)
      setAnnuler(null)
      if (haut) setIJour(Math.max(0, jours.indexOf(m.jour)))
      setChange({ anciens, nouveaux: ids, de: recetteDe(m)?.nom ?? m.titre ?? 'Le plat', vers: null, repas: m.repas, ou: `Remplacé par ${r.nom}${anciens.length > 1 ? `, pour ${anciens.length} repas` : ''}`, haut })
    })
  }
  /** « Remplacer » ouvre les recettes, on choisit (Elisa, 17 déc. : « il me donne un truc aléatoire, il faut qu'il me mette la
   *  liste des recettes »). Une idée de Nidoo au hasard reste dans « ··· », sous son nom. */
  const choisirALaPlace = (anciens: Menu[], haut = false) => {
    tap()
    setChoixPour({ jour: anciens[0].jour, repas: anciens[0].repas, remplace: anciens, haut })
  }
  /** Un plat retiré : sa place se libère, et « Annuler » le remet (la Maison le faisait déjà, pas ici). */
  const retirerDuMenu = (m: Menu) => {
    choc()
    const { id: _id, family_id: _f, added_by: _par, created_at: _quand, ...copie } = m
    enGlissant(racine.current, () => {
      retirerRef.current(m.jour, [m.id])
      setAnnuler(null)
      setChange({ anciens: [], nouveaux: [], de: nomDuPlat(m), vers: null, repas: m.repas, ou: `Retiré du menu ${creneauEnClair(m, maintenant)}`, defaire: () => setArrive(poserRef.current(m.jour, copie)) })
    })
  }
  const poserRef = useRef<(j: string, m: Parameters<typeof semaine.poser>[0][number]) => string[]>(() => [])
  poserRef.current = (j, m) => cote(j).poser([m], moi)
  const annulerChange = () => {
    if (!change) return
    enGlissant(racine.current, () => {
      if (change.defaire) return change.defaire(), setChange(null)
      semaine.retirer(change.nouveaux)
      setArrive(semaine.poser(change.anciens.map((m) => ({ ...m })), moi))
      setChange(null)
    })
  }
  /** Le compteur des convives ne concerne que les plats de la famille. */
  const reglerCouverts = (plats: Menu[], n: number) => {
    select()
    plats.filter(pourLaFamille).forEach((m) => semaine.changer(m.id, { portions: n === convivesDu(m) ? null : n }))
  }
  const actions = async (m: Menu) => {
    tap()
    setOptionsDe(m.id)
  }
  // « Ajouter un repas » (maquette d'Elisa, 14 déc.) : une feuille où l'on écrit tout de suite (restes, resto…), où l'on
  // choisit une recette, ou où l'on prend l'idée de Nidoo, dite d'avance
  const [ajout, setAjout] = useState<{ jour: string; repas: Repas; idee: Recette | null; /** un plat est déjà prévu : de quoi compléter le repas */ avec?: Recette[]; complement?: 'entree' | 'dessert' } | null>(null)
  const ajouter = async (jour: string, repas: Repas) => {
    tap()
    const services = enOrdre(platsDu(menus, jour, repas).filter(pourLaFamille)).map((x) => x.service)
    // sans les allergies, pas d'idée : on peut toujours écrire son repas ou choisir une recette
    if (!cuisine.connue) return setAjout({ jour, repas, idee: null })
    const aPlat = services.includes('plat')
    const manque = (['entree', 'dessert'] as const).filter((c) => !services.includes(c))
    const candidats = (c: 'entree' | 'dessert') => ideesDuGenre(c, jour, prefs).filter((x) => !menus.some((m) => m.recette === x.id))
    const avec = aPlat ? manque.flatMap((c) => candidats(c).slice(0, c === 'dessert' ? 2 : 1)) : undefined
    // le repas a déjà son plat : l'idée de Nidoo le complète (une entrée ou un dessert qui manque, autre que ceux de la
    // liste), jamais un deuxième plat (Elisa, 21 déc. : « quand il y a déjà un plat, Nidoo doit proposer un dessert ou
    // une entrée »)
    const encore = aPlat ? manque.flatMap((c) => candidats(c).filter((x) => !avec!.some((a) => a.id === x.id)).slice(0, 3)) : []
    const idee = aPlat ? encore[Math.floor(Math.random() * encore.length)] ?? null : autrePlat(jours, menus, { id: '', family_id: fid, jour, repas, recette: null, titre: 'x', ordre: 0, portions: null, batch: false, added_by: null }, profils, prefs)
    setAjout({ jour, repas, avec, idee, complement: aPlat ? (manque.includes('dessert') ? 'dessert' : manque[0]) : undefined })
  }
  // les options d'un plat (les trois points) : une feuille rangée, plus une longue liste
  const [optionsDe, setOptionsDe] = useState<string | null>(null)
  // le menu de la semaine en PDF, à imprimer ou à envoyer (Elisa, 29 déc.)
  const [pdf, setPdf] = useState(false)
  const exporter = async () => {
    // la feuille dit quels plats contiennent une allergie de la maison : sans les connaître, elle ne se fait pas
    if (pasEncore()) return
    setPdf(true)
    try {
      const { pdfMenu } = await import('../lib/menuPdf')
      await partagerFichier(await pdfMenu({ debut, jours, menus, allergies: prefs.allergies, famille: state.family.name }))
    } catch { toast('Le PDF n’a pas pu être préparé. Vérifie ta connexion et réessaie.', 'err') }
    finally { setPdf(false) }
  }
  /** les courses d'un seul plat */
  const [coursesDe, setCoursesDe] = useState<Menu | null>(null)

  useEffect(() => {
    if (!cuisine.charge || prefs.fait) return
    try {
      if (localStorage.getItem(QUESTIONS_VUES(fid))) return
      localStorage.setItem(QUESTIONS_VUES(fid), '1')
    } catch {
      return
    }
    setQuestions('parcours')
  }, [cuisine.charge, prefs.fait, fid])
  const compositionEnCours = useRef(false)
  useEffect(() => { compositionEnCours.current = false }, [menus])
  const composerSemaine = (styles: Style[], c: Creneaux, batch: boolean, base: PrefsCuisine = prefs, garderFeuille = false, memoriser = true) => {
    if (pasEncore() || compositionEnCours.current) return
    if (!semaine.charge || semaine.erreur) { toast('Impossible de vérifier les repas de la semaine. Réessaie dans un instant.', 'err'); return }
    const p: PrefsCuisine = { ...base, styles, batch }
    if (p.styles.join() !== prefs.styles.join() || p.batch !== prefs.batch) void cuisine.garder(p).catch(() => undefined)
    // les repas qu'on planifie se retiennent quand on les a choisis dans « Composer » ; pas quand le batch ne
    // remplit que la semaine (il les écrasait : on ne voyait plus que les dîners)
    if (memoriser) {
      setCreneaux(c)
      garderCreneaux(fid, c)
    }
    const nbLibres = repasAComposer(jours, menus, c).length
    const props = composer(jours, menus, { profils: p.styles as Profil[], creneaux: c, batch, personnes: p.fait ? personnesDe(p) : personnes, prefs: p })
    if (!props.length) {
      choc()
      toast(nbLibres ? 'Aucun autre plat ne correspond à tes préférences.' : 'Tous ces repas sont déjà prévus.')
      return
    }
    compositionEnCours.current = true
    if (!garderFeuille) setFeuille(null)
    const ids = semaine.poser(props, moi)
    if (props.length < nbLibres) toast('Certains repas restent vides : pas assez de plats différents compatibles.')
    success()
    setArrive(ids)
    setAnnuler({ ids, n: ids.length, t: Date.now() })
  }

  type Filtre = { k: string; label: string; aria?: string; icone?: React.ReactNode; vide?: boolean; /** « Sans … » : tous les noms, les premiers se lisent et le reste se compte */ sans?: string[]; alerte?: boolean; go: () => void }
  const plus = <Plus size={14} strokeWidth={3} aria-hidden="true" className="shrink-0" />
  const STYLE_COURT: Record<Style, string> = { equilibre: 'Équilibré', rapide: 'Rapide en semaine', budget: 'Petit budget', enfants: 'Les enfants adorent' }
  const filtres: Filtre[] = [
    { k: 'qui', label: prefs.fait ? quiEnClair(prefs) : `${personnes} personne${personnes > 1 ? 's' : ''}`, aria: `Pour qui : ${prefs.fait ? quiEnClair(prefs) : `${personnes} personnes`}`, icone: <Users size={15} strokeWidth={2.5} aria-hidden="true" className="shrink-0" />, go: () => setQuestions('qui') },
    ...(prefs.regimes.length
      ? prefs.regimes.map((r) => ({ k: `r-${r}`, label: REGIMES_MAISON.find((x) => x.key === r)?.label ?? r, go: () => setQuestions('regimes') }))
      : [{ k: 'regimes', label: 'Régime, grossesse', vide: true, icone: plus, go: () => setQuestions('regimes') }]),
    prefs.allergies.length
      ? { k: 'allergies', label: 'Allergies', sans: prefs.allergies.map((a) => nomAllergie(a).toLowerCase()), alerte: true, icone: <TriangleAlert size={14} strokeWidth={2.6} aria-hidden="true" className="shrink-0" />, go: () => setQuestions('allergies') }
      : { k: 'allergies', label: 'Allergies', vide: true, icone: plus, go: () => setQuestions('allergies') },
    prefs.eviter.length
      ? { k: 'eviter', label: 'Aliments à éviter', sans: prefs.eviter.map((k) => labelEviter(k).toLowerCase()), go: () => setQuestions('eviter') }
      : { k: 'eviter', label: 'Aliments à éviter', vide: true, icone: plus, go: () => setQuestions('eviter') },
    ...APPAREILS.filter((a) => a.key !== 'friteuse' && !prefs.appareils.includes(a.key)).map((a) => ({ k: `a-${a.key}`, label: a.key === 'four' ? 'Sans four' : 'Sans mixeur', go: () => setQuestions('appareils') })),
    ...(prefs.styles.length || prefs.batch
      ? [...prefs.styles.map((x) => ({ k: `s-${x}`, label: STYLE_COURT[x] ?? x, go: () => setQuestions('style') })), ...(prefs.batch ? [{ k: 'batch', label: 'Batch cooking', icone: <CookingPot size={14} strokeWidth={2.6} aria-hidden="true" className="shrink-0" />, go: () => setQuestions('style') }] : [])]
      : [{ k: 'style', label: 'Style des repas', vide: true, icone: plus, go: () => setQuestions('style') }]),
    { k: 'repas', label: creneauxEnClair(creneaux), aria: `Les repas à planifier : ${creneauxEnClair(creneaux)}`, icone: <CalendarDays size={15} strokeWidth={2.5} aria-hidden="true" className="shrink-0" />, go: () => setFeuille('repas') },
  ]
  const visibles = jours.map((jour, i) => ({ jour, i, repas: (['midi', 'soir'] as Repas[]).filter((r) => creneauOuvert(creneaux, i, r) || platsDu(menus, jour, r).length) }))
  // la session de batch : la veille du premier repas préparé d'avance (le dimanche, d'habitude) ; si ce jour est déjà
  // passé, c'est aujourd'hui
  const tousBatch = menus.filter((m) => m.batch && m.recette)
  // les repas déjà passés ne comptent plus, ni pour la date, ni pour les courses (lundi est passé, jeudi se prépare encore)
  const restants = tousBatch.filter((m) => !repasPasse(m, maintenant))
  const duBatch = restants.length ? restants : tousBatch
  const premierBatch = duBatch.map((m) => m.jour).sort()[0]
  const veilleBatch = isoJour(plusJours(premierBatch ? dateDe(premierBatch) : debut, -1))
  const sessionJour = veilleBatch < aujourdHui && (premierBatch ?? jours[6]) >= aujourdHui ? aujourdHui : veilleBatch
  const batch = sessionBatch(duBatch.map((m) => ({ ...m, portions: quantite(m) })), personnes, sessionJour)
  // le batch remplit les repas de semaine qu'on planifie, midi et soir selon ce qu'on a défini (rien de défini en
  // semaine : les dîners)
  const creneauxBatch: Creneaux = { soirSemaine: creneaux.soirSemaine || !creneaux.midiSemaine, midiSemaine: creneaux.midiSemaine, soirWeekend: false, midiWeekend: false }
  const soirsLibres = jours.slice(0, 5).reduce((n, j, i) => n + (['midi', 'soir'] as Repas[]).filter((r) => !repasPasse({ jour: j, repas: r }, maintenant) && creneauOuvert(creneauxBatch, i, r) && !platsDu(menus, j, r).some(pourLaFamille)).length, 0)
  // les plats déjà posés qui se gardent bien et dont le repas reste à venir : on peut les préparer en batch d'un toucher
  const aGarder = menus.filter((m) => !m.batch && !repasPasse(m, maintenant) && (() => { const r = recetteDe(m); return !!r && seGarde(r) })())

  // le jour qu'on regarde : ses repas (les créneaux qu'on planifie, ou ceux où il y a déjà un plat), ses chiffres
  const jour = jours[iJour]
  const dJour = dateDe(jour)
  // toujours le déjeuner et le dîner (Elisa, 14 déc. : « pourquoi il n'y a que le dîner ? ») : un repas qu'on ne
  // planifie pas d'habitude se montre quand même, en une ligne, pour pouvoir y poser un plat
  const repasDuJour: Repas[] = ['midi', 'soir']
  const planifie = (r: Repas) => visibles[iJour].repas.includes(r)
  const chiffres = menus.filter((m) => m.jour === jour && !estBebe(m)).reduce(
    (t, m) => {
      const r = recetteDe(m)
      const rep = r ? reperesSurs(r) : null
      return rep ? { n: t.n + 1, kcal: t.kcal + rep.kcal, p: t.p + rep.proteines, g: t.g + rep.glucides, l: t.l + rep.lipides } : t
    },
    { n: 0, kcal: 0, p: 0, g: 0, l: 0 },
  )

  // ce qu'on vient de faire, et de quoi revenir en arrière : le même « Annuler » et son anneau que sur la Maison (Elisa,
  // 17 déc.), juste sous le repas qu'on a touché
  const panneauChange = change && (
    <div key={change.t} data-glisse="change" className="anim-entre flex items-center gap-2.5 rounded-[20px] bg-carte py-2.5 pl-4 pr-2.5 shadow-[0_12px_30px_-16px_rgba(40,20,90,0.4)]">
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 text-sous">
          {change.icone}
          {change.de !== null && <span className="min-w-0 shrink truncate text-brume first-letter:uppercase"><span className="trait-tire">{change.de}</span></span>}
          {change.de !== null && change.vers !== null && <ArrowRight size={15} strokeWidth={2.6} className="shrink-0 text-brume" aria-hidden="true" />}
          {change.vers !== null && <span className="min-w-0 flex-1 truncate font-bold first-letter:uppercase">{change.vers}</span>}
        </p>
        <p className="mt-0.5 line-clamp-2 text-note leading-snug text-brume">{change.ou}</p>
      </div>
      <BoutonAnnuler dit={[change.de, change.vers, change.ou].filter(Boolean).join(', ')} duree={REPENTIR_SEMAINE} onClick={annulerChange} />
    </div>
  )

  const semaineProchaine = isoJour(plusJours(lundiDe(), 7)) === jours[0]
  return (
    <div ref={racine} className="pb-6">
      {/* la semaine qu'on regarde */}
      <div className="mt-3 flex items-center gap-1">
        <button type="button" onClick={(e) => (select(), passerContenu(e.currentTarget.parentElement, () => setDebut((d) => plusJours(d, -7)), { incluse: true }))} aria-label="Semaine précédente" className="presse grid h-11 w-11 shrink-0 place-items-center rounded-full text-encre">
          <ChevronLeft size={22} strokeWidth={2.4} />
        </button>
        <div className="min-w-0 flex-1 text-center">
          {/* « Cette semaine » en grand, sa date dessous : c'est ce qu'on cherche, et ça tient sur une ligne */}
          <p className="font-rond text-titre3 leading-tight">{cetteSemaine ? 'Cette semaine' : semaineProchaine ? 'La semaine prochaine' : titreSemaine(debut)}</p>
          <p className="text-note text-brume">{cetteSemaine || semaineProchaine ? titreSemaine(debut) : jours[0] < aujourdHui ? 'Semaine passée' : 'Plus tard'}</p>
        </div>
        <button type="button" onClick={(e) => (select(), passerContenu(e.currentTarget.parentElement, () => setDebut((d) => plusJours(d, 7)), { incluse: true }))} aria-label="Semaine suivante" className="presse grid h-11 w-11 shrink-0 place-items-center rounded-full text-encre">
          <ChevronRight size={22} strokeWidth={2.4} />
        </button>
      </div>

      {/* ses sept jours : on en touche un, on voit ses repas ; un point sous le jour quand quelque chose y est prévu ;
          un plat qu'on déplace peut être lâché sur un jour */}
      <div className="mt-2 grid grid-cols-7 gap-0.5" role="tablist" aria-label="Les jours de la semaine">
        {jours.map((j, i) => {
          const d = dateDe(j)
          const choisi = i === iJour
          const auj = j === aujourdHui
          const etat = etatDuJour(menus, j)
          const vise = !!glisse && !glisse.dessus && glisse.cible?.jour === j
          return (
            <button key={j} type="button" role="tab" aria-selected={choisi} data-jour={j} onClick={() => (select(), i !== iJour && passerContenu(actionsSemaine.current, () => setIJour(i)))}
              aria-label={`${JOURS[i]} ${d.getDate()}${auj ? ', aujourd’hui' : ''}${etat === 'vide' ? ', rien de prévu' : etat === 'fait' ? ', cuisiné' : ', des repas prévus'}`}
              className={`presse flex min-w-0 flex-col items-center gap-1 rounded-[20px] pb-2 pt-2 transition-[background-color,box-shadow] duration-200 ${vise ? 'bg-teinte-doux shadow-[inset_0_0_0_2px_#6840CC]' : choisi ? 'bg-carte shadow-carte' : ''}`}>
              <span className={`text-[12px] font-semibold leading-none ${choisi ? 'text-encre' : 'text-brume'} ${j < aujourdHui && !choisi ? 'opacity-60' : ''}`}>{JOURS_COURTS[i].toLowerCase()}.</span>
              <span className={`grid h-9 w-9 place-items-center rounded-full font-rond text-[16px] font-bold transition-colors duration-200 ${choisi ? 'bg-teinte text-white' : auj ? 'text-teinte-fonce shadow-[inset_0_0_0_2px_#6840CC]' : `text-encre shadow-[inset_0_0_0_1.5px_rgba(60,56,82,0.13)] ${j < aujourdHui ? 'opacity-55' : ''}`}`}>{d.getDate()}</span>
              <span className={`h-[5px] w-[5px] rounded-full ${etat === 'fait' ? 'bg-vert' : etat === 'prevu' ? (choisi ? 'bg-teinte' : 'bg-teinte/40') : 'bg-transparent'}`} aria-hidden="true" />
            </button>
          )
        })}
      </div>

      {/* Ce qui guide les choix de Nidoo, en haut et sur une ligne (Elisa, 14 déc. : « bien visible en haut, qu'on voie
          qu'on peut filtrer tous les choix de Nidoo », puis « le moins chargé possible ») : pour qui, les régimes (la
          grossesse), les allergies, ce qu'on évite, le style, les repas qu'on planifie. Chaque pastille ouvre sa
          question ; ce qui n'est pas encore dit se propose en pointillés. */}
      <div className="no-bar -mx-4 mt-3 flex items-center gap-1.5 overflow-x-auto px-4 pb-1" role="group" aria-label="Les choix de Nidoo">
        <button type="button" onClick={() => (tap(), setQuestions('qui'))} aria-label="Préférences des repas : tout modifier" className="presse flex min-h-9 shrink-0 items-center gap-1.5 rounded-full bg-teinte-doux pl-3 pr-3.5 text-note font-bold text-teinte-fonce">
          <SlidersHorizontal size={15} strokeWidth={2.6} aria-hidden="true" /> Préférences
        </button>
        {filtres.filter((f) => !f.vide).map((f) => f.sans ? (
          <PastilleSans key={f.k} quoi={f.label} noms={f.sans} alerte={f.alerte} icone={f.icone} onModifier={f.go} />
        ) : (
          <button key={f.k} type="button" onClick={() => (select(), f.go())} aria-label={f.aria}
            className={`presse flex min-h-9 max-w-[320px] shrink-0 items-center gap-1.5 rounded-full px-3 text-note font-semibold bg-carte text-encre shadow-[inset_0_0_0_1px_rgba(60,56,82,0.12)]`}>
            {f.icone}
            <span className="truncate">{f.label}</span>
          </button>
        ))}
        {/* ce qui n'est pas encore dit (régime, allergies, aliments à éviter, style) : une seule pastille en pointillés,
            plus une par question (maquette d'Elisa, 14 déc. : « + Critère ») ; elle ouvre la première question sans réponse */}
        {filtres.some((f) => f.vide) && (
          <button type="button" onClick={() => (select(), filtres.find((f) => f.vide)!.go())} aria-label={`Ajouter un critère : ${filtres.filter((f) => f.vide).map((f) => f.label.toLowerCase()).join(', ')}`}
            className="presse flex min-h-9 shrink-0 items-center gap-1 rounded-full border-[1.5px] border-dashed border-[#CFC4EC] px-3 text-note font-semibold text-teinte-fonce">
            <Plus size={14} strokeWidth={2.8} aria-hidden="true" /> Critère
          </button>
        )}
      </div>

      {/* ce qu'on peut faire de la semaine, remonté au-dessus des repas (Elisa, 14 déc. : « à remonter ») : trois
          boutons sur une ligne, l'icône à côté du mot (au-dessus, sur un petit écran), et le menu en PDF (29 déc.) */}
      <div ref={actionsSemaine} className="mt-2.5 flex gap-1.5">
        {[
          { k: 'composer', label: menus.length ? 'Compléter' : 'Composer', icone: <Sparkles size={18} strokeWidth={2.4} />, couleur: 'text-[#B9770E]' },
          { k: 'courses', label: 'Courses', icone: <ShoppingBasket size={18} strokeWidth={2.4} />, couleur: 'text-[#3F8A4B]' },
          { k: 'batch', label: 'Batch', icone: <CookingPot size={18} strokeWidth={2.4} />, couleur: 'text-[#D9603A]' },
          { k: 'pdf', label: 'PDF', icone: <FileDown size={18} strokeWidth={2.4} />, couleur: 'text-teinte-fonce' },
        ].map((t) => (
          <button key={t.k} type="button" disabled={t.k === 'pdf' ? pdf || !semaine.charge || !menus.length : t.k === 'courses' ? !menus.some((m) => m.recette) : /* une semaine passée ne se compose plus */ jours[6] < aujourdHui} onClick={() => (select(), t.k === 'pdf' ? void exporter() : setFeuille(t.k as 'composer' | 'courses' | 'batch'))}
            aria-label={t.k === 'batch' ? 'Batch cooking' : t.k === 'courses' ? 'Les courses de la semaine' : t.k === 'pdf' ? 'Exporter le menu de la semaine en PDF' : t.label}
            className={`presse flex min-h-12 min-w-0 flex-auto items-center justify-center gap-1 rounded-[18px] px-1 text-center text-[13.5px] min-[400px]:gap-1.5 font-bold leading-tight ${t.k === 'composer' && !menus.length ? 'ios-primary text-white' : 'bg-carte text-encre shadow-carte'} disabled:opacity-45 max-[374px]:min-h-[58px] max-[374px]:flex-col max-[374px]:text-[12px]`}>
            <span className={`shrink-0 ${t.k === 'composer' && !menus.length ? '' : t.couleur}`}>{t.icone}</span>
            <span className="min-w-0 truncate">{t.label}</span>
          </button>
        ))}
      </div>

      <Tournee prevus={prevusAuMenu} va={(r) => vaALaMaison(r, prefs)} />
      {change?.haut && <div className="mt-2.5">{panneauChange}</div>}
      {/* une allergie notée après coup : les plats de la semaine qui en contiennent, et de quoi les remplacer */}
      {allergiques.length > 0 && (
        <div data-glisse="allergies" role="status" className="anim-entre mt-3 rounded-[22px] bg-[#FDECEA] p-3.5">
          <div className="flex items-start gap-2.5">
            <TriangleAlert size={19} strokeWidth={2.4} className="mt-px shrink-0 text-[#C0392B]" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="text-sous font-bold leading-snug">{aRemplacer.length === 1 ? 'Un plat ne va pas avec vos allergies' : `${aRemplacer.length} plats ne vont pas avec vos allergies`}</p>
            </div>
            <button type="button" onClick={laisserAllergiques} aria-label={aRemplacer.length === 1 ? 'Le laisser au menu' : 'Les laisser au menu'} className="presse cible -mr-1 -mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-full text-brume"><X size={17} strokeWidth={2.6} aria-hidden="true" /></button>
          </div>
          {/* chaque plat, le jour où il est, ce qu'il contient, et « Remplacer » : les recettes s'ouvrent, on choisit */}
          <ul className="mt-2.5 space-y-2">
            {aRemplacer.map((l) => {
              const r = recetteDe(l[0])!
              const c = conflitsDe(r, prefs)
              const contient = direAllergies(c.allergies, c.qui)
              return (
                <li key={l[0].id} className="flex items-center gap-2.5 rounded-[16px] bg-carte py-2 pl-3 pr-2">
                  <span className="min-w-0 flex-1">
                    <span className="block text-note font-bold leading-snug">{r.nom}</span>
                    <span className="block text-mini font-semibold leading-snug text-[#C0392B]">{contient}</span>
                    <span className="block text-mini leading-snug text-brume">{l.map((m) => jourEnClair(m.jour)).join(', ').replace(/^./, (c) => c.toUpperCase())}</span>
                  </span>
                  <button type="button" onClick={() => choisirALaPlace(l, true)} aria-label={`Remplacer ${r.nom} : choisir une recette`} className="presse cible flex min-h-9 shrink-0 items-center rounded-full bg-teinte px-3.5 text-note font-bold text-white">Remplacer</button>
                </li>
              )
            })}
          </ul>
        </div>
      )}

      {/* les chiffres du jour, pour une personne : les calories en grand, puis protéines, glucides, lipides */}
      {chiffres.n > 0 && (
        <section key={jour} data-glisse="chiffres" aria-label={`Les chiffres de ${JOURS[iJour].toLowerCase()}`} className="anim-fondu mt-3">
          {/* une seule carte (maquette d'Elisa, 14 déc.) : les calories en grand, et dessous protéines, glucides, lipides */}
          <div className="rounded-[24px] bg-carte px-4 pb-3.5 pt-4 shadow-carte">
            <div className="flex items-center gap-3 px-1">
              <div className="min-w-0 flex-1">
                <p className="font-rond text-[32px] font-bold leading-none tracking-[-0.6px]">{Math.round(chiffres.kcal).toLocaleString('fr-FR')} <span className="text-[19px]">kcal</span></p>
                <p className="mt-1.5 text-note font-semibold text-brume">par personne · {auJour(jour, aujourdHui)}{menus.some((m) => m.jour === jour && estBebe(m)) ? ' · hors bébé' : ''}</p>
              </div>
              <span className="grid h-[46px] w-[46px] shrink-0 place-items-center rounded-full bg-teinte-doux text-teinte-fonce" aria-hidden="true"><Flame size={20} strokeWidth={2.4} fill="currentColor" /></span>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 border-t border-trait pt-3">
              {([['Protéines', chiffres.p], ['Glucides', chiffres.g], ['Lipides', chiffres.l]] as const).map(([label, v]) => (
                <div key={label} className="min-w-0 rounded-[16px] bg-fond px-3 py-2 max-[359px]:px-2">
                  <p className="whitespace-nowrap font-rond text-[16px] font-bold leading-tight">{Math.round(v)} g</p>
                  <p className="truncate text-mini font-semibold text-brume">{label}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* les repas du jour : une grande vignette, le repas, le plat, ses repères, et « Changer » */}
      <section key={`repas-${jour}`} aria-label={`Les repas de ${JOURS[iJour].toLowerCase()} ${dJour.getDate()}`} className="anim-fondu mt-3 flex flex-col gap-3">
        {repasDuJour.map((r, n) => {
          const repasComplet = platsDu(menus, jour, r)
          const plats = repasComplet.filter(pourLaFamille)
          const bebes = repasComplet.filter(estBebe)
          const couverts = couvertsDu(repasComplet, convivesDu({ jour, repas: r }))
          const partis = absents({ jour, repas: r })
          // dans l'ordre où on les mange (Elisa, 17 déc. : « je ne comprends pas l'ordre ») : l'entrée ; le plat, en grand, et
          // ce qui va avec, le fromage ; le dessert. Chaque moment a son nom, dès qu'il y en a deux.
          const principal = principalDe(plats)
          const ranges = enOrdre(plats)
          const moments = ([['Entrée', ['entree']], ['Plat', ['plat', 'avec', 'fromage']], ['Dessert', ['dessert']], ['Boisson', ['boisson']]] as [string, Service[]][])
            .map(([nom, services]) => ({ nom, plats: ranges.filter((x) => services.includes(x.service)).map((x) => x.m) }))
            .filter((x) => x.plats.length)
          const remplacable = principal && recetteDe(principal) && !(principal.batch && principal.pret) && plats.filter((m) => m.recette && serviceDe(m) === 'plat').length < 2 ? principal : null
          const cle = `${jour}|${r}`
          const vise = !!glisse && !glisse.dessus && glisse.cible?.jour === jour && glisse.cible.repas === r
          // derrière nous : on n'y pose plus rien ; mangé (ou marqué « Fait ») : il reste à garder les restes
          const fini = repasPasse({ jour, repas: r }, maintenant)
          const restes = principal && restesDe(principal) ? principal : null
          return (
            <Fragment key={r}>
            <div data-glisse={`creneau-${r}`} data-creneau={cle} className={`rounded-[24px] bg-carte px-4 py-4 transition-shadow duration-150 ${vise ? 'shadow-[0_0_0_2px_#6840CC]' : 'shadow-carte'}`}>
              {!semaine.charge ? (
                // la semaine se lit : pas de « Libre » qui se changerait en plat une seconde après
                <div role="status" aria-label="Je lis ta semaine…" className="-my-1 flex min-h-11 items-center gap-3">
                  <span className="h-9 w-9 shrink-0 animate-pulse rounded-full bg-doux motion-reduce:animate-none" />
                  <span className="h-4 w-1/2 animate-pulse rounded-full bg-doux motion-reduce:animate-none" />
                </div>
              ) : repasComplet.length === 0 && fini ? (
                // passé, et rien n'y était : on le dit, sans proposer d'y ajouter un plat
                <div className="-my-1 flex min-h-11 items-center gap-3 opacity-60">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-fond text-brume" aria-hidden="true">
                    {r === 'midi' ? <Sun size={16} strokeWidth={2.2} /> : <Moon size={16} strokeWidth={2.2} />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[11px] font-extrabold uppercase tracking-[0.1em] text-brume">{LIBELLE_REPAS[r]}</span>
                    <span className="block text-sous font-semibold text-brume">Passé</span>
                  </span>
                </div>
              ) : repasComplet.length === 0 ? (
                // rien de prévu : une ligne, « Libre », et « Ajouter » (maquette d'Elisa, 14 déc.) ; on peut aussi y lâcher un plat
                <button type="button" onClick={() => void ajouter(jour, r)} aria-label={`${LIBELLE_REPAS[r]} libre : ajouter un plat ${JOURS[iJour].toLowerCase()} ${r === 'midi' ? 'midi' : 'soir'}`} className="presse -my-1 flex min-h-11 w-full items-center gap-3 text-left">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border-[1.5px] border-dashed border-[#D5CCEC] text-[#B3A7D6]" aria-hidden="true">
                    {r === 'midi' ? <Sun size={16} strokeWidth={2.2} /> : <Moon size={16} strokeWidth={2.2} />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[11px] font-extrabold uppercase tracking-[0.1em] text-brume">{LIBELLE_REPAS[r]}</span>
                    <span className="block text-sous font-semibold text-encre">Libre</span>
                  </span>
                  <span className="flex min-h-9 shrink-0 items-center gap-1 rounded-full bg-teinte-doux pl-2.5 pr-3.5 text-note font-bold text-teinte-fonce"><Plus size={15} strokeWidth={2.8} aria-hidden="true" /> Ajouter</span>
                </button>
              ) : (
                <>
                  {/* le repas, et pour combien : on règle les convives ici (retours d'Elisa, 16 déc. : « 2 pers. » semblait
                      passif, « 1 plat » répétait ce qu'on voit). Le prix est celui d'une personne, sous le plat : plus de
                      total en plus (Elisa, 17 déc. : « juste le prix par personne ») */}
                  <div className="-mt-1 mb-2.5 flex min-h-10 items-center justify-between gap-2">
                    <p className="shrink-0 text-[11px] font-extrabold uppercase tracking-[0.1em] text-brume">{LIBELLE_REPAS[r]}</p>
                    {couverts !== null && (
                      <div role="group" aria-label={`Pour ${couverts} personne${couverts > 1 ? 's' : ''}`} className="-mr-1 flex shrink-0 items-center rounded-full bg-fond p-1">
                        <button type="button" disabled={couverts <= 1} onClick={() => reglerCouverts(plats, couverts - 1)} aria-label="Une personne de moins" className={ROND_COUVERTS}><Minus size={14} strokeWidth={2.8} aria-hidden="true" /></button>
                        <span className="flex min-w-[68px] items-center justify-center gap-1 text-note font-bold tabular-nums" aria-live="polite"><Users size={13} strokeWidth={2.6} className="shrink-0 text-teinte-fonce" aria-hidden="true" /><span><Nombre n={couverts} /> pers.</span></span>
                        <button type="button" disabled={couverts >= 30} onClick={() => reglerCouverts(plats, couverts + 1)} aria-label="Une personne de plus" className={ROND_COUVERTS}><Plus size={14} strokeWidth={2.8} aria-hidden="true" /></button>
                      </div>
                    )}
                  </div>
                  {/* pourquoi on est moins que d'habitude ; plus un mot quand on a réglé le nombre soi-même */}
                  {partis.length > 0 && couverts === convivesDu({ jour, repas: r }) && (
                    <p className="-mt-1.5 mb-2.5 text-note font-medium text-brume">{direAbsents(partis)}</p>
                  )}
                  <div className="flex flex-col gap-4">
                  {moments.map((moment) => (
                  <div key={moment.nom} role="group" aria-label={moment.nom}>
                  {moments.length > 1 && <p className="mb-1.5 text-mini font-bold text-brume">{moment.nom}</p>}
                  <div className="flex flex-col gap-2">
                  {moment.plats.filter((m) => m.recette || m.id === principal?.id).map((m) => {
                    const rec = recetteDe(m)
                    const rep = rec ? reperesSurs(rec) : null
                    const min = rec ? minutesDe(rec) : null
                    // un plat posé à la main qui ne va pas avec les préférences de la maison : on le dit
                    const alerte = rec ? avertissement(conflitsDe(rec, prefs)) : null
                    const souleve = glisse?.m.id === m.id
                    const ouvrir = () => (rec ? (tap(), ouvrirRecette(rec, quantite(m))) : void actions(m))
                    const nom = rec?.nom ?? m.titre
                    const pour = couverts === null ? `pour ${quantite(m)}` : null
                    const cadre = `plat-menu relative flex select-none items-center [-webkit-touch-callout:none] ${arrive.includes(m.id) ? 'anim-pop' : ''} ${souleve ? 'opacity-30' : ''}`
                    const arrivee = () => setArrive((a) => a.filter((x) => x !== m.id))
                    const points = (
                      <button type="button" data-sans-glisser onClick={() => void actions(m)} aria-label={`Options : ${nom}`} className="presse -mb-2.5 -mr-2.5 -mt-2 grid h-10 w-10 shrink-0 place-items-center self-start rounded-full text-brume">
                        <MoreHorizontal size={20} strokeWidth={2.4} aria-hidden="true" />
                      </button>
                    )
                    // une allergie reste écrite en rouge : on ne la cache pas derrière une icône ; un simple « à savoir » est le
                    // « ! » sur la vignette, et se dit à qui écoute l'écran
                    const avis = alerte && (alerte.grave
                      ? <p className="mt-1 flex items-center gap-1 text-mini font-bold text-[#C0392B]"><TriangleAlert size={12} strokeWidth={2.6} aria-hidden="true" className="shrink-0" />{alerte.texte}</p>
                      : <span className="sr-only">{alerte.texte}</span>)
                    // ce qui va avec le plat (une entrée, un dessert, du pain) : une ligne, plus petite
                    if (m.id !== principal?.id)
                      return (
                        <div key={m.id} data-plat={m.id} {...proprietes(m)} onAnimationEnd={arrivee} className={`${cadre} gap-3 rounded-[18px] bg-fond p-2 pr-3.5`}>
                          <button type="button" onClick={ouvrir} tabIndex={-1} aria-hidden="true" className="shrink-0"><Vignette r={rec} titre={m.titre} taille={46} grand batch={m.batch} pret={m.batch && !!m.pret} aSavoir={!!alerte && !alerte.grave} /></button>
                          <div className="min-w-0 flex-1">
                            <button type="button" onClick={ouvrir} className="block w-full text-left">
                              <span className="line-clamp-2 text-sous font-bold leading-tight">{nom}</span>
                              <span className="mt-0.5 block text-mini text-brume">{[rep && `${Math.round(rep.kcal)} kcal`, rep && `${euros(rep.prix)}/pers.`, pour].filter(Boolean).join(' · ')}</span>
                            </button>
                            {avis}
                          </div>
                          <button type="button" data-sans-glisser onClick={() => void actions(m)} aria-label={`Options : ${nom}`} className="presse -mr-2.5 grid h-10 w-10 shrink-0 place-items-center rounded-full text-brume"><MoreHorizontal size={20} strokeWidth={2.4} aria-hidden="true" /></button>
                        </div>
                      )
                    return (
                      <div key={m.id} data-plat={m.id} {...proprietes(m)} onAnimationEnd={arrivee} className={`${cadre} min-h-[80px] gap-3.5 rounded-[20px]`}>
                        <button type="button" onClick={ouvrir} tabIndex={-1} aria-hidden="true" className="shrink-0">
                          <Vignette r={rec} titre={m.titre} taille={80} grand batch={m.batch} pret={m.batch && !!m.pret} aSavoir={!!alerte && !alerte.grave} />
                        </button>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start">
                            <button type="button" onClick={ouvrir} className="min-w-0 flex-1 text-left">
                              <span className="line-clamp-2 font-rond text-[18px] font-semibold leading-[1.2]">{nom}</span>
                            </button>
                            {points}
                          </div>
                          {/* d'abord ce qui décide (le temps, le prix), ou où il en est ; les chiffres viennent dessous, en petit */}
                          <div className="mt-0.5 text-note leading-snug text-brume">
                            {m.batch && m.pret ? (
                              // cuisiné : il n'y a plus qu'à le réchauffer (un toucher rouvre Batch, pour décocher)
                              <button type="button" data-sans-glisser onClick={() => (select(), setFeuille('batch'))} aria-label={`${nom} : déjà préparé, à réchauffer. Ouvrir Batch`} className="presse cible flex max-w-full items-center gap-1 text-left font-bold text-[#1E7A4C]">
                                <Check size={14} strokeWidth={3.2} className="shrink-0" aria-hidden="true" /> <span className="min-w-0 truncate">Prêt, à réchauffer</span> <ChevronRight size={14} strokeWidth={2.8} className="shrink-0" aria-hidden="true" />
                              </button>
                            ) : m.batch ? (
                              // un plat du batch n'est pas encore préparé : on invite à aller dans Batch (Elisa, 14 déc.)
                              <span className="flex items-center gap-1.5">
                                <button type="button" data-sans-glisser onClick={() => (select(), setFeuille('batch'))} aria-label={`${nom} : aller dans Batch pour le préparer d’avance`} className="presse cible flex min-w-0 items-center gap-0.5 text-left font-bold text-[#C2562C]">
                                  <span className="min-w-0 truncate">À préparer</span> <ChevronRight size={14} strokeWidth={2.8} className="shrink-0" aria-hidden="true" />
                                </button>
                                {rep && <span className="shrink-0 whitespace-nowrap">{euros(rep.prix)}/pers.</span>}
                              </span>
                            ) : m.pret ? (
                              // marqué « Fait » (sur la Maison, ou dans ses options)
                              <span className="flex items-center gap-1 font-bold text-[#1E7A4C]"><Check size={14} strokeWidth={3.2} className="shrink-0" aria-hidden="true" /> Fait</span>
                            ) : (
                              [min !== null && duree(min), rep && `${euros(rep.prix)}/pers.`, pour].filter(Boolean).join(' · ')
                            )}
                          </div>
                          {rep && (
                            <p className="mt-1.5 flex flex-wrap gap-1.5">
                              <span className={CHIFFRE}><Flame size={12} strokeWidth={2.6} className="shrink-0 text-[#D9603A]" aria-hidden="true" /> {Math.round(rep.kcal)} kcal</span>
                              <span className={CHIFFRE}><Dumbbell size={12} strokeWidth={2.6} className="shrink-0 text-teinte-fonce" aria-hidden="true" /> {Math.round(rep.proteines)} g<span className="sr-only"> de protéines</span><span aria-hidden="true"> prot.</span></span>
                            </p>
                          )}
                          {avis}
                        </div>
                      </div>
                    )
                  })}
                  {/* ce qu'on a écrit d'un mot (pain, fromage, yaourt) : des pastilles côte à côte, plus une grande ligne chacun */}
                  {(() => {
                    const mots = moment.plats.filter((m) => !m.recette && m.id !== principal?.id)
                    return mots.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {mots.map((m) => (
                          <button key={m.id} type="button" data-plat={m.id} {...proprietes(m)} onClick={() => void actions(m)} onAnimationEnd={() => setArrive((a) => a.filter((x) => x !== m.id))} aria-label={`Options : ${m.titre}`}
                            className={`presse cible flex min-h-9 min-w-0 max-w-full select-none items-center gap-1.5 rounded-full bg-fond pl-2.5 pr-3.5 text-note font-semibold text-encre [-webkit-touch-callout:none] ${arrive.includes(m.id) ? 'anim-pop' : ''} ${glisse?.m.id === m.id ? 'opacity-30' : ''}`}>
                            <span className="shrink-0 text-[17px] leading-none" aria-hidden="true">{emojiDuMot(m.titre ?? '')}</span>
                            <span className="truncate">{m.titre}</span>
                          </button>
                        ))}
                      </div>
                    )
                  })()}
                  </div>
                  </div>
                  ))}
                  </div>
                  {bebes.length > 0 && (
                    <section aria-label="Pour bébé" className={`rounded-[18px] bg-[#F0EAFE] p-3 text-[#382659] dark:bg-teinte-doux dark:text-encre ${plats.length ? 'mt-4' : ''}`}>
                      {/* ses portions en face de son nom, comme les convives en face de « Déjeuner » ; à plusieurs plats, chacun a les siennes */}
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="flex min-w-0 items-center gap-1.5 text-sous font-bold text-teinte-fonce"><Baby size={18} strokeWidth={2.3} className="shrink-0" aria-hidden="true" /> Pour bébé</h4>
                        {bebes.length === 1 && portionsBebe(bebes[0], true)}
                      </div>
                      {bebes.map((m) => {
                        const rec = recetteDe(m)
                        const nom = nomBebe(m)
                        const alerte = rec && avertissement(conflitsDe(rec, prefs))
                        return (
                          <div key={m.id} data-plat={m.id} {...proprietes(m)}
                            onAnimationEnd={() => setArrive((a) => a.filter((x) => x !== m.id))}
                            className={`plat-menu mt-2.5 select-none rounded-[14px] bg-carte px-2.5 py-2.5 text-encre ${arrive.includes(m.id) ? 'anim-pop' : ''} ${glisse?.m.id === m.id ? 'opacity-30' : ''}`}>
                            <div className="flex items-center gap-2">
                              <button type="button" className="presse flex min-w-0 flex-1 items-center gap-2.5 text-left" onClick={() => rec ? ouvrirRecette(rec, quantite(m)) : void actions(m)}>
                                {rec && <Vignette r={rec} taille={46} grand batch={m.batch} pret={m.batch && !!m.pret} />}
                                <span className="min-w-0">
                                  <span className="block break-words text-sous font-bold leading-tight">{nom}</span>
                                  <span className="mt-1 block text-note text-brume">{rec?.age ? desAge(rec.age) : 'Plat saisi à la main'}</span>
                                </span>
                              </button>
                              <button type="button" data-sans-glisser onClick={() => void actions(m)} aria-label={`Options : ${nom}`} className="presse cible grid h-9 w-8 shrink-0 place-items-center text-brume"><MoreHorizontal size={19} /></button>
                            </div>
                            {alerte?.grave && <p className="mt-2 text-note font-bold text-[#BF3730]">{alerte.texte}</p>}
                            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                              <EtatPlat nom={nom} pret={!!m.pret} changer={(pret) => {
                                // dans le batch, il est préparé pour tous les jours où il revient (comme dans ses options)
                                if (m.batch) return marquerPret(m.recette ? menus.filter((x) => x.batch && x.recette === m.recette).map((x) => x.id) : [m.id], pret)
                                semaine.changer(m.id, { pret })
                                if (pret) success()
                                else tap()
                              }} />
                              {bebes.length > 1 && portionsBebe(m, false)}
                            </div>
                          </div>
                        )
                      })}
                    </section>
                  )}
                  {/* les gestes du repas, écrits en toutes lettres (« ↻ » seul ne disait pas ce qu'il faisait). Avant de le
                      cuisiner : le remplacer, le déplacer, le compléter. Une fois fait, ou passé : garder les restes, ou le
                      remettre à un autre jour (Elisa, 17 déc.) */}
                  <Ronds className="mt-3.5 border-t border-trait pt-3.5" gestes={[
                    fini || (principal?.pret && !principal.batch)
                      ? !!restes && { icone: Refrigerator, mot: 'Garder les restes', onClick: () => setVersOu({ lot: [restes], restes: true }) }
                      : !!remplacable && { icone: RefreshCw, mot: 'Remplacer', dit: `Remplacer ${recetteDe(remplacable)?.nom} : choisir une recette`, onClick: () => choisirALaPlace([remplacable]) },
                    { icone: CalendarClock, mot: 'Déplacer', dit: `Déplacer le ${r === 'midi' ? 'déjeuner' : 'dîner'} à un autre jour`, onClick: () => setVersOu({ lot: repasComplet }) },
                    !fini && { icone: Plus, mot: 'Ajouter', dit: `Ajouter un autre plat ${JOURS[iJour].toLowerCase()} ${r === 'midi' ? 'midi' : 'soir'}`, onClick: () => void ajouter(jour, r) },
                  ]} />
                </>
              )}
            </div>
            {change && !change.haut && change.repas === r && panneauChange}
            </Fragment>
          )
        })}
      </section>

      {/* tout juste composée : on peut revenir en arrière d'un toucher */}
      {annuler && (
        <div key={annuler.t} data-glisse="annuler" className="anim-entre mt-2.5 flex items-center gap-2 rounded-[20px] bg-carte py-2 pl-4 pr-2.5 shadow-carte">
          <Sparkles size={16} strokeWidth={2.4} className="shrink-0 text-teinte-fonce" aria-hidden="true" />
          <span className="min-w-0 flex-1 text-note font-semibold">{annuler.n} plat{annuler.n > 1 ? 's' : ''} posé{annuler.n > 1 ? 's' : ''} dans ta semaine</span>
          <BoutonAnnuler dit={`${annuler.n} plats posés`} duree={REPENTIR_SEMAINE} onClick={() => enGlissant(racine.current, () => (semaine.retirer(annuler.ids), setAnnuler(null)))} />
        </div>
      )}

      {semaine.erreur && <p className="mt-2 px-1 text-note text-[#C0392B]">La semaine n’a pas pu être enregistrée. On réessaie dès que la connexion revient.</p>}

      {/* le bilan de la semaine : combien de repas, le budget, les calories (les pastilles de l'équilibre, poisson,
          légumineuses, viande rouge, légumes, sont retirées : Elisa, 14 déc.) */}
      {bilan.repas > 0 && (
        <div data-glisse="bilan" className="mt-3 rounded-[24px] bg-carte p-4 shadow-carte">
          <p className="mb-2.5 text-[11px] font-extrabold uppercase tracking-[0.1em] text-brume">{menus.some(estBebe) ? 'Bilan familial · hors repas bébé' : 'Bilan de la semaine'}</p>
          <div className="grid grid-cols-3">
            <div className="min-w-0 pr-2">
              <span className="block font-rond text-[22px] font-bold leading-tight">{bilan.repas}</span>
              <span className="mt-0.5 block text-mini font-semibold text-brume">repas</span>
            </div>
            <div className="min-w-0 border-l border-trait px-3">
              {/* (« ≈ 15 € » reste sur une ligne : sur un petit écran le € passait seul dessous) */}
              <span className="block whitespace-nowrap font-rond text-[22px] font-bold leading-tight max-[359px]:text-[19px]">{bilan.budget ? <>≈&nbsp;{euros(bilan.budget, true)}</> : '—'}</span>
              <span className="mt-0.5 block text-mini font-semibold text-brume">estimés</span>
            </div>
            <div className="min-w-0 border-l border-trait pl-3">
              <span className="block font-rond text-[22px] font-bold leading-tight">{bilan.kcal ?? '—'}</span>
              <span className="mt-0.5 block text-mini font-semibold text-brume">kcal par repas</span>
            </div>
          </div>
        </div>
      )}
      {/* une semaine sans aucun plat : Mochi, en toque (Elisa, 27 déc. : « ça fait triste… vérifie ailleurs aussi ») */}
      {semaine.charge && !menus.length && (jours[6] < aujourdHui
        ? <MochiVide key="passee" petit pose="dort" texte="Rien au menu cette semaine-là." />
        : <MochiVide key="libre" petit pose="chef" titre="On mange quoi ?" texte="Touche « Composer » : je te propose des idées pour la semaine." />)}
      {menus.length > 0 && <p data-glisse="astuce" className="mt-4 px-2 text-center text-mini leading-snug text-brume">💡 Reste appuyé sur un plat pour le glisser vers un autre repas.</p>}

      {/* le plat soulevé suit le doigt, et la petite semaine où le lâcher */}
      {glisse && <PlatSouleve glisse={glisse} menus={deux} maintenant={maintenant} jours={joursOuPoser(glisse.m.jour, maintenant).filter(aPortee)} lue={(j) => cote(j).charge} />}
      {versOu && surEcran(
        <DeplacerSheet lot={versOu.lot} restes={versOu.restes} menus={deux} maintenant={maintenant} lue={(j) => cote(j).charge} onClose={() => setVersOu(null)}
          onChoisir={(c) => {
            setVersOu(null)
            // (la feuille d'abord, le jour ensuite : les deux d'un coup, la page remontait tout en haut)
            window.setTimeout(() => (versOu.restes ? garderRestes(versOu.lot[0], c) : allerA(versOu.lot, c)), 0)
          }} />,
      )}

      {/* choisir un plat pour un repas : les recettes par-dessus la semaine (toucher une carte la pose) */}
      {choixPour && surEcran(
        <RecettesPage choix titre={choixPour.remplace ? 'Remplacer par…' : choixPour.complement === 'dessert' ? 'Choisir un dessert' : choixPour.complement === 'entree' ? 'Choisir une entrée' : 'Choisir un plat'} onglet={choixPour.complement} retour="Ma semaine" onClose={() => setChoixPour(null)}
          onChoisir={(r) => {
            if (choixPour.remplace) remplacer(choixPour.remplace, r, choixPour.haut)
            else poser(r, choixPour.jour, choixPour.repas)
            setChoixPour(null)
          }}
        />,
      )}
      {feuille === 'composer' && surEcran(<ComposerSheet prefs={prefs} creneaux={creneaux} onClose={() => setFeuille(null)} onComposer={composerSemaine} onPreferences={() => (setFeuille(null), setQuestions('qui'))} />)}
      {questions && surEcran(
        <QuestionsCuisine key={questions}
          depart={sansPersonnes(prefs)}
          etape={questions === 'parcours' ? undefined : questions}
          premiere={questions === 'parcours' && !menus.length} onClose={() => setQuestions(null)}
          onFini={(p) => {
            const premiere = questions === 'parcours' && !menus.length
            void cuisine.garder(p).catch(() => undefined)
            setQuestions(null)
            // la première fois, les réponses composent tout de suite la semaine
            if (premiere) composerSemaine(p.styles, creneaux, p.batch, avecPersonnes(p, cuisine.fiches))
          }} />,
      )}
      {feuille === 'repas' && surEcran(<CreneauxSheet creneaux={creneaux} onClose={() => setFeuille(null)} onChanger={(c) => (setCreneaux(c), garderCreneaux(fid, c))} />)}
      {feuille === 'courses' && surEcran(
        <CoursesSheet titre="Les courses de la semaine" menus={menus} ages={ages} onClose={() => setFeuille(null)}
          onAjouter={onCourses ? (a) => (setFeuille(null), onCourses(a)) : undefined} />,
      )}
      {coursesDe && onCourses && surEcran(
        <CoursesSheet titre="Les courses du plat" aide={`${recetteDe(coursesDe)?.nom}, pour ${estBebe(coursesDe) ? nbPortions(quantite(coursesDe)) : quantite(coursesDe)}. Décoche ce que tu as déjà.`} menus={[coursesDe]} planning={menus} ages={ages}
          deja={(x) => state.items.some((i) => i.kind === 'course' && !i.done && memeArticle(lireArticle(i.title).nom, x))} onClose={() => setCoursesDe(null)}
          onAjouter={(a) => (noterCoursesEnvoyees(fid, coursesDe.id), setCoursesDe(null), onCourses(a))} />,
      )}
      {feuille === 'batch' && surEcran(
        <BatchSheet planning={menus} session={batch} jourSession={sessionJour} aGarder={aGarder} soirsLibres={soirsLibres} ages={ages} onClose={() => setFeuille(null)} ouvrirRecette={(r, pour) => (setFeuille(null), ouvrirRecette(r, pour))}
          // Nidoo choisit : seulement les repas de semaine encore libres (midi et soir, selon ce qu'on planifie), sans
          // toucher à ce réglage, et on reste sur la page pour voir le plan
          onComposer={() => composerSemaine(prefs.styles, creneauxBatch, true, prefs, true, false)}
          onMarquer={() => (aGarder.forEach((m) => semaine.changer(m.id, { batch: true })), success())}
          onRetirer={(ids) => (ids.forEach((id) => semaine.changer(id, { batch: false, pret: false })), tap())}
          onPret={marquerPret}
          onAjouterPlat={(ids) => (ids.forEach((id) => semaine.changer(id, { batch: true, pret: false })), success())}
          onPortions={(ids, n) => (ids.forEach((id) => semaine.changer(id, { portions: n })), select())}
          onRanger={(ids, ou) => (ids.forEach((id) => semaine.changer(id, { conservation: ou })), select())}
          onCourses={onCourses ? (a) => (setFeuille(null), onCourses(a)) : undefined} />,
      )}
      {ajout && surEcran(
        <AjouterRepasSheet
          titre={`Ajouter au ${ajout.repas === 'midi' ? 'déjeuner' : 'dîner'}`}
          quand={`${jourEnClair(ajout.jour)} · ${LIBELLE_REPAS[ajout.repas].toLowerCase()}`}
          idee={ajout.idee}
          restes={(() => { const x = resteAFinir(deux, ajout); return x ? titreRestes(x) : undefined })()}
          avec={ajout.avec}
          deja={platsDu(menus, ajout.jour, ajout.repas).map((m) => m.titre ?? '')}
          onAvec={(x) => (poser(x, ajout.jour, ajout.repas), setAjout(null))}
          onClose={() => setAjout(null)}
          onEcrire={(t) => (poser(null, ajout.jour, ajout.repas, t), setAjout(null))}
          onRecettes={() => (setChoixPour({ jour: ajout.jour, repas: ajout.repas, complement: ajout.complement }), setAjout(null))}
          onIdee={() => (ajout.idee ? poser(ajout.idee, ajout.jour, ajout.repas) : choc(), setAjout(null))}
        />,
      )}
      {(() => {
        const m = optionsDe ? menus.find((x) => x.id === optionsDe) : undefined
        if (!m) return null
        const r = recetteDe(m)
        const n = quantite(m)
        const seul = estBebe(m) || platsDu(menus, m.jour, m.repas).filter(pourLaFamille).length < 2
        const fini = repasPasse(m, maintenant)
        const fermer = () => setOptionsDe(null)
        const ligne = (icone: React.ReactNode, label: string, go: () => void, rouge = false) => (
          <button key={label} type="button" onClick={() => (fermer(), go())} className={`presse-ligne flex min-h-12 w-full items-center gap-3 px-3.5 text-left text-sous font-semibold ${rouge ? 'text-[#C0392B]' : 'text-encre'}`}>
            <span className={`shrink-0 ${rouge ? '' : 'text-teinte-fonce'}`} aria-hidden="true">{icone}</span>
            {label}
          </button>
        )
        return surEcran(
          <Sheet title={r?.nom ?? m.titre ?? 'Repas'} onClose={fermer}>
            <p className="-mt-1 text-note text-brume">{jourEnClair(m.jour).charAt(0).toUpperCase()}{jourEnClair(m.jour).slice(1)}, {m.repas === 'midi' ? 'le midi' : 'le soir'}</p>
            {/* en haut : pour combien, et le déplacer (avant, « Mettre au déjeuner » le proposait le soir même : Elisa, 17 déc.) */}
            <div className={`mt-3 grid gap-2 ${seul ? '' : 'grid-cols-2 max-[339px]:grid-cols-1'}`}>
              <div hidden={seul} className={`${seul ? '' : 'flex'} min-h-12 items-center justify-between rounded-[16px] bg-carte pl-3.5 pr-1.5 shadow-carte`} role="group" aria-label={`Pour ${n} personne${n > 1 ? 's' : ''}`}>
                <span className="text-note font-bold">Portions</span>
                <span className="flex items-center">
                  <button type="button" disabled={n <= 1} onClick={() => (select(), semaine.changer(m.id, { portions: n - 1 === convivesDu(m) ? null : n - 1 }))} aria-label="Une personne de moins" className="presse grid h-10 w-9 place-items-center text-[18px] font-bold text-brume disabled:opacity-35">−</button>
                  <span className="min-w-[1.25rem] text-center text-sous font-bold tabular-nums" aria-hidden="true">{n}</span>
                  <button type="button" disabled={n >= 12} onClick={() => (select(), semaine.changer(m.id, { portions: n + 1 === convivesDu(m) ? null : n + 1 }))} aria-label="Une personne de plus" className="presse grid h-10 w-9 place-items-center text-[18px] font-bold text-teinte-fonce disabled:opacity-35">+</button>
                </span>
              </div>
              <button type="button" onClick={() => (tap(), fermer(), setVersOu({ lot: [m] }))} className="presse flex min-h-12 items-center justify-center gap-1.5 rounded-[16px] bg-carte px-2 text-note font-bold shadow-carte">
                <CalendarClock size={16} strokeWidth={2.4} className="shrink-0 text-teinte-fonce" aria-hidden="true" /> Déplacer
              </button>
            </div>
            <div className="mt-3 divide-y divide-trait overflow-hidden rounded-[16px] bg-carte shadow-carte">
              {r && ligne(<BookOpen size={18} strokeWidth={2.3} />, 'Voir la recette', () => ouvrirRecette(r, n))}
              {restesDe(m) && ligne(<Refrigerator size={18} strokeWidth={2.3} />, 'Garder les restes', () => setVersOu({ lot: [m], restes: true }))}
              {!fini && ligne(<RefreshCw size={18} strokeWidth={2.3} />, 'Remplacer', () => choisirALaPlace([m]))}
              {r && !estBebe(m) && !fini && ligne(<Sparkles size={18} strokeWidth={2.3} />, 'Prendre une idée de Nidoo', () => changerPlat(m))}
              {r && !fini && onCourses && ligne(<ShoppingBasket size={18} strokeWidth={2.3} />, 'Ajouter aux courses', () => setCoursesDe(m))}
              {r && m.batch && ligne(<Check size={18} strokeWidth={2.6} />, m.pret ? 'Pas encore préparé' : 'C’est préparé', () => marquerPret(menus.filter((x) => x.batch && x.recette === m.recette).map((x) => x.id), !m.pret))}
              {r && !m.batch && ligne(<Check size={18} strokeWidth={2.6} />, m.pret ? 'Revenir à « à faire »' : 'C’est fait', () => (semaine.changer(m.id, { pret: !m.pret }), m.pret ? tap() : success()))}
              {r && !fini && ligne(<CookingPot size={18} strokeWidth={2.3} />, m.batch ? 'Retirer du batch cooking' : 'Ajouter au batch cooking', () => (semaine.changer(m.id, { batch: !m.batch, pret: false }), success()))}
              {ligne(<Trash2 size={18} strokeWidth={2.3} />, 'Retirer du menu', () => window.setTimeout(() => retirerDuMenu(m), 240), true)}
            </div>
          </Sheet>,
        )
      })()}
      {ecrire && surEcran(<EcrireRepasSheet quand={`${jourEnClair(ecrire.jour)}, ${ecrire.repas === 'midi' ? 'le midi' : 'le soir'}`} onClose={() => setEcrire(null)} onEcrire={(t) => (poser(null, ecrire.jour, ecrire.repas, t), setEcrire(null))} />)}
    </div>
  )
}

// ───────── Les feuilles ─────────

const pastille = (on: boolean) =>
  `presse choix-pop flex min-h-[40px] items-center gap-1.5 rounded-full px-3.5 text-note font-semibold transition-[background-color,box-shadow,color] duration-200 ${on ? 'bg-carte text-teinte-fonce shadow-[inset_0_0_0_1.5px_#6840CC]' : 'bg-carte text-encre shadow-[inset_0_0_0_1px_rgba(60,56,82,0.12)]'}`

function ChoixCreneaux({ c, set }: { c: Creneaux; set: (c: Creneaux) => void }) {
  const ligne = (k: keyof Creneaux, label: string) => (
    <button key={k} type="button" aria-pressed={c[k]} onClick={() => (select(), set({ ...c, [k]: !c[k] }))} className={pastille(c[k])}>
      {c[k] && <Check size={14} strokeWidth={3} aria-hidden="true" />}
      {label}
    </button>
  )
  return (
    <div className="flex flex-wrap gap-2">
      {ligne('soirSemaine', 'Soirs en semaine')}
      {ligne('soirWeekend', 'Soirs du week-end')}
      {ligne('midiSemaine', 'Midis en semaine')}
      {ligne('midiWeekend', 'Midis du week-end')}
    </div>
  )
}

function ComposerSheet({ prefs, creneaux: c0, onClose, onComposer, onPreferences }: { prefs: PrefsCuisine; creneaux: Creneaux; onClose: () => void; onComposer: (s: Style[], c: Creneaux, batch: boolean) => void; onPreferences: () => void }) {
  const [styles, setStyles] = useState<Style[]>(prefs.styles)
  const [c, setC] = useState(c0)
  const [batch, setBatch] = useState(prefs.batch)
  const aucun = !c.soirSemaine && !c.soirWeekend && !c.midiSemaine && !c.midiWeekend
  return (
    <Sheet title="Composer ma semaine" onClose={onClose} footer={<Btn disabled={aucun} onClick={() => onComposer(styles, c, batch)}><Sparkles size={18} strokeWidth={2.4} aria-hidden="true" /> Composer</Btn>}>
      <p className="-mt-1 text-note leading-snug text-brume">Nidoo remplit les repas encore vides avec des plats de saison qui conviennent à toute la maison. Tu pourras tout déplacer ou remplacer.</p>
      {/* ce que la maison a demandé (régimes, allergies, aliments évités) : rappelé ici, modifiable */}
      <button type="button" onClick={() => (tap(), onPreferences())} className="presse mt-4 flex min-h-12 w-full items-center gap-2.5 rounded-[14px] bg-carte px-3 py-2 text-left shadow-carte">
        <SlidersHorizontal size={18} strokeWidth={2.4} className="shrink-0 text-teinte-fonce" aria-hidden="true" />
        <span className="min-w-0 flex-1">
          <span className="block text-note font-bold">Nos préférences</span>
          <span className="block text-mini leading-snug text-brume">{prefs.fait ? resume(prefs) : 'Régimes, allergies, aliments à éviter…'}</span>
        </span>
        <ChevronRight size={17} className="shrink-0 text-brume" aria-hidden="true" />
      </button>
      <h3 className="mb-2 mt-5 px-1 text-sous font-bold">Des repas plutôt…</h3>
      <div className="flex flex-wrap gap-2">
        {STYLES_COMPOSER.map((p) => {
          const on = styles.includes(p.key)
          return (
            <button key={p.key} type="button" aria-pressed={on} onClick={() => (select(), setStyles((l) => (on ? l.filter((x) => x !== p.key) : [...l, p.key])))} className={pastille(on)}>
              <span aria-hidden="true">{p.emoji}</span>{p.label}
            </button>
          )
        })}
      </div>
      {styles.length > 0 && <p className="mt-2 px-1 text-mini leading-snug text-brume">{styles.map((k) => STYLES_COMPOSER.find((p) => p.key === k)?.aide).filter(Boolean).join(' · ')}</p>}
      <h3 className="mb-2 mt-5 px-1 text-sous font-bold">Quels repas ?</h3>
      <ChoixCreneaux c={c} set={setC} />
      <div className="mt-5 flex items-center gap-3 rounded-groupe bg-carte p-3.5 shadow-carte">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#FFF1E6] text-[#C2562C]"><CookingPot size={20} strokeWidth={2.3} /></span>
        <span className="min-w-0 flex-1">
          <span className="block text-sous font-bold">Batch cooking</span>
          <span className="block text-note leading-snug text-brume">Cuisine à l’avance. Chaque plat sera servi deux fois au maximum.</span>
        </span>
        <Switch on={batch} onChange={(v) => (select(), setBatch(v))} label="Batch cooking" />
      </div>
    </Sheet>
  )
}

function CreneauxSheet({ creneaux, onClose, onChanger }: { creneaux: Creneaux; onClose: () => void; onChanger: (c: Creneaux) => void }) {
  const [c, setC] = useState(creneaux)
  return (
    <Sheet title="Quels repas planifier ?" onClose={onClose} footer={<Btn onClick={() => (success(), onChanger(c), onClose())}>C’est noté</Btn>}>
      <p className="-mt-1 mb-4 text-note leading-snug text-brume">Les jours n’affichent que ces repas. En semaine, le midi se passe souvent à l’école ou au travail.</p>
      <ChoixCreneaux c={c} set={setC} />
    </Sheet>
  )
}

/** « Ajouter au dîner » : on écrit tout de suite (ou on touche une idée toute faite), on choisit une recette, ou on
 *  prend l'idée de Nidoo, déjà nommée. */
/** Où en est le plat de bébé : « À faire » ou « Prêt », les deux mots sous les yeux et une pastille qui glisse de l'un à
 *  l'autre (Elisa, 22 déc. : « À faire » seul, « on peut pas comprendre qu'il faut cliquer dessus » ; puis « le marquer
 *  prêt n'est pas ui ux »). Prêt, la pastille est verte, avec sa coche. */
function EtatPlat({ nom, pret, changer }: { nom: string; pret: boolean; changer: (pret: boolean) => void }) {
  const cote = (p: boolean) => (
    <button type="button" role="radio" aria-checked={pret === p} onClick={() => pret !== p && changer(p)}
      className={`relative z-10 flex min-h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-1.5 transition-colors duration-200 ${pret !== p ? 'text-encre/60' : p ? 'text-vert-fonce' : 'text-encre'}`}>
      {p && pret && <span className="coche-saut grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full bg-vert-fonce text-white" aria-hidden="true"><Check size={11} strokeWidth={3.8} /></span>}
      {p ? 'Prêt' : 'À faire'}
    </button>
  )
  return (
    <div data-sans-glisser role="radiogroup" aria-label={`Où en est ${nom}`} className="ios-segments relative isolate grid min-w-[132px] flex-1 grid-cols-2 rounded-full p-[2px] text-note font-bold">
      <span className={`absolute bottom-[2px] left-[2px] top-[2px] w-[calc(50%-2px)] rounded-full transition-[transform,background-color] duration-300 motion-reduce:transition-none ${pret ? 'translate-x-full bg-[#CDEBD8]' : 'bg-white dark:bg-carte'} shadow-[0_2px_6px_rgba(29,26,43,0.12)]`} style={{ transitionTimingFunction: 'var(--ressort)' }} aria-hidden="true" />
      {cote(false)}
      {cote(true)}
    </div>
  )
}

function CompteurPortions({ n, nom, changer, bebe = true, clair = false, large = false }: { n: number; nom: string; bebe?: boolean; /** au style des convives d'un repas : deux ronds blancs sur une pastille claire */ clair?: boolean; /** sur toute la largeur */ large?: boolean; changer: (n: number) => void }) {
  const rond = clair ? ROND_COUVERTS : 'presse cible grid h-9 w-9 place-items-center rounded-full disabled:opacity-35'
  const trait = clair ? 14 : 15
  return (
    <span data-sans-glisser role="group" aria-label={`Portions pour ${bebe ? "bébé" : "la famille"} · ${nom}`} className={`inline-flex shrink-0 items-center rounded-full ${clair ? 'bg-white/60 p-1 text-encre dark:bg-carte/60' : `bg-teinte-doux px-0.5 text-teinte-fonce ${large ? 'w-full justify-between' : 'ml-auto'}`}`}>
      <button type="button" className={rond} aria-label={bebe ? "Une portion bébé de moins" : "Une personne de moins"} disabled={n <= 1} onClick={() => changer(n - 1)}><Minus size={trait} strokeWidth={2.8} /></button>
      <span className="min-w-[67px] whitespace-nowrap px-1 text-center text-note font-bold tabular-nums" aria-live="polite">{nbPortions(n)}</span>
      <button type="button" className={rond} aria-label={bebe ? "Une portion bébé de plus" : "Une personne de plus"} disabled={n >= 30} onClick={() => changer(n + 1)}><Plus size={trait} strokeWidth={2.8} /></button>
    </span>
  )
}

function RepasBebeSheet({ quand, retour, onClose, choisir, ecrire }: { quand: string; retour: () => void; onClose: () => void; choisir: (r: Recette) => void; ecrire: (nom: string) => void }) {
  const { api, state } = useHome()
  const { prefs, connue } = useCuisine(api, state.family.id)
  const [age, setAge] = useState<number | null>(null)
  const [nom, setNom] = useState('')
  // Montrer les catégories de la fiche. Pour un âge précis, ne jamais inclure
  // une recette du haut d'une tranche avant l'âge affiché sur la recette.
  const recettes = LES_RECETTES.filter((r) => r.cat === 'bebe' && (!age || (r.age ?? Infinity) <= age))
    .sort((a, b) => age ? (b.age ?? 0) - (a.age ?? 0) : (a.age ?? 0) - (b.age ?? 0))
  const ajouter = () => { if (nom.trim()) ecrire(PREFIXE_BEBE + nom.trim()) }
  return (
    <Sheet title="Pour bébé" onClose={onClose} retour={retour} tall>
      <p className="text-note font-semibold text-brume">{quand} · 1 portion par défaut</p>
      <form className="mt-3 flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); ajouter() }}>
        <input enterKeyHint="done" aria-label="Écrire le plat de bébé" className="h-12 min-w-0 flex-1 rounded-[16px] bg-carte px-3 text-corps shadow-carte" placeholder="Écrire son plat…" value={nom} maxLength={80 - PREFIXE_BEBE.length} onChange={(e) => setNom(e.target.value)} />
        <button type="submit" className="presse min-h-11 rounded-full bg-teinte px-4 text-sous font-bold text-white disabled:opacity-40" disabled={!nom.trim()}>Ajouter</button>
      </form>
      {nom.trim() && <p className="mt-2 text-note text-brume">Sans recette, les ingrédients ne sont pas ajoutés aux courses et les allergies ne sont pas vérifiées.</p>}
      <h3 className="mt-5 font-rond text-corps font-bold">Ou choisir une recette</h3>
      <div role="group" aria-label="Filtrer par âge" className="my-3 grid grid-cols-5 gap-1">
        {[4, 6, 8, 9, 12].map((x) => <button key={x} type="button" aria-pressed={x === age} onClick={() => { select(); setAge(x === age ? null : x) }} className={`presse min-h-10 rounded-[14px] px-0.5 text-mini font-bold tabular-nums ${couleurPuce(x === age, true)}`}>{x} mois{x === 12 ? '+' : ''}</button>)}
      </div>
      {!connue && <p className="mb-2 text-note text-brume">Les allergies de la maison n’ont pas pu être vérifiées.</p>}
      <ul className="divide-y divide-trait rounded-groupe bg-carte px-3 shadow-carte">
        {recettes.map((r) => {
          const avis = avertissement(conflitsDe(r, prefs))
          return (
            <li key={r.id}>
              <button type="button" disabled={!!avis?.grave} onClick={() => choisir(r)} className="presse flex min-h-16 w-full items-center gap-3 py-2.5 text-left">
                <Vignette r={r} taille={46} grand />
                <span className="min-w-0 flex-1">
                  <span className="block text-sous font-bold leading-tight">{r.nom}</span>
                  <span className="text-note text-brume">{r.age && desAge(r.age)}</span>
                  {avis?.grave && <span className="block text-note font-semibold text-[#BF3730]">{avis.texte}</span>}
                </span>
                {!avis?.grave && <Plus size={18} aria-hidden="true" className="shrink-0 text-teinte-fonce" />}
              </button>
            </li>
          )
        })}
      </ul>
    </Sheet>
  )
}

export function AjouterRepasSheet({ titre, quand, idee, generation, restes, avec, deja = [], onAvec, onClose, onEcrire, onRecettes, onIdee }: { titre: string; quand: string; idee: Recette | null; /** sur l’accueil, générer une suggestion sans la poser au menu */ generation?: { disponible: boolean; raison: string }; /** « Restes : … », le plat du repas d'avant */ restes?: string; /** le repas a déjà son plat : une entrée, des desserts pour le compléter */ avec?: Recette[]; /** les mots déjà posés à ce repas (« Pain ») : on ne les repropose pas */ deja?: string[]; onAvec?: (r: Recette) => void; onClose: () => void; onEcrire: (t: string) => void; onRecettes: () => void; onIdee: () => void }) {
  const [t, setT] = useState('')
  const [bebe, setBebe] = useState(false)
  if (bebe && onAvec) return <RepasBebeSheet quand={quand} retour={() => setBebe(false)} onClose={onClose} choisir={onAvec} ecrire={onEcrire} />
  const IDEES = (avec ? ['Salade verte', 'Pain', 'Fromage', 'Yaourt', 'Fruits', 'Compote'] : [restes ?? 'Restes', 'Resto', 'Pizza', 'Chez mamie', 'Sandwichs', 'Soupe et fromage']).filter((x) => !deja.includes(x))
  return (
    <Sheet title={titre} onClose={onClose}>
      <p className="-mt-1 text-note text-brume first-letter:uppercase">{quand}</p>
      {/* les deux façons de choisir d'abord, en grand ; après « ou », les mots tout prêts et le reste (Elisa, 22 déc. :
          « les deux cadres sont à mettre en avant ») */}
      <div className="mt-3 grid grid-cols-2 gap-2.5">
        <button type="button" onClick={() => (tap(), onRecettes())} className="presse flex min-h-[148px] flex-col items-start justify-between gap-3 rounded-[22px] bg-teinte p-4 text-left text-white shadow-[0_10px_22px_-12px_rgba(86,52,194,0.75)]">
          <span className="grid h-12 w-12 place-items-center rounded-[15px] bg-white/18" aria-hidden="true"><BookOpen size={23} strokeWidth={2.3} /></span>
          <span className="text-sous font-bold leading-snug">Choisir une recette<span className="mt-0.5 block text-note font-medium text-white/85">Selon tes préférences</span></span>
        </button>
        <button type="button" disabled={generation ? !generation.disponible : !idee} onClick={() => (tap(), onIdee())} className="presse flex min-h-[148px] flex-col items-start justify-between gap-3 rounded-[22px] bg-carte p-4 text-left shadow-[inset_0_0_0_2px_#B9A6F5] disabled:opacity-50">
          <span className="relative" aria-hidden="true">
            {idee ? <Vignette r={idee} taille={48} grand /> : <span className="grid h-12 w-12 place-items-center rounded-[15px] bg-teinte-doux text-teinte-fonce"><Sparkles size={22} strokeWidth={2.3} /></span>}
            {idee && <span className="absolute -bottom-1.5 -right-1.5 grid h-6 w-6 place-items-center rounded-full bg-teinte text-white ring-2 ring-carte"><Sparkles size={13} strokeWidth={2.6} /></span>}
          </span>
          <span className="min-w-0 max-w-full text-sous font-bold leading-snug">{generation ? 'Générer une idée' : avec ? (idee?.cat === 'entree' ? 'Une idée d’entrée' : idee ? 'Une idée de dessert' : 'Une idée de Nidoo') : 'Une idée de Nidoo'}<span className="mt-0.5 line-clamp-2 block text-note font-semibold text-teinte-fonce">{generation ? (generation.disponible ? 'Selon tes préférences' : generation.raison) : idee ? idee.nom : avec ? 'Le repas est complet' : 'Plus d’idée pour ce repas'}</span></span>
        </button>
      </div>
      {!!avec?.length && (
        <ul className="mt-2.5 space-y-2">
          {avec.map((x) => {
            const rep = reperesSurs(x)
            return (
              <li key={x.id}>
                <button type="button" onClick={() => onAvec?.(x)} aria-label={`Ajouter ${x.cat === 'entree' ? 'une entrée' : 'un dessert'} : ${x.nom}`} className="presse flex w-full items-center gap-3 rounded-[18px] bg-carte p-2 pr-3 text-left shadow-carte">
                  <Vignette r={x} taille={50} grand />
                  <span className="min-w-0 flex-1">
                    <span className="block text-mini font-bold text-teinte-fonce">{x.cat === 'entree' ? 'Entrée' : 'Dessert'}</span>
                    <span className="block text-sous font-bold leading-tight">{x.nom}</span>
                    {rep && <span className="mt-0.5 block text-mini text-brume">{Math.round(rep.kcal)} kcal · {euros(rep.prix)}/pers.</span>}
                  </span>
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-teinte-doux text-teinte-fonce" aria-hidden="true"><Plus size={17} strokeWidth={2.7} /></span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
      <div className="mt-4 flex items-center gap-3 text-note font-semibold text-brume" role="separator">
        <span className="h-px flex-1 bg-encre/12" aria-hidden="true" /> ou <span className="h-px flex-1 bg-encre/12" aria-hidden="true" />
      </div>
      <form className="mt-3 flex items-center gap-2 rounded-[16px] bg-carte p-1.5 shadow-[inset_0_0_0_1px_#E4DFF2] focus-within:shadow-[inset_0_0_0_1.5px_#6840CC]" onSubmit={(e) => { e.preventDefault(); if (t.trim()) onEcrire(t.trim().slice(0, 80)) }}>
        <input value={t} onChange={(e) => setT(e.target.value)} maxLength={80} enterKeyHint="done" placeholder={avec ? 'Salade, fromage, yaourt…' : 'Restes, resto…'} aria-label="Écrire le repas" className="h-10 min-w-0 flex-1 bg-transparent px-2 text-[16px] outline-hidden placeholder:text-brume" />
        <button type="submit" disabled={!t.trim()} className="presse min-h-10 shrink-0 rounded-[12px] bg-teinte px-3.5 text-note font-bold text-white disabled:opacity-40">Ajouter</button>
      </form>
      <div className="mt-2.5 flex flex-wrap gap-2">
        {IDEES.map((x) => <button key={x} type="button" onClick={() => (select(), onEcrire(x))} className={`${pastille(false)} max-w-full`}><span className="shrink-0 text-[16px] leading-none" aria-hidden="true">{emojiDuMot(x)}</span><span className="truncate">{x}</span></button>)}
      </div>
      {onAvec && <button type="button" onClick={() => (select(), setBebe(true))} className="presse mt-3 flex w-full items-center gap-2.5 rounded-[18px] bg-teinte-doux px-3.5 py-3 text-left text-teinte-fonce">
        <Baby size={22} strokeWidth={2.3} aria-hidden="true" />
        <span className="min-w-0 flex-1"><span className="block text-sous font-bold">Pour bébé</span><span className="block text-note">Un plat avec ses propres portions</span></span>
        <ChevronRight size={17} aria-hidden="true" />
      </button>}
    </Sheet>
  )
}

function EcrireRepasSheet({ quand, onClose, onEcrire }: { quand: string; onClose: () => void; onEcrire: (t: string) => void }) {
  const [t, setT] = useState('')
  const IDEES = ['Restes', 'Resto', 'Pizza', 'Chez mamie', 'Sandwichs', 'Soupe et fromage']
  return (
    <Sheet title="Écrire un repas" onClose={onClose} cacherBasAuClavier footer={<Btn disabled={!t.trim()} onClick={() => onEcrire(t.trim().slice(0, 80))}>Ajouter</Btn>}>
      <p className="-mt-1 text-note text-brume">{quand.charAt(0).toUpperCase() + quand.slice(1)}</p>
      <input value={t} onChange={(e) => setT(e.target.value)} maxLength={80} ref={focusSansDefiler} enterKeyHint="done" placeholder="Restes de dimanche, resto…" aria-label="Le repas"
        onKeyDown={(e) => { if (e.key === 'Enter' && t.trim()) onEcrire(t.trim()) }}
        className="mt-3 h-12 w-full rounded-[14px] bg-carte px-3.5 text-[16px] shadow-carte outline-hidden placeholder:text-brume" />
      <div className="mt-3 flex flex-wrap gap-2">
        {IDEES.map((x) => <button key={x} type="button" onClick={() => (select(), onEcrire(x))} className={pastille(false)}>{x}</button>)}
      </div>
    </Sheet>
  )
}

/** « Sans soja, arachides » et « +2 » (Elisa, 15 déc. : « améliore le +2, et le mettre pour sans champignons et tout ») :
 *  les premiers noms, entiers (avant, « aubergine … » cachait le compte), puis une petite bulle avec ce qui reste.
 *  Toucher la bulle déplie tous les noms ; toucher les noms ouvre la question, pour les modifier. */
function PastilleSans({ quoi, noms, alerte = false, icone, onModifier }: { quoi: string; noms: string[]; alerte?: boolean; icone?: React.ReactNode; onModifier: () => void }) {
  const boite = useRef<HTMLSpanElement>(null)
  const [tout, setTout] = useState(false)
  // deux noms s'ils tiennent, sinon un seul
  const vus = noms.length > 1 && `${noms[0]}, ${noms[1]}`.length <= 24 ? 2 : 1
  const reste = noms.slice(vus)
  const deplier = () => {
    select()
    setTout(!tout)
    // dépliée, la pastille vient se caler à gauche : on lit les noms depuis le début
    const caler = () => {
      const el = boite.current, rang = el?.parentElement
      if (el && rang) rang.scrollTo({ left: rang.scrollLeft + el.getBoundingClientRect().left - rang.getBoundingClientRect().left - 20, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    }
    if (tout) return
    caler()
    // en bout de ligne, il n'y a la place qu'une fois les noms dépliés
    window.setTimeout(caler, 330)
  }
  return (
    <span ref={boite} className={`flex min-h-9 shrink-0 items-center rounded-full text-note font-semibold ${alerte ? 'bg-[#FDECEA] text-[#B03A2E]' : 'bg-carte text-encre shadow-[inset_0_0_0_1px_rgba(60,56,82,0.12)]'}`}>
      <button type="button" onClick={() => (select(), onModifier())} aria-label={`${quoi} : sans ${noms.join(', ')}. Modifier`} className={`presse flex min-h-9 items-center gap-1.5 whitespace-nowrap pl-3 ${reste.length ? 'pr-0.5' : 'pr-3'}`}>
        {icone}
        <span className="flex">
          <span className={tout ? '' : 'max-w-[220px] truncate'}>Sans {noms.slice(0, vus).join(', ')}</span>
          {reste.length > 0 && (
            <span className="grid transition-[grid-template-columns] duration-300 ease-out motion-reduce:transition-none" style={{ gridTemplateColumns: tout ? '1fr' : '0fr' }}>
              <span className="overflow-hidden whitespace-pre">, {reste.join(', ')}</span>
            </span>
          )}
        </span>
      </button>
      {reste.length > 0 && (
        <button type="button" onClick={deplier} aria-expanded={tout} aria-label={tout ? 'Réduire' : `Voir aussi : ${reste.join(', ')}`} className="presse flex min-h-9 items-center pl-1 pr-[7px]">
          <span className={`grid h-[23px] min-w-[23px] place-items-center rounded-full px-[6px] text-[12px] font-extrabold tabular-nums leading-none ${alerte ? 'bg-[#B03A2E] text-white' : 'bg-teinte-doux text-teinte-fonce'}`}>
            {tout ? <ChevronLeft size={13} strokeWidth={3.2} aria-hidden="true" /> : `+${reste.length}`}
          </span>
        </button>
      )}
    </span>
  )
}

/** Les courses d'un ensemble de plats, additionnées : ce qu'il faut acheter (coché), ce qu'on a sûrement (à part).
 *  `deja` : un article qui est dans la liste ; il n'est pas coché d'office, et il le dit. */
export function CoursesSheet({ titre, aide = 'Tous les plats additionnés, aux formats du magasin.', menus, planning = menus, ages, deja, onClose, onAjouter }: { titre: string; aide?: string; planning?: Menu[]; deja?: (nom: string) => boolean; menus: Menu[]; ages: Ages; onClose: () => void; onAjouter?: (a: { nom: string; qte: string }[]) => void }) {
  const lignes = useMemo(() => coursesDeLaSemaine(menus, ages, planning), [menus, ages, planning])
  const [coches, setCoches] = useState<string[]>(() => lignes.filter((l) => l.coche && !deja?.(l.nom)).map((l) => l.nom))
  const n = coches.length
  // (la liste de courses arrive juste après, avec toutes ses images)
  useIconesPretes(lignes.map((l) => l.nom))
  const ligne = (l: (typeof lignes)[number]) => {
    const on = coches.includes(l.nom)
    return (
      <button key={l.nom} type="button" role="checkbox" aria-checked={on} onClick={() => (select(), setCoches((c) => (on ? c.filter((x) => x !== l.nom) : [...c, l.nom])))}
        className="presse flex min-h-12 w-full items-center gap-3 border-b border-trait px-1 text-left last:border-0">
        <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full ${on ? 'bg-teinte text-white' : 'ring-[1.5px] ring-inset ring-pale'}`}>{on && <Check size={14} strokeWidth={3} />}</span>
        <span className="min-w-0 flex-1 text-sous font-semibold">{l.nom}{deja?.(l.nom) && <span className="block text-mini font-medium text-brume">Déjà dans la liste</span>}</span>
        {(l.achat || l.qte) && <span className="shrink-0 text-note text-brume">{l.achat || l.qte}</span>}
      </button>
    )
  }
  const aAcheter = lignes.filter((l) => !l.placard)
  const placard = lignes.filter((l) => l.placard)
  return (
    <Sheet title={titre} onClose={onClose} tall
      footer={onAjouter ? <Btn disabled={!n} onClick={() => onAjouter(lignes.filter((l) => coches.includes(l.nom)).map((l) => ({ nom: l.nom, qte: l.qte })))}>Ajouter {n} article{n > 1 ? 's' : ''} à la liste</Btn> : undefined}>
      <p className="-mt-1 text-note leading-snug text-brume">{aide}</p>
      <div className="mt-3 rounded-groupe bg-carte px-3 shadow-carte">{aAcheter.map(ligne)}</div>
      {placard.length > 0 && (
        <>
          <h3 className="mb-1 mt-5 px-1 text-sous font-bold">Sûrement dans le placard</h3>
          <div className="rounded-groupe bg-carte px-3 shadow-carte">{placard.map(ligne)}</div>
        </>
      )}
    </Sheet>
  )
}

/** Une étape du batch cooking : son numéro, son titre, ce qu'il y a à faire. Toujours un numéro, jamais une coche
 *  (Elisa, 16 déc. : « enlève le truc vert, je veux que des étapes »). */
function EtapeBatch({ n, titre, etat, dernier = false, children }: { n: number; titre: string; etat: 'ici' | 'apres'; dernier?: boolean; children: React.ReactNode }) {
  return (
    <li data-etape-batch={n} className={`relative flex scroll-mt-14 gap-2.5 ${dernier ? '' : 'pb-5'}`}>
      {!dernier && <span className="absolute bottom-0 left-[15px] top-9 w-[2px] rounded-full bg-trait" aria-hidden="true" />}
      <span className={`relative grid h-8 w-8 shrink-0 place-items-center rounded-full text-[14px] font-bold ${etat === 'ici' ? 'bg-teinte text-white' : 'bg-neutre text-brume'}`} aria-hidden="true">{n}</span>
      <div className={`min-w-0 flex-1 ${etat === 'apres' ? 'opacity-50' : ''}`}>
        <h3 className="pt-[5px] font-rond text-[17px] font-bold leading-tight"><span className="sr-only">Étape {n} : </span>{titre}</h3>
        {children}
      </div>
    </li>
  )
}

/** Le batch cooking, pas à pas (Elisa, 14 déc. : « la page n'est pas top, on ne comprend pas ce qu'il faut faire ») :
 *  1. choisir les plats à cuisiner d'avance, 2. faire les courses, 3. cuisiner (dans quel ordre, en combien de temps),
 *  4. ranger (frigo ou congélateur, selon le jour où on mange le plat) et réchauffer. Tant qu'aucun plat n'est choisi,
 *  les étapes suivantes se voient déjà, en pâle : on sait où on va. */
// Elisa, 16 déc. : plus de mode cuisine ni de minuteurs ici (« juste le temps de préparation, pas comme si c'était un
// chrono »), dans quel ordre s'y prendre (« en premier… »), et « Terminé » en bas. La recette pas à pas reste dans sa fiche.
function BatchSheet({ planning, session, jourSession, aGarder, soirsLibres, ages, onClose, ouvrirRecette, onComposer, onMarquer, onRetirer, onPret, onAjouterPlat, onPortions, onCourses, onRanger }: { planning: Menu[]; session: ReturnType<typeof sessionBatch>; jourSession: string; aGarder: Menu[]; soirsLibres: number; ages: Ages; onClose: () => void; ouvrirRecette: (r: Recette, pour?: number) => void; onComposer: () => void; onMarquer: () => void; onRetirer: (ids: string[]) => void; /** des plats sont cuisinés (ou finalement pas) */ onPret: (ids: string[], pret: boolean) => void; /** un plat de la semaine qui se garde rejoint le batch */ onAjouterPlat: (ids: string[]) => void; /** pour combien, à chaque repas de ce plat */ onPortions: (ids: string[], n: number) => void; /** les articles choisis partent dans la liste de courses */ onCourses?: (a: { nom: string; qte: string }[]) => void; /** frigo ou congélateur, pour les repas de ce plat */ onRanger: (ids: string[], ou: 'frigo' | 'congelateur') => void }) {
  const [courses, setCourses] = useState(false)
  // les quatre pastilles du haut : où l'on en est, et un toucher y mène
  const [phase, setPhase] = useState<1 | 2 | 3 | 4>(1)
  const corps = useRef<HTMLOListElement>(null)
  const aller = (n: 1 | 2 | 3 | 4) => {
    select()
    setPhase(n)
    corps.current?.querySelector(`[data-etape-batch="${n}"]`)?.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }
  const [ajoutPlat, setAjoutPlat] = useState(false)
  const choisis = session.etapes.length > 0
  const repasBatch = session.etapes.flatMap((e) => e.repas)
  // un plat est prêt quand tous ses repas sont cochés ; la session est finie quand tous les plats le sont
  const pretDe = (e: (typeof session.etapes)[number]) => e.repas.every((m) => m.pret)
  const nPrets = session.etapes.filter(pretDe).length
  const toutPret = choisis && nPrets === session.etapes.length
  const articles = coursesDeLaSemaine(repasBatch, ages, planning).filter((l) => !l.placard).length
  const aujourdHui = isoJour(new Date())
  const nomJour = (j: string) => JOURS[(dateDe(j).getDay() + 6) % 7].toLowerCase()
  // (une session déjà passée n'a plus de date : « Cuisine dimanche 13 », un mercredi 16, ne veut rien dire)
  const quand = jourSession < aujourdHui ? '' : jourSession === aujourdHui ? 'aujourd’hui' : jourSession === isoJour(plusJours(new Date(), 1)) ? 'demain' : `${nomJour(jourSession)} ${dateDe(jourSession).getDate()}`
  const jours = (l: Menu[]) => [...new Set(l.map((m) => m.jour))].sort().map(nomJour)
  const liste = (l: string[]) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} et ${l[l.length - 1]}` : l[0] ?? '')
  // les boîtes à ranger : un plat, et ses jours selon où Nidoo les met en ouvrant la feuille. Le partage ne suit pas ce
  // qu'on touche ensuite : choisir « Congélo » ne fait pas bouger les lignes
  const places = useRef({ jour: jourSession, de: new Map<string, boolean>() })
  if (places.current.jour !== jourSession) places.current = { jour: jourSession, de: new Map() }
  for (const m of repasBatch) if (!places.current.de.has(m.id)) places.current.de.set(m.id, session.congeler.includes(m))
  const boites = session.etapes.flatMap((e) => e.recette.cat === 'bebe'
    ? e.repas.map((m) => ({ e, cleBoite: m.id, repas: [m] }))
    : [false, true].map((gelees) => ({ e, cleBoite: String(gelees), repas: e.repas.filter((m) => places.current.de.get(m.id) === gelees) })).filter((b) => b.repas.length))
  const peutChoisir = soirsLibres >= 2
  const peutMarquer = aGarder.length >= 1
  // les plats de la semaine qui se gardent, pas encore dans le batch : un par recette
  const aAjouter = [...new Map(aGarder.filter((m) => m.recette).map((m) => [m.recette!, aGarder.filter((x) => x.recette === m.recette)])).values()]
  const petits = session.etapes.filter((e) => e.recette.cat === 'bebe').reduce((n, e) => n + e.portions, 0)
  const grands = session.etapes.reduce((n, e) => n + e.portions, 0) - petits
  const avance = choisis ? Math.round((nPrets / session.etapes.length) * 100) : 0
  // le bouton du bas : « Terminé », toujours (chaque étape a déjà son bouton ; ce qu'on a coché est gardé)
  const action = choisis
    ? <Btn onClick={() => (tap(), onClose())}><Check size={18} strokeWidth={2.8} aria-hidden="true" /> Terminé</Btn>
    : peutChoisir
      ? <Btn onClick={onComposer}><Sparkles size={18} strokeWidth={2.4} aria-hidden="true" /> Nidoo choisit mes plats</Btn>
      : peutMarquer
        ? <Btn onClick={onMarquer}><CookingPot size={18} strokeWidth={2.4} aria-hidden="true" /> Préparer {aGarder.length > 1 ? `ces ${aGarder.length} plats` : 'ce plat'} d’avance</Btn>
        : undefined
  return (
    <>
      <Sheet title="Batch cooking" onClose={onClose} tall footer={action}>
        {/* l'avancée de la session en anneau (les plats cuisinés), et ce qu'elle demande (maquette d'Elisa, 14 déc.) */}
        <div className="-mt-1 flex items-center gap-3.5 rounded-groupe bg-[#FFF5EF] p-3.5">
          {choisis ? (
            <span className="relative grid h-14 w-14 shrink-0 place-items-center" role="img" aria-label={`${nPrets} plat${nPrets > 1 ? 's' : ''} cuisiné${nPrets > 1 ? 's' : ''} sur ${session.etapes.length}`}>
              <svg className="h-14 w-14 -rotate-90" viewBox="0 0 56 56" aria-hidden="true">
                <circle cx="28" cy="28" r="23" fill="none" stroke="#FFE3D2" strokeWidth="5" />
                <circle cx="28" cy="28" r="23" fill="none" stroke={toutPret ? '#2E9E6B' : '#C2562C'} strokeWidth="5" strokeLinecap="round" strokeDasharray={2 * Math.PI * 23} strokeDashoffset={2 * Math.PI * 23 * (1 - avance / 100)} className="transition-[stroke-dashoffset] duration-500" />
              </svg>
              <span className={`absolute text-[12px] font-extrabold tabular-nums ${toutPret ? 'text-[#1E7A4C]' : 'text-[#A2552F]'}`} aria-hidden="true">{avance} %</span>
            </span>
          ) : (
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#FFE3D2] text-[#C2562C]" aria-hidden="true"><CookingPot size={22} strokeWidth={2.3} /></span>
          )}
          <p className="min-w-0 flex-1 text-sous font-bold leading-snug text-[#7A3A1D]">
            {choisis ? `${nPrets} plat${nPrets > 1 ? 's' : ''} préparé${nPrets > 1 ? 's' : ''} sur ${session.etapes.length}` : 'Prépare tes repas à l’avance'}
            {choisis && <span className="mt-0.5 block text-note font-semibold text-[#914522]">{[grands && nbPortions(grands) + (petits ? ' pour la famille' : ''), petits && nbPortions(petits) + ' pour bébé'].filter(Boolean).join(' · ')}</span>}
          </p>
        </div>

        {/* les quatre étapes en pastilles : un toucher y mène */}
        {choisis && (
          <div className="sticky top-0 z-10 mt-3 grid grid-cols-4 gap-0.5 rounded-[16px] bg-carte p-1 shadow-carte" role="group" aria-label="Les étapes du batch">
            {([[1, 'Plats'], [2, 'Courses'], [3, 'Cuisine'], [4, 'Boîtes']] as const).map(([n, label]) => (
              <button key={n} type="button" onClick={() => aller(n)} aria-pressed={phase === n} className={`presse min-h-9 rounded-[12px] px-0.5 text-[12.5px] font-bold transition-colors duration-200 ${phase === n ? 'bg-teinte text-white' : 'text-brume'}`}>
                {label}
              </button>
            ))}
          </div>
        )}

        <ol ref={corps} className="mt-5">
          <EtapeBatch n={1} titre="Plats à préparer" etat="ici">
            {choisis ? (
              <ul className="mt-2 space-y-1.5">
                {session.etapes.map((e) => (
                  <li key={e.recette.id} className="flex flex-wrap items-center gap-1 rounded-[14px] bg-carte p-2 shadow-carte">
                    <button type="button" onClick={() => (tap(), ouvrirRecette(e.recette, e.portions))} className="presse flex min-w-0 flex-1 items-center gap-2.5 text-left">
                      <Vignette r={e.recette} taille={42} />
                      <span className="min-w-0 flex-1">
                        <span className="line-clamp-2 text-sous font-bold leading-snug">{e.recette.nom}</span>
                        <span className="block text-mini leading-snug text-brume">{e.recette.cat === 'bebe' ? 'Pour bébé' : 'Pour la famille'}{e.repas.length > 1 && ` · ${nbPortions(e.portions)} en tout`}</span>
                      </span>
                    </button>
                    <button type="button" onClick={() => onRetirer(e.repas.map((m) => m.id))} aria-label={`Ne plus préparer d’avance : ${e.recette.nom}`} className="presse grid h-10 w-8 shrink-0 place-items-center rounded-full text-brume">
                      <X size={17} strokeWidth={2.5} />
                    </button>
                    {e.repas.map((m) => (
                      <div key={m.id} className="mt-1 flex w-full flex-wrap items-center justify-between gap-1 border-t border-trait pt-2">
                        <span className="text-note font-semibold text-teinte-fonce">{nomJour(m.jour)} {m.repas}</span>
                        <CompteurPortions bebe={e.recette.cat === 'bebe'} nom={`${e.recette.nom} · ${nomJour(m.jour)} ${m.repas}`} n={portionsDe(m, nombreAuRepas(planning, m, ages))} changer={(n) => onPortions([m.id], n)} />
                      </div>
                    ))}
                  </li>
                ))}
                {/* les autres plats de la semaine qui se gardent : à ajouter au batch, un par un */}
                {aAjouter.length > 0 && (
                  <li>
                    {!ajoutPlat ? (
                      <button type="button" onClick={() => (tap(), setAjoutPlat(true))} className="presse flex min-h-11 w-full items-center justify-center gap-1.5 rounded-[14px] border-[1.5px] border-dashed border-[#CFC4EC] text-note font-bold text-teinte-fonce">
                        <Plus size={15} strokeWidth={2.8} aria-hidden="true" /> Ajouter un plat de la semaine ({aAjouter.length})
                      </button>
                    ) : (
                      <div className="anim-fondu space-y-1.5 rounded-[14px] bg-teinte-doux p-2">
                        {aAjouter.map((l) => {
                          const r = recetteDe(l[0])
                          return r && (
                            <button key={r.id} type="button" onClick={() => (onAjouterPlat(l.map((m) => m.id)), aAjouter.length === 1 && setAjoutPlat(false))} className="presse flex min-h-11 w-full items-center gap-2.5 rounded-[12px] bg-carte px-2 py-1.5 text-left">
                              <Vignette r={r} taille={34} />
                              <span className="min-w-0 flex-1 truncate text-note font-bold">{r.cat === 'bebe' && 'Bébé · '}{r.nom}<span className="block truncate font-medium text-brume">{liste(jours(l))}</span></span>
                              <span className="flex shrink-0 items-center gap-0.5 text-note font-bold text-teinte-fonce"><Plus size={14} strokeWidth={2.8} aria-hidden="true" /> Ajouter</span>
                            </button>
                          )
                        })}
                      </div>
                    )}
                  </li>
                )}
              </ul>
            ) : (
              <>
                <p className="mt-1 text-note leading-snug text-brume">Choisis ce que tu veux préparer en avance pour la semaine.</p>
                <div className="mt-2.5 space-y-2">
                  {peutChoisir && (
                    <button type="button" onClick={onComposer} className="presse flex min-h-12 w-full items-center gap-2.5 rounded-[14px] bg-teinte-doux px-3 py-2 text-left">
                      <Sparkles size={18} strokeWidth={2.4} className="shrink-0 text-teinte-fonce" aria-hidden="true" />
                      <span className="min-w-0 flex-1 text-note font-bold text-teinte-fonce">Nidoo choisit pour moi<span className="block font-medium text-brume">Pour tes {soirsLibres} repas de semaine encore libres</span></span>
                    </button>
                  )}
                  {peutMarquer && (
                    <button type="button" onClick={onMarquer} className="presse flex min-h-12 w-full items-center gap-2.5 rounded-[14px] bg-neutre px-3 py-2 text-left">
                      <CookingPot size={18} strokeWidth={2.4} className="shrink-0 text-[#C2562C]" aria-hidden="true" />
                      <span className="min-w-0 flex-1 text-note font-bold">Prendre {aGarder.length > 1 ? `mes ${aGarder.length} plats qui se gardent` : 'mon plat qui se garde'}<span className="block font-medium text-brume">{[...new Set(aGarder.map((m) => recetteDe(m)?.nom))].slice(0, 2).join(', ')}{new Set(aGarder.map((m) => m.recette)).size > 2 ? '…' : ''}</span></span>
                    </button>
                  )}
                  {!peutChoisir && !peutMarquer && <p className="rounded-[14px] bg-neutre px-3 py-2.5 text-note leading-snug">Ta semaine n’a pas de soir libre ni de plat qui se garde. Libère deux soirs, ou ouvre les options d’un plat (les trois points) et choisis « Le préparer en batch cooking ».</p>}
                </div>
              </>
            )}
          </EtapeBatch>

          <EtapeBatch n={2} titre="Liste de courses" etat={choisis ? 'ici' : 'apres'}>
            <p className="mt-1 text-note leading-snug text-brume">{choisis ? `${articles} article${articles > 1 ? 's' : ''} pour ces plats, aux bonnes quantités.` : 'La liste de tous les plats, additionnée.'}</p>
            {choisis && (
              <button type="button" onClick={() => (tap(), setPhase(2), setCourses(true))} className="presse mt-2 flex min-h-10 items-center gap-1.5 rounded-full bg-teinte-doux px-3.5 text-note font-bold text-teinte-fonce">
                <ShoppingBasket size={15} strokeWidth={2.6} aria-hidden="true" /> Vérifier la liste
              </button>
            )}
          </EtapeBatch>

          <EtapeBatch n={3} titre={toutPret ? 'Tout est cuisiné' : choisis ? `Cuisine${quand && ` ${quand}`}` : 'Cuisine le dimanche'} etat={choisis ? 'ici' : 'apres'}>
            {choisis ? (
              <>
                <p className="mt-1 text-note leading-snug text-brume">{toutPret ? 'Bravo. Touche un plat s’il n’est finalement pas fait.' : session.etapes.length > 1 ? `${duree(session.total)} en tout, dans cet ordre. Touche un plat quand il est cuisiné.` : `${duree(session.total)} en tout. Touche le plat quand il est cuisiné.`}</p>
                {/* chaque plat se coche quand il est cuisiné (Elisa, 14 déc. : « comment signifier qu'on a fini la
                    préparation ? ») : la coche vaut pour tous les soirs où on le sert, et pour toute la famille */}
                <ol className="mt-2 space-y-1.5">
                  {session.etapes.map((e, i) => {
                    const pret = pretDe(e)
                    return (
                      <li key={e.recette.id} className={`flex items-center rounded-[14px] transition-colors duration-200 ${pret ? 'bg-[#E8F6EE]' : 'bg-carte shadow-carte'}`}>
                        <button type="button" role="checkbox" aria-checked={pret} onClick={() => onPret(e.repas.map((m) => m.id), !pret)} className="presse flex min-h-12 min-w-0 flex-1 items-center gap-2.5 rounded-[14px] px-2.5 py-2 text-left">
                          <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-[12px] font-bold transition-colors duration-200 ${pret ? 'bg-[#2E9E6B] text-white' : 'text-encre shadow-[inset_0_0_0_2px_rgba(60,56,82,0.22)]'}`} aria-hidden="true">
                            {pret && <Check key="ok" size={14} strokeWidth={3.4} className="icone-saute" />}
                          </span>
                          <span className="min-w-0 flex-1 text-note leading-snug">
                            {!pret && session.etapes.length > 1 && <span className="block text-mini font-bold text-teinte-fonce">{i === 0 ? 'En premier' : i === session.etapes.length - 1 && i > 1 ? 'Pour finir' : 'Ensuite'}</span>}
                            <span className={`block font-bold ${pret ? 'text-[#1E7A4C]' : ''}`}>{e.recette.nom}</span>
                            <span className="block text-brume">
                              {e.recette.cat === 'bebe' && `Bébé · ${nbPortions(e.portions)} · `}{pret ? 'Cuisiné' : e.passif >= 30 ? `${duree(e.actif)} de préparation, puis ${duree(e.passif)} ${e.genre === 'four' ? 'au four' : 'de cuisson'}` : `${duree(e.actif)} de préparation`}
                            </span>
                          </span>
                        </button>
                      </li>
                    )
                  })}
                </ol>
              </>
            ) : (
              <p className="mt-1 text-note leading-snug text-brume">Environ deux heures. Nidoo te donne l’ordre : ce qui cuit longtemps d’abord.</p>
            )}
          </EtapeBatch>

          <EtapeBatch n={4} titre="Conservation" etat={choisis ? 'ici' : 'apres'} dernier>
            {choisis ? (
              <div className="mt-2 text-note leading-snug">
                {/* frigo ou congélateur, boîte par boîte (Elisa, 14 déc.) : au départ, le choix de Nidoo d'après le jour où on
                    mange le plat. Un plat servi lundi et vendredi a deux lignes : avant, une seule pour les deux, et aucun
                    des deux boutons n'était choisi (Elisa, 16 déc. : « ça bugge ») */}
                <ul className="space-y-1.5">
                  {boites.map(({ e, repas, cleBoite }) => {
                    const gele = repas.some((m) => session.congeler.includes(m))
                    const bebe = e.recette.cat === 'bebe'
                    const loin = repas.some((m) => m.jour > (bebe ? jourSession : session.limite))
                    return (
                      <li key={e.recette.id + cleBoite} className="rounded-[14px] bg-carte py-1.5 pl-3 pr-1.5 shadow-carte">
                        <div className="flex min-h-10 flex-col items-stretch gap-2 py-1.5 pr-1.5">
                          <span className="min-w-0 flex-1">
                            <span className="line-clamp-2 font-bold">{e.recette.nom}</span>
                            <span className="block text-mini text-brume">{bebe && `Bébé · ${nbPortions(repas.reduce((n, m) => n + portionsDe(m, 1), 0))} · `}{liste(jours(repas))}{bebe && ` ${repas[0].repas}`}</span>
                          </span>
                          <span className="grid shrink-0 grid-cols-2 rounded-full bg-fond p-0.5 text-mini font-bold" role="radiogroup" aria-label={`Où ranger ${e.recette.nom}, ${liste(jours(repas))}${bebe ? ' ' + repas[0].repas : ''}`}>
                            {([['frigo', 'Frigo'], ['congelateur', 'Congélo']] as const).map(([k, label]) => {
                              const on = (k === 'congelateur') === gele
                              return (
                                <button key={k} type="button" role="radio" aria-checked={on} onClick={() => !on && onRanger(repas.map((m) => m.id), k)}
                                  className={`presse flex min-h-9 items-center justify-center rounded-full px-3 transition-colors duration-200 ${on ? (k === 'frigo' ? 'bg-teinte text-white' : 'bg-[#4B45B5] text-white') : 'text-brume'}`}>
                                  {label}
                                </button>
                              )
                            })}
                          </span>
                        </div>
                        {loin && !gele && <p className="pb-1 text-mini font-semibold text-peche-fonce">{bebe ? 'Vérifie le délai avant le repas. Pour une purée maison, 24 h maximum au frais.' : 'Plus de 3 jours au frigo. Prévois le congélateur.'}</p>}
                      </li>
                    )
                  })}
                </ul>
                <div className="mt-3 space-y-1.5">
                  {petits > 0 && <p className="rounded-[14px] bg-teinte-doux p-3 text-teinte-fonce"><strong>Pour bébé</strong> · Garde la purée maison 24 h maximum au réfrigérateur, dans une boîte hermétique. Date chaque portion.</p>}
                  {grands > 0 && <p><strong>Pour la famille</strong> · Au réfrigérateur, 3 jours au plus dans des boîtes fermées.</p>}
                </div>
              </div>
            ) : (
              <p className="mt-1 text-note leading-snug text-brume">Frigo ou congélateur : Nidoo te dit où va chaque plat, selon le jour où tu le manges.</p>
            )}
          </EtapeBatch>
        </ol>
      </Sheet>
      {courses && <CoursesSheet titre="Les courses du batch" menus={repasBatch} planning={planning} ages={ages} onClose={() => setCourses(false)} onAjouter={onCourses ? (a) => (setCourses(false), onCourses(a)) : undefined} />}
    </>
  )
}

// ───────── Planifier une recette (depuis sa fiche) ─────────

/** « Planifier » sur une fiche : le jour (cette semaine ou la suivante), le midi ou le soir, pour combien. */
export function PlanifierSheet({ recette, onClose }: { recette: Recette; onClose: () => void }) {
  const { state, api } = useHome()
  const { prefs: brutes } = useCuisine(api, state.family.id)
  const { prefs, ages, absents } = useTablee(brutes, useConvives())
  const maintenant = useMaintenant()
  // le premier jour où il reste un repas à prendre (tard le soir, demain ; le dimanche soir, la semaine d'après)
  const ouvert = isoJour(premierJourOuvert(maintenant))
  const [semaine, setSemaine] = useState<0 | 1>(() => (ouvert > isoJour(plusJours(lundiDe(), 6)) ? 1 : 0))
  const debut = plusJours(lundiDe(), semaine * 7)
  const jours = Array.from({ length: 7 }, (_, i) => isoJour(plusJours(debut, i)))
  const [jour, setJour] = useState(ouvert)
  const [choisiRepas, setRepas] = useState<Repas>('soir')
  // le déjeuner d'aujourd'hui ne se prévoit plus une fois passé
  const midiPasse = repasPasse({ jour, repas: 'midi' }, maintenant)
  const repas: Repas = midiPasse ? 'soir' : choisiRepas
  const bebe = recette.cat === 'bebe'
  // ceux qui sont là à ce repas, tant qu'on n'a pas réglé le nombre soi-même
  const personnes = Math.max(1, ages({ jour, repas }).length), partis = bebe ? [] : absents({ jour, repas })
  const [reglees, setPortions] = useState<number | null>(null)
  const portions = reglees ?? (bebe ? 1 : personnes)
  const [fait, setFait] = useState(false)
  const [sauvegarde, setSauvegarde] = useState(false)
  const [echec, setEchec] = useState(false)
  const avis = bebe && avertissement(conflitsDe(recette, prefs))
  useEffect(() => {
    if (!jours.includes(jour)) setJour(jours.find((j) => j >= ouvert) ?? jours[0])
  }, [semaine]) // eslint-disable-line react-hooks/exhaustive-deps
  const planifier = async () => {
    if (fait || sauvegarde) return
    setSauvegarde(true)
    setEchec(false)
    try {
      const deja = await api.menus(state.family.id, jour, jour)
      const ordre = Math.max(-1, ...deja.filter((m) => m.repas === repas).map((m) => m.ordre)) + 1
      await api.poserMenus(state.family.id, [{ id: idMenu(), family_id: state.family.id, jour, repas, recette: recette.id, titre: null, ordre, portions: !bebe && portions === personnes ? null : portions, batch: false, added_by: state.me.id }])
      success()
      setFait(true)
      window.dispatchEvent(new Event(EVT_MENUS))
      window.setTimeout(onClose, 750)
    } catch {
      choc()
      setEchec(true)
    } finally {
      setSauvegarde(false)
    }
  }
  const d = dateDe(jour)
  return surEcran(
    <Sheet title={bebe ? 'Planifier pour bébé' : 'Planifier'} onClose={onClose}
      footer={<Btn onClick={() => void planifier()} disabled={fait || sauvegarde || !!(avis && avis.grave)}>{fait ? <><Check size={18} strokeWidth={3} aria-hidden="true" /> Dans le menu</> : <><CalendarPlus size={18} strokeWidth={2.4} aria-hidden="true" /> {`${JOURS[(d.getDay() + 6) % 7]} ${repas === 'midi' ? 'midi' : 'soir'}`}</>}</Btn>}>
      <div className="-mt-1 flex items-center gap-2.5">
        <Vignette r={recette} taille={42} />
        <p className="min-w-0 flex-1 text-sous font-bold leading-snug">{recette.nom}{bebe && recette.age && <span className="block text-note text-brume">{desAge(recette.age)}</span>}</p>
      </div>
      <div className="mt-4">
        <Segments value={String(semaine) as '0' | '1'} onChange={(v) => (select(), setSemaine(Number(v) as 0 | 1))} options={[{ key: '0', label: 'Cette semaine' }, { key: '1', label: 'La suivante' }]} />
      </div>
      {avis && avis.grave && <p role="alert" className="mt-2 text-note font-bold text-[#BF3730]">{avis.texte}</p>}
      {echec && <p role="alert" className="mt-2 text-note font-bold text-[#BF3730]">Le plat n’a pas pu être ajouté. Réessaie.</p>}
      <div className="mt-3 grid grid-cols-7 gap-1" role="group" aria-label="Le jour">
        {jours.map((j, i) => {
          const passe = j < ouvert
          const on = j === jour
          return (
            <button key={j} type="button" disabled={passe} aria-pressed={on} onClick={() => (select(), setJour(j))}
              className={`presse flex min-h-[58px] flex-col items-center justify-center rounded-[14px] text-center disabled:opacity-35 ${couleurPuce(on, true)}`}>
              <span className={`text-[11px] font-bold uppercase ${on ? '' : 'text-brume'}`}>{JOURS_COURTS[i]}</span>
              <span className="font-rond text-[18px] font-bold leading-tight">{dateDe(j).getDate()}</span>
            </button>
          )
        })}
      </div>
      {!midiPasse && (
        <div className="mt-3">
          <Segments value={repas} onChange={(v) => (select(), setRepas(v))} options={[{ key: 'midi', label: 'Midi' }, { key: 'soir', label: 'Soir' }]} />
        </div>
      )}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-1 rounded-groupe bg-carte p-2 pl-3.5 shadow-carte">
        {bebe ? <>
          <span className="inline-flex items-center gap-1.5 text-sous font-bold text-teinte-fonce"><Baby size={18} /> Pour bébé</span>
          <CompteurPortions n={portions} nom={recette.nom} changer={(n) => (select(), setPortions(n))} />
        </> : <>
        <span className="min-w-0 flex-1 text-sous font-semibold">Pour {portions} personne{portions > 1 ? 's' : ''}{partis.length > 0 && portions === personnes && <span className="block text-note font-medium text-brume">{direAbsents(partis)}</span>}</span>
        <span className="flex items-center gap-1">
          <button type="button" onClick={() => (select(), setPortions(Math.max(1, portions - 1)))} aria-label="Une personne de moins" className="presse grid h-11 w-11 place-items-center rounded-full bg-neutre text-[20px] font-bold">−</button>
          <button type="button" onClick={() => (select(), setPortions(Math.min(30, portions + 1)))} aria-label="Une personne de plus" className="presse grid h-11 w-11 place-items-center rounded-full bg-neutre text-[20px] font-bold">+</button>
        </span>
        </>}
      </div>
    </Sheet>,
  )
}
