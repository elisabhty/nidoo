// « Menu du soir » sur la Maison : le repas du moment, et toute la semaine d'un toucher (retours de prototype d'Elisa,
// 16 déc. : « un point de contrôle rapide de la semaine »). En haut, les sept jours, un point sous chacun (rien, prévu,
// cuisiné) ; on en touche un, la carte montre son repas. Prévu : le plat, « À faire » / « Fait » écrit en toutes lettres
// (la coche verte posée sur l'image se lisait comme une décoration), ses courses, ses convives. Vide : rien de prévu
// jusqu’à ce qu’on demande une idée à Nidoo. Les deux repas restent visibles et la suggestion n’est pas encore au menu.
// ‹ et › montrent d’autres idées ; « Mettre au menu » la pose là. Tout le reste (changer, déplacer, garder les restes, retirer) est dans « ⋮ »,
// et un seul lien, « Ma semaine », mène à l'onglet « Repas ». Le titre suit l'heure (ce midi, ce soir, demain).
// La recette et la liste des recettes s'ouvrent ici, sur la Maison ; les courses partent dans la liste et on y va, pour
// les voir arriver.
import { BookOpen, CalendarClock, CalendarPlus, Check, ChevronLeft, ChevronRight, CookingPot, EllipsisVertical, Leaf, Minus, Moon, Plus, RefreshCw, Refrigerator, ShoppingBasket, Sparkles, Sun, Trash2, TriangleAlert, Utensils } from 'lucide-react'
import { elideDe } from '../lib/elision'
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Go } from '../App'
import { ecrireArticle, lireArticle, memeArticle } from '../lib/courses'
import { isoJour, plusJours } from '../lib/cours'
import { avertissement, conflitsDe, useCuisine } from '../lib/cuisine'
import { useTablee } from '../lib/useTablee'
import { demanderOrganiser } from '../lib/demandes'
import { petille } from '../lib/fete'
import { choc, select, success, tap, warn } from '../lib/haptic'
import {
  estBebe, portionsDe, portionsRemplacement, nombreAuRepas, nbPortions, nomBebe, bouger, coursesDeLaSemaine, coursesEnvoyees, creneauEnClair, creneauxRestes, dateDe, enOrdre, etatCourses, etatDuJour, ideesPourLaMaison, JOURS, JOURS_COURTS, lundiDe, noterCoursesEnvoyees, platsDu, principalDe, prochainRepas, recetteDe, repasAMontrer, repasPasse, resteAFinir, restesPrevus, seGarde, titreRestes, trajets,
  useMenus, type Creneau, type EtatJour, type Menu, type Repas, type Service,
} from '../lib/menus'
import { estDeSaison, type Recette } from '../lib/recettes'
import { ideeDemandee, type ChoixIdee } from '../lib/menuAccueil'
import { useHome } from '../lib/store'
import { tomber, voler } from '../lib/mouvement'
import { hauteurVue, suivreHauteur } from '../lib/hauteurSuivie'
import { BoutonAnnuler, useAnnuler } from './gestes'
import { DeplacerSheet } from './deplacerRepas'
import { AjouterRepasSheet, CoursesSheet, Vignette } from './menus'
import { useMaintenant } from './nuits'
import { RecetteSheet, RecettesPage, useConvives } from './recettes'
import { detailsDe, MenuBulle, nomDe, type ActionBulle } from './repasMaison'
import { AuDessus, Nombre } from './ui'

const majuscule = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)
const calme = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const LIBELLE: Record<Repas, string> = { midi: 'Midi', soir: 'Soir' }

/** Les sept jours, et la semaine d'après en glissant. */
function BandeJours({ semaines, menus, jour, aujourdHui, recu, enVol, onJour }: { /** le jour qui vient de recevoir quelque chose : il réagit */ recu: { jour: string; n: number } | null; /** un plat vole vers ce jour : son point attend qu'il arrive */ enVol: { jour: string; etat: EtatJour } | null; semaines: string[][]; menus: Menu[]; jour: string; aujourdHui: string; onJour: (j: string) => void }) {
  const bande = useRef<HTMLDivElement>(null)
  const page = Math.max(0, semaines.findIndex((s) => s.includes(jour)))
  const vue = useRef(page)
  // la bande suit le jour qu'on regarde ; cachée (un autre onglet de la pile), elle perd sa place : on l'y remet
  useEffect(() => {
    const b = bande.current
    if (!b) return
    b.scrollTo({ left: page * b.clientWidth, behavior: vue.current === page || calme() ? 'auto' : 'smooth' })
    vue.current = page
    const o = new ResizeObserver(() => b.clientWidth && b.scrollTo({ left: vue.current * b.clientWidth }))
    o.observe(b)
    return () => o.disconnect()
  }, [page])
  return (
    <div ref={bande} role="tablist" aria-label="Le jour du repas" className="no-bar flex min-w-0 flex-1 snap-x snap-mandatory overflow-x-auto overscroll-x-contain">
      {semaines.map((s) => (
        <div key={s[0]} role="presentation" className="grid w-full shrink-0 snap-start grid-cols-7 gap-px">
          {s.map((j, i) => {
            const choisi = j === jour
            const passe = j < aujourdHui
            const etat = enVol?.jour === j ? enVol.etat : etatDuJour(menus, j)
            return (
              <button key={j} type="button" role="tab" data-jour-menu={j} aria-selected={choisi} onClick={() => onJour(j)}
                aria-label={`${JOURS[i]} ${dateDe(j).getDate()}${j === aujourdHui ? ', aujourd’hui' : ''}, ${etat === 'vide' ? 'rien de prévu' : etat === 'fait' ? 'cuisiné' : 'repas prévu'}`}
                className={`presse relative flex min-h-[54px] min-w-0 flex-col items-center justify-center gap-[5px] rounded-[16px] transition-[background-color,color,box-shadow] duration-200 ${choisi ? 'jour-opaline text-[#5a35bd]' : 'text-encre'} ${passe && !choisi ? 'opacity-55' : ''}`}>
                <span className={`text-[11.5px] font-semibold leading-none ${choisi ? '' : 'text-brume'}`}>{JOURS_COURTS[i]}</span>
                {recu?.jour === j && <span key={`halo-${recu.n}`} aria-hidden="true" className={`jour-recoit absolute inset-0 rounded-[16px] text-teinte`} />}
                <span key={recu?.jour === j ? `chiffre-${recu.n}` : choisi ? 'on' : 'off'} className={`${choisi || recu?.jour === j ? 'jour-saute ' : ''}font-rond text-[16px] font-bold leading-none tabular-nums ${!choisi && j === aujourdHui ? 'text-teinte-fonce' : ''}`}>{dateDe(j).getDate()}</span>
                <span key={etat} aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${etat === 'vide' ? `shadow-[inset_0_0_0_1.5px_currentColor] ${choisi ? 'opacity-60' : 'opacity-25'}` : `anim-pop ${etat === 'fait' ? 'bg-vert' : 'bg-teinte'}`}`} />
              </button>
            )
          })}
        </div>
      ))}
    </div>
  )
}

/** Une petite étiquette sous le plat : un état, ou une action quand on la touche. */
function Etiquette({ icone, children, ton, onClick, label, arrive = false }: { arrive?: boolean; icone?: ReactNode; children: ReactNode; ton: 'vert' | 'teinte' | 'neutre' | 'peche'; onClick?: () => void; label?: string }) {
  const c = `${arrive ? 'anim-pop ' : ''}mt-1.5 inline-flex min-h-[26px] max-w-full items-center gap-1 rounded-full px-2.5 text-mini font-bold ${{ vert: 'bg-vert-doux text-vert-fonce', teinte: 'bg-teinte-doux text-teinte-fonce', neutre: 'bg-neutre text-encre/80', peche: 'bg-peche-doux text-peche-fonce' }[ton]}`
  const dedans = <>{icone && <span className="shrink-0" aria-hidden="true">{icone}</span>}<span className="truncate">{children}</span></>
  return onClick ? <button type="button" onClick={() => (tap(), onClick())} aria-label={label} className={`presse cible ${c}`}>{dedans}</button> : <span className={c}>{dedans}</span>
}

export function CeSoir({ go, onQuand }: { go: (t: Go) => void; /** de quel repas on parle (« ce soir ») : le nom de l'onglet */ onQuand?: (quand: string) => void }) {
  const { state, api, run } = useHome()
  const fid = state.family.id
  const maintenant = useMaintenant()
  const aujourdHui = isoJour(maintenant)
  // cette semaine et la suivante : le dimanche aussi, on prévoit ce qui vient
  // même le dimanche après le dîner : le jour d’aujourd'hui reste accessible, et lundi est sur la seconde page.
  const lundi = lundiDe(maintenant)
  const semaine = useMenus(api, fid, lundi)
  const suivante = useMenus(api, fid, plusJours(lundi, 7))
  // (un plat passé d'une semaine à l'autre est dans les deux le temps que tout se relise)
  const menus = useMemo(() => [...new Map([...suivante.menus, ...semaine.menus].map((m) => [m.id, m])).values()], [semaine.menus, suivante.menus])
  const cote = (jour: string) => (jour > semaine.jours[6] ? suivante : semaine)
  const { erreur } = semaine
  const { prefs: prefsNotees, charge: prefsLues, connue } = useCuisine(api, fid)
  const convivesMaison = useConvives()
  const { prefs, ages } = useTablee(prefsNotees, convivesMaison)
  // sans réponse des préférences (pas de réseau), on n'attend pas pour toujours
  const [patience, setPatience] = useState(true)
  useEffect(() => {
    const t = window.setTimeout(() => setPatience(false), 4000)
    return () => window.clearTimeout(t)
  }, [])
  const pret = semaine.charge && suivante.charge && (prefsLues || !patience)

  // le repas qu'on regarde : le prochain, ou celui du jour qu'on a touché (jusqu'au lendemain)
  const prochain = prochainRepas(maintenant, menus)
  const [choisi, setChoisi] = useState<Creneau | null>(null)
  useEffect(() => setChoisi(null), [aujourdHui])
  const { jour, repas } = choisi ?? prochain
  const cleRepas = `${jour}|${repas}`
  const quand = creneauEnClair({ jour, repas }, maintenant)
  // derrière nous : un jour passé, ou le déjeuner d'aujourd'hui quand on est le soir (Elisa, 17 déc.)
  const passe = repasPasse({ jour, repas }, maintenant)
  const nomOnglet = quand
  useEffect(() => onQuand?.(nomOnglet), [nomOnglet]) // eslint-disable-line react-hooks/exhaustive-deps
  const [sens, setSens] = useState<1 | -1 | 0>(0)
  const montrer = (c: Creneau) => {
    setSens(c.jour === jour ? (c.repas === 'soir' ? 1 : -1) : c.jour > jour ? 1 : -1)
    setRebonds(0)
    setRecu(null)
    setChoix(null)
    setChoisi(c)
  }

  const plats = platsDu(menus, jour, repas)
  // le plat du repas, même quand l'entrée ou le dessert ont été posés avant lui
  const plat = principalDe(plats) ?? null
  const auMenu = menus.map((m) => m.recette).join()
  // (sans savoir ce que la maison ne mange pas, aucune idée : jamais un plat avec un allergène par défaut)
  const idees = useMemo(() => (passe || !connue ? [] : ideesPourLaMaison(jour, repas, prefs, auMenu.split(','))), [jour, repas, prefs, auMenu, passe, connue])
  // Une idée n'est jamais proposée d'office ni transférée sur un autre créneau.
  const [choix, setChoix] = useState<ChoixIdee | null>(null)
  const n = choix?.repas === cleRepas ? choix.n : 0
  const r = plat ? recetteDe(plat) : ideeDemandee(idees, choix, cleRepas)
  const idee = (pas: 1 | -1) => (setSens(pas), setChoix({ repas: cleRepas, n: n + pas }))
  const generer = () => (tap(), setSens(1), setChoix({ repas: cleRepas, n: 0 }))
  const peutGenerer = !plat && !passe && !erreur && idees.length > 0
  const demanderIdee = () => { if (peutGenerer) { if (r) { tap(); idee(1) } else generer() } }
  // Un plat ajouté par un proche clôt lui aussi la suggestion ; elle ne revient pas si le plat est retiré.
  useEffect(() => { if (plat) setChoix(null) }, [plat?.id])
  const bebe = plat && estBebe(plat)
  const nom = plat ? (bebe ? nomBebe(plat) : nomDe(plat)) : r?.nom ?? ''
  const alerte = plat && r ? avertissement(conflitsDe(r, prefs)) : null
  const personnes = nombreAuRepas(plats, { jour, repas }, ages)
  // Les deux repas sont toujours proposés dans l'ordre, même lorsqu'ils sont vides ou déjà passés.

  const [ouverte, setOuverte] = useState<{ r: Recette; pour?: number } | null>(null)
  const [toutes, setToutes] = useState(false)
  const [options, setOptions] = useState<HTMLElement | null>(null)
  /** écrire un repas ou choisir une recette pour ce jour ; la liste des recettes, pour poser ou remplacer ; les courses */
  const [feuille, setFeuille] = useState<{ k: 'ajouter' } | { k: 'recettes'; remplace: Menu | null } | { k: 'courses'; plat: Menu } | null>(null)
  const fermer = () => setFeuille(null)
  /** le repas qu'on déplace, ou le plat dont on garde les restes : on touche où dans la petite semaine */
  const [versOu, setVersOu] = useState<{ lot: Menu[]; restes?: boolean } | null>(null)

  // le serveur a refusé ce qu'on vient de faire (la carte est revenue comme avant) : on le dit
  const agi = useRef(0)
  const refuse = semaine.erreur || suivante.erreur
  const [rate, setRate] = useState(false)
  const { geste, proposer, oublier, duree } = useAnnuler()
  useEffect(() => {
    if (!refuse || Date.now() - agi.current > 15000) return
    agi.current = 0
    oublier()
    warn()
    setRate(true)
  }, [refuse, oublier])
  useEffect(() => {
    if (!rate) return
    const t = window.setTimeout(() => setRate(false), 5000)
    return () => window.clearTimeout(t)
  }, [rate])

  // les réactions de la carte : le jour qui reçoit un plat, le plat en vol, un mot sous le plat, l'image qui rebondit
  const tete = useRef<HTMLDivElement>(null)
  const image = useRef<HTMLButtonElement>(null)
  const [recu, setRecu] = useState<{ jour: string; n: number; pose: boolean } | null>(null)
  /** `pose` : un plat vient d'apparaître sur la carte, son image arrive aussi */
  const recoit = (j: string, pose = false) => setRecu({ jour: j, n: Date.now(), pose })
  const [enVol, setEnVol] = useState<{ jour: string; etat: EtatJour } | null>(null)
  const envoyer = (de: HTMLElement | null, j: string) => {
    setEnVol({ jour: j, etat: etatDuJour(menus, j) })
    voler(de, tete.current?.querySelector(`[data-jour-menu="${j}"]`), () => {
      setEnVol(null)
      recoit(j)
      tap()
    }, tete.current)
  }
  const [mot, setMot] = useState<{ cle: string; texte: string; ton: 'vert' | 'teinte'; icone?: ReactNode } | null>(null)
  useEffect(() => {
    if (!mot) return
    const t = window.setTimeout(() => setMot(null), 4500)
    return () => window.clearTimeout(t)
  }, [mot])
  const [rebonds, setRebonds] = useState(0)

  const ordreAu = (c: Creneau, sauf?: string) => Math.max(-1, ...platsDu(menus, c.jour, c.repas).filter((m) => m.id !== sauf).map((m) => m.ordre)) + 1
  /** Pose un plat (une recette, ou un simple mot). La carte le montre aussitôt, et le point du jour se remplit. */
  const poser = (c: Creneau, quoi: { recette: string | null; titre: string | null; portions?: number | null }) => {
    success()
    agi.current = Date.now()
    return cote(c.jour).poser([{ ...c, recette: quoi.recette, titre: quoi.titre, ordre: ordreAu(c), portions: quoi.portions ?? (estBebe(quoi) ? 1 : null), batch: false }], state.me.id)
  }
  const ici = { jour, repas }
  /** Un plat pour le repas qu'on regarde : il arrive sur la carte, et « Annuler » le reprend. */
  const poserIci = (quoi: Parameters<typeof poser>[1], dit: string) => {
    setChoisi(ici)
    setChoix(null)
    const [id] = poser(ici, quoi)
    recoit(jour, true)
    proposer(`${dit} au menu ${quand}`, () => (choc(), tomber(image.current), cote(jour).retirer([id]), recoit(jour)))
  }
  const mettreAuMenu = (x: Recette, bouton?: Element) => {
    if (bouton) petille(bouton)
    poserIci({ recette: x.id, titre: null }, x.nom)
  }
  const copieDe = ({ id: _id, family_id: _f, added_by: _par, created_at: _quand, ...reste }: Menu) => reste
  const remplacer = (p: Menu, x: Recette) => {
    if (x.id === p.recette) return
    success()
    agi.current = Date.now()
    setChoisi(ici)
    const s = cote(p.jour)
    s.retirer([p.id])
    const [id] = s.poser([{ ...copieDe(p), recette: x.id, titre: null, portions: portionsRemplacement(p, x), batch: p.batch && seGarde(x), pret: false, conservation: null }], state.me.id)
    recoit(jour, true)
    proposer(`${nomDe(p)} remplacé par ${x.nom}`, () => (s.retirer([id]), void s.poser([copieDe(p)], p.added_by ?? state.me.id), recoit(p.jour, true)))
  }
  const deplacerA = (lot: Menu[], c: Creneau) => {
    const l = trajets(menus, lot, c, maintenant)
    if (!l.length) return choc()
    success()
    agi.current = Date.now()
    if (c.jour !== jour) envoyer(image.current, c.jour)
    l.forEach((t) => bouger(cote, t))
    montrer(c)
    const enFace = principalDe(l.slice(lot.length).map((t) => t.m))
    proposer(`${nomDe(principalDe(lot)!)} déplacé à ${creneauEnClair(c, maintenant)}${enFace ? `, échangé avec ${nomDe(enFace)}` : ''}`, () => {
      success()
      l.forEach(({ m, vers }) => bouger(cote, { m: { ...m, ...vers }, vers: { jour: m.jour, repas: m.repas, ordre: m.ordre } }))
      setSens(jour > c.jour ? 1 : -1)
      setChoisi({ jour, repas })
      recoit(jour)
    })
  }
  const garderLesRestes = (p: Menu, c: Creneau) => {
    // l'image du plat s'envole vers le jour où on finira les restes
    envoyer(image.current, c.jour)
    const [id] = poser(c, { recette: null, titre: titreRestes(p), portions: p.portions })
    const dit = `Restes ${creneauEnClair(c, maintenant)}`
    setMot({ cle: cleRepas, texte: window.innerWidth < 360 ? majuscule(creneauEnClair(c, maintenant)) : dit, ton: 'teinte', icone: <Refrigerator size={13} strokeWidth={2.5} /> })
    proposer(dit, () => (choc(), setMot(null), cote(c.jour).retirer([id]), recoit(c.jour)))
  }
  const retirer = (p: Menu) => {
    choc()
    agi.current = Date.now()
    setChoisi(ici)
    const s = cote(p.jour)
    tomber(image.current)
    s.retirer([p.id])
    proposer(`${nomDe(p)} retiré du menu`, () => (success(), setChoisi({ jour: p.jour, repas: p.repas }), void s.poser([copieDe(p)], p.added_by ?? state.me.id), recoit(p.jour, true)))
  }

  // « À faire » / « Fait » : pour toute la famille, et pour tous les plats du repas
  const aCuisiner = plats.filter((m) => bebe ? m === plat : m.recette && !estBebe(m))
  const fait = aCuisiner.length > 0 && aCuisiner.every((m) => m.pret)
  const cocher = (bouton: Element) => {
    agi.current = Date.now()
    oublier()
    setChoisi(ici)
    aCuisiner.forEach((m) => cote(m.jour).changer(m.id, { pret: !fait }))
    if (fait) return tap(), setMot(null)
    success()
    petille(bouton)
    recoit(jour)
    if (jour === aujourdHui) setMot({ cle: cleRepas, texte: 'Bon appétit\u202F!', ton: 'vert' })
  }

  // les convives du plat prévu : le chiffre suit le doigt, l'enregistrement part quand on a fini de toucher
  const [convives, setConvives] = useState<{ id: string; n: number } | null>(null)
  const combien = plat ? (convives?.id === plat.id ? convives.n : portionsDe(plat, personnes)) : personnes
  const aGarder = useRef<(() => void) | null>(null)
  useEffect(() => {
    if (!convives || !plat || convives.id !== plat.id) return
    const ecrire = () => {
      aGarder.current = null
      window.clearTimeout(t)
      setConvives(null)
      if (convives.n === portionsDe(plat, personnes)) return
      agi.current = Date.now()
      cote(plat.jour).changer(plat.id, { portions: convives.n })
    }
    aGarder.current = ecrire
    const t = window.setTimeout(ecrire, 700)
    return () => window.clearTimeout(t)
  }, [convives]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => aGarder.current?.(), [])
  /** ce que ça change : pendant qu'on règle, les quantités du plat prennent la place de sa durée */
  const [quantites, setQuantites] = useState<string | null>(null)
  useEffect(() => {
    if (!quantites) return
    const t = window.setTimeout(() => setQuantites(null), 3200)
    return () => window.clearTimeout(t)
  }, [quantites, combien])
  const regler = (pas: 1 | -1) => {
    if (!plat) return
    const k = combien + pas
    if (k < 1 || k > 30) return choc()
    select()
    setConvives({ id: plat.id, n: k })
    setRebonds((x) => x + 1)
    oublier()
    setQuantites(plat.id)
  }

  // les courses de ce plat, d'après la liste de la famille
  const lignes = useMemo(() => (plat && r ? coursesDeLaSemaine([{ ...plat, portions: combien }], ages, menus) : []), [plat, r, combien, ages, menus])
  const courses = state.items.filter((i) => i.kind === 'course')
  const dansLaListe = (x: string) => courses.some((i) => !i.done && memeArticle(lireArticle(i.title).nom, x))
  // (un article coché il y a longtemps ne compte plus : il a été mangé)
  const recent = isoJour(plusJours(maintenant, -10))
  const achats = plat && r && !passe && !fait
    ? etatCourses(lignes.filter((l) => l.coche && !l.placard).map((l) => l.nom), courses.filter((i) => !i.done || i.created_at.slice(0, 10) >= recent).map((i) => ({ nom: lireArticle(i.title).nom, fait: i.done })), coursesEnvoyees(fid).includes(plat.id))
    : null

  const maSemaine = () => {
    tap()
    demanderOrganiser({ seg: 'repas', jour })
    go('organiser')
  }
  const toucherJour = (j: string) => {
    if (j === jour) return
    select()
    oublier()
    montrer({ jour: j, repas: j === prochain.jour ? prochain.repas : repasAMontrer(menus, j) })
  }
  // les restes : ceux de ce plat, pour après lui ; et, pour un repas vide, ceux du repas d'avant
  const gardable = plat?.recette && !bebe ? plat : undefined
  const restes = gardable && creneauxRestes(gardable, maintenant).some((c) => c.jour <= suivante.jours[6]) && !restesPrevus(menus, gardable) ? gardable : null
  const aFinir = plat || passe ? null : resteAFinir(menus, { jour, repas })
  const ICONE = { size: 17, strokeWidth: 2.3 }
  const actions = (plat
    ? [
        !passe && { label: 'Remplacer', icone: <RefreshCw {...ICONE} />, go: () => setFeuille({ k: 'recettes', remplace: plat }) },
        { label: 'Déplacer', icone: <CalendarClock {...ICONE} />, go: () => setVersOu({ lot: plats }) },
        restes && { label: 'Garder les restes', icone: <Refrigerator {...ICONE} />, go: () => setVersOu({ lot: [restes], restes: true }) },
        { label: 'Toutes les recettes', icone: <BookOpen {...ICONE} />, go: () => setToutes(true) },
        { label: 'Retirer du menu', icone: <Trash2 {...ICONE} />, go: () => retirer(plat), rouge: true },
      ]
    : [
        !passe && { label: 'Choisir ou écrire un repas', icone: <Utensils {...ICONE} />, go: () => setFeuille({ k: 'ajouter' }) },
        peutGenerer && { label: 'Générer une idée', icone: <Sparkles {...ICONE} />, go: demanderIdee },
        aFinir && { label: aFinir.jour === jour ? 'Finir les restes de midi' : 'Finir les restes de la veille', icone: <Refrigerator {...ICONE} />, go: () => poserIci({ recette: null, titre: titreRestes(aFinir), portions: aFinir.portions }, 'Les restes') },
        { label: 'Toutes les recettes', icone: <BookOpen {...ICONE} />, go: () => setToutes(true) },
      ]).filter(Boolean) as ActionBulle[]

  // d'un jour à l'autre, la carte change de hauteur en douceur
  const corps = useRef<HTMLDivElement>(null)
  const avant = useRef<{ cle: string; el: HTMLElement } | null>(null)
  const cleVue = `${cleRepas}|${plat?.id ?? r?.id ?? 'vide'}|${pret}`
  useLayoutEffect(() => {
    const el = corps.current
    if (!el) return
    const a = avant.current
    avant.current = { cle: cleVue, el }
    suivreHauteur(el)
    if (!a || a.cle === cleVue || calme() || !el.animate) return
    const h0 = hauteurVue(a.el), h = el.offsetHeight
    if (!h0 || !h || Math.abs(h0 - h) < 2) return
    el.animate([{ height: `${h0}px`, overflow: 'clip' }, { height: `${h}px`, overflow: 'clip' }], { duration: 300, easing: 'cubic-bezier(0.32, 0.72, 0, 1)', fill: 'backwards' })
  })

  // ce qui va avec, en deux mots : « + entrée et dessert » (le pain et le fromage ne se disent que s'il n'y a qu'eux)
  const autres = new Set(enOrdre(plats).filter((x) => x.m !== plat && !estBebe(x.m)).map((x) => x.service))
  const dits = (l: [Service, string][]) => l.filter(([s]) => autres.has(s)).map(([, mot]) => mot).join(' et ')
  const enPlus = dits([['entree', 'entrée'], ['dessert', 'dessert']]) || dits([['plat', 'un autre plat'], ['avec', 'accompagnement'], ['fromage', 'fromage']])
  const petits = plats.filter(estBebe)
  const details = [bebe ? 'Pour bébé' : detailsDe(r), !bebe && petits.length ? '+ repas bébé' : enPlus && `+ ${enPlus}`].filter(Boolean).join(' · ')
  const apercu = plat && quantites === plat.id ? lignes.filter((l) => l.besoin && !l.placard).slice(0, 2).map((l) => `${l.nom} ${l.besoin.replace(/ /g, '\u00a0')}`).join(' · ') : ''
  const ouvrir = () => (r ? (tap(), setOuverte({ r, pour: plat ? combien : undefined })) : maSemaine())
  const entree = sens > 0 ? 'anim-glisse-g' : sens < 0 ? 'anim-glisse-d' : ''
  // sur un tout petit écran, l'image laisse sa place au nom
  const taille = window.innerWidth < 360 ? 56 : 76
  // l'étiquette dit déjà « À réchauffer » ou « À préparer », avec sa casserole : pas de pastille batch en plus sur l'image
  // (Elisa, 19 déc. : la même icône deux fois) ; quand l'étiquette dit autre chose, la pastille reste le seul signe
  const batchDit = !!plat?.batch && mot?.cle !== cleRepas && !(alerte?.grave && !fait && !passe) && (fait || !passe)
  const FLECHE = 'presse cible grid h-9 w-9 shrink-0 place-items-center rounded-full bg-neutre text-encre/75'
  return (
    <>
      <h3 className="sr-only">{plat ? `Au menu ${quand}` : `${majuscule(quand)}, on mange quoi\u202F?`}</h3>
      {/* dans la carte, sans marge négative (Elisa, 20 déc. : « le lundi 21 est coupé » : sur l'iPhone, la carte coupait
          ce qui dépassait de son bord intérieur) */}
      <div ref={tete} className="flex items-center gap-0.5">
        <BandeJours recu={recu} enVol={enVol} semaines={[semaine.jours, suivante.jours]} menus={menus} jour={jour} aujourdHui={aujourdHui} onJour={toucherJour} />
        <button type="button" disabled={!pret} onClick={(e) => (tap(), setOptions(e.currentTarget))} aria-haspopup="menu" aria-expanded={!!options} aria-label={`Options : ${plat ? nom : quand}`} className="presse grid h-11 w-8 shrink-0 place-items-center rounded-full text-brume disabled:opacity-35">
          <EllipsisVertical size={20} strokeWidth={2.4} aria-hidden="true" />
        </button>
      </div>
      <div ref={corps} aria-busy={!pret}>
        {!pret ? (
          <div role="status" aria-label="Je regarde tes repas…" className="flex min-h-[164px] items-start gap-3.5 pt-3">
            <span className="h-[76px] w-[76px] shrink-0 animate-pulse rounded-[20px] bg-doux motion-reduce:animate-none" aria-hidden="true" />
            <span className="flex-1 space-y-2.5 pt-4" aria-hidden="true">
              <span className="block h-4 w-2/3 animate-pulse rounded-full bg-doux motion-reduce:animate-none" />
              <span className="block h-3 w-1/3 animate-pulse rounded-full bg-doux motion-reduce:animate-none" />
            </span>
          </div>
        ) : (
          <>
            <div role="group" aria-label="Les repas du jour" className="mt-2 grid grid-cols-2 gap-1.5">
              {(['midi', 'soir'] as Repas[]).map((creneau) => {
                const actif = creneau === repas
                const prevu = platsDu(menus, jour, creneau).length > 0
                return (
                  <button key={creneau} type="button" aria-pressed={actif} onClick={() => { if (!actif) { select(); oublier(); montrer({ jour, repas: creneau }) } }}
                    className={`presse flex min-h-11 min-w-0 flex-col items-center justify-center gap-0.5 rounded-[14px] px-1.5 py-1.5 text-center ${actif ? 'bg-teinte-doux text-teinte-fonce ring-1 ring-inset ring-teinte/40' : 'bg-neutre text-encre'}`}>
                    <span className="flex items-center justify-center gap-1.5 text-note font-bold">{creneau === 'midi' ? <Sun size={15} strokeWidth={2.4} aria-hidden="true" /> : <Moon size={15} strokeWidth={2.4} aria-hidden="true" />}{LIBELLE[creneau]}</span>
                    <span className="text-mini leading-snug text-brume">{prevu ? 'Au menu' : 'Rien de prévu'}</span>
                  </button>
                )
              })}
            </div>
            <div key={cleRepas} className={`pt-2 ${choisi && !(n && !plat) ? entree : ''}`}>
              {plat ? (
                // une hauteur qui ne change pas d'un plat à l'autre : rien ne saute dessous ; en très grand texte, la carte peut grandir
                <div className="flex min-h-[98px] items-center gap-3">
                  <button ref={image} type="button" onClick={ouvrir} tabIndex={-1} aria-hidden="true" className="presse shrink-0">
                    {/* elle arrive quand on vient de la poser, et rebondit quand on ajoute un convive */}
                    <span key={`${plat.id}-${rebonds}`} className={`block ${rebonds ? 'plat-rebond' : recu?.pose && recu.jour === jour ? 'idee-visuel' : ''}`}><Vignette r={r} titre={plat.titre} taille={taille} batch={plat.batch && !batchDit} grand /></span>
                  </button>
                  <div className="min-w-0 flex-1">
                    {alerte?.grave && <span className="mb-0.5 flex items-center gap-1 text-mini font-bold text-[#C0392B]"><TriangleAlert size={13} strokeWidth={2.6} className="shrink-0" aria-hidden="true" /> {alerte.texte}</span>}
                    <button type="button" onClick={ouvrir} className="presse block w-full text-left" aria-label={`Au menu ${quand}, pour ${combien} : ${nom}. ${r ? 'Voir la recette' : 'Voir ma semaine'}`}>
                      <span className="idee-nom font-rond text-[17.5px] font-bold leading-[1.2] text-encre">{nom}</span>
                      {(apercu || details) && <span key={apercu ? 'q' : 'd'} className="anim-fondu mt-0.5 line-clamp-2 text-note leading-snug text-brume">{apercu || details}</span>}
                    </button>
                    {mot?.cle === cleRepas ? <Etiquette key="mot" arrive ton={mot.ton} icone={mot.icone}>{mot.texte}</Etiquette>
                      // un plat posé avant que l'allergie soit notée : on choisit d'ici par quoi le remplacer (et on ne propose pas d'en faire les courses)
                      : alerte?.grave && !fait && !passe ? <Etiquette ton="peche" icone={<RefreshCw size={13} strokeWidth={2.5} />} onClick={() => setFeuille({ k: 'recettes', remplace: plat })} label={`Remplacer ${nom} : choisir une recette`}>Remplacer</Etiquette>
                      : plat.batch && fait ? <Etiquette ton="vert" icone={<CookingPot size={13} strokeWidth={2.5} />}>À réchauffer</Etiquette>
                      : plat.batch && !passe ? <Etiquette ton="peche" icone={<CookingPot size={13} strokeWidth={2.5} />} onClick={maSemaine} label="À préparer en batch cooking : ouvrir ma semaine">À préparer</Etiquette>
                      : achats === 'a-mettre' ? <Etiquette ton="teinte" icone={<ShoppingBasket size={13} strokeWidth={2.5} />} onClick={() => setFeuille({ k: 'courses', plat })} label={`Mettre les ingrédients ${elideDe(nom)} dans les courses`}>+ Courses</Etiquette>
                      : achats === 'dans-la-liste' ? <Etiquette ton="neutre" icone={<ShoppingBasket size={13} strokeWidth={2.5} />} onClick={() => (demanderOrganiser({ seg: 'course' }), go('organiser'))} label="Dans la liste de courses : l’ouvrir">Dans la liste</Etiquette>
                      // mangé : il en reste ? (Elisa, 17 déc. : « avant, tu avais un bouton pour les restes »)
                      : restes && !plat.batch && (fait || passe) ? <Etiquette ton="teinte" icone={<Refrigerator size={13} strokeWidth={2.5} />} onClick={() => setVersOu({ lot: [restes], restes: true })} label={`Garder les restes ${elideDe(nomDe(restes))}`}>Garder les restes</Etiquette>
                      : achats === 'faites' ? <Etiquette ton="vert" icone={<Check size={13} strokeWidth={3} />}>Courses faites</Etiquette>
                      : null}
                  </div>
                  {aCuisiner.length > 0 && !erreur && (
                    // un rond à cocher, et dessous où il en est : « À faire » seul dans son cadre se lisait comme une information
                    // (Elisa, 22 déc., du repas de bébé ; les mêmes mots et le même vert que sa fiche)
                    <button type="button" data-etat aria-pressed={fait} onClick={(e) => cocher(e.currentTarget)} aria-label={`${nom} : ${fait ? 'fait' : 'à faire'}. ${fait ? 'Revenir à « à faire »' : 'Marquer comme fait'}`}
                      className="presse cible -mr-1 flex min-w-[52px] shrink-0 flex-col items-center gap-1">
                      <span key={String(fait)} className={`grid h-10 w-10 place-items-center rounded-full ${fait ? 'coche-saut bg-vert-fonce text-white' : 'bg-carte text-encre/30 shadow-[inset_0_0_0_2px_#CFC6E6]'}`} aria-hidden="true"><Check size={20} strokeWidth={3} /></span>
                      <span className={`whitespace-nowrap text-mini font-bold leading-tight ${fait ? 'text-vert-fonce' : 'text-encre/75'}`} aria-hidden="true">{fait ? 'Fait' : 'À faire'}</span>
                    </button>
                  )}
                </div>
              ) : r ? (
                <div className="flex min-h-[98px] items-center gap-2">
                  {idees.length > 1 && <button type="button" data-haptique="choix" onClick={() => idee(-1)} aria-label="L’idée d’avant" className={`${FLECHE} -ml-1`}><ChevronLeft size={18} strokeWidth={2.6} aria-hidden="true" /></button>}
                  <button type="button" onClick={ouvrir} className="presse flex min-w-0 flex-1 items-center gap-3 rounded-[20px] text-left" aria-label={`Rien de prévu ${quand}. Une idée : ${nom}. Voir la recette`}>
                    <span key={r.id} className={n ? 'idee-visuel block' : 'block'}><Vignette r={r} taille={taille} grand /></span>
                    <span key={`t-${r.id}`} className={`${n ? `${entree} ` : ''}flex min-h-[98px] min-w-0 flex-1 flex-col items-start justify-center`}>
                      {/* une idée, pas encore un repas prévu : elle le dit */}
                      {estDeSaison(r, dateDe(jour)) ? (
                        <span className="flex items-center gap-1 whitespace-nowrap rounded-full bg-vert-doux px-2 py-0.5 text-mini font-bold text-vert-fonce"><Leaf size={12} strokeWidth={2.5} className="shrink-0" aria-hidden="true" /> Idée de saison</span>
                      ) : (
                        <span className="flex items-center gap-1 whitespace-nowrap rounded-full bg-teinte-doux px-2 py-0.5 text-mini font-bold text-teinte-fonce"><Sparkles size={12} strokeWidth={2.5} className="shrink-0" aria-hidden="true" /> Une idée</span>
                      )}
                      <span className="idee-nom mt-1 font-rond text-[17.5px] font-bold leading-[1.2] text-encre">{nom}</span>
                      {details && <span className="mt-0.5 text-note text-brume">{details}</span>}
                    </span>
                  </button>
                  {idees.length > 1 && <button type="button" data-haptique="choix" onClick={() => idee(1)} aria-label="Une autre idée" className={`${FLECHE} -mr-1`}><ChevronRight size={18} strokeWidth={2.6} aria-hidden="true" /></button>}
                </div>
              ) : (
                <div className="flex min-h-[78px] flex-col items-start justify-center gap-0.5 px-1">
                  {passe ? <p className="text-sous text-brume">Rien n’était prévu à ce repas.</p> : (
                    <>
                      <p className="text-note leading-snug text-brume">{connue ? (idees.length ? 'Pas d’idée pour ce repas ?' : 'Aucune idée ne convient à toute la maison. Choisis parmi toutes les recettes.') : 'Les suggestions sont en pause tant que Nidoo ne peut pas vérifier les allergies de la maison.'}</p>
                      {!!idees.length && !erreur && <button type="button" onClick={() => (tap(), setFeuille({ k: 'ajouter' }))} className="presse inline-flex min-h-11 items-center gap-1 text-left text-note font-bold text-teinte-fonce"><span>Choisir ou écrire un repas</span><ChevronRight size={14} strokeWidth={2.8} className="shrink-0" aria-hidden="true" /></button>}
                    </>
                  )}
                </div>
              )}
            </div>
            {rate && <p role="alert" className="secoue mt-2 flex items-center gap-1.5 text-note font-bold text-[#C0392B]"><TriangleAlert size={15} strokeWidth={2.5} className="shrink-0" aria-hidden="true" /> Pas enregistré. Réessaie.</p>}
            <div className="pile-pied">
              {plat && !erreur ? (
                <div role="group" aria-label={bebe ? "Portions pour bébé" : "Les convives"} className="flex min-h-11 items-center gap-0.5">
                  <button type="button" onClick={() => regler(-1)} aria-label={bebe ? "Une portion bébé de moins" : "Un convive de moins"} className="presse cible grid h-8 w-8 place-items-center rounded-full bg-neutre text-encre"><Minus size={15} strokeWidth={2.8} aria-hidden="true" /></button>
                  <span className="min-w-[74px] max-[379px]:min-w-[66px] text-center text-note font-bold tabular-nums" aria-live="polite"><Nombre n={combien} /> {bebe ? 'portion' : 'convive'}{combien > 1 ? 's' : ''}</span>
                  <button type="button" onClick={() => regler(1)} aria-label={bebe ? "Une portion bébé de plus" : "Un convive de plus"} className="presse cible grid h-8 w-8 place-items-center rounded-full bg-teinte-doux text-teinte-fonce"><Plus size={15} strokeWidth={2.8} aria-hidden="true" /></button>
                </div>
              ) : r && !erreur ? (
                <button type="button" onClick={(e) => mettreAuMenu(r, e.currentTarget)} aria-label={`Mettre ${nom} au menu ${quand}`} className="presse flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-full bg-teinte px-3.5 text-note font-bold text-white">
                  <CalendarPlus size={16} strokeWidth={2.3} aria-hidden="true" /> Mettre au menu
                </button>
              ) : !passe && !erreur ? (
                idees.length ? <button type="button" onClick={generer} className="presse flex min-h-11 min-w-0 items-center gap-1.5 rounded-full bg-teinte px-3.5 text-left text-note font-bold leading-tight text-white"><Sparkles size={16} strokeWidth={2.3} className="shrink-0" aria-hidden="true" /> Générer une idée</button>
                : <button type="button" onClick={() => (tap(), setFeuille({ k: 'ajouter' }))} className="presse flex min-h-11 items-center gap-1 rounded-full bg-teinte px-3.5 text-note font-bold text-white"><Plus size={16} strokeWidth={2.7} aria-hidden="true" /> Choisir</button>
              ) : null}
              {geste ? <BoutonAnnuler key={geste.n} dit={geste.dit} duree={duree} className="ml-auto" onClick={() => (oublier(), geste.annuler())} />
              : <button type="button" onClick={maSemaine} className="pile-lien presse ml-auto">Ma semaine <ChevronRight size={14} strokeWidth={2.8} className="mt-px shrink-0" aria-hidden="true" /></button>}
            </div>
          </>
        )}
      </div>
      <AuDessus>
        {/* la liste des recettes reste montée sous la recette ouverte : au retour, rien ne bouge */}
        {toutes && (
          <div className="contents" aria-hidden={ouverte ? true : undefined}>
            <RecettesPage
              retour="Maison"
              onClose={() => setToutes(false)}
              // les courses du batch ou de la semaine (Elisa, 16 déc. : la liste s'ouvrait d'ici sans rien pour l'envoyer)
              onCourses={(articles) => {
                success()
                demanderOrganiser({ seg: 'course', ajouter: { articles } })
                setToutes(false)
                go('organiser')
              }}
              onChoisir={(x, pour) => {
                if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
                setOuverte({ r: x, pour })
              }}
            />
          </div>
        )}
        {ouverte && (
          <RecetteSheet
            key={ouverte.r.id}
            recette={ouverte.r}
            pour={ouverte.pour}
            onClose={() => setOuverte(null)}
            dejaDansLaListe={dansLaListe}
            // les ingrédients partent dans la liste de courses, qui les range à sa façon ; on y va pour les voir arriver
            onAjouter={(articles) => {
              demanderOrganiser({ seg: 'course', ajouter: { recette: ouverte.r.id, articles } })
              setOuverte(null)
              setToutes(false)
              go('organiser')
            }}
            // l'ingrédient en plus d'une astuce : ajouté tout de suite, sans quitter la recette
            onAjouterUn={(x) => void run((api) => api.addItem(state.family.id, state.me.id, 'course', ecrireArticle({ nom: x, qte: '' }), null, null))}
          />
        )}
        {feuille?.k === 'ajouter' && (
          <AjouterRepasSheet onAvec={(x) => (fermer(), mettreAuMenu(x))} titre={`Ajouter au ${repas === 'midi' ? 'déjeuner' : 'dîner'}`} quand={quand} idee={null} generation={{ disponible: peutGenerer, raison: !connue ? 'Préférences indisponibles' : 'Aucune recette compatible' }} restes={aFinir ? titreRestes(aFinir) : undefined} onClose={fermer}
            onEcrire={(t) => (fermer(), poserIci({ recette: null, titre: t }, t))}
            onRecettes={() => setFeuille({ k: 'recettes', remplace: null })}
            onIdee={() => (fermer(), demanderIdee())} />
        )}
        {feuille?.k === 'recettes' && (
          <RecettesPage choix titre={feuille.remplace ? 'Remplacer par…' : 'Choisir un plat'} retour="Maison" onClose={fermer}
            onChoisir={(x) => {
              if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
              if (feuille.remplace) remplacer(feuille.remplace, x)
              else mettreAuMenu(x)
              fermer()
            }} />
        )}
        {feuille?.k === 'courses' && (
          <CoursesSheet titre="Les courses du plat" planning={menus} aide={`${nom}, pour ${bebe ? nbPortions(combien) : combien}. Décoche ce que tu as déjà.`} menus={[{ ...feuille.plat, portions: combien }]} ages={ages} deja={dansLaListe} onClose={fermer}
            onAjouter={(articles) => {
              success()
              noterCoursesEnvoyees(fid, feuille.plat.id)
              demanderOrganiser({ seg: 'course', ajouter: { recette: feuille.plat.recette ?? undefined, articles } })
              fermer()
              go('organiser')
            }} />
        )}
        {versOu && (
          <DeplacerSheet lot={versOu.lot} restes={versOu.restes} menus={menus} maintenant={maintenant} lue={(j) => cote(j).charge} onClose={() => setVersOu(null)}
            onChoisir={(c) => {
              setVersOu(null)
              if (versOu.restes) garderLesRestes(versOu.lot[0], c)
              else deplacerA(versOu.lot, c)
            }} />
        )}
        {options && <MenuBulle bouton={options} label={`Options : ${plat ? nom : quand}`} onClose={() => setOptions(null)} actions={actions} />}
      </AuDessus>
    </>
  )
}
