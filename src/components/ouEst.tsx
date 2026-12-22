import { IndiceModifier } from './ActionModifier'
// « Où sont mes proches ? » (Elisa, 21 novembre ; « Où est la famille » jusqu'au 26) : la carte avec chacun là où il est, s'il a choisi de partager sa position,
// la liste (où, depuis quand, à quelle distance, la batterie presque vide), « Je suis en route », mon interrupteur pour
// partager ou arrêter, et nos lieux. La carte passe d'abord, en grand, et s'ouvre en plein écran.
// Plus pratique (Elisa, 2 déc.) : les têtes au même endroit se réunissent au lieu de se cacher, les étiquettes ne se
// recouvrent plus (src/lib/dispositionCarte.ts) ; la tête choisie a sa fiche (l'adresse entière, appeler, l'itinéraire),
// sa ligne s'éclaire dans la liste, et en la fermant la carte remontre tout le monde.
// La carte : MapLibre (libre) avec les fonds d'OpenFreeMap (gratuits, sans clé, données OpenStreetMap), chargée à la demande.
import { BatteryLow, Car, Check, ChevronDown, ChevronRight, Heart, LocateFixed, MapPin, Maximize2, Navigation, Plus, RefreshCw, Users, X } from 'lucide-react'
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createPortal, flushSync } from 'react-dom'
import type { GeoJSONSource, LngLatLike, Map as CarteML } from 'maplibre-gl'
import { disposerCarte, signatureDisposition, type Etiquette, type GroupeCarte, type Mesure } from '../lib/dispositionCarte'
import { cercle, cle, endroitDe, villeDe } from '../lib/endroits'
import { chargerMapLibre, creditsReplies, urlStyleCarte } from '../lib/fondCarte'
import { autourDe, avantLesNoms, cadrer, choisirRelief, COUCHE_BATIMENTS, coucheBatiments, deplier, LUMIERE, MONDE, MONDE_ENTIER, PENTE, PENTE_MAX, penteMax, reliefChoisi, SEUIL_3D, type Camera } from '../lib/relief'
import { select, success, tap } from '../lib/haptic'
import { scenesDejaVues } from '../lib/scenes'
import { ancienne, arrierePlanVoulu, autorisation, cadre, distance, ilYA, libelle, lirePosition, messagePosition, POSITION_DEMO, suivre, texteDistance, vouloirArrierePlan, type Autorisation } from '../lib/localisation'
import { enCours, finDuree, prochaineFin, texteJusqua, type Duree } from '../lib/positions'
import { NATIF_IOS } from '../lib/pont'
import { useHome } from '../lib/store'
import type { Endroit, Member, Position, ReglagesPartage } from '../lib/types'
import { EndroitSheet } from './endroits'
import { RondAppel } from './appeler'
import { DrawSheet } from './planche'
import { BienArriveLigne, EnRouteSheet } from './enRoute'
import { BoutonUrgences, UrgencesSheet } from './urgences'
import { useDemandePartage, useDemandeUrgences } from '../lib/demandes'
import type { ModeUrgences } from '../lib/urgences'
import { IconeEndroit, PastilleEndroit } from './iconeEndroit'
import { ChoixDuree, ConfidentialiteSheet, LienConfidentialite, MaPosition, PartageSheet, Tuile } from './maPosition'
import { Avatar, Btn, Screen, Volet } from './ui'
import type { EnvieLieu } from '../lib/envies'

/** De la place en haut pour les têtes (le repère est accroché par sa pointe, en bas). */
const MARGES = { top: 84, bottom: 28, left: 44, right: 44 }

type Point = { m: Member; p: Position }

/** Les proches qui ont un téléphone, avec leur position s'ils la partagent ; moi en premier. Un partage pour un temps
 *  disparaît à son heure (la carte se redessine à ce moment-là). */
function useFamillePositions() {
  const { state } = useHome()
  const [tic, setTic] = useState(0)
  useEffect(() => {
    const fin = prochaineFin(state.positions)
    if (fin == null) return
    const t = window.setTimeout(() => setTic((n) => n + 1), Math.min(fin - Date.now() + 500, 2 ** 31 - 1))
    return () => window.clearTimeout(t)
  }, [state.positions, tic])
  return useMemo(() => {
    const parId = new Map(state.positions.filter((p) => enCours(p)).map((p) => [p.member_id, p]))
    const gens = state.members.filter((m) => m.user_id).sort((a, b) => (a.id === state.me.id ? -1 : b.id === state.me.id ? 1 : 0))
    const points: Point[] = gens.flatMap((m) => (parId.has(m.id) ? [{ m, p: parId.get(m.id)! }] : []))
    return { gens, points, parId, moi: parId.get(state.me.id) ?? null }
  }, [state.positions, state.members, state.me.id, tic])
}

/** Mes réglages de partage gardés sur ce téléphone (approximative, « Bien arrivé ! ») : on les retrouve en repartageant. */
const REGLAGES = 'nidoo.partage.reglages'
function reglagesGardes(): { approx: boolean; prevenir: boolean } {
  try {
    const r = JSON.parse(localStorage.getItem(REGLAGES) ?? '{}') as { approx?: boolean; prevenir?: boolean }
    return { approx: !!r.approx, prevenir: !!r.prevenir }
  } catch {
    return { approx: false, prevenir: false }
  }
}
function garderReglages(r: ReglagesPartage) {
  try {
    const avant = reglagesGardes()
    localStorage.setItem(REGLAGES, JSON.stringify({ approx: r.approx ?? avant.approx, prevenir: r.prevenir ?? avant.prevenir }))
  } catch {
    /* tant pis : les réglages par défaut */
  }
}

/** Partager (ou remettre à jour) ma position : lue sur le téléphone, puis envoyée à la maison. */
export function usePartager() {
  const { api, run, state, toast } = useHome()
  const [occupe, setOccupe] = useState(false)
  // « Activer le partage » qui n'aboutit pas (refusé, pas de signal) : dit sous le bouton, là où on a touché (la
  // relecture du 6 déc. : pas de bannière) ; une remise à jour depuis la carte garde son petit message
  const [erreur, setErreur] = useState<{ texte: string; n: number } | null>(null)
  // chaque demande a son numéro : si on coupe le partage pendant que le GPS cherche, la position trouvée ne part pas
  const ticket = useRef(0)
  const partager = async (premiereFois: boolean, reglages?: ReglagesPartage) => {
    if (occupe) return false
    const n = ++ticket.current
    setOccupe(true)
    if (premiereFois) setErreur(null)
    try {
      const p = api.mode === 'local' ? POSITION_DEMO : await lirePosition()
      if (n !== ticket.current) return false
      const ok = await run((a) => a.partagerPosition(state.family.id, p, reglages))
      // l'iPhone suit ensuite les déplacements, même appli fermée (il demande « Toujours » la première fois), sauf si
      // on a coupé le partage en arrière-plan
      if (ok && premiereFois) await suivre(arrierePlanVoulu())
      return ok
    } catch (e) {
      if (premiereFois) setErreur((x) => ({ texte: messagePosition(e), n: (x?.n ?? 0) + 1 }))
      else toast(messagePosition(e), 'err')
      return false
    } finally {
      setOccupe(false)
    }
  }
  const arreter = async () => {
    ticket.current++
    select()
    const ok = await run((a) => a.arreterPosition(state.family.id))
    if (ok) await suivre(false)
    return ok
  }
  /** Pour combien de temps, approximative, « Bien arrivé ! » : tout de suite (la position précise revient aussitôt). */
  const regler = async (r: ReglagesPartage) => {
    garderReglages(r)
    const ok = await run((a) => a.reglerPosition(state.family.id, r))
    if (ok && r.approx === false) void partager(false)
    return ok
  }
  return { partager, arreter, regler, occupe, erreur }
}

/** L'aperçu dans « Mes proches » : qui est où, en un coup d'œil ; touché, la carte s'ouvre. */
export function OuEstApercu({ onOuvrir }: { onOuvrir: () => void }) {
  const { state } = useHome()
  const { points, moi } = useFamillePositions()
  const autres = points.filter((x) => x.m.id !== state.me.id).slice(0, 3)
  useReprendreSuivi(!!moi)
  return (
    <button onClick={() => (tap(), onOuvrir())} className="presse groupe mx-4 mt-4 flex w-[calc(100%-2rem)] items-center gap-3 p-3.5 text-left shadow-carte">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[#E3F1FD] text-[#2F7FD0]">
        <MapPin size={22} strokeWidth={2.4} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-corps font-semibold">Où sont mes proches ?</span>
        <span className="block truncate text-note text-brume">
          {autres.length
            ? autres.map((x) => `${x.m.display_name} · ${endroitDe(x.p, state.endroits)?.nom ?? x.p.ville ?? libelle(x.p)}`).join('  ·  ')
            : moi
              ? 'Ta position est partagée. Les autres peuvent partager la leur aussi.'
              : 'Voir où chacun se trouve, s’il l’accepte.'}
        </span>
      </span>
      {/* deux têtes au plus (et aucune sur les petits iPhone) : « Où sont mes proches ? » tient sur une ligne */}
      {autres.length > 0 && (
        <span className="flex shrink-0 -space-x-2.5 max-[379px]:hidden">
          {autres.slice(0, 2).map((x) => (
            <span key={x.m.id} className="flex shrink-0 rounded-full ring-2 ring-carte">
              <Avatar m={x.m} size={30} />
            </span>
          ))}
        </span>
      )}
      <ChevronRight size={18} className="shrink-0 text-pale" />
    </button>
  )
}

/** Dans l'appli iPhone : si je partage ma position ici, le suivi en arrière-plan est bien en route — ou bien arrêté,
 *  si je l'ai coupé (une fois par session). */
let suiviRepris = false
function useReprendreSuivi(jePartage: boolean) {
  useEffect(() => {
    if (!NATIF_IOS || !jePartage || suiviRepris) return
    suiviRepris = true
    void suivre(arrierePlanVoulu())
  }, [jePartage])
}

/** Le partage en arrière-plan coupé : l'iPhone ne suit plus mes déplacements, ni appli fermée ni appli ouverte (le
 *  pont de l'appli fait les deux ensemble). Appli ouverte, c'est donc la page qui envoie une position fraîche : à
 *  l'ouverture et à chaque retour dans l'appli, si la dernière a plus de deux minutes. Rien ne s'affiche (pas de
 *  message d'erreur à chaque retour) : au pire, la carte montre la position d'avant, avec son heure. Suivi en route, une
 *  position imprécise (à plus de 100 m près) se refait de la même façon. */
export function SuiviPosition() {
  const { state, api, reload } = useHome()
  const moi = state.positions.find((p) => p.member_id === state.me.id && enCours(p))
  const fid = state.family.id
  // à plus de 100 m près (une position des antennes, gardée par le suivi en arrière-plan), elle se refait aussi
  // (Elisa, 20 déc. : la position des urgences, lue à l'instant, était plus juste que celle de la carte)
  const imprecise = !!moi && !moi.approx && (moi.precision_m ?? 0) > 100
  const vu = useRef({ partage: !!moi, le: moi?.updated_at, imprecise })
  vu.current = { partage: !!moi, le: moi?.updated_at, imprecise }
  useEffect(() => {
    if (!NATIF_IOS || api.mode === 'local') return
    let enCoursEnvoi = false
    const envoyer = async () => {
      const { partage, le, imprecise } = vu.current
      if (!partage || (arrierePlanVoulu() && !imprecise) || document.visibilityState !== 'visible' || enCoursEnvoi) return
      if (le && Date.now() - new Date(le).getTime() < 2 * 60000) return
      enCoursEnvoi = true
      try {
        const p = await lirePosition()
        await api.partagerPosition(fid, p)
        await reload()
      } catch {
        /* pas de position pour l'instant : on réessaiera au prochain retour */
      } finally {
        enCoursEnvoi = false
      }
    }
    void envoyer()
    const retour = () => void envoyer()
    document.addEventListener('visibilitychange', retour)
    return () => document.removeEventListener('visibilitychange', retour)
  }, [fid, api, reload])
  return null
}

/** La carte, avec des proches dessus : un gros tiers de l'écran (Elisa, 26 novembre : « davantage de place à la
 *  carte » ; 18 déc. : « la carte est trop grande ») ; le plein écran est à un toucher. */
const HAUTEUR_CARTE = 'clamp(260px, 38vh, 350px)'
/** Personne sur la carte (seulement nos lieux, ou rien) : elle n'a que « Retrouve tes proches ici » et la maison à
 *  montrer. Plus basse, elle laisse ce qui suit au-dessus de la barre des onglets dès l'arrivée (Elisa, 6 déc. : le
 *  bouton était coupé) ; dès qu'un proche y apparaît, elle reprend sa taille en glissant. */
const HAUTEUR_CARTE_VIDE = 'clamp(210px, 28vh, 260px)'

/** En démo seulement : voir mon partage comme dans l'appli iPhone (« Partage en arrière-plan »), pour le montrer. */
const AUTO_DEMO: Autorisation | null = (() => {
  if (import.meta.env.MODE !== 'demo') return null
  try {
    const a = localStorage.getItem('nidoo.demo.autorisation')
    return a === 'active' || a === 'toujours' || a === 'refusee' ? a : null
  } catch {
    return null
  }
})()

/** Safari ne retient pas la page quand ce qui est plus haut que l'écran change de hauteur (pas d'« overflow-anchor ») :
 *  là où ça compte, on la retient nous-mêmes. Ailleurs, le navigateur s'en charge déjà. */
const PAGE_RETENUE = typeof CSS !== 'undefined' && !!CSS.supports?.('overflow-anchor', 'auto')

/** Le titre d'une partie de la page, comme sur les autres onglets (« En famille », dans le fil) ; à droite, son action
 *  (elle ne grandit pas la ligne : les trois titres gardent le même air autour d'eux). */
function Titre({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className={`mx-5 mt-7 flex items-center justify-between gap-3 ${action ? 'mb-3' : 'mb-2'}`}>
      <h2 className="min-w-0 font-rond text-titre3">{children}</h2>
      {action && <span className="-my-2 flex shrink-0">{action}</span>}
    </div>
  )
}

/** La page : la carte d'abord (elle s'agrandit aussi en plein écran), mon partage juste dessous, puis mes proches,
 *  mes trajets (« Je suis en route ») et nos lieux ; ce qu'on garde (et pour qui) derrière un lien, tout en bas
 *  (Elisa, 26 novembre : « de façon UI UX » ; 2 déc. : l'interface qu'elle a envoyée — de vrais titres, « + » en face
 *  de « Nos lieux », des tuiles ; 3 déc. : la localisation d'abord, le partage à un seul endroit, des textes plus
 *  courts, moins de couleurs). */
/** La carte de la famille : son onglet (Elisa, 30 nov.), avec le grand titre des autres onglets. */
export function OuEstPage({ onInviter }: { onInviter: () => void }) {
  const { state, api, run } = useHome()
  const { gens, points, parId, moi } = useFamillePositions()
  const { partager, arreter, regler, occupe, erreur } = usePartager()
  // je commence à partager : pour une heure, jusqu'à ce soir, ou toujours
  const [duree, setDuree] = useState<Duree | null>(null)
  const [partageOuvert, setPartageOuvert] = useState(false)
  const partageId = useId()
  const [demandeGuide, setDemandeGuide] = useState(0)
  // Après un partage, l'invitation sera de nouveau repliée si on l'arrête ou s'il expire.
  const jePartage = !!moi
  useEffect(() => {
    if (jePartage) {
      setPartageOuvert(false)
      setDuree(null)
    }
  }, [jePartage])
  const reglable = !!state.positionsReglables
  // le partage vient de commencer d'ici : sa carte arrive avec un halo vert (pas de bannière : c'est elle qui le dit)
  const [vientDePartager, setVientDePartager] = useState(false)
  const commencer = () => {
    if (reglable && duree == null) return
    tap()
    const gardes = reglagesGardes()
    void partager(true, reglable && duree != null ? { jusqua: finDuree(duree), approx: gardes.approx, prevenir: gardes.prevenir } : undefined).then((ok) => ok && setVientDePartager(true))
  }
  // mon partage : la feuille ouverte (ses réglages, ou ce qu'on garde et pour qui)
  const [feuille, setFeuille] = useState<'partage' | 'confidentialite' | null>(null)
  // la carte de mon partage, sous le plan : l'invitation « Partager ma position », ou où il en est
  const inviter = useRef<HTMLDivElement>(null)
  const hautInviter = useRef(0)
  const dernierPartageOuvert = useRef(partageOuvert)
  const finTransitionPartage = useRef(0)
  // venu de Famille › Réglages › Partage de position : les réglages de mon partage ; sinon, « Partager ma position »
  useDemandePartage(() => {
    if (moi) setFeuille('partage')
    else { setPartageOuvert(true); setDemandeGuide(n => n + 1) }
  })
  const defile = useRef(0)
  const [focus, setFocus] = useState<{ id: string; n: number } | null>(null)
  const [auto, setAuto] = useState<Autorisation | null>(null)
  // nos lieux : la fiche ouverte (« nouvelle », ou celle qu'on modifie), et celle qui vient d'arriver
  const [fiche, setFiche] = useState<Endroit | 'nouvelle' | null>(null)
  const [arrivee, setArrivee] = useState<string | null>(null)
  const [enRoute, setEnRoute] = useState(false)
  // à qui j'envoie une petite attention, depuis sa ligne ou sa fiche sur la carte
  const [attention, setAttention] = useState<string | null>(null)
  // « Urgences » : les numéros, et mon adresse à dire aux secours (Elisa, 3 déc.)
  const [urgences, setUrgences] = useState<ModeUrgences | null>(null)
  // le widget « Urgences » : « Qui appeler ? », le message prêt pour mon contact principal, ou un contact à ajouter
  useDemandeUrgences((m) => setUrgences(m))
  const cadreCarte = useRef<HTMLDivElement>(null)
  // la tête choisie : sa fiche est ouverte sur la carte, et sa ligne s'éclaire dans la liste (Elisa, 2 déc. : « pratique »)
  const [choisi, setChoisi] = useState<string | null>(null)
  // (« Voir nos envies sur la carte », du 9 déc., est retiré — Elisa, 14 déc. : « supprime » ; cette carte ne montre
  // que les proches et nos lieux. CarteFamille sait encore dessiner des envies, mais plus personne ne lui en donne.)
  const viser = (id: string) => setFocus((f) => ({ id, n: (f?.n ?? 0) + 1 }))
  /** Touché dans la liste : la carte va vers lui et sa fiche s'ouvre ; si la carte est sortie de l'écran, la page
   *  remonte d'abord jusqu'à elle. Retouché : sa fiche se ferme (la carte remontre tout le monde). */
  const montrer = (id: string) => {
    if (choisi === id) return setChoisi(null)
    setChoisi(id)
    const el = cadreCarte.current
    const page = el?.closest<HTMLElement>('.overflow-y-auto')
    if (el && page) {
      const r = el.getBoundingClientRect()
      const haut = page.getBoundingClientRect().top + 52 // sous la barre du haut
      if (r.top < haut || r.bottom > window.innerHeight) page.scrollTo({ top: 0, behavior: 'smooth' })
    }
    viser(id)
  }
  const maintenant = Date.now()
  const ou = (p: Position) => endroitDe(p, state.endroits)
  const ici = moi ? ou(moi) : null
  const autres = gens.filter((m) => m.id !== state.me.id)
  useReprendreSuivi(!!moi)
  // Je commence ou j'arrête de partager (ou mon partage arrive à son heure) : la carte de mon partage, sous le plan,
  // change de hauteur (l'invitation, ou les lignes de mon partage). Ce qu'on regarde ne saute pas : si on a défilé
  // plus bas que le plan, la page se décale d'autant. (On part d'où la page en était avant : arrivée tout en bas, le
  // navigateur l'a déjà remontée de lui-même quand elle a raccourci.)
  useEffect(() => {
    const page = cadreCarte.current?.closest<HTMLElement>('.overflow-y-auto')
    if (!page || PAGE_RETENUE) return
    const noter = () => {
      defile.current = page.scrollTop
    }
    noter()
    page.addEventListener('scroll', noter, { passive: true })
    return () => page.removeEventListener('scroll', noter)
  }, [])
  useLayoutEffect(() => {
    const plan = cadreCarte.current
    const page = plan?.closest<HTMLElement>('.overflow-y-auto')
    if (!plan || !page || !page.clientHeight) return // (l'onglet est caché : rien à mesurer)
    const avant = hautInviter.current
    const haut = inviter.current ? inviter.current.offsetHeight + 16 : 0 // (avec sa marge du haut)
    hautInviter.current = haut
    const voletChange = dernierPartageOuvert.current !== partageOuvert
    dernierPartageOuvert.current = partageOuvert
    // Le volet gère son propre défilement guidé ; ne pas compenser sa hauteur pendant la transition.
    if (voletChange) finTransitionPartage.current = performance.now() + 340
    if (PAGE_RETENUE || haut === avant || performance.now() < finTransitionPartage.current) return
    // (52 : la barre du haut, qui couvre le début de la page)
    if (defile.current + 52 >= plan.offsetTop + plan.offsetHeight) page.scrollTop = defile.current + haut - avant
    defile.current = page.scrollTop
  })
  useEffect(() => {
    // Sur iOS sans overflow-anchor : mémoriser aussi la hauteur finale, même sans nouveau rendu React.
    const t = window.setTimeout(() => {
      hautInviter.current = inviter.current ? inviter.current.offsetHeight + 16 : 0
    }, 340)
    return () => window.clearTimeout(t)
  }, [partageOuvert])
  // un lieu enregistré : sa ligne s'éclaire et la carte va le montrer (pas de bandeau : ça se voit)
  useEffect(() => {
    if (!arrivee) return
    const e = state.endroits.find((x) => cle(x.nom) === arrivee && !x.id.startsWith('nouveau-'))
    if (e) viser(`endroit:${e.id}`)
    const t = window.setTimeout(() => setArrivee(null), 1800)
    return () => window.clearTimeout(t)
  }, [arrivee, state.endroits]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (api.mode === 'local') return
    const lire = () => void autorisation().then(setAuto)
    lire()
    // de retour des Réglages de l'iPhone (« Position › Toujours ») : la carte de mon partage le dit tout de suite
    const retour = () => document.visibilityState === 'visible' && lire()
    document.addEventListener('visibilitychange', retour)
    return () => document.removeEventListener('visibilitychange', retour)
  }, [api.mode, moi?.updated_at])
  // ce que fait vraiment le partage : « même appli fermée » seulement si l'iPhone l'autorise (lib/positions.ts, etatPartage)
  const natif = NATIF_IOS || !!AUTO_DEMO
  const autoVue = AUTO_DEMO ?? auto
  // le partage en arrière-plan, que l'on peut couper ou remettre (Elisa, 2 déc. : « on doit pouvoir le modifier »)
  const [arriere, setArriere] = useState(arrierePlanVoulu)
  const changerArriere = async (oui: boolean) => {
    vouloirArrierePlan(oui)
    setArriere(oui)
    if (!oui) return void suivre(false)
    const etat = await suivre(true)
    if (!etat) return // (sur le web, en démo : rien de plus à faire)
    setAuto(etat)
    // iOS ne propose « Toujours » qu'une fois : sinon, il se choisit dans Réglages › NIDOO › Position
    if (etat !== 'toujours') window.location.href = 'app-settings:'
  }

  // sur le web (pas de suivi en arrière-plan) : ma position se remet à jour en ouvrant la carte, si elle a plus de 5 min
  useEffect(() => {
    if (NATIF_IOS || api.mode === 'local' || !moi) return
    if (maintenant - new Date(moi.updated_at).getTime() < 5 * 60000) return
    void autorisation().then((a) => (a === 'active' || a === 'toujours') && partager(false))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // « Demander » à un proche qui ne partage pas : un petit mot, sans obligation (Elisa, 30 nov.)
  const [demandes, setDemandes] = useState<string[]>([])
  const demander = async (m: Member) => {
    if (demandes.includes(m.id)) return
    setDemandes((d) => [...d, m.id])
    let ids: string[] = []
    const ok = await run(async (a) => {
      ids = await a.sendThoughts(state.family.id, state.me.id, [m.id], 'mot', 'Tu veux bien partager ta position dans Nidoo ? Seulement si tu en as envie 💜')
    })
    if (!ok) return setDemandes((d) => d.filter((x) => x !== m.id))
    scenesDejaVues(ids)
    success()
  }

  return (
    <>
    {/* « Où sont mes proches ? » (Elisa, 2 déc. : plutôt que « Ma famille sur la carte » ; 3 déc. : on le garde) */}
    <Screen
      principal
      title={'Où sont mes proches\u00a0?'}
      // le bouton « Urgences » reste en haut à droite, même quand on descend : le titre lui laisse sa place
      titreClasse="pr-[128px]! [html.grand-texte_&]:pr-[158px]!"
      trailing={<BoutonUrgences onClick={() => setUrgences('appeler')} />}
      // en défilant, la barre garde le titre de la page (Elisa, 3 déc. : plus « Mes proches », le nom d'une rubrique) ;
      // alignée à gauche, comme le grand titre, pour qu'il tienne en entier à côté d'« Urgences »
      barreClasse="left-5 right-[136px] text-left! max-[359px]:hidden"
    >
      {/* la carte d'abord, et plus grande ; un passe-partout blanc comme les autres cartes de la page (Elisa,
          25 novembre : « améliore le cadre ») ; dedans, la 3D, ma position et le plein écran */}
      {/* un passe-partout plus fin (Elisa, 30 nov.) ; « ma position » sur la carte la remet aussi à jour : plus de
          ligne « Actualiser » sous la carte */}
      <div ref={cadreCarte} className="mx-4 rounded-[24px] bg-carte p-1 shadow-carte">
        <CarteFamille
          points={points}
          moi={state.me.id}
          focus={focus}
          hauteur={!points.length ? HAUTEUR_CARTE_VIDE : HAUTEUR_CARTE}
          endroits={state.endroits}
          cherche={occupe}
          onMoi={moi ? () => { viser(state.me.id); void partager(false) } : undefined}
          choisi={choisi}
          onChoisir={setChoisi}
          onEnRoute={autres.length > 0 ? () => setEnRoute(true) : undefined}
          onAttention={setAttention}
        />
      </div>


      {/* mon partage, juste sous la carte, et seulement là (Elisa, 3 déc. : plus de « Ma position » en bas, qui
          faisait doublon) : je ne partage pas, l'invitation à le faire ; je partage, où il en est (touché : le régler
          ou l'arrêter) et, dans l'appli iPhone, le partage en arrière-plan */}
      <div ref={inviter} className="mt-4">
      {moi ? (
        <MaPosition moi={moi} natif={natif} auto={autoVue} arriere={arriere} arrivee={vientDePartager} onReglages={() => setFeuille('partage')} onArriere={(v) => void changerArriere(v)} />
      ) : (
        <div className="groupe mx-4 shadow-carte">
          <button type="button" aria-expanded={partageOuvert} aria-controls={partageId}
            onClick={() => (tap(), setPartageOuvert((o) => !o))}
            className="presse-ligne flex w-full items-center gap-3 p-3.5 text-left">
            <Tuile className="bg-teinte-doux text-teinte-fonce">
              <LocateFixed size={21} strokeWidth={2.4} />
            </Tuile>
            <span className="min-w-0 flex-1">
              <span className="block text-corps font-semibold">Partager ma position</span>
              <span className="block text-note text-brume">Position non partagée</span>
            </span>
            <ChevronDown size={18} strokeWidth={2.4} className={`shrink-0 text-brume transition-transform duration-300 motion-reduce:transition-none ${partageOuvert ? 'rotate-180' : ''}`} aria-hidden="true" />
          </button>
          <Volet id={partageId} ouvert={partageOuvert} guider="fin" signal={demandeGuide}>
          <div className="px-4 pb-4">
            <p className="text-sous text-brume">
              Tes proches te voient sur la carte{NATIF_IOS ? ', et ta position suit quand tu bouges, même appli fermée' : ''}. Tu peux arrêter quand tu veux.
            </p>
            {auto === 'refusee' && (
              <p className="mt-2 text-note font-semibold text-peche-fonce">
                {NATIF_IOS ? (
                  <a href="app-settings:" className="underline">Autorise la localisation dans les réglages de ton iPhone.</a>
                ) : (
                  'Autorise la localisation dans les réglages de ton navigateur.'
                )}
              </p>
            )}
            {reglable && (
              <div className="mt-3">
                <p className="mb-1.5 text-note font-semibold text-brume">Choisis une durée</p>
                <ChoixDuree valeur={duree} onChoix={setDuree} />
              </div>
            )}
            {!reglable && <p className="mt-2 text-note text-brume">Le partage reste actif jusqu’à ce que tu l’arrêtes.</p>}
            <Btn className="mt-3" onClick={commencer} disabled={occupe || (reglable && duree == null)} neutreDesactive>
              {/* l'épingle sautille tant qu'on cherche la position */}
              <MapPin size={18} strokeWidth={2.4} className={occupe ? 'epingle-cherche' : ''} /> {occupe ? 'Localisation en cours…' : 'Activer le partage'}
            </Btn>
            {erreur && auto !== 'refusee' && (
              <p key={erreur.n} role="alert" className="secoue mt-2.5 px-1 text-center text-note font-semibold text-peche-fonce">{erreur.texte}</p>
            )}
          </div>
          </Volet>
        </div>
      )}
      </div>

      {/* mes proches, juste sous la carte (Elisa, 26 novembre : « Mes proches » plutôt que « La famille ») */}
      {/* seul dans la famille : une invitation, avec un vrai bouton (Elisa, 30 nov.) */}
      {!autres.length ? (
        <div className="groupe mx-4 mt-4 flex flex-col items-center px-5 pb-5 pt-5 text-center shadow-carte">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-teinte-doux text-teinte">
            <Users size={26} strokeWidth={2.2} />
          </span>
          <p className="mt-3 text-corps font-bold">Retrouve ta famille sur la carte</p>
          <p className="mt-1 text-sous text-brume">Tes proches apparaîtront ici quand ils partageront leur position.</p>
          <Btn className="mt-4" onClick={() => { tap(); onInviter() }}>Inviter mes proches</Btn>
        </div>
      ) : (
      <>
      <Titre>Mes proches</Titre>
      <div className="groupe mx-4 shadow-carte">
        {/* ceux qui partagent leur position d'abord (dans l'ordre de la famille), les autres ensuite */}
        {[...autres].sort((a, b) => Number(parId.has(b.id)) - Number(parId.has(a.id))).map((m, i, t) => {
          const p = parId.get(m.id)
          const loin = p && moi ? texteDistance(distance(p, moi)) : null
          // à un de nos lieux : « École » plutôt que la rue (Elisa, 26 novembre)
          const la = p ? ou(p) : null
          const dernier = i === t.length - 1
          // sa fiche est ouverte sur la carte : sa ligne s'éclaire (la liste et la carte parlent de la même personne)
          const surLui = !!p && choisi === m.id
          return (
            <div key={m.id} className={`relative flex items-center gap-3 pl-3.5 transition-colors duration-200 ${surLui ? 'bg-[#F5F1FD]' : ''}`}>
              <button
                onClick={() => p && (select(), montrer(m.id))}
                disabled={!p}
                aria-current={surLui ? 'true' : undefined}
                className="presse-ligne flex min-w-0 flex-1 items-center gap-3 py-2.5 text-left"
                aria-label={p ? (surLui ? `${m.display_name} : fermer sa fiche` : `Voir ${m.display_name} sur la carte`) : `${m.display_name} ne partage pas sa position`}
              >
                <span className={`relative flex shrink-0 ${p ? '' : 'opacity-50'}`}>
                  <Avatar m={m} size={44} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className={`block wrap-break-word text-corps font-semibold ${p ? '' : 'text-brume'}`}>{m.display_name}</span>
                  {p ? (
                    <>
                      {la ? (
                        <span className={`flex min-w-0 items-center gap-1 text-note font-semibold ${ancienne(p, maintenant) ? 'text-brume' : 'text-encre'}`}>
                          <IconeEndroit nom={la.nom} size={14} />
                          <span className="min-w-0 wrap-break-word">{la.nom}</span>
                        </span>
                      ) : (
                        <span className={`block wrap-break-word text-note ${ancienne(p, maintenant) ? 'text-brume' : 'text-encre'}`}>{libelle(p)}</span>
                      )}
                      <span className="flex flex-wrap items-center gap-x-1.5 text-mini text-brume">
                        {ilYA(p.updated_at, maintenant)}
                        {/* approximative : à 1 km près, la distance ne veut rien dire */}
                        {p.approx ? <> · à 1 km près</> : loin && <> · {loin}</>}
                        {p.jusqua && <> · {texteJusqua(p)}</>}
                        {p.batterie != null && p.batterie <= 20 && (
                          <span className="flex items-center gap-0.5 font-semibold text-rouge">
                            · <BatteryLow size={13} strokeWidth={2.4} /> {p.batterie} %
                          </span>
                        )}
                      </span>
                    </>
                  ) : (
                    <span className="block wrap-break-word text-note text-brume">Position non partagée</span>
                  )}
                </span>
              </button>
              <span className="flex items-center gap-2 pr-3.5">
                {/* une petite attention, pas un appel (Elisa, 21 déc. : « le téléphone, c'est juste pour les contacts
                    d'urgence ; nous, c'est attention ») */}
                <button onClick={() => (tap(), setAttention(m.id))} aria-label={`Envoyer une attention à ${m.display_name}`} className="presse cible flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teinte-doux text-teinte-fonce">
                  <Heart size={17} strokeWidth={2.5} fill="currentColor" aria-hidden="true" />
                </button>
                {p && (
                  <a href={versDe(p)} target="_blank" rel="noreferrer" onClick={() => tap()} aria-label={`Itinéraire vers ${m.display_name}`} className="presse cible flex h-9 w-9 items-center justify-center rounded-full bg-teinte-doux text-teinte-fonce">
                    <Navigation size={16} strokeWidth={2.6} />
                  </a>
                )}
                {/* il a NIDOO mais ne partage pas : lui demander, gentiment (un petit mot) */}
                {!p && m.user_id && api.mode !== 'local' && (
                  <button onClick={() => void demander(m)} disabled={demandes.includes(m.id)} aria-label={demandes.includes(m.id) ? `Demande envoyée à ${m.display_name}` : `Demander à ${m.display_name} de partager sa position`} className={`presse btn-fondu flex h-9 shrink-0 items-center gap-1 rounded-full px-3.5 text-note font-bold ${demandes.includes(m.id) ? 'bg-vert-doux text-vert-fonce' : 'bg-teinte-doux text-teinte-fonce'}`}>
                    {/* demandé : la coche se pose d'un rebond, la pastille passe au vert (pas de bannière) */}
                    {demandes.includes(m.id) ? <><Check size={14} strokeWidth={3} className="icone-saute" /> Demandé</> : 'Demander'}
                  </button>
                )}
              </span>
              {/* le trait sous la ligne, du texte jusqu'au bord (avant : seulement sous les boutons) */}
              {!dernier && <span className="pointer-events-none absolute bottom-0 left-[70px] right-0 h-px bg-trait" aria-hidden="true" />}
            </div>
          )
        })}
      </div>
      </>
      )}

      {/* « Je suis en route » (Elisa, 26 novembre) : un petit mot à mes proches, avec l'heure d'arrivée ;
          3 déc. : sa rubrique, « Mes trajets », et le lilas des icônes plutôt que le marron */}
      {autres.length > 0 && (
        <>
        <Titre>Mes trajets</Titre>
        <div className="groupe mx-4 shadow-carte">
          <button onClick={() => (tap(), setEnRoute(true))} className="presse ligne-glisse relative flex w-full items-center gap-3 p-3.5 text-left">
            <Tuile className="vignette bg-teinte-doux text-teinte-fonce">
              <Car size={21} strokeWidth={2.3} />
            </Tuile>
            <span className="min-w-0 flex-1">
              <span className="block text-corps font-semibold">Je suis en route</span>
              <span className="block wrap-break-word text-note text-brume">Prévenir mes proches</span>
            </span>
            <ChevronRight size={18} className="fleche shrink-0 text-pale" />
            <span className="pointer-events-none absolute bottom-0 left-[70px] right-0 h-px bg-trait" aria-hidden="true" />
          </button>
          {/* « Je suis bien arrivé » (Elisa, 10 déc.) : juste dessous, un seul geste */}
          <BienArriveLigne icone={(i) => <Tuile className="vignette bg-vert-doux text-vert-fonce">{i}</Tuile>} />
        </div>
        </>
      )}

      {/* nos lieux (Elisa, 26 novembre : « enregistrer des adresses, école, travail, pour ne pas mettre l'adresse
          complète mais école » ; « Nos lieux » plutôt que « Nos adresses ») : qui s'y trouve se lit « École ».
          2 déc. : « + » en face du titre (plus de ligne « Ajouter un lieu » au bout de la liste), des tuiles et des
          lignes plus aérées. */}
      <Titre
        action={
          // (pas encore de lieu : la ligne « Ajouter un lieu », dessous, suffit — pas deux boutons pour la même chose)
          state.endroits.length > 0 && (
            <button type="button" onClick={() => (tap(), setFiche('nouvelle'))} aria-label="Ajouter un lieu" className="presse ajout-plus cible flex h-9 w-9 items-center justify-center rounded-full bg-teinte text-white shadow-[0_4px_12px_-6px_rgba(87,55,182,0.45)]">
              <Plus size={21} strokeWidth={2.7} />
            </button>
          )
        }
      >
        Nos lieux
      </Titre>
      <div className="groupe mx-4 shadow-carte">
        {state.endroits.map((e, i, tous) => {
          const la = points.filter((x) => ou(x.p)?.id === e.id).map((x) => x.m)
          const trait = i < tous.length - 1 ? 'border-b border-trait' : ''
          return (
            <div key={e.id} data-retire={`lieu-maison:${e.id}`} className={`flex items-center ${arrivee === cle(e.nom) ? 'ligne-arrive' : ''}`}>
              <button
                onClick={() => (tap(), setFiche(e))}
                className="presse-ligne ligne-glisse flex min-w-0 flex-1 items-center gap-3 self-stretch pl-3.5 text-left"
                aria-label={`${e.nom}${la.length ? `, ${la.map((m) => m.display_name).join(' et ')} y ${la.length > 1 ? 'sont' : 'est'}` : ''} : modifier`}
              >
                <span className="vignette flex shrink-0"><PastilleEndroit nom={e.nom} size={44} /></span>
                <span className={`flex min-h-[68px] min-w-0 flex-1 items-center gap-2 self-stretch py-3 pr-3 ${trait}`}>
                  <span className="min-w-0 flex-1">
                    <span className="block wrap-break-word text-corps font-semibold">{e.nom}</span>
                    <span className="block wrap-break-word text-note text-brume">{villeDe(e.adresse) ?? 'Position enregistrée'}</span>
                  </span>
                  {/* qui y est en ce moment */}
                  {la.length > 0 && (
                    <span className="flex shrink-0 -space-x-2">
                      {la.slice(0, 3).map((m) => (
                        <span key={m.id} className="flex shrink-0 rounded-full ring-2 ring-carte">
                          <Avatar m={m} size={26} />
                        </span>
                      ))}
                    </span>
                  )}
                  <IndiceModifier />
                </span>
              </button>
              {/* son numéro (la crèche, l'école) : l'appeler d'un toucher (Elisa, 1ᵉʳ déc.) */}
              {e.telephone && (
                <span className={`flex items-center self-stretch pr-3.5 ${trait}`}>
                  <RondAppel numero={e.telephone} nom={e.nom} />
                </span>
              )}
            </div>
          )
        })}
        {/* pas encore de lieu : la ligne qui invite (ensuite, « + » suffit) */}
        {!state.endroits.length && (
          <button onClick={() => (tap(), setFiche('nouvelle'))} className="presse-ligne ligne-glisse flex w-full items-center gap-3 pl-3.5 text-left">
            <Tuile className="vignette bg-teinte-doux text-teinte-fonce">
              <Plus size={21} strokeWidth={2.6} />
            </Tuile>
            <span className="flex min-w-0 flex-1 items-center gap-2 py-3 pr-3">
              <span className="min-w-0 flex-1">
                <span className="block text-corps font-semibold text-teinte-fonce">Ajouter un lieu</span>
                <span className="block wrap-break-word text-note text-brume">Maison, école, travail…</span>
              </span>
              <ChevronRight size={18} className="fleche shrink-0 text-pale" aria-hidden="true" />
            </span>
          </button>
        )}
      </div>
      {/* tant que c'est vrai : nos lieux ne quittent pas ce téléphone (Elisa, 3 déc. : une ligne courte, pour ne pas
          laisser croire qu'ils sont partagés ; à quoi ils servent, la ligne « Ajouter un lieu » le dit déjà) */}
      {!state.endroitsPartages && <p className="mt-2 px-5 text-note text-brume">Lieux enregistrés sur cet appareil</p>}

      {/* ce qu'on garde, et pour qui : derrière un lien, tout en bas (avant : deux lignes de texte). Les crédits de la
          carte (© OpenStreetMap…) restent sur la carte elle-même : plus de ligne en double ici (Elisa, 3 déc.). */}
      <LienConfidentialite onClick={() => setFeuille('confidentialite')} className="mt-6" />
      {/* un peu d'air sous le dernier lien, pour que la barre des onglets ne le frôle pas (Elisa, 3 déc.) */}
      <div className="h-3" aria-hidden="true" />
    </Screen>
    {/* à côté de la page (pas dedans : elle défile), pour couvrir tout l'écran */}
    {fiche && (
      <EndroitSheet
        endroit={fiche === 'nouvelle' ? undefined : fiche}
        onClose={() => setFiche(null)}
        onFait={(nom) => nom && setArrivee(cle(nom))}
      />
    )}
    {enRoute && <EnRouteSheet onClose={() => setEnRoute(false)} />}
    {attention && <DrawSheet to={attention} onClose={() => setAttention(null)} />}
    {urgences && <UrgencesSheet key={urgences} mode={urgences} onClose={() => setUrgences(null)} />}
    {feuille === 'partage' && (
      <PartageSheet
        moi={moi}
        ici={ici}
        reglable={reglable}
        nbEndroits={state.endroits.length}
        endroitsPartages={state.endroitsPartages}
        onArreter={arreter}
        onRegler={(r) => void regler(r)}
        onConfidentialite={() => setFeuille('confidentialite')}
        onClose={() => setFeuille(null)}
      />
    )}
    {feuille === 'confidentialite' && <ConfidentialiteSheet reglable={reglable} endroitsPartages={state.endroitsPartages} onClose={() => setFeuille(null)} />}
    </>
  )
}

/** La goutte des repères (50 × 58), la pointe en bas au milieu. */
/** L'itinéraire vers une position, dans Plans. */
const APPLE = typeof navigator !== 'undefined' && /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent)
const versDe = (p: Position) =>
  NATIF_IOS ? `maps://?daddr=${p.lat},${p.lon}` : APPLE ? `https://maps.apple.com/?daddr=${p.lat},${p.lon}` : `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lon}`

const GOUTTE = 'M25 57.2 Q22.2 50.6 16.45 48.49 A25 25 0 1 1 33.55 48.49 Q27.8 50.6 25 57.2 Z'

/** L'étiquette d'un repère (Elisa, 30 nov. : « son nom et depuis quand, sous la pointe ») : hors de la boîte, la pointe
 *  reste sur la position. Sans point vert (Elisa, 21 déc.) : « il y a 2 h » dit déjà si c'est récent. Elle se pose sous la tête, ou au-dessus quand la place est prise (src/lib/dispositionCarte.ts). */
function EtiquetteRepere({ place, children }: { place: Etiquette; children: ReactNode }) {
  if (place === 'aucune') return null
  return (
    <span
      key={place.startsWith('bas') ? 'bas' : 'haut'}
      className={`etiquette-repere pointer-events-none absolute left-1/2 flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-full bg-white/95 px-2 py-[3px] text-mini shadow-[0_2px_8px_-1px_rgba(29,26,43,0.22)] ${place.startsWith('bas') ? 'top-[61px]' : 'bottom-[61px]'}`}
      aria-hidden="true"
    >
      {children}
    </span>
  )
}

/**
 * Le repère d'un proche sur la carte : une goutte d'un seul tenant (le rond et sa pointe dans le même tracé), la tête
 * dedans. Avant, c'était un rond et un petit carré tourné posé dessous : on voyait le raccord (Elisa, 25 novembre :
 * « le rond autour de la personne, ça fait bizarre, c'est mal fait »). Le mien est violet avec un filet blanc.
 * 50 × 58 : la pointe, en bas au milieu, est exactement sur la position (le repère est accroché par le bas).
 * En 3D, une ombre douce sous la pointe : il est posé sur la carte, debout.
 * À un de nos lieux : sa petite image au coin de la tête (la mallette du bureau, le cartable de l'école). Choisi (sa
 * fiche est ouverte) : il grandit un peu, cerclé de violet.
 */
function Repere({ m, moi, pale, relief, nom, quand, etiquette, choisi, lieu }: { m: Member; moi: boolean; pale: boolean; relief: boolean; nom: string; quand: string; etiquette: Etiquette; choisi: boolean; lieu: string | null }) {
  return (
    <div className={`repere-entre relative h-[58px] w-[50px] origin-bottom cursor-pointer transition-transform duration-200 ${pale ? 'opacity-60' : ''} ${choisi ? 'scale-[1.12]' : ''}`}>
      <EtiquetteRepere place={etiquette}>
        <span className="max-w-[96px] truncate font-bold text-encre">{nom}</span>
        {!etiquette.endsWith('court') && <span className="text-brume">· {quand}</span>}
      </EtiquetteRepere>
      <span
        className={`pointer-events-none absolute left-1/2 top-[52px] h-[11px] w-[34px] -translate-x-1/2 rounded-[50%] transition-opacity duration-500 ${relief ? 'opacity-100' : 'opacity-0'}`}
        style={{ background: 'radial-gradient(closest-side, rgba(29,26,43,0.4), rgba(29,26,43,0.14) 55%, rgba(29,26,43,0))' }}
        aria-hidden="true"
      />
      <svg viewBox="0 0 50 58" className="absolute inset-0 h-full w-full overflow-visible" style={{ filter: 'drop-shadow(0 3px 5px rgba(29,26,43,0.3))' }} aria-hidden="true">
        <path
          d={GOUTTE}
          className={moi ? 'fill-teinte stroke-teinte' : choisi ? 'fill-white stroke-teinte' : 'fill-white stroke-white'}
          strokeWidth={choisi && !moi ? 2.6 : 1.2}
          strokeLinejoin="round"
        />
      </svg>
      {/* en flex et à sa taille : la tête est « inline-block », une boîte ordinaire lui ajouterait quelques pixels dessous */}
      <span className={`absolute left-1 top-1 flex h-[42px] w-[42px] rounded-full ${moi ? 'ring-[1.5px] ring-white' : ''}`}>
        <Avatar m={m} size={42} />
      </span>
      {lieu && (
        <span className="absolute left-[30px] top-[29px] flex h-[19px] w-[19px] items-center justify-center rounded-full bg-white shadow-[0_1px_3px_rgba(29,26,43,0.32)]" aria-hidden="true">
          <IconeEndroit nom={lieu} size={11} />
        </span>
      )}
    </div>
  )
}

/** Combien de têtes une gélule montre (au-delà : « +2 »), leur taille, et de combien chacune avance sur la suivante. */
const TETES_GROUPE = 3
const TETE_GROUPE = 38
const PAS_GROUPE = 27
/** La largeur de la gélule qui réunit n têtes. */
const largeurGroupe = (n: number) => 12 + TETE_GROUPE + (Math.min(n, TETES_GROUPE) - 1 + (n > TETES_GROUPE ? 1 : 0)) * PAS_GROUPE
/** La gélule d'un seul tenant, sa pointe en bas au milieu (comme la goutte). */
const gelule = (w: number) => {
  const c = w / 2
  return `M25 0 H${w - 25} A25 25 0 0 1 ${w - 25} 50 H${c + 9.5} Q${c + 2.8} 51.6 ${c} 57.2 Q${c - 2.8} 51.6 ${c - 9.5} 50 H25 A25 25 0 0 1 25 0 Z`
}

/**
 * Plusieurs proches au même endroit, ou trop près les uns des autres pour tenir côte à côte à ce zoom (Elisa, 2 déc. :
 * « améliore… pratique ») : avant, leurs têtes se cachaient l'une derrière l'autre — toute la famille à la maison, on
 * n'en voyait qu'une. Maintenant, une gélule blanche d'un seul tenant, les têtes qui se recouvrent un peu, et une
 * seule étiquette : le nom du lieu s'ils y sont tous, sinon leurs prénoms.
 */
function RepereGroupe({ membres, moi, relief, etiquette, choisi, texte, lieu, pale }: { membres: Member[]; moi: string; relief: boolean; etiquette: Etiquette; choisi: boolean; texte: string; lieu: string | null; pale: boolean }) {
  const w = largeurGroupe(membres.length)
  const vus = membres.slice(0, TETES_GROUPE)
  const enPlus = membres.length - vus.length
  return (
    <div className={`repere-entre relative h-[58px] origin-bottom cursor-pointer transition-transform duration-200 ${choisi ? 'scale-[1.08]' : ''}`} style={{ width: w }}>
      <EtiquetteRepere place={etiquette}>
        {lieu && <IconeEndroit nom={lieu} size={12} />}
        <span className={`max-w-[150px] truncate font-bold ${pale ? 'text-brume' : 'text-encre'}`}>{texte}</span>
      </EtiquetteRepere>
      <span
        className={`pointer-events-none absolute left-1/2 top-[52px] h-[11px] w-[34px] -translate-x-1/2 rounded-[50%] transition-opacity duration-500 ${relief ? 'opacity-100' : 'opacity-0'}`}
        style={{ background: 'radial-gradient(closest-side, rgba(29,26,43,0.4), rgba(29,26,43,0.14) 55%, rgba(29,26,43,0))' }}
        aria-hidden="true"
      />
      <svg viewBox={`0 0 ${w} 58`} className="absolute inset-0 h-full w-full overflow-visible" style={{ filter: 'drop-shadow(0 3px 5px rgba(29,26,43,0.3))' }} aria-hidden="true">
        <path d={gelule(w)} className={choisi ? 'fill-white stroke-teinte' : 'fill-white stroke-white'} strokeWidth={choisi ? 2.6 : 1.2} strokeLinejoin="round" />
      </svg>
      {vus.map((m, k) => (
        // la mienne cerclée de violet, comme mon repère
        <span key={m.id} className={`anim-pop absolute top-1.5 flex rounded-full ring-2 ${m.id === moi ? 'ring-teinte' : 'ring-white'}`} style={{ left: 6 + k * PAS_GROUPE, height: TETE_GROUPE, width: TETE_GROUPE, animationDelay: `${k * 45}ms` }}>
          <Avatar m={m} size={TETE_GROUPE} />
        </span>
      ))}
      {enPlus > 0 && (
        <span className="absolute top-1.5 flex items-center justify-center rounded-full bg-teinte-doux text-note font-extrabold text-teinte-fonce ring-2 ring-white" style={{ left: 6 + TETES_GROUPE * PAS_GROUPE, height: TETE_GROUPE, width: TETE_GROUPE }}>
          +{enPlus}
        </span>
      )}
    </div>
  )
}

/** Une tête à venir : la goutte des repères, vide et en pointillés (comme les places à prendre de l'accueil). */
function GoutteVide({ size }: { size: number }) {
  const id = useId()
  return (
    <svg width={size} height={Math.round((size * 58) / 50)} viewBox="0 0 50 58" className="overflow-visible" aria-hidden="true">
      <defs>
        <clipPath id={id}>
          <circle cx="25" cy="25" r="20.5" />
        </clipPath>
      </defs>
      <path d={GOUTTE} fill="#FBFAFF" stroke="#7050D5" strokeOpacity={0.6} strokeWidth={2.3} strokeDasharray="4.6 3.6" strokeLinejoin="round" />
      <g clipPath={`url(#${id})`} fill="#7050D5" fillOpacity={0.24}>
        <circle cx="25" cy="20.5" r="7.2" />
        <ellipse cx="25" cy="41.5" rx="13.5" ry="10.5" />
      </g>
    </svg>
  )
}

/** Personne sur la carte : trois têtes à venir, qui flottent doucement (celle du milieu un peu plus haut). */
function TetesAVenir() {
  return (
    <span className="flex items-end gap-1.5" aria-hidden="true">
      {[27, 33, 27].map((s, i) => (
        <span key={i} className="flex" style={{ marginBottom: i === 1 ? 7 : 0, animation: `flotte ${3.2 + i * 0.45}s ease-in-out ${i * 0.35}s infinite` }}>
          <GoutteVide size={s} />
        </span>
      ))}
    </span>
  )
}

/** Le nom d'une de nos adresses sur la carte, sous son point (les têtes, elles, sont au-dessus du leur). */
function EtiquetteEndroit({ nom }: { nom: string }) {
  return (
    <span className="flex max-w-[150px] items-center gap-1 whitespace-nowrap rounded-full bg-white/95 py-[3px] pl-1.5 pr-2.5 text-mini font-bold text-encre shadow-[0_2px_8px_-1px_rgba(29,26,43,0.22)]">
      <IconeEndroit nom={nom} size={12} />
      <span className="truncate">{nom}</span>
    </span>
  )
}

const AUCUN: readonly Endroit[] = []
const AUCUNE_ENVIE: readonly EnvieLieu[] = []
const mouvementReduitCarte = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/** Une nouvelle position : la tête glisse jusque-là (650 ms) au lieu de sauter ; tout de suite si on a demandé moins
 *  d'animations, ou si elle n'a pas bougé. Une glissade en cours est remplacée par la nouvelle. */
const glissades = new WeakMap<object, number>()
function glisserVers(mk: { getLngLat: () => { lng: number; lat: number }; setLngLat: (l: [number, number]) => unknown }, cible: [number, number]) {
  const avant = glissades.get(mk)
  if (avant) window.cancelAnimationFrame(avant)
  glissades.delete(mk)
  const depart = mk.getLngLat()
  const ecart = Math.max(Math.abs(depart.lng - cible[0]), Math.abs(depart.lat - cible[1]))
  // pas bougé, ou un saut de plus de ~50 km (un voyage) : sans glissade
  if (mouvementReduitCarte() || ecart < 1e-6 || ecart > 0.5) {
    mk.setLngLat(cible)
    return
  }
  const t0 = performance.now()
  const pas = (t: number) => {
    const k = Math.min(1, (t - t0) / 650)
    const doux = 1 - Math.pow(1 - k, 3)
    mk.setLngLat([depart.lng + (cible[0] - depart.lng) * doux, depart.lat + (cible[1] - depart.lat) * doux])
    if (k < 1) glissades.set(mk, window.requestAnimationFrame(pas))
    else glissades.delete(mk)
  }
  glissades.set(mk, window.requestAnimationFrame(pas))
}

/** La fiche d'un proche sur la carte : on la balaie vers le bas pour la fermer (comme dans Plans), avec un peu de
 *  résistance vers le haut. Les boutons et les liens restent des boutons. */
function FicheGlissable({ onFermer, children }: { onFermer: () => void; children: ReactNode }) {
  const [dy, setDy] = useState(0)
  const depart = useRef<{ y: number; id: number } | null>(null)
  const fin = () => {
    if (!depart.current) return
    depart.current = null
    if (dy > 56) {
      tap()
      onFermer()
    }
    setDy(0)
  }
  return (
    <div
      onPointerDown={(e) => {
        if ((e.target as HTMLElement).closest('button, a')) return
        depart.current = { y: e.clientY, id: e.pointerId }
        e.currentTarget.setPointerCapture?.(e.pointerId)
      }}
      onPointerMove={(e) => {
        if (!depart.current || depart.current.id !== e.pointerId) return
        const d = e.clientY - depart.current.y
        setDy(d < 0 ? d * 0.18 : d)
      }}
      onPointerUp={fin}
      onPointerCancel={() => ((depart.current = null), setDy(0))}
      style={{
        transform: dy ? `translateY(${dy}px)` : undefined,
        opacity: dy > 0 ? Math.max(0.5, 1 - dy / 180) : undefined,
        transition: depart.current ? 'none' : 'transform 260ms cubic-bezier(0.32, 0.72, 0, 1), opacity 200ms ease',
        touchAction: 'none',
      }}
    >
      {children}
    </div>
  )
}
type Marques = Record<string, InstanceType<typeof import('maplibre-gl').Marker>>
/** Le zoom le plus serré pour cadrer la famille : à plat, ~800 m de large ; en 3D, ~450 m (les bâtiments se voient). */
const ZOOM_MAX = 15
const ZOOM_MAX_3D = 15.6
/** Quand on ne montre que nos lieux : leur nom pend sous leur point, et « Retrouve tes proches ici » en bas (au-dessus
 *  des crédits). */
const MARGES_LIEUX = { top: 40, bottom: 108, left: 80, right: 80 }
/** En plein écran : la place des boutons du haut, et celle des puces du bas (« Tout le monde », chacun). */
const BOUTONS_HAUT = 56
/** La colonne de boutons, en haut à droite de la carte (et de quoi y loger une tête à côté). */
// (96 : le visage et le prénom à côté des boutons ; à 76, le prénom de Jules n'avait pas la place et disparaissait)
const BOUTONS_DROITE = 96
const BANDEAU_BAS = 76
/** En allant vers quelqu'un, la carte le pose un peu au-dessus du centre : sa tête et son étiquette restent visibles
 *  au-dessus de sa fiche, même sur un petit iPhone. */
const AU_DESSUS_DE_LA_FICHE: [number, number] = [0, -30]
/** En dessous de 60 m, on est « au même endroit » (la maison, l'école) : la carte ne peut pas séparer les têtes. */
const MEME_ENDROIT = 60
const COURBE = 'cubic-bezier(0.32, 0.72, 0, 1)'
/** Sur un ordinateur (souris, pavé tactile), la molette fait défiler la page au lieu de dézoomer la carte d'un coup
 *  jusqu'au monde entier : on zoome avec ⌘ (ou Ctrl) + molette, ou en pinçant le pavé. Pas sur un téléphone. */
const BUREAU = typeof window !== 'undefined' && !!window.matchMedia?.('(hover: hover) and (pointer: fine)').matches
const AIDE_ZOOM = {
  'CooperativeGesturesHandler.MacHelpText': 'Pour zoomer : ⌘ + défilement',
  'CooperativeGesturesHandler.WindowsHelpText': 'Pour zoomer : Ctrl + molette',
}

/** Les zones sûres de l'écran (l'encoche, la barre d'accueil), en pixels. */
function zonesSures(): { haut: number; bas: number } {
  const d = document.createElement('div')
  d.style.cssText = 'position:fixed;left:0;top:0;width:1px;visibility:hidden;pointer-events:none'
  document.body.appendChild(d)
  const lire = (v: string) => {
    d.style.height = `var(${v})`
    return d.getBoundingClientRect().height
  }
  const r = { haut: lire('--sat'), bas: lire('--sab') }
  d.remove()
  return r
}

/** Ce que le cadrage en perspective (src/lib/relief.ts) demande à MapLibre. */
function camera(c: CarteML): Camera {
  return {
    taille: () => ({ w: c.getContainer().clientWidth, h: c.getContainer().clientHeight }),
    lire: () => {
      const k = c.getCenter()
      return { lon: k.lng, lat: k.lat, zoom: c.getZoom(), pitch: c.getPitch(), bearing: c.getBearing() }
    },
    poser: (v) => {
      c.jumpTo({
        ...(v.lon !== undefined && v.lat !== undefined ? { center: [v.lon, v.lat] as [number, number] } : {}),
        ...(v.zoom !== undefined ? { zoom: v.zoom } : {}),
        ...(v.pitch !== undefined ? { pitch: v.pitch } : {}),
        ...(v.bearing !== undefined ? { bearing: v.bearing } : {}),
      })
    },
    projeter: (lon, lat) => c.project([autourDe(lon, c.getCenter().lng), lat]),
    deprojeter: (x, y) => {
      const p = c.unproject([x, y])
      return { lon: p.lng, lat: p.lat }
    },
  }
}
const versLonLat = (x: LngLatLike | undefined) => (!x ? null : Array.isArray(x) ? { lon: x[0], lat: x[1] } : 'lng' in x ? { lon: x.lng, lat: x.lat } : { lon: x.lon, lat: x.lat })

// L'aperçu de la carte (Elisa, 1er déc. : « pour une première ouverture, la carte met du temps à charger ») : la
// dernière carte dessinée, gardée en petite image sur le téléphone. À l'ouverture, elle s'affiche tout de suite, les
// têtes par-dessus ; la vraie carte la remplace en fondu dès que toutes ses tuiles sont là.
const CLE_APERCU = 'nidoo.carte.apercu'
type Apercu = { img: string; w: number; h: number }
function lireApercu(): Apercu | null {
  try {
    const a = JSON.parse(localStorage.getItem(CLE_APERCU) ?? 'null') as Apercu | null
    return a?.img ? a : null
  } catch {
    return null
  }
}
/** À appeler juste après un dessin (l'événement « render ») : l'image de la carte est encore là. */
function garderApercu(c: CarteML, boite: HTMLElement) {
  const w = boite.clientWidth
  const h = boite.clientHeight
  if (w < 100 || h < 100) return
  const k = Math.min(2, window.devicePixelRatio || 1)
  const t = document.createElement('canvas')
  t.width = Math.round(w * k)
  t.height = Math.round(h * k)
  const ctx = t.getContext('2d', { willReadFrequently: true })
  if (!ctx) return
  try {
    ctx.drawImage(c.getCanvas(), 0, 0, t.width, t.height)
    // une image vide (le dessin déjà effacé) serait noire : on ne la garde pas
    const d = ctx.getImageData(Math.round(t.width / 2), Math.round(t.height / 2), 1, 1).data
    const d2 = ctx.getImageData(Math.round(t.width / 4), Math.round(t.height / 4), 1, 1).data
    if ((d[3] === 0 || d[0] + d[1] + d[2] < 30) && (d2[3] === 0 || d2[0] + d2[1] + d2[2] < 30)) return
    localStorage.setItem(CLE_APERCU, JSON.stringify({ img: t.toDataURL('image/jpeg', 0.72), w, h }))
  } catch {
    /* plus de place, ou une image refusée : tant pis, la carte se chargera comme avant */
  }
}

/** La boussole : l'aiguille rouge montre le nord ; touchée, la carte se remet le nord en haut. */
function Aiguille() {
  return (
    <svg width="12" height="24" viewBox="0 0 12 24" aria-hidden="true">
      <path d="M6 0.5 L11 12 L1 12 Z" fill="#FF453A" />
      <path d="M6 23.5 L11 12 L1 12 Z" fill="#C8C4D6" />
    </svg>
  )
}

/** La carte : chacun avec sa tête, tout le monde dans le cadre ; touché dans la liste, on va vers lui.
 *  Nos adresses y sont aussi : leur zone, et leur nom. `focus` : un membre (son id) ou une adresse (« endroit:id »).
 *  En 3D (Elisa, 26 novembre) : la carte inclinée, les bâtiments en relief, un bouton pour revenir à plat ; on peut
 *  aussi l'incliner ou la tourner à deux doigts (la boussole remet le nord en haut). */
export function CarteFamille({ points, moi, focus, hauteur, endroits = AUCUN, envies = AUCUNE_ENVIE, onEnvie, onMoi, cherche = false, choisi, onChoisir, onEnRoute, onAttention }: {
  points: Point[]
  moi: string
  focus: { id: string; n: number } | null
  hauteur: number | string
  endroits?: readonly Endroit[]
  /** nos envies (restos, sorties) retrouvées sur la carte : des épingles ; touchées, leur fiche */
  envies?: readonly EnvieLieu[]
  onEnvie?: (id: string) => void
  onMoi?: () => void
  cherche?: boolean
  /** la tête choisie (sa fiche est ouverte en bas de la carte) : elle vit dans la page, la liste s'éclaire avec elle */
  choisi: string | null
  onChoisir: (id: string | null) => void
  /** « Je suis en route », depuis ma fiche */
  onEnRoute?: () => void
  /** une petite attention, depuis la fiche d'un proche */
  onAttention?: (id: string) => void
}) {
  // la place de la carte dans la page (elle la garde pendant le plein écran), et la carte elle-même
  const place = useRef<HTMLDivElement>(null)
  const scene = useRef<HTMLDivElement>(null)
  const reduire = useRef<HTMLButtonElement>(null)
  const boite = useRef<HTMLDivElement>(null)
  const carte = useRef<CarteML | null>(null)
  const [marques, setMarques] = useState<Record<string, HTMLElement>>({})
  const [lieux, setLieux] = useState<Record<string, HTMLElement>>({})
  const [prete, setPrete] = useState(false)
  const [chargee, setChargee] = useState(false)
  const [panne, setPanne] = useState(false)
  // l'aperçu gardé de la dernière fois, tant que la vraie carte n'a pas fini de se dessiner
  const [apercu] = useState(lireApercu)
  const [apercuParti, setApercuParti] = useState(false)
  // en 3D (le dernier choix, gardé sur le téléphone ; en 3D la première fois) ; et le nord en haut, ou pas
  const [relief, setRelief] = useState(reliefChoisi)
  const reliefVu = useRef(relief)
  // l'inclinaison voulue (le bouton, les doigts, un cadrage) ; de loin, la carte reste pourtant à plat et se relève
  // en approchant (penteMax) : la 3D revient toute seule quand on se rapproche
  const voulue = useRef(relief ? PENTE : 0)
  // ce que le mouvement en cours demandait juste avant, et ce que la carte montrait (pour voir si on incline la
  // carte, ou si on zoome seulement)
  const propose = useRef<number | null>(null)
  const rendue = useRef(0)
  // un mouvement à nous (un cadrage, aller vers quelqu'un) : le bouton 3D ne suit pas chaque image
  const programme = useRef(false)
  // la 3D est possible à ce zoom (de loin, le bouton est grisé) ; la carte est vraiment inclinée (l'ombre des repères)
  const [troisD, setTroisD] = useState(true)
  const troisDVu = useRef(true)
  const [penche, setPenche] = useState(false)
  const pencheVu = useRef(false)
  const [nord, setNord] = useState(true)
  const nordVu = useRef(true)
  const aiguille = useRef<HTMLSpanElement>(null)
  // la carte montre le cadrage (personne ne l'a bougée depuis) : elle suit quand quelqu'un se déplace
  const ajuste = useRef(true)
  // pendant un calcul de cadrage, la carte saute d'essai en essai : ces sauts ne comptent pas
  const calcul = useRef(false)
  const mondeEntier = useRef(false)
  // en plein écran (Elisa, 26 novembre : « un bouton pour l'afficher en plein écran ») ; la puce touchée en bas
  const [plein, setPlein] = useState(false)
  const pleinVu = useRef(false)
  const sur = useRef({ haut: 0, bas: 0 })
  const [puce, setPuce] = useState<string | null>(null) // un proche, « tous », ou aucune
  // la tête touchée sur la carte (ou dans la liste) : sa fiche en bas (où, depuis quand, appeler, l'itinéraire)
  const choisir = useRef(onChoisir)
  choisir.current = onChoisir
  const toucher = useRef<(id: string) => void>(() => undefined)
  // la carte est allée vers quelqu'un (et personne ne l'a bougée depuis) : en fermant sa fiche, elle remontre tout le monde
  const vise = useRef(false)
  // les repères tels qu'ils se dessinent : les têtes trop proches réunies, chaque étiquette là où elle a la place
  // (src/lib/dispositionCarte.ts) ; recalculé quand la carte change d'échelle, pas quand elle glisse
  const [disposition, setDisposition] = useState<{ groupes: GroupeCarte[]; lieuxCaches: string[] }>({ groupes: [], lieuxCaches: [] })
  const dispositionVue = useRef<{ sig: string; groupes: GroupeCarte[] }>({ sig: '', groupes: [] })
  const disposer = useRef<() => void>(() => undefined)
  const cle = points.map((x) => `${x.m.id}:${x.p.lat},${x.p.lon}`).join('|')
  const cleLieux = endroits.map((e) => `${e.id}:${e.lat},${e.lon},${e.rayon_m},${e.nom}`).join('|')

  /** Le bouton 3D suit l'inclinaison voulue. */
  const suivreRelief = () => {
    const r = voulue.current >= SEUIL_3D
    if (r === reliefVu.current) return
    reliefVu.current = r
    setRelief(r)
  }

  /** Tout le monde dans la carte, à cette inclinaison (personne : nos adresses). Faux : rien à cadrer.
   *  De loin (une famille aux quatre coins du pays, ou du monde), la carte est à plat : on cadre alors à plat. */
  const recadrer = (c: CarteML, anime: boolean, pitch = voulue.current) => {
    const gens = points.length > 0
    const pts = gens ? points.map((x) => x.p) : [...endroits]
    if (!pts.length) return false
    // le nom d'un de nos lieux pend sous la tête de qui s'y trouve : un peu plus d'air sur les côtés
    // à droite, la place des boutons (3D, ma position, plein écran) : ni une tête ni le nom d'un lieu ne s'y cachent
    const base = !gens ? MARGES_LIEUX : endroits.length ? { ...MARGES, left: 60, right: BOUTONS_DROITE + 24 } : { ...MARGES, right: BOUTONS_DROITE }
    // en plein écran : sous les boutons du haut, au-dessus des puces du bas
    const marges = pleinVu.current ? { ...base, top: base.top + sur.current.haut + BOUTONS_HAUT, bottom: base.bottom + sur.current.bas + (gens ? BANDEAU_BAS : 0) } : base
    const lons = deplier(pts.map((p) => p.lon))
    const lats = pts.map((p) => p.lat)
    // le monde d'habitude remplit la hauteur du cadre ; s'il n'y a pas la place d'y mettre toute la famille, on le montre en entier
    const taille = c.getContainer()
    const visible = ((taille.clientWidth - marges.left - marges.right) / Math.max(1, taille.clientHeight / 0.586)) * 360
    const large = Math.max(...lons) - Math.min(...lons) > visible
    if (large !== mondeEntier.current) (mondeEntier.current = large, c.setMaxBounds(large ? MONDE_ENTIER : MONDE))
    calcul.current = true
    let fin = null
    let p = pitch
    try {
      for (let essai = 0; essai < 3; essai++) {
        const maxZoom = p >= SEUIL_3D ? ZOOM_MAX_3D : ZOOM_MAX
        // une première idée : le cadrage à plat de MapLibre ; puis la perspective
        const plat = c.cameraForBounds([[Math.min(...lons), Math.min(...lats)], [Math.max(...lons), Math.max(...lats)]], { padding: marges, maxZoom })
        const centre = versLonLat(plat?.center) ?? { lon: (Math.min(...lons) + Math.max(...lons)) / 2, lat: (Math.min(...lats) + Math.max(...lats)) / 2 }
        fin = cadrer(camera(c), pts, { depart: { ...centre, zoom: plat?.zoom ?? 13 }, pitch: p, marges, maxZoom, minZoom: -1 })
        // trop loin pour être aussi incliné : on recadre à l'inclinaison permise
        if (!fin || p <= penteMax(fin.zoom) + 0.5) break
        p = penteMax(fin.zoom)
      }
    } finally {
      calcul.current = false
    }
    if (!fin) return false
    ajuste.current = true
    // l'inclinaison voulue : la carte la rabote selon le zoom (en glissant, image par image : elle se relève en
    // approchant), comme on l'a fait pour cadrer
    const vue = { center: [fin.lon, fin.lat] as [number, number], zoom: fin.zoom, pitch, bearing: fin.bearing }
    if (anime) {
      c.easeTo({ ...vue, duration: 750 })
      programme.current = true
    } else c.jumpTo(vue)
    return true
  }

  // la carte, une seule fois (la bibliothèque n'est chargée qu'ici)
  useEffect(() => {
    let fini = false
    void (async () => {
      try {
        const maplibre = await chargerMapLibre()
        if (fini || !boite.current) return
        // personne ne partage sa position : nos adresses, s'il y en a ; sinon la France
        const c = cadre(points.length ? points.map((x) => x.p) : [...endroits])
        // de loin, la carte à plat ; elle se relève en approchant (Elisa, 26 novembre : « ça fait bizarre les
        // bandes ») : inclinée de loin, elle regardait au-delà du pôle. MapLibre passe ici à chaque changement de
        // vue (les doigts, nos mouvements, et même un saut) : on lui donne toujours l'inclinaison voulue, et c'est
        // ici qu'elle est rabotée selon le zoom. Une autre inclinaison demandée (les doigts, le bouton, un cadrage)
        // devient la voulue ; un simple zoom la garde (la 3D revient toute seule en se rapprochant).
        const incliner = ({ zoom, pitch }: { zoom: number; pitch: number }) => {
          if (calcul.current) return {}
          // ni ce que le mouvement demandait juste avant, ni ce que la carte montrait (un mouvement repart de là)
          if (propose.current !== null && Math.abs(pitch - propose.current) > 0.05 && Math.abs(pitch - rendue.current) > 0.05) {
            voulue.current = pitch
            if (!programme.current) suivreRelief()
          }
          propose.current = pitch
          const permise = Math.min(voulue.current, penteMax(zoom))
          rendue.current = permise
          return Math.abs(permise - pitch) > 0.01 ? { pitch: permise } : {}
        }
        const nouvelle = new maplibre.Map({
          container: boite.current,
          style: urlStyleCarte(),
          ...(c ? { bounds: c, fitBoundsOptions: { padding: MARGES, maxZoom: 15 } } : { center: [2.4, 46.6], zoom: 4.6 }),
          pitch: voulue.current,
          maxPitch: PENTE_MAX,
          // un monde sans bords : au plus loin, il remplit le cadre (ni vide au-dessus, ni glace en dessous)
          maxBounds: MONDE,
          // (le monde entier dans la carte, pour une famille d'un bout à l'autre du globe)
          minZoom: -1,
          transformCameraUpdate: incliner,
          cooperativeGestures: BUREAU,
          locale: AIDE_ZOOM,
          attributionControl: { compact: true },
          // plus vite : les tuiles et les noms apparaissent d'un coup (sans fondu), et pas plus de 2 pixels par point
          // (l'écran de l'iPhone en a 3 : un tiers de dessin en moins, la différence ne se voit pas sur une carte)
          fadeDuration: 0,
          pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
          refreshExpiredTiles: false,
        })
        // l'aperçu passe juste au-dessus du dessin de la carte, sous les têtes (qui arrivent tout de suite)
        let imageApercu: HTMLImageElement | null = null
        const taille = boite.current.getBoundingClientRect()
        if (apercu && Math.abs(apercu.w - taille.width) < 12 && Math.abs(apercu.h - taille.height) < 40) {
          imageApercu = document.createElement('img')
          imageApercu.src = apercu.img
          imageApercu.alt = ''
          imageApercu.className = 'carte-instantane'
          nouvelle.getCanvasContainer().insertBefore(imageApercu, nouvelle.getCanvas().nextSibling)
        }
        setApercuParti(true)
        // la carte entièrement dessinée (toutes ses tuiles) : l'aperçu s'efface en fondu, et on garde la nouvelle
        // image pour la prochaine fois (seulement le cadrage de toute la famille, pas en plein écran)
        let derniere = 0
        nouvelle.on('idle', () => {
          if (imageApercu) {
            const im = imageApercu
            imageApercu = null
            im.style.opacity = '0'
            window.setTimeout(() => im.remove(), 400)
          }
          if (!ajuste.current || pleinVu.current || Date.now() - derniere < 15000 || !boite.current) return
          derniere = Date.now()
          const b = boite.current
          nouvelle.once('render', () => garderApercu(nouvelle, b))
          nouvelle.triggerRepaint()
        })
        // tout le monde dans la carte, en perspective si elle est inclinée (avant même d'être dessinée)
        recadrer(nouvelle, false)
        propose.current = rendue.current = nouvelle.getPitch()
        // un fond qui ne se charge pas (hors ligne) : la carte reste, sans planter
        nouvelle.on('error', () => undefined)
        creditsReplies(nouvelle)
        nouvelle.on('click', () => choisir.current(null))
        // bougée du doigt : elle ne se recadre plus toute seule (ni en fermant une fiche)
        nouvelle.on('movestart', (e) => {
          if (calcul.current || !(e as { originalEvent?: unknown }).originalEvent) return
          ajuste.current = false
          vise.current = false
          programme.current = false
          setPuce(null)
        })
        // l'échelle change (zoom, inclinaison, rotation, taille) : les têtes se réunissent ou se séparent, les
        // étiquettes se replacent ; une fois par image au plus, et pas pendant les essais d'un cadrage
        let image = 0
        const bientot = () => {
          if (image || calcul.current) return
          image = window.requestAnimationFrame(() => {
            image = 0
            if (!fini) disposer.current()
          })
        }
        nouvelle.on('zoom', bientot)
        nouvelle.on('pitch', bientot)
        nouvelle.on('rotate', bientot)
        nouvelle.on('resize', bientot)
        nouvelle.on('moveend', bientot)
        // la boussole suit l'orientation de la carte
        nouvelle.on('rotate', () => {
          if (calcul.current) return
          const b = nouvelle.getBearing()
          if (aiguille.current) aiguille.current.style.transform = `rotate(${-b}deg)`
          const n = Math.abs(b) < 0.5
          if (n !== nordVu.current) {
            nordVu.current = n
            setNord(n)
          }
        })
        // la 3D possible à ce zoom (le bouton), et la carte vraiment inclinée (l'ombre sous les repères)
        const vue3d = () => {
          if (calcul.current) return
          const ok = penteMax(nouvelle.getZoom()) >= SEUIL_3D
          if (ok !== troisDVu.current) {
            troisDVu.current = ok
            setTroisD(ok)
          }
          const pe = nouvelle.getPitch() >= SEUIL_3D
          if (pe !== pencheVu.current) {
            pencheVu.current = pe
            setPenche(pe)
          }
        }
        nouvelle.on('zoom', vue3d)
        nouvelle.on('pitch', vue3d)
        vue3d()
        nouvelle.on('moveend', (e) => {
          if (calcul.current) return
          programme.current = false
          propose.current = rendue.current = nouvelle.getPitch()
          suivreRelief()
          vue3d()
          // incliner ou redresser la carte aux doigts : c'est gardé pour la prochaine fois
          if ((e as { originalEvent?: unknown }).originalEvent) choisirRelief(voulue.current >= SEUIL_3D)
        })
        // pas de carte au bout de 12 s (hors ligne, travailleur refusé) : on le dit, la liste reste là
        const t = window.setTimeout(() => !fini && setPanne(true), 12000)
        nouvelle.once('load', () => {
          window.clearTimeout(t)
          setPanne(false)
          // les crédits (© OpenStreetMap…) bien lisibles à l'ouverture, puis rangés sous le « i » au bout de 5 s
          // (les règles d'OpenStreetMap le permettent : osmfoundation.org/wiki/Attribution) ; le bas de la carte se
          // dégage. MapLibre fait déjà pareil dès qu'on la bouge.
          window.setTimeout(() => boite.current?.querySelector('.maplibregl-ctrl-attrib.maplibregl-compact-show')?.classList.remove('maplibregl-compact-show'), 5000)
          // les bâtiments en relief (sous les noms de rues), et une lumière douce
          try {
            const style = nouvelle.getStyle()
            const source = Object.entries(style.sources).find(([, s]) => s.type === 'vector')?.[0]
            if (source && !nouvelle.getLayer(COUCHE_BATIMENTS)) nouvelle.addLayer(coucheBatiments(source), avantLesNoms(style.layers))
            nouvelle.setLight(LUMIERE)
          } catch {
            /* un fond sans bâtiments : la carte s'incline quand même */
          }
          setChargee(true)
        })
        carte.current = nouvelle
        setPrete(true)
      } catch {
        if (!fini) setPanne(true)
      }
    })()
    return () => {
      fini = true
      carte.current?.remove()
      carte.current = null
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // les têtes : un repère par personne, déplacé quand sa position change
  useEffect(() => {
    let annule = false
    void (async () => {
      const c = carte.current
      if (!c) return
      const maplibre = await import('maplibre-gl')
      if (annule) return
      const els: Record<string, HTMLElement> = {}
      const vieux = (c as CarteML & { _nidoo?: Marques })._nidoo ?? {}
      const premiere = !Object.keys(vieux).length
      for (const [id, mk] of Object.entries(vieux)) if (!points.some((x) => x.m.id === id)) mk.remove()
      const neufs: Marques = {}
      for (const x of points) {
        let mk = vieux[x.m.id]
        if (!mk) {
          const el = document.createElement('div')
          // les têtes passent devant le nom des adresses
          el.className = 'repere-famille'
          el.style.zIndex = '2'
          const id = x.m.id
          el.setAttribute('role', 'button')
          el.tabIndex = 0
          el.setAttribute('aria-label', id === moi ? 'Ma position : voir le détail' : `${x.m.display_name} : voir le détail`)
          el.addEventListener('click', (ev) => {
            ev.stopPropagation()
            toucher.current(id)
          })
          el.addEventListener('keydown', (ev) => {
            if (ev.key !== 'Enter' && ev.key !== ' ') return
            ev.preventDefault()
            toucher.current(id)
          })
          mk = new maplibre.Marker({ element: el, anchor: 'bottom' }).setLngLat([x.p.lon, x.p.lat]).addTo(c)
        } else glisserVers(mk, [x.p.lon, x.p.lat])
        neufs[x.m.id] = mk
        els[x.m.id] = mk.getElement()
      }
      ;(c as CarteML & { _nidoo?: Marques })._nidoo = neufs
      setMarques(els)
      // quelqu'un bouge : la carte le suit, sauf si on est en train de la regarder ailleurs
      if (points.length && (premiere || ajuste.current)) recadrer(c, true)
    })()
    return () => {
      annule = true
    }
  }, [cle, prete]) // eslint-disable-line react-hooks/exhaustive-deps

  // nos adresses : leur nom (sous le point), et la carte les montre si personne ne partage sa position
  useEffect(() => {
    let annule = false
    void (async () => {
      const c = carte.current
      if (!c) return
      const maplibre = await import('maplibre-gl')
      if (annule) return
      const vieux = (c as CarteML & { _lieux?: Marques })._lieux ?? {}
      const premiere = !Object.keys(vieux).length
      for (const [id, mk] of Object.entries(vieux)) if (!endroits.some((e) => e.id === id)) mk.remove()
      const neufs: Marques = {}
      const els: Record<string, HTMLElement> = {}
      for (const e of endroits) {
        let mk = vieux[e.id]
        if (!mk) {
          const el = document.createElement('div')
          el.className = 'repere-endroit'
          el.style.zIndex = '1'
          el.style.pointerEvents = 'none'
          mk = new maplibre.Marker({ element: el, anchor: 'top', offset: [0, 5] }).setLngLat([e.lon, e.lat]).addTo(c)
        } else mk.setLngLat([e.lon, e.lat])
        neufs[e.id] = mk
        els[e.id] = mk.getElement()
      }
      ;(c as CarteML & { _lieux?: Marques })._lieux = neufs
      setLieux(els)
      if (!points.length && endroits.length && (premiere || ajuste.current)) recadrer(c, true)
    })()
    return () => {
      annule = true
    }
  }, [cleLieux, prete]) // eslint-disable-line react-hooks/exhaustive-deps

  // nos envies (Elisa, 9 déc. : « en balade, on ouvre la carte et on voit les TikToks gardés autour de nous ») : une
  // épingle par resto ou sortie à faire ; touchée, sa fiche. Quand on les montre, la carte les cadre toutes.
  const onEnvieVu = useRef(onEnvie)
  onEnvieVu.current = onEnvie
  const enviesCadrees = useRef(false)
  const cleEnvies = envies.map((e) => `${e.id}:${e.lat},${e.lon}`).join('|')
  useEffect(() => {
    let annule = false
    void (async () => {
      const c = carte.current
      if (!c || !prete) return
      const maplibre = await import('maplibre-gl')
      if (annule) return
      const vieux = (c as CarteML & { _envies?: Marques })._envies ?? {}
      const avecPoint = envies.filter((e): e is EnvieLieu & { lat: number; lon: number } => e.lat != null && e.lon != null)
      for (const [id, mk] of Object.entries(vieux)) if (!avecPoint.some((e) => e.id === id)) mk.remove()
      const neufs: Marques = {}
      for (const e of avecPoint) {
        let mk = vieux[e.id]
        if (!mk) {
          const el = document.createElement('button')
          el.type = 'button'
          el.className = 'repere-envie'
          el.setAttribute('aria-label', e.titre)
          // la carte place l'épingle avec son propre « transform » : la goutte tournée est à l'intérieur
          const goutte = document.createElement('span')
          const img = document.createElement('img')
          img.src = `./art/${e.genre === 'resto' ? 'picto-repas' : 'picto-sortie'}.webp`
          img.alt = ''
          goutte.appendChild(img)
          el.appendChild(goutte)
          el.addEventListener('click', (ev) => {
            ev.stopPropagation()
            onEnvieVu.current?.(e.id)
          })
          mk = new maplibre.Marker({ element: el, anchor: 'bottom' }).setLngLat([e.lon, e.lat]).addTo(c)
        } else mk.setLngLat([e.lon, e.lat])
        neufs[e.id] = mk
      }
      ;(c as CarteML & { _envies?: Marques })._envies = neufs
      if (!avecPoint.length) {
        enviesCadrees.current = false
        return
      }
      if (enviesCadrees.current) return
      enviesCadrees.current = true
      const lons = avecPoint.map((e) => e.lon)
      const lats = avecPoint.map((e) => e.lat)
      c.fitBounds([[Math.min(...lons), Math.min(...lats)], [Math.max(...lons), Math.max(...lats)]], { padding: 64, maxZoom: 14.5, duration: mouvementReduitCarte() ? 0 : 750 })
    })()
    return () => {
      annule = true
    }
  }, [cleEnvies, prete]) // eslint-disable-line react-hooks/exhaustive-deps

  // et leur zone : un disque léger, au bon rayon, sur le sol (sous les bâtiments), une fois le fond chargé
  useEffect(() => {
    const c = carte.current
    if (!c || !chargee) return
    const data = {
      type: 'FeatureCollection' as const,
      features: endroits.map((e) => ({ type: 'Feature' as const, properties: {}, geometry: { type: 'Polygon' as const, coordinates: [cercle(e, e.rayon_m)] } })),
    }
    try {
      const src = c.getSource('endroits') as GeoJSONSource | undefined
      if (src) src.setData(data)
      else {
        const dessous = c.getLayer(COUCHE_BATIMENTS) ? COUCHE_BATIMENTS : undefined
        c.addSource('endroits', { type: 'geojson', data })
        c.addLayer({ id: 'endroits-zone', type: 'fill', source: 'endroits', paint: { 'fill-color': '#7050D5', 'fill-opacity': 0.08 } }, dessous)
        c.addLayer({ id: 'endroits-bord', type: 'line', source: 'endroits', paint: { 'line-color': '#7050D5', 'line-opacity': 0.35, 'line-width': 1.4 } }, dessous)
      }
    } catch {
      /* un fond qui n'a pas voulu se charger : pas de zones, la liste dit tout */
    }
  }, [cleLieux, chargee]) // eslint-disable-line react-hooks/exhaustive-deps

  // une position approximative : un halo bleu, à 1 km près (la tête est au centre, pas à l'endroit exact)
  const cleFlous = points.filter((x) => x.p.approx).map((x) => `${x.p.lat},${x.p.lon},${x.p.precision_m}`).join('|')
  useEffect(() => {
    const c = carte.current
    if (!c || !chargee) return
    const data = {
      type: 'FeatureCollection' as const,
      features: points
        .filter((x) => x.p.approx)
        .map((x) => ({ type: 'Feature' as const, properties: {}, geometry: { type: 'Polygon' as const, coordinates: [cercle(x.p, Math.max(x.p.precision_m ?? 0, 1000))] } })),
    }
    try {
      const src = c.getSource('flous') as GeoJSONSource | undefined
      if (src) src.setData(data)
      else {
        const dessous = c.getLayer(COUCHE_BATIMENTS) ? COUCHE_BATIMENTS : undefined
        c.addSource('flous', { type: 'geojson', data })
        c.addLayer({ id: 'flous-zone', type: 'fill', source: 'flous', paint: { 'fill-color': '#2F7FD0', 'fill-opacity': 0.09 } }, dessous)
        c.addLayer({ id: 'flous-bord', type: 'line', source: 'flous', paint: { 'line-color': '#2F7FD0', 'line-opacity': 0.4, 'line-width': 1.4, 'line-dasharray': [2, 2] } }, dessous)
      }
    } catch {
      /* pas de halo : la liste dit « à 1 km près » */
    }
  }, [cleFlous, chargee]) // eslint-disable-line react-hooks/exhaustive-deps

  // touché dans la liste : on va vers lui (ou vers l'adresse) ; en 3D, d'un peu plus près, pour voir les bâtiments
  useEffect(() => {
    if (!focus) return
    const e = focus.id.startsWith('endroit:') ? endroits.find((y) => `endroit:${y.id}` === focus.id) : null
    const x = e ? { lat: e.lat, lon: e.lon } : points.find((y) => y.m.id === focus.id)?.p
    if (!x || !carte.current) return
    ajuste.current = false
    vise.current = !e
    setPuce(e ? null : focus.id)
    const c = carte.current
    c.flyTo({ center: [x.lon, x.lat], zoom: reliefVu.current ? 16 : 15, pitch: voulue.current, duration: mouvementReduitCarte() ? 0 : 900, offset: e ? [0, 0] : AU_DESSUS_DE_LA_FICHE })
    programme.current = true
    // un de nos lieux : sa zone s'allume à l'arrivée, le temps de voir jusqu'où elle va
    if (!e || !c.getLayer('endroits-zone')) return
    const allumer = window.setTimeout(() => c.getLayer('endroits-zone') && c.setPaintProperty('endroits-zone', 'fill-opacity', 0.24), mouvementReduitCarte() ? 0 : 700)
    const eteindre = window.setTimeout(() => c.getLayer('endroits-zone') && c.setPaintProperty('endroits-zone', 'fill-opacity', 0.08), mouvementReduitCarte() ? 1200 : 1700)
    return () => {
      window.clearTimeout(allumer)
      window.clearTimeout(eteindre)
      if (c.getLayer('endroits-zone')) c.setPaintProperty('endroits-zone', 'fill-opacity', 0.08)
    }
  }, [focus]) // eslint-disable-line react-hooks/exhaustive-deps

  // fermer une fiche (la croix, un toucher sur la carte, la ligne retouchée) : si la carte était allée vers lui et
  // que personne ne l'a bougée depuis, elle remontre tout le monde
  const choisiAvant = useRef(choisi)
  useEffect(() => {
    const avant = choisiAvant.current
    choisiAvant.current = choisi
    const c = carte.current
    if (!avant || choisi || !vise.current || !c) return
    vise.current = false
    ajuste.current = true
    setPuce(pleinVu.current ? 'tous' : null)
    recadrer(c, true)
  }, [choisi]) // eslint-disable-line react-hooks/exhaustive-deps

  /** Le bouton 3D : la carte s'incline (ou se remet à plat), tout le monde reste dedans si elle montrait le cadrage.
   *  De loin, il est grisé : la carte reste à plat jusqu'à ce qu'on se rapproche. */
  const basculer = () => {
    const c = carte.current
    if (!c || !troisDVu.current) return
    select()
    const vers = reliefVu.current ? 0 : PENTE
    choisirRelief(vers > 0)
    voulue.current = vers
    reliefVu.current = vers > 0
    setRelief(vers > 0)
    if (!(ajuste.current && recadrer(c, true, vers))) {
      c.easeTo({ pitch: vers, duration: 750 })
      programme.current = true
    }
  }

  /** Le plein écran : la même carte quitte son cadre et prend tout l'écran (elle s'ouvre depuis son cadre), puis y
   *  revient. Tout le monde reste dedans si personne ne l'a bougée. */
  const agrandir = (oui: boolean) => {
    const c = carte.current
    const el = scene.current
    const pl = place.current
    if (!c || !el || !pl || oui === pleinVu.current) return
    select()
    const doux = !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    // le cadre de la carte dans la page, vu depuis l'écran entier : le début (ou la fin) de l'animation
    const decoupe = () => {
      const p = pl.getBoundingClientRect()
      const e = el.getBoundingClientRect()
      return `inset(${p.top - e.top}px ${e.right - p.right}px ${e.bottom - p.bottom}px ${p.left - e.left}px round 20px)`
    }
    const entier = 'inset(0px 0px 0px 0px round 0px)'
    if (oui) {
      sur.current = zonesSures()
      pleinVu.current = true
      if (BUREAU) c.cooperativeGestures.disable()
      setPuce(ajuste.current ? 'tous' : null)
      flushSync(() => setPlein(true))
      c.resize()
      if (ajuste.current) recadrer(c, false)
      if (doux) el.animate([{ clipPath: decoupe() }, { clipPath: entier }], { duration: 380, easing: COURBE })
      reduire.current?.focus({ preventScroll: true })
      return
    }
    const fin = () => {
      pleinVu.current = false
      if (BUREAU) c.cooperativeGestures.enable()
      setPuce(null)
      flushSync(() => setPlein(false))
      anim?.cancel()
      c.resize()
      if (ajuste.current) recadrer(c, false)
    }
    const anim = doux ? el.animate([{ clipPath: entier }, { clipPath: decoupe() }], { duration: 300, easing: COURBE, fill: 'forwards' }) : null
    if (anim) anim.onfinish = fin
    else fin()
  }

  // en plein écran : Échap réduit la carte (sans fermer la page) ; la page, derrière, ne défile plus, et passe
  // devant sa barre du haut (la carte en est une enfant : elle couvre ainsi tout l'écran, barre d'état comprise)
  useLayoutEffect(() => {
    if (!plein) return
    const touche = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.preventDefault()
      e.stopPropagation()
      agrandir(false)
    }
    window.addEventListener('keydown', touche, true)
    const page = place.current?.closest<HTMLElement>('.overflow-y-auto')
    const avant = { o: page?.style.overflowY ?? '', z: page?.style.zIndex ?? '' }
    if (page) {
      page.style.overflowY = 'hidden'
      page.style.zIndex = '35'
    }
    return () => {
      window.removeEventListener('keydown', touche, true)
      if (page) {
        page.style.overflowY = avant.o
        page.style.zIndex = avant.z
      }
    }
  }, [plein]) // eslint-disable-line react-hooks/exhaustive-deps

  /** Une puce du bas : on va vers lui ; « Tout le monde » remontre toute la famille. */
  const aller = (id: string) => {
    const c = carte.current
    if (!c) return
    select()
    setPuce(id)
    if (id === 'tous') {
      ajuste.current = true
      vise.current = false
      onChoisir(null)
      recadrer(c, true)
      return
    }
    const x = points.find((y) => y.m.id === id)?.p
    if (!x) return
    ajuste.current = false
    vise.current = true
    c.flyTo({ center: [x.lon, x.lat], zoom: reliefVu.current ? 16 : 15, pitch: voulue.current, duration: 900, offset: AU_DESSUS_DE_LA_FICHE })
    programme.current = true
  }
  /** Une tête touchée : sa fiche. Plusieurs têtes réunies : si elles ne sont pas au même endroit, la carte s'approche
   *  jusqu'à les voir chacune ; sinon la fiche s'ouvre, et l'on y passe de l'une à l'autre. */
  toucher.current = (id: string) => {
    const c = carte.current
    const ids = dispositionVue.current.groupes.find((g) => g.ids.includes(id))?.ids ?? [id]
    const pts = ids.flatMap((y) => points.find((z) => z.m.id === y)?.p ?? [])
    if (c && pts.length > 1) {
      const etendue = Math.max(...pts.flatMap((a) => pts.map((b) => distance(a, b))))
      if (etendue > MEME_ENDROIT && c.getZoom() < 16.5) {
        select()
        ajuste.current = false
        // (pas « visé » : fermer une fiche restée ouverte ne doit pas ramener la carte en arrière)
        vise.current = false
        setPuce(null)
        onChoisir(null)
        const lons = deplier(pts.map((q) => q.lon))
        const lats = pts.map((q) => q.lat)
        c.fitBounds([[Math.min(...lons), Math.min(...lats)], [Math.max(...lons), Math.max(...lats)]], { padding: { top: 120, bottom: 96, left: 84, right: 104 }, maxZoom: 17, pitch: voulue.current, duration: 800 })
        programme.current = true
        return
      }
      // au même endroit : d'abord quelqu'un d'autre que moi (je sais où je suis)
      const qui = ids.find((y) => y !== moi) ?? id
      onChoisir(qui)
      aller(qui)
      return
    }
    onChoisir(id)
    aller(id)
  }
  const bandeau = plein && points.length > 0
  // nos lieux où quelqu'un se trouve : leur nom s'efface (la tête de celui qui y est le dit déjà)
  const occupes = new Set(points.map((x) => endroitDe(x.p, endroits)?.id).filter(Boolean))
  const fiche = choisi ? points.find((x) => x.m.id === choisi) : undefined
  const ficheMoi = points.find((x) => x.m.id === moi)?.p
  const parId = new Map(points.map((x) => [x.m.id, x]))
  const nomDe = (x: Point) => (x.m.id === moi ? 'Moi' : x.m.display_name)
  /** Ce que dit l'étiquette d'un groupe : le nom du lieu s'ils y sont tous, sinon leurs prénoms. */
  const texteGroupe = (xs: Point[]) => {
    const e = xs.length ? endroitDe(xs[0].p, endroits) : null
    if (e && xs.every((x) => endroitDe(x.p, endroits)?.id === e.id)) return { texte: e.nom, lieu: e.nom }
    const noms = xs.map(nomDe)
    return { texte: noms.length > 2 ? `${noms.slice(0, 2).join(', ')} +${noms.length - 2}` : noms.join(' et '), lieu: null }
  }
  // les repères à dessiner : ceux que la carte a calculés ; une tête qu'elle ne connaît pas encore reste seule
  const places = new Set(disposition.groupes.flatMap((g) => g.ids))
  const reperes: { ids: string[]; etiquette: Etiquette; membres: Point[] }[] = [
    ...disposition.groupes.map((g) => ({ ...g, membres: g.ids.flatMap((id) => parId.get(id) ?? []) })),
    ...points.filter((x) => !places.has(x.m.id)).map((x) => ({ ids: [x.m.id], etiquette: 'bas' as Etiquette, membres: [x] })),
  ].filter((g) => g.membres.length > 0 && g.membres[0].m.id === g.ids[0])
  // dans la fiche : ceux qui sont au même endroit que la tête choisie (on passe de l'un à l'autre)
  const ensemble = fiche ? (reperes.find((g) => g.ids.includes(fiche.m.id))?.membres ?? []).filter((x) => distance(x.p, fiche.p) <= MEME_ENDROIT) : []

  // la disposition, recalculée avec ce qui est à l'écran maintenant (les boutons, la fiche : mesurés tels qu'ils sont)
  disposer.current = () => {
    const c = carte.current
    const el = scene.current
    if (!c || !el) return
    const cadreCarte = el.getBoundingClientRect()
    // l'onglet Carte est caché (on est sur un autre onglet) : rien à mesurer ; la carte se redisposera en revenant
    if (cadreCarte.width < 60 || cadreCarte.height < 60) return
    const projeter = (p: { lon: number; lat: number }) => c.project([autourDe(p.lon, c.getCenter().lng), p.lat])
    // la largeur d'un texte d'étiquette, à peu près (12,5 px ; plus gros avec « Grand texte »)
    const echelle = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--t-mini')) || 12.5) / 12.5
    const large = (t: string, gras: boolean) => t.length * (gras ? 7.3 : 6.4) * echelle
    const mesure = (ids: string[]): Mesure => {
      const xs = ids.flatMap((id) => parId.get(id) ?? [])
      if (xs.length < 2) {
        const court = 18 + Math.min(96, large(xs[0] ? nomDe(xs[0]) : '', true))
        return { tete: 50, court, plein: court + 4 + large(`· ${xs[0] ? ilYA(xs[0].p.updated_at) : ''}`, false) }
      }
      const t = texteGroupe(xs)
      const l = (t.lieu ? 34 : 18) + Math.min(150, large(t.texte, true))
      return { tete: largeurGroupe(xs.length), plein: l, court: l }
    }
    const d = disposerCarte(
      points.map((x) => ({ id: x.m.id, ...projeter(x.p) })),
      {
        mesure,
        avant: dispositionVue.current.groupes.map((g) => g.ids),
        premier: choisi,
        dernier: moi,
        lieux: endroits.filter((e) => !occupes.has(e.id)).map((e) => ({ id: e.id, ...projeter(e), largeur: Math.min(150, 36 + large(e.nom, true)) })),
        cadre: { w: cadreCarte.width, h: cadreCarte.height },
        obstacles: [...el.querySelectorAll<HTMLElement>('[data-obstacle]')].map((o) => {
          const r = o.getBoundingClientRect()
          return { x0: r.left - cadreCarte.left, y0: r.top - cadreCarte.top, x1: r.right - cadreCarte.left, y1: r.bottom - cadreCarte.top }
        }),
      },
    )
    const sig = signatureDisposition(d)
    if (sig === dispositionVue.current.sig) return
    dispositionVue.current = { sig, groupes: d.groupes }
    setDisposition(d)
  }

  // après chaque dessin où quelque chose a pu changer : qui partage, nos lieux, la tête choisie, sa fiche, le plein
  // écran ; avant que l'écran ne se peigne (deux têtes au même endroit n'apparaissent jamais l'une sur l'autre)
  const cleMarques = Object.keys(marques).join(',')
  useLayoutEffect(() => {
    disposer.current()
  }, [cle, cleLieux, cleMarques, choisi, plein, prete, chargee, ensemble.length]) // eslint-disable-line react-hooks/exhaustive-deps
  // un repère par groupe, celui de sa première tête : les autres têtes du groupe n'ont plus le leur (ni pour l'œil, ni
  // pour VoiceOver) ; la tête choisie passe devant
  useLayoutEffect(() => {
    const porteurs = new Map(reperes.map((g) => [g.ids[0], g]))
    for (const [id, el] of Object.entries(marques)) {
      const g = porteurs.get(id)
      el.style.display = g || !parId.has(id) ? '' : 'none'
      if (!g) continue
      el.style.zIndex = choisi && g.ids.includes(choisi) ? '4' : '2'
      el.setAttribute('aria-label', g.membres.length > 1 ? `${g.membres.map(nomDe).join(', ')} : voir le détail` : id === moi ? 'Ma position : voir le détail' : `${g.membres[0].m.display_name} : voir le détail`)
    }
  })

  return (
    // la place de la carte dans la page : elle la garde quand la carte passe en plein écran
    <div ref={place} className="carte-place relative" style={{ height: hauteur }}>
      <div
        ref={scene}
        className={`carte-famille bg-[#F8F4F0] ${plein ? `plein fixed inset-0 z-70 ${bandeau ? 'avec-bandeau' : ''}` : 'absolute inset-0 overflow-hidden rounded-groupe'}`}
        role={plein ? 'dialog' : undefined}
        aria-modal={plein || undefined}
        aria-label={plein ? 'Carte de mes proches en plein écran' : undefined}
      >
        {/* en style (MapLibre met « position: relative » sur la carte : la classe seule ne suffit pas) */}
        <div ref={boite} style={{ position: 'absolute', inset: 0 }} />
        {/* l'aperçu de la dernière fois, avant même que la carte existe (le temps de charger MapLibre) */}
        {apercu && !apercuParti && <img src={apercu.img} alt="" className="carte-instantane" />}
        {Object.entries(lieux).map(([id, el]) => {
          const e = endroits.find((y) => y.id === id)
          // son nom se tait aussi quand il tomberait sur une tête ou sur une étiquette
          return e && !occupes.has(id) && !disposition.lieuxCaches.includes(id) ? createPortal(<EtiquetteEndroit nom={e.nom} />, el, `endroit:${id}`) : null
        })}
        {reperes.map((g) => {
          const el = marques[g.ids[0]]
          if (!el) return null
          const surLui = !!choisi && g.ids.includes(choisi)
          if (g.membres.length === 1) {
            const x = g.membres[0]
            return createPortal(
              <Repere m={x.m} moi={x.m.id === moi} pale={ancienne(x.p)} relief={penche} nom={nomDe(x)} quand={ilYA(x.p.updated_at)} etiquette={g.etiquette} choisi={surLui} lieu={endroitDe(x.p, endroits)?.nom ?? null} />,
              el,
              x.m.id,
            )
          }
          const t = texteGroupe(g.membres)
          return createPortal(
            <RepereGroupe membres={g.membres.map((x) => x.m)} moi={moi} relief={penche} etiquette={g.etiquette} choisi={surLui} texte={t.texte} lieu={t.lieu} pale={g.membres.every((x) => ancienne(x.p))} />,
            el,
            `groupe:${g.ids[0]}`,
          )
        })}
        {panne && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-1 px-8 text-center">
            <MapPin size={26} className="text-pale" />
            <p className="text-sous font-semibold text-brume">La carte ne s’affiche pas pour le moment</p>
          </div>
        )}
        {/* personne sur la carte (ni nos lieux) : les têtes à venir, et ce qu'il faut pour commencer (Elisa,
            26 novembre : « j'aime pas le mot "personne ne partage" ») ; le bouton est juste sous la carte */}
        {!panne && !points.length && !endroits.length && (
          <div className="pointer-events-none absolute inset-0 z-5 flex items-center justify-center px-6">
            <div className="verre flex max-w-[260px] flex-col items-center rounded-[24px] px-5 pb-3.5 pt-4 text-center">
              <TetesAVenir />
              <p className="mt-2.5 text-corps font-bold text-encre">Retrouve tes proches ici</p>
              <p className="mt-1 text-note text-brume">Les positions partagées apparaîtront ici.</p>
            </div>
          </div>
        )}
        {/* personne sur la carte, mais nos lieux y sont : on le dit en bas, sans les cacher (au-dessus des crédits,
            écrits en entier les premières secondes) */}
        {!panne && !points.length && endroits.length > 0 && (
          <p className="verre pointer-events-none absolute bottom-10 left-1/2 z-5 flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full py-1.5 pl-2.5 pr-3.5 text-note font-semibold text-encre" style={plein ? { bottom: 'calc(var(--sab) + 44px)' } : undefined}>
            <GoutteVide size={14} />
            Retrouve tes proches ici
          </p>
        )}
        {/* le liseré du cadre, dans la page */}
        {!plein && <span className="pointer-events-none absolute inset-0 z-6 rounded-groupe ring-1 ring-inset ring-encre/6" aria-hidden="true" />}
        {/* en plein écran : réduire, en haut à gauche (là où est « Retour » dans la page) */}
        {plein && (
          <button ref={reduire} data-obstacle onClick={() => agrandir(false)} aria-label="Réduire la carte" className="presse verre absolute left-3 z-7 flex h-11 w-11 items-center justify-center rounded-full text-encre" style={{ top: 'calc(var(--sat) + 8px)' }}>
            <X size={21} strokeWidth={2.6} />
          </button>
        )}
        {/* en haut à droite, comme dans Plans : 3D ou à plat, ma position, le plein écran, et la boussole quand la
            carte est tournée */}
        {prete && !panne && (
          <div data-obstacle className={`absolute z-7 flex flex-col items-center gap-2 ${plein ? 'right-3' : 'right-2.5 top-2.5'}`} style={plein ? { top: 'calc(var(--sat) + 10px)' } : undefined}>
            {/* des boutons séparés, un peu plus petits (Elisa, 30 nov.) : 3D ou à plat, ma position (elle se remet à
                jour), toute la famille, le plein écran */}
            {/* de loin, la 3D n'est pas possible (la carte reste à plat) : grisé, il revient en se rapprochant */}
            <button
              onClick={basculer}
              disabled={!troisD}
              aria-label={!troisD ? 'Vue 3D : rapproche-toi pour l’activer' : relief ? 'Voir la carte à plat' : 'Voir la carte en 3D'}
              // sur un petit iPhone, la carte est plus basse : fiche ouverte, ce bouton s'efface (les autres tiennent au-dessus d'elle)
              className={`presse cible verre flex h-[38px] w-[38px] items-center justify-center rounded-full ${fiche && !plein ? '[@media(max-height:760px)]:hidden' : ''}`}
            >
              <span key={troisD && relief ? 'plat' : 'relief'} className={`anim-pop text-[13px] font-extrabold tracking-[-0.2px] text-teinte-fonce ${troisD ? '' : 'opacity-35'}`}>
                {troisD && relief ? '2D' : '3D'}
              </span>
            </button>
            {onMoi && (
              <button onClick={() => (select(), onMoi())} aria-label="Revenir sur ma position et la mettre à jour" className="presse cible verre flex h-[38px] w-[38px] items-center justify-center rounded-full text-teinte-fonce">
                <LocateFixed size={18} strokeWidth={2.4} className={cherche ? 'animate-pulse' : ''} />
              </button>
            )}
            {points.length > 1 && (
              <button onClick={() => aller('tous')} aria-label="Voir toute la famille" className="presse cible verre flex h-[38px] w-[38px] items-center justify-center rounded-full text-teinte-fonce">
                <Users size={17} strokeWidth={2.4} />
              </button>
            )}
            {!plein && (
              <button onClick={() => agrandir(true)} aria-label="Agrandir la carte" className="presse cible verre flex h-[38px] w-[38px] items-center justify-center rounded-full text-teinte-fonce">
                <Maximize2 size={16} strokeWidth={2.6} />
              </button>
            )}
            {!nord && (
              <button onClick={() => (select(), carte.current?.easeTo({ bearing: 0, duration: 500 }))} aria-label="Remettre le nord en haut" className="presse verre anim-pop flex h-[38px] w-[38px] items-center justify-center rounded-full">
                <span ref={aiguille} className="flex" style={{ transform: `rotate(${-(carte.current?.getBearing() ?? 0)}deg)` }}>
                  <Aiguille />
                </span>
              </button>
            )}
          </div>
        )}
        {/* la tête choisie (sur la carte ou dans la liste) : où (en entier), depuis quand, à quelle distance, sa
            batterie si elle est presque vide ; et de vrais boutons, avec leur nom : « Appeler », « Itinéraire » ; pour
            moi, « Actualiser » et « Je suis en route » (Elisa, 2 déc. : « pratique ») */}
        {fiche && (
          <div data-obstacle className="absolute inset-x-2 z-8" style={plein ? { bottom: `calc(var(--sab) + ${bandeau ? 84 : 12}px)` } : { bottom: 8 }}>
            <FicheGlissable key={fiche.m.id} onFermer={() => onChoisir(null)}>
            <div className="verre anim-entre rounded-[22px] p-2.5 pt-1.5 shadow-[0_10px_28px_-12px_rgba(29,26,43,0.45)]">
              {/* la poignée : on la balaie vers le bas pour fermer */}
              <div className="mx-auto mb-1.5 h-1 w-9 rounded-full bg-encre/15" aria-hidden="true" />
              {/* plusieurs au même endroit : on passe de l'un à l'autre */}
              {ensemble.length > 1 && (
                <div className="mb-2 flex items-center gap-1.5" role="tablist" aria-label="Au même endroit">
                  {ensemble.map((x) => (
                    <button
                      key={x.m.id}
                      type="button"
                      role="tab"
                      aria-selected={x.m.id === fiche.m.id}
                      aria-label={nomDe(x)}
                      onClick={() => x.m.id !== fiche.m.id && (select(), onChoisir(x.m.id))}
                      className={`flex rounded-full p-[2px] transition-[box-shadow,opacity] duration-200 ${x.m.id === fiche.m.id ? 'shadow-[0_0_0_2px_#6840CC]' : 'opacity-55'}`}
                    >
                      <Avatar m={x.m} size={30} />
                    </button>
                  ))}
                  <span className="ml-1 text-mini font-semibold text-brume">au même endroit</span>
                </div>
              )}
              <div className="flex items-start gap-2.5">
                <Avatar m={fiche.m} size={44} />
                <div className="min-w-0 flex-1" aria-live="polite">
                  <p className="truncate text-sous font-bold text-encre">{nomDe(fiche)}</p>
                  {endroitDe(fiche.p, endroits) ? (
                    <p className="flex min-w-0 items-center gap-1 text-note font-semibold text-encre">
                      <IconeEndroit nom={endroitDe(fiche.p, endroits)!.nom} size={13} />
                      <span className="truncate">{endroitDe(fiche.p, endroits)!.nom}</span>
                    </p>
                  ) : (
                    // l'adresse en entier, sur deux lignes s'il le faut (avant : coupée après quelques lettres)
                    <p className="line-clamp-2 text-note leading-snug text-encre">{libelle(fiche.p)}</p>
                  )}
                  <p className="flex flex-wrap items-center gap-x-1.5 text-mini text-brume">
                    {ilYA(fiche.p.updated_at)}
                    {fiche.p.approx ? <> · à 1 km près</> : fiche.m.id !== moi && ficheMoi && <> · {texteDistance(distance(fiche.p, ficheMoi))}</>}
                    {fiche.p.jusqua && <> · {texteJusqua(fiche.p)}</>}
                    {fiche.p.batterie != null && fiche.p.batterie <= 20 && (
                      <span className="flex items-center gap-0.5 font-semibold text-rouge">
                        · <BatteryLow size={13} strokeWidth={2.4} aria-label="batterie" /> {fiche.p.batterie} %
                      </span>
                    )}
                  </p>
                </div>
                <button onClick={() => (tap(), onChoisir(null))} aria-label="Fermer" className="presse -mr-1 -mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-brume">
                  <X size={18} strokeWidth={2.6} />
                </button>
              </div>
              <div className="mt-2 flex gap-2">
                {fiche.m.id === moi ? (
                  <>
                    {onMoi && (
                      <button onClick={() => (tap(), onMoi())} className="presse flex h-10 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full bg-teinte-doux px-3 text-note font-bold text-teinte-fonce">
                        <RefreshCw size={15} strokeWidth={2.7} className={cherche ? 'animate-spin' : ''} aria-hidden="true" /> Actualiser
                      </button>
                    )}
                    {onEnRoute && (
                      <button onClick={() => (tap(), plein && agrandir(false), onEnRoute())} className="presse flex h-10 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full bg-peche-doux px-3 text-note font-bold text-peche-fonce">
                        <Car size={16} strokeWidth={2.5} aria-hidden="true" /> <span className="truncate">Je suis en route</span>
                      </button>
                    )}
                  </>
                ) : (
                  <>
                    {onAttention && (
                      <button onClick={() => (tap(), plein && agrandir(false), onAttention(fiche.m.id))} aria-label={`Envoyer une attention à ${fiche.m.display_name}`} className="presse flex h-10 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full bg-teinte-doux px-3 text-note font-bold text-teinte-fonce">
                        <Heart size={15} strokeWidth={2.6} fill="currentColor" aria-hidden="true" /> <span className="truncate">Attention</span>
                      </button>
                    )}
                    <a href={versDe(fiche.p)} target="_blank" rel="noreferrer" onClick={() => tap()} aria-label={`Itinéraire vers ${fiche.m.display_name}`} className="presse flex h-10 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full bg-teinte px-3 text-note font-bold text-white">
                      <Navigation size={15} strokeWidth={2.6} aria-hidden="true" /> Itinéraire
                    </a>
                  </>
                )}
              </div>
            </div>
            </FicheGlissable>
          </div>
        )}
        {/* en plein écran, en bas : chacun d'un toucher (comme la liste de la page), et « Tout le monde » */}
        {bandeau && (
          <div data-obstacle className="absolute inset-x-0 bottom-0 z-7" style={{ paddingBottom: 'calc(var(--sab) + 12px)' }}>
            <div className="no-bar flex gap-2 overflow-x-auto px-3 pb-1 pt-2" style={{ touchAction: 'pan-x', overscrollBehaviorX: 'contain' }} role="group" aria-label="Aller vers">
              {points.length > 1 && (
                <PuceCarte actif={puce === 'tous'} onClick={() => aller('tous')}>
                  <span className={`flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full ${puce === 'tous' ? 'bg-white/20 text-white' : 'bg-teinte-doux text-teinte-fonce'}`}>
                    <Users size={20} strokeWidth={2.4} />
                  </span>
                  <span className="whitespace-nowrap text-note font-bold">Tout le monde</span>
                </PuceCarte>
              )}
              {points.map((x) => {
                const nom = x.m.id === moi ? 'Moi' : x.m.display_name
                return (
                  // une puce touchée : la carte y va et sa fiche s'ouvre (appeler, l'itinéraire), comme une ligne de la liste
                  <PuceCarte key={x.m.id} actif={puce === x.m.id} onClick={() => (onChoisir(x.m.id), aller(x.m.id))} label={`Aller vers ${x.m.id === moi ? 'ma position' : x.m.display_name}`}>
                    <Avatar m={x.m} size={42} />
                    <span className="min-w-0">
                      <span className="block max-w-[132px] truncate text-note font-bold">{nom}</span>
                      <span className={`block max-w-[132px] truncate text-mini ${puce === x.m.id ? 'text-white/85' : 'text-brume'}`}>{endroitDe(x.p, endroits)?.nom ?? x.p.ville ?? libelle(x.p)}</span>
                    </span>
                  </PuceCarte>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

/** Une puce du bas de la carte en plein écran : sur du verre, violette quand c'est elle qu'on regarde. */
function PuceCarte({ actif, onClick, label, children }: { actif: boolean; onClick: () => void; label?: string; children: ReactNode }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={actif}
      aria-label={label}
      className={`presse flex h-[52px] shrink-0 items-center gap-2 rounded-full py-[5px] pl-[5px] pr-4 text-left shadow-[0_6px_18px_-6px_rgba(29,26,43,0.35)] transition-colors duration-200 ${actif ? 'bg-teinte text-white' : 'verre text-encre'}`}
    >
      {children}
    </button>
  )
}
