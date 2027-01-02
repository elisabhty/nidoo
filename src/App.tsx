import { garderLesMots, garderLesNoms } from './langues/parole'
import { revientAuxReglages } from './components/langueSheet'
import { prechargerFiche } from './lib/ficheEvenement'
import { CalendarDays, CircleUserRound, Gift, House as HouseIcon, MessageCircleHeart } from 'lucide-react'
import { memo, startTransition, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentProps } from 'react'
import { BordRetour } from './components/bordRetour'
import { BarreOk } from './components/barreOk'
import { chercherAutour, repereDe } from './lib/adresses'
import { DrawingBanner, useUnseenDrawings } from './components/drawing'
import { LiveInvites } from './components/planche'
import Guide from './components/Guide'
import { Incoming } from './components/sheets'
import { AbsenceSheet, useAbsence } from './components/absence'
import type { Ou } from './lib/absence'
import { ActionSheetHost, Btn, FeuillesEnPause, Toasts, type Retour } from './components/ui'
import { AppareilHote } from './components/appareil'
import { clavierNatif, useKeyboardViewport } from './lib/useKeyboardViewport'
import { partageOuvert, recevoirPartage, useIncomingShare } from './lib/useIncomingShare'
import { partageDuChemin } from './lib/lienImport'
import { appliPrete } from './lib/majDistance'
import { synchroniserNaissance } from './lib/naissance'
import { select } from './lib/haptic'
import { majDernier } from './lib/dernierCompte'
import { useStore } from './lib/store'
import { deuxDuChemin, enfantDuChemin, recevoirEnfant } from './lib/enfantRecu'
import { useDemandesDeux } from './lib/useDeux'
import { invitationDuChemin, recevoirInvitation, useInvitationRecue } from './lib/invitationRecue'
import { cheminChez } from './lib/maisonsWidgets'
import { ecouterWidgets, oublierWidgets, synchroniserWidgets } from './lib/widgets'
import { relireNotifications, useNotifications } from './lib/notifications'
import { rangerRappels } from './lib/rangerRappels'
import { reposerRappelsMaisons } from './lib/rappelsMaisons'
import { todayKey } from './lib/util'
import { ecouterRituels, planifierRituels } from './lib/rituels'
import { brancherPush, type OuvrirPush } from './lib/push'
import { retirerRappelsEvenements } from './lib/rappelsEvenements'
import { ecouterMinuteurs } from './lib/minuteurs'
import { effacer, finirEntrees } from './lib/mouvement'
import { fenetreOuverte, noterDepart } from './lib/sousLaFeuille'
import { suivreGestes } from './lib/gesteDirect'
import { commencerWidget, demanderAlbum, demanderCompagnon, demanderInviter, demanderNuits, demanderOrganiser, demanderPhoto, demandeDuChemin, nuitsDuChemin, photoDuChemin, publicationDuChemin, useAllerALEvenementVue, useAllerALaPublication, useDemandeAlbumVue, useDemandeEnviesVue, useDemandeLieuEnvieVue, useDemandeUrgences, type DemandeOrganiser } from './lib/demandes'
import { urgenceDuChemin, type ModeUrgences } from './lib/urgences'
import { partagerAuWidgetUrgences } from './lib/urgencesWidget'
import { FinDuPartage } from './components/finDuPartage'
import { UrgencesSheet } from './components/urgences'
import { SuiviAgenda } from './components/agendaTelephone'
import { SuiviSiri } from './components/siri'
import { MessageFuseau } from './components/fuseau'
import { OUVRIR_SIRI } from './lib/siri'
import { SiriSeul } from './screens/Eveil'
import { enfantsDe, signalerCours } from './components/cours'
import { verifierPlannings } from './lib/synchroCours'
import { lireInstallation, preparerInstallation, reprendreInstallation, suspendreInstallation } from './lib/installation'
import { planifierRappelsTaches } from './lib/rappelsTaches'
import { pieceDeCarte } from './lib/piecesAgenda'
import { brancherBillets, prevoirRendezVous, suivreLesChangements, suivreProchain } from './lib/direct'
import { codeExpire, codeValable, resteAvantExpiration, voitLeCode } from './lib/invitation'
import { NATIF_IOS } from './lib/pont'
import Family from './screens/Family'
import Home from './screens/Home'
import Installation from './screens/Installation'
import FilFamilial from './screens/FilFamilial'
import Onboarding from './screens/Onboarding'
import { ordreAccueil } from './lib/arrivee'
import { useResteDevant } from './lib/departPorte'
import DecouvrirNid from './screens/DecouvrirNid'
import ArriveeMaison from './screens/ArriveeMaison'
import { arriveeAcceptee, nidADecouvrir, nidDecouvert, entreeDirecte } from './lib/nid'
import { marquerScene } from './lib/scenesAccueil'
import { lieuDuCiel } from './lib/soleil'
import Organize from './screens/Organize'
import Waiting from './screens/Waiting'
import { useEnvols } from './components/envols'
import Wishlist from './screens/Wishlist'

const GUIDE = 'nidoo.guide.vu'
const FIL_VU = 'nidoo.fil.vu'

export type Tab = 'maison' | 'fil' | 'organiser' | 'envies' | 'famille'
export type Go = Tab | 'recus'

// Le fil réunit, comme un fil Facebook, ce qu'on publie à la famille et les albums (les anciens Souvenirs : Elisa,
// 27 novembre, « fusionner souvenirs et le fil actuel »).
const TABS: { key: Tab; label: string; icon: typeof HouseIcon }[] = [
  { key: 'maison', label: 'Maison', icon: HouseIcon },
  { key: 'fil', label: 'Fil', icon: MessageCircleHeart },
  { key: 'organiser', label: 'Organiser', icon: CalendarDays },
  // les cadeaux, les restos, les sorties : leur onglet à eux (Elisa, 11 déc.)
  { key: 'envies', label: 'Wishlist', icon: Gift },
  // (la carte « Où sont mes proches ? » est partie le 25 déc., à sa demande)
  // les proches, les maisons, les réglages : de nouveau un onglet (Elisa, 25 déc. : « on doit mettre un onglet réglage ou
  // compte »), avec « Urgences » en haut, qui n'est plus sur la Maison ; mon avatar, en haut de Maison, y mène aussi
  { key: 'famille', label: 'Compte', icon: CircleUserRound },
]
/** Les anciens chemins (un widget, un lien) : « moments » et « souvenirs » mènent au fil. */
const ANCIENS: Record<string, Tab> = { moments: 'fil', souvenirs: 'fil', carte: 'maison', ouest: 'maison' }

/** Pas encore de maison sur ce téléphone (et pas de code d'invitation dans le lien) : l'accueil commencera par le film.
 *  La même règle que l'écran d'avant le chargement, dans index.html. */
function premiereOuverture() {
  try {
    return !localStorage.getItem('nidoo.maison') && !new URLSearchParams(location.search).get('code')
  } catch {
    return true
  }
}

/** Le temps du chargement : un vrai écran de chargement (Elisa, 14 déc. : « il faut mettre vraiment un écran de
 *  chargement », à la place de l'image du film). Le même que celui d'avant le chargement, dans index.html (ses classes
 *  et ses animations y sont) : le mot « nidoo », son cœur qui bat, trois points. L'un remplace l'autre sans à-coup. */
function Demarrage({ part = false }: { part?: boolean }) {
  // la nuit qui tombe (index.html) continue où elle en est, au lieu de repartir du clair ; et l'heure s'y écrit en blanc
  const [{ deja, haut }] = useState(() => {
    const d = document.documentElement.dataset
    return { deja: `${Math.min(0, Number(d.depart ?? Date.now()) - Date.now())}ms`, haut: 'premiere' in d ? '#793ae3' : 'nuit' in d ? '#2a1a6b' : undefined }
  })
  return (
    <div className={`demarrage ${part ? 'demarrage-part' : ''}`} style={{ ['--deja' as string]: deja }} data-bande={haut} role="status" aria-label="Nidoo se charge" aria-hidden={part || undefined}>
      <div>
        <svg viewBox="0 0 428 160" role="img" aria-label="Nidoo">
          <g stroke="#6840cc" fill="none" strokeWidth="28" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 131V72 M22 97C22 61 78 59 78 95V131" />
            <path d="M117 73V131" />
            <circle cx="184" cy="102" r="30" />
            <path d="M214 35V131" />
            <circle cx="280" cy="102" r="30" />
            <circle cx="376" cy="102" r="30" />
          </g>
          <g transform="translate(-3)">
            <path className="demarrage-coeur" fill="#ff9a6b" d="M120 51C116 49 98 37 98 25C98 12 113 8 120 19C127 8 142 12 142 25C142 37 124 49 120 51Z" />
          </g>
        </svg>
        <p aria-hidden="true"><i /><i /><i /></p>
      </div>
    </div>
  )
}

// Laisser finir le dégradé du lancement (750 ms), sans imposer une deuxième attente
// si la lecture de la maison ou du dictionnaire a déjà pris ce temps.
const CHARGEMENT_MIN = 900
const DEMARRAGE_MIN = 760
const DEMARRAGE_FONDU = 420

function Splash({ children }: { children?: React.ReactNode }) {
  return (
    <div className="flex h-full flex-col items-center justify-center bg-fond px-8 text-center">
      <img src="./panda.webp" alt="" className="h-[120px] w-[120px] rounded-[28px] shadow-[0_24px_50px_-18px_rgba(102,70,204,0.55)]" />
      {children}
    </div>
  )
}

// Les pages des onglets (Elisa, 27 déc. : « quand on passe d'onglet en onglet, ça saute ») : passer de l'un à l'autre
// recalculait les cinq pages, deux fois. Chacune ne se recalcule que si ce qu'on lui donne change, ou quand elle arrive à
// l'écran (`vue`) ; ce qui change dans la maison leur parvient toujours, par useStore.
type Vue = { vue: boolean }
const PageMaison = memo(function PageMaison({ vue: _, ...p }: ComponentProps<typeof Home> & Vue) { return <Home {...p} /> })
const PageFil = memo(function PageFil({ vue: _, ...p }: ComponentProps<typeof FilFamilial> & Vue) { return <FilFamilial {...p} /> })
const PageOrganiser = memo(function PageOrganiser({ vue, ...p }: ComponentProps<typeof Organize> & Vue) { return <Organize {...p} actif={vue} /> })
const PageEnvies = memo(function PageEnvies({ vue: _, ...p }: ComponentProps<typeof Wishlist> & Vue) { return <Wishlist {...p} /> })
const PageFamille = memo(function PageFamille({ vue: _, ...p }: ComponentProps<typeof Family> & Vue) { return <Family {...p} /> })
/** La même fonction d'un affichage à l'autre, qui fait toujours ce que dit la dernière version. */
/** L'appli est déjà ouverte : elle se réaffiche (la langue change) sans repasser par l'écran « nidoo », bleu nuit le soir (Elisa,
 *  27 déc. : « quand j'ai changé de langue, la transition a complètement flashé en noir »). */
let dejaOuverte = false

function useFixe<A extends unknown[], R>(f: (...a: A) => R): (...a: A) => R {
  const derniere = useRef(f)
  derniere.current = f
  return useCallback((...a: A) => derniere.current(...a), [])
}

export default function App() {
  const { keyboard, decale } = useKeyboardViewport()
  // l'appli s'affiche : cette version marche (mise à jour à distance), puis on regarde s'il y a plus récent
  useEffect(() => appliPrete(), [])
  const { status, error, state, retry, requests, api, reload, circles, open, toast } = useStore()
  // une maison quittée, un compte supprimé : ses rappels déjà posés sur cet iPhone ne sonnent plus
  const mesMaisons = circles.map((c) => c.family.id).sort().join()
  useEffect(() => { if (status === 'ready') void rangerRappels(mesMaisons ? mesMaisons.split(',') : []) }, [status, mesMaisons])
  // les étoiles et les cœurs gagnés s'envolent jusqu'à leur compteur (src/lib/envol.ts)
  useEnvols(state?.family.id, state?.family.stars, state?.pet?.species, state?.pet?.love)
  // les adresses qu'on tape se cherchent d'abord près de chez nous (Elisa, 17 déc. : « il retrouve pas les adresses »)
  useEffect(() => chercherAutour(repereDe(state)), [state?.endroits]) // eslint-disable-line react-hooks/exhaustive-deps
  // la première ouverture : l'écran de chargement se pose un instant avant le film (voir CHARGEMENT_MIN)
  const [avantFilm, setAvantFilm] = useState(premiereOuverture)
  useEffect(() => {
    if (!avantFilm) return
    const image = new Image()
    image.src = './video/nidoo-intro.jpg'
    const t = window.setTimeout(() => setAvantFilm(false), Math.max(0, CHARGEMENT_MIN - performance.now()))
    return () => window.clearTimeout(t)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const resteDevant = useResteDevant()
  const accueil = status === 'ready' && !state && !requests.length && !resteDevant
  // l'écran « nidoo » ne disparaît plus d'un coup : il tient DEMARRAGE_MIN depuis l'ouverture, puis s'efface en fondu
  const chargeEncore = status === 'loading' || (accueil && avantFilm)
  const [demarrage, setDemarrage] = useState<'la' | 'part' | null>(() => (dejaOuverte && !chargeEncore ? null : 'la'))
  useEffect(() => {
    if (chargeEncore) return setDemarrage('la')
    if (!demarrage) return
    // la première ouverture a déjà attendu (CHARGEMENT_MIN) et son film prend le relais : on ne le fait pas attendre
    if (premiereOuverture() || status === 'error') return setDemarrage(null)
    const calme = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let t2 = 0
    const t1 = window.setTimeout(() => {
      if (calme) return setDemarrage(null)
      setDemarrage('part')
      t2 = window.setTimeout(() => setDemarrage(null), DEMARRAGE_FONDU)
    }, Math.max(0, DEMARRAGE_MIN - performance.now()))
    return () => (window.clearTimeout(t1), window.clearTimeout(t2))
  }, [chargeEncore, status])
  // l'écran de chargement de la première ouverture est dans le ciel de l'accueil (index.html) : plus une fois chez soi, et
  // seulement quand il a fini de s'effacer (retiré avant, il repassait au clair d'un coup, juste avant la maison)
  const chezSoi = status === 'ready' && !!state && !demarrage
  // (« chez soi », le fond de la page redevient clair, même la nuit : resté bleu nuit derrière toute l'appli, il se voyait un
  // instant dès que l'iPhone dessinait un écran avec un peu de retard. Elisa, 27 déc. : « l'appli flashe beaucoup »)
  useEffect(() => {
    if (!demarrage && !chargeEncore) dejaOuverte = true
    const d = document.documentElement.dataset
    if (chezSoi) { delete d.premiere; d.chez = '' } else delete d.chez
  }, [chezSoi, demarrage, chargeEncore])
  // le violet du départ, en plein jour (index.html) : il s'en va avec l'écran de chargement
  useEffect(() => { const d = document.documentElement.dataset; if (!demarrage && d.nuit === 'depart') delete d.nuit }, [demarrage])
  // là où on regarde le ciel, pour que l'écran de chargement sache la prochaine fois s'il fait nuit (index.html)
  useEffect(() => {
    if (!state) return
    const l = lieuDuCiel(state.endroits)
    try { localStorage.setItem('nidoo.ciel', l ? `${l.lat.toFixed(1)},${l.lon.toFixed(1)}` : 'montre') } catch { /* la prochaine fois, Paris */ }
  }, [state?.endroits]) // eslint-disable-line react-hooks/exhaustive-deps
  const { partage, fermerPartage } = useIncomingShare()
  const [tab, setTab] = useState<Tab>(revientAuxReglages() ? 'famille' : 'maison')
  const [visited, setVisited] = useState<Tab[]>(revientAuxReglages() ? ['maison', 'famille'] : ['maison'])
  const [aVoir, setAVoir] = useState<(
    | { k: 'fil' | 'attention' | 'geste' }
    | { k: 'agenda'; demande: DemandeOrganiser }
  ) & { id: string; lu?: boolean } | null>(null)
  const [publication, setPublication] = useState<{ maison: string; id: string; retour?: 'maison' | 'organiser' } | null>(null)
  const raccourciFil = tab === 'fil' && publication?.maison === state?.family.id ? publication : null
  const panes = useRef<HTMLDivElement>(null)
  /** Le haut d'un onglet (Elisa, 21 novembre : « à chaque appui, que les onglets reviennent en haut »). */
  const enHaut = (t: Tab, doux: boolean) => {
    // (jamais descendu depuis qu'il est en haut : rien à remonter, et rien à mesurer au milieu du changement d'onglet)
    if (!doux && !descendus.current.delete(t)) return
    const scroll = Array.from(panes.current?.querySelectorAll<HTMLElement>(`[data-tab="${t}"] .no-bar`) ?? []).find(el => el.getClientRects().length > 0 && el.scrollHeight > el.clientHeight)
    scroll?.scrollTo({top:0,behavior:doux && !window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto'})
  }
  const descendus = useRef(new Set<string>())
  useEffect(() => {
    const noter = (e: Event) => {
      const t = e.target instanceof Element ? e.target.closest<HTMLElement>('.nidoo-panes > [data-tab]')?.dataset.tab : undefined
      if (t) descendus.current.add(t)
    }
    document.addEventListener('scroll', noter, { capture: true, passive: true })
    return () => document.removeEventListener('scroll', noter, true)
  }, [])
  // Passer d'un onglet à l'autre (Elisa, 12 déc. : « rends le passage de page en page plus fluide ») : la page qu'on
  // quitte ne disparaît plus d'un coup, elle s'efface par-dessus l'autre, déjà là, sur place
  // (une page ouverte depuis une autre se pousse par la droite, comme une page iOS, et repart par où elle est venue).
  const [parti, setParti] = useState<{ tab: Tab; n: number; opacite: number } | null>(null)
  const [sens, setSens] = useState<'droite' | 'gauche' | 'pousse' | 'retire' | 'fondu' | 'fondu-page' | null>(null)
  const finParti = useRef(0)
  const passage = useRef(0)
  useEffect(() => () => window.clearTimeout(finParti.current), [])
  const aRemonter = useRef<Tab | null>(null)
  // Organiser ouvert depuis la Maison (« Tout l'agenda », une tâche, le repas du soir) : une page poussée, avec
  // « ‹ Accueil » pour revenir là où on était (Elisa, 15 déc.) ; par la barre du bas, c'est l'onglet ordinaire.
  // Pareil pour Compte, ouvert depuis mon avatar, et pour la wishlist et l'album ouverts depuis un événement : « ‹ Agenda » (ou « ‹ Accueil ») y ramène. Pour
  // chaque page poussée, celle d'où l'on vient ; revenir d'une page garde le retour de la précédente.
  const [retours, setRetours] = useState<Partial<Record<Tab, Tab>>>({})
  const enPartant = useRef<{ tab: Tab; vers?: Tab } | null>(null)
  // l'appli s'ouvre pour quelque chose de précis (un widget, « Urgences » surtout, ou une notification) : le film de
  // Panda ne passe pas devant, il attendra la prochaine fois
  const demande = useRef(false)
  /** … et « Pendant ton absence » non plus (components/absence.tsx) */
  const autreChose = useRef<() => void>(() => undefined)
  const navigate = (next: Tab, remonter = true, mode: 'onglet' | 'pousse' | 'retour' | /** déjà sorti sous le doigt */ 'glisse' = 'onglet') => {
    demande.current = true
    setAVoir(null)
    setNid((n) => (n === 'seul' ? null : n))
    // le même onglet : on remonte en douceur ; un autre : il s'ouvre en haut, pas là où on l'avait laissé
    if (remonter && next === tab) {
      enHaut(next, true)
      window.dispatchEvent(new CustomEvent('nidoo:onglet', {detail: next}))
    }
    else if (remonter) aRemonter.current = next
    if (next !== 'fil' || remonter) setPublication(null)
    setVisited(current => current.includes(next) ? current : [...current, next])
    if (next !== tab) {
      const rang = (t: Tab) => TABS.findIndex((x) => x.key === t)
      // une feuille (ou une page) s'en va au même moment : la page change dessous, en fondu (lib/sousLaFeuille.ts)
      const fenetre = mode === 'retour' || mode === 'glisse' ? null : fenetreOuverte()
      if (fenetre) noterDepart()
      const entre = mode === 'pousse' && !fenetre
      const sort = !entre && mode === 'retour'
      // (la page qu'on quitte garde son bouton de retour jusqu'à ce qu'elle soit partie : son titre remontait de 43 px
      // pendant qu'elle glissait dehors)
      enPartant.current = { tab, vers: retours[tab] }
      setRetours((r) => {
        const { [mode === 'retour' || mode === 'glisse' ? tab : next]: _, ...reste } = r
        return mode === 'pousse' ? { ...reste, [next]: tab } : reste
      })
      window.clearTimeout(finParti.current)
      if (mode === 'glisse' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        setSens('droite')
        setParti(null)
      } else {
        setSens(fenetre ? (fenetre === 'page' ? 'fondu-page' : 'fondu') : entre ? 'pousse' : sort ? 'retire' : rang(next) > rang(tab) ? 'droite' : 'gauche')
        const n = ++passage.current
        // Retour avant la fin du fondu : conserver le mélange visible. Si la Maison
        // couvre encore 80 % du Fil, celui-ci repart à 20 %, jamais à plein écran.
        const inverse = mode === 'onglet' && !fenetre && parti?.tab === next && (sens === 'droite' || sens === 'gauche')
        const opacite = inverse ? 1 - Number(pan(next)?.style.opacity || '1') : 1
        setParti({ tab, n, opacite })
        finParti.current = window.setTimeout(() => setParti((p) => (p?.n === n ? null : p)), entre || sort ? 400 : 600)
      }
    }
    setTab(next)
  }
  /** L'onglet ouvert depuis un autre, avec son bouton de retour : on en revient aussi en glissant depuis le bord. */
  const venuDe = tab === 'famille' || tab === 'organiser' || tab === 'envies' ? retours[tab] : undefined
  const pan = (t: Tab) => panes.current?.querySelector<HTMLElement>(`:scope > [data-tab="${t}"]`)
  /** Le bouton de retour d'un onglet ouvert depuis un autre : où il ramène, là où on l'avait laissé. */
  const revenir = useFixe((vers: Retour['vers']) => navigate(vers, false, 'retour'))
  const versLaMaison = useMemo<Retour>(() => ({ vers: 'maison', aller: () => revenir('maison') }), [revenir])
  const versOrganiser = useMemo<Retour>(() => ({ vers: 'organiser', aller: () => revenir('organiser') }), [revenir])
  const retourDe = (t: Tab): Retour | undefined => {
    const vers = retours[t] ?? (parti?.tab === t && enPartant.current?.tab === t ? enPartant.current.vers : undefined)
    return vers === 'maison' ? versLaMaison : vers === 'organiser' ? versOrganiser : undefined
  }
  // d'un onglet de la barre à l'autre : image par image (lib/mouvement.ts), une fois la nouvelle page dessinée dessous
  useLayoutEffect(() => {
    if (!parti || !sens || sens === 'pousse' || sens === 'retire' || sens === 'fondu') return
    const el = panes.current?.querySelector<HTMLElement>(`:scope > [data-tab="${parti.tab}"]`)
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const fin = () => setParti((p) => (p?.n === parti.n ? null : p))
    const arreter = effacer(el, 200 * parti.opacite, fin, parti.opacite)
    return () => { arreter(); el.style.opacity = '' }
  }, [parti]) // eslint-disable-line react-hooks/exhaustive-deps
  // la page qui arrive est là tout de suite, entière : ses cartes ne rejouent pas leur entrée sous celle qui s'en va
  // (21 déc. : en revenant sur un onglet, elles repassaient par le transparent)
  useLayoutEffect(() => {
    if (!parti) return
    const el = panes.current?.querySelector<HTMLElement>(`:scope > [data-tab="${tab}"]`)
    if (el) [...el.children].forEach(finirEntrees)
    // sous une feuille qui descend : l'autre page est déjà là quand elle la découvre ; celle qu'on quitte ne se voit plus que
    // tout en haut, elle s'y efface en même temps que le voile
    if (sens !== 'fondu') return
    const quittee = panes.current?.querySelector<HTMLElement>(`:scope > [data-tab="${parti.tab}"]`)
    const fin = () => setParti((p) => (p?.n === parti.n ? null : p))
    const a = quittee?.animate?.([{ opacity: 1 }, { opacity: 0 }], { duration: 110, easing: 'ease-out', fill: 'forwards' })
    if (!a) return fin()
    a.onfinish = fin
    return () => a.cancel()
  }, [parti?.n]) // eslint-disable-line react-hooks/exhaustive-deps
  const ongletClasse = (t: Tab) => (!parti ? '' : parti.tab === t && tab !== t ? 'onglet-part' : tab === t ? 'onglet-arrive' : '')
  // les onglets se préparent en coulisse, un par un, quand l'iPhone n'a rien d'autre à faire : le premier passage sur
  // Fil, Organiser ou Wishlist n'a plus à tout construire au moment du toucher (la carte se charge, elle, au toucher)
  const pret = status === 'ready' && !!state
  useEffect(() => {
    if (!pret) return
    const file: Tab[] = ['fil', 'organiser', 'envies', 'famille']
    let minuterie = 0
    let attente = 0
    const oisif = typeof window.requestIdleCallback === 'function'
    const repos = (fn: () => void) => (oisif ? window.requestIdleCallback(fn, { timeout: 2500 }) : globalThis.setTimeout(fn, 400) as unknown as number)
    const suivant = () => {
      const t = file.shift()
      if (!t) return
      attente = repos(() => {
        // Un toucher est prioritaire sur la préparation d'un onglet masqué.
        startTransition(() => setVisited((v) => (v.includes(t) ? v : [...v, t])))
        minuterie = window.setTimeout(suivant, 900)
      })
    }
    minuterie = window.setTimeout(suivant, 2200)
    return () => {
      window.clearTimeout(minuterie)
      if (oisif) window.cancelIdleCallback(attente)
      else globalThis.clearTimeout(attente)
    }
  }, [pret, state?.family.id])
  // ce que la fiche d'un événement lit à part, d'avance : elle s'ouvre avec toutes ses lignes (lib/ficheEvenement.ts)
  const moiId = state?.me.id
  const maisonId = state?.family.id
  useEffect(() => {
    if (!maisonId || status !== 'ready') return
    let actif = true
    const verifier = async () => {
      if (document.hidden) return
      try {
        const d = await (api.abonnementsCours?.(maisonId) ?? api.cours(maisonId))
        if (actif && await verifierPlannings(api, maisonId, d) && actif) signalerCours()
      } catch { /* Hors ligne : le prochain retour dans l’appli réessaiera. */ }
    }
    void verifier()
    document.addEventListener('visibilitychange', verifier)
    return () => { actif = false; document.removeEventListener('visibilitychange', verifier) }
  }, [api, maisonId, status, state?.me.id])
  useEffect(() => {
    if (!pret || !maisonId || !moiId) return
    const t = window.setTimeout(() => prechargerFiche(api, maisonId, moiId), 700)
    return () => window.clearTimeout(t)
  }, [pret, api, maisonId, moiId])
  // l'onglet ouvert repart du haut avant d'être dessiné (plus de saut visible pendant qu'il arrive)
  useLayoutEffect(() => {
    if (aRemonter.current !== tab) return
    aRemonter.current = null
    enHaut(tab, false)
  }, [tab]) // eslint-disable-line react-hooks/exhaustive-deps
  // toucher l'heure, tout en haut de l'iPhone, remonte l'écran qu'on regarde (la fenêtre ouverte, sinon l'onglet),
  // comme dans toutes les applis iOS : Capacitor prévient la page par « statusTap »
  useEffect(() => {
    const remonter = () => {
      const visibles = (sel: string) => Array.from(document.querySelectorAll<HTMLElement>(sel)).filter((el) => el.getClientRects().length > 0)
      const fenetres = visibles('[role="dialog"]')
      const zone = fenetres[fenetres.length - 1] ?? visibles('[data-tab]')[0]
      const boite = Array.from(zone?.querySelectorAll<HTMLElement>('.overflow-y-auto') ?? []).find((el) => el.getClientRects().length > 0 && el.scrollHeight > el.clientHeight + 4 && el.scrollTop > 0)
      boite?.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    }
    window.addEventListener('statusTap', remonter)
    return () => window.removeEventListener('statusTap', remonter)
  }, [])
  const [attention, setAttention] = useState<{ dessin?: string; /** depuis le récap : par-dessus n'importe quel onglet */ partout?: boolean } | null>(null)
  // les urgences : par-dessus tout le reste, depuis Compte ou le widget
  const [urgences, setUrgences] = useState<ModeUrgences | null>(null)
  const [numeroUrgence, setNumeroUrgence] = useState(0)
  useDemandeUrgences(setUrgences)
  // « Sa wishlist » sur un anniversaire de l'agenda : l'onglet Wishlist, qui s'ouvre sur ce proche
  useDemandeEnviesVue(() => navigate('envies', true, 'pousse'))
  // le resto ou la sortie d'un événement, depuis sa fiche : l'onglet Wishlist ; un resto prévu : la fiche de l'événement
  useDemandeLieuEnvieVue(() => navigate('envies', true, 'pousse'))
  useAllerALEvenementVue(() => navigate('organiser', true, 'pousse'))
  // l'album d'un événement, depuis sa fiche : l'onglet Fil, sur cet album
  useDemandeAlbumVue(() => { if (tab !== 'fil') navigate('fil', false, 'pousse') })
  const go = (g: Go, remonter = true) => {
    if (g === 'recus') {setAttention({}); return}
    navigate(g, remonter, g === 'organiser' || g === 'famille' ? 'pousse' : 'onglet')
  }
  const ouvrirPublication = (id: string, retour: 'maison' | 'organiser' = 'maison') => {
    if (!state) return
    // gardée hors du fil : elle s'ouvre dans les photos du jour, là où sont ses cœurs (Elisa, 25 déc.)
    if (state.moments.some((m) => m.id === id && m.hors_fil && m.challenge)) {
      navigate('maison', false)
      return demanderPhoto({ k: 'defi', id })
    }
    setPublication({ maison: state.family.id, id, retour })
    navigate('fil', false)
  }
  useAllerALaPublication(id => ouvrirPublication(id, tab === 'organiser' ? 'organiser' : 'maison'))
  // une photo touchée dans le widget « Photos et dessins », ou une notification : elle, et pas une autre. Le widget en sait parfois plus
  // que l'appli, qui dormait : si elle n'y est pas encore, on relit la maison d'abord (Elisa, 27 déc. : « on tombe pas sur le bon truc »)
  const relit = useRef<typeof aVoir>(null)
  useEffect(() => {
    if (!state || !aVoir) return
    const { k, id, lu } = aVoir
    const geste = k === 'geste' ? state.thoughts.find((t) => t.id === id && t.to_member === state.me.id) : undefined
    const collection = k === 'fil' ? state.moments : k === 'agenda' ? state.events : state.drawings
    if (!lu && (k === 'geste' ? !geste : !collection.some((x) => x.id === id))) {
      if (relit.current === aVoir) return
      relit.current = aVoir
      // (sans réseau, on n'attend pas plus de six secondes)
      void Promise.race([reload().catch(() => undefined), new Promise((r) => window.setTimeout(r, 6000))]).then(() => {
        if (relit.current !== aVoir) return
        relit.current = null
        setAVoir((x) => (x === aVoir ? { ...aVoir, lu: true } : x))
      })
      return
    }
    setAVoir(null)
    if (k === 'agenda') demanderOrganiser(aVoir.demande)
    else if (k === 'fil') ouvrirPublication(id)
    else if (k === 'geste') {
      if (!geste) return void toast('Cette attention n’est plus disponible.', 'info')
      if (!geste.seen_at) setAttention({ dessin: id })
      else demanderPhoto({ k: 'envoyer', format: 'attention', pour: state.members.some((m) => m.id === geste.from_member && m.user_id) ? geste.from_member : null })
    } else demanderPhoto({ k: 'voir', id })
  }, [state, aVoir]) // eslint-disable-line react-hooks/exhaustive-deps
  // un geste reçu qui attend sa réponse : dans l'île dynamique et sur l'écran verrouillé, une fois l'appli quittée
  useEffect(() => {
    if (state) suivreGestes(state.thoughts, state.members, state.me)
  }, [state?.thoughts, state?.members, state?.me.id]) // eslint-disable-line react-hooks/exhaustive-deps
  // Les widgets de l'écran d'accueil (iPhone) : ils suivent la maison, et ouvrent l'appli au bon endroit.
  useEffect(() => {
    if (state) synchroniserWidgets(api, state, circles)
    else if (status === 'ready') oublierWidgets()
  }, [api, state, status, circles])
  // l'île propose la pièce jointe s'il y en a une (un billet, une image, un PDF) : la liste de la maison, lue au besoin (gardée une
  // minute, relue dès qu'un fichier est ajouté ou retiré)
  useEffect(() => {
    const fid = state?.family.id
    if (!fid || !NATIF_IOS) return
    let lu: { le: number; pieces: Awaited<ReturnType<typeof api.billetsDeLaMaison>> } | null = null
    const oublier = () => void (lu = null)
    brancherBillets(async (id) => {
      if (!lu || Date.now() - lu.le > 60_000) lu = { le: Date.now(), pieces: await api.billetsDeLaMaison(fid) }
      return pieceDeCarte(lu.pieces.filter((x) => x.event_id === id))
    })
    window.addEventListener('nidoo-billets', oublier)
    return () => {
      brancherBillets(null)
      window.removeEventListener('nidoo-billets', oublier)
    }
  }, [api, state?.family.id])
  // L'activité en direct (appli iPhone) : à l'ouverture et à chaque retour dans l'appli, le rendez-vous qui me
  // concerne et commence dans moins de deux heures s'affiche sur l'écran verrouillé et dans l'île dynamique. Les suivants, l'iPhone
  // (iOS 26) les lancera lui-même à l'heure, même Nidoo fermé.
  useEffect(() => {
    if (!state || !NATIF_IOS) return
    const voir = () => {
      // d'abord : un rendez-vous déjà à l'écran qui a changé d'heure, de nom, de lieu (ou supprimé) ; puis le prochain
      if (document.visibilityState === 'visible') void suivreLesChangements(state.events, state.members, state.me.id, state.endroits).then(() => suivreProchain(state.events, state.members, state.me.id, state.endroits)).then(() => prevoirRendezVous(state.events, state.members, state.me.id, state.endroits))
    }
    voir()
    document.addEventListener('visibilitychange', voir)
    return () => document.removeEventListener('visibilitychange', voir)
  }, [state?.events, state?.members, state?.me.id]) // eslint-disable-line react-hooks/exhaustive-deps
  // le code d'invitation expiré se remplace tout seul (responsables : les seuls à le voir) : à l'ouverture, au retour
  // dans l'appli, au retour du réseau, et à l'heure où il expire si l'appli est restée ouverte (Elisa, 25 novembre)
  useEffect(() => {
    if (!state || !voitLeCode(state.me, state.family)) return
    const f = state.family
    const voir = () => {
      if (document.visibilityState !== 'visible' || !codeExpire(f)) return
      void codeValable(api, f, true).then((neuf) => {
        if (neuf && neuf.invite_code !== f.invite_code) void reload().catch(() => undefined)
      })
    }
    voir()
    const reste = resteAvantExpiration(f)
    const minuterie = reste > 0 ? window.setTimeout(voir, Math.min(reste + 1000, 2 ** 31 - 1)) : 0
    document.addEventListener('visibilitychange', voir)
    window.addEventListener('online', voir)
    return () => {
      window.clearTimeout(minuterie)
      document.removeEventListener('visibilitychange', voir)
      window.removeEventListener('online', voir)
    }
  }, [api, state?.family.id, state?.family.invite_code, state?.family.invite_expires_at, state?.me.role]) // eslint-disable-line react-hooks/exhaustive-deps
  // les rituels (la question du soir, la semaine du dimanche) : reposés à chaque ouverture, et quand on a répondu
  // (coupées puis rallumées dans les Réglages de l'iPhone : les rappels se reposent au retour, sans attendre la prochaine ouverture ;
  // et chaque nouveau jour : ils ne sont posés que pour une à trois semaines, et l'iPhone peut garder Nidoo ouvert plus longtemps)
  const notifs = useNotifications()
  const [jourVu, setJourVu] = useState(todayKey)
  useEffect(() => { if (notifs === 'oui') reposerRappelsMaisons() }, [notifs])
  useEffect(() => {
    const voir = () => {
      if (document.visibilityState !== 'visible') return
      setJourVu(todayKey())
      void relireNotifications()
    }
    voir()
    document.addEventListener('visibilitychange', voir)
    return () => document.removeEventListener('visibilitychange', voir)
  }, [])
  const repondu = !!state?.answers.some((a) => a.member_id === state.me.id)
  useEffect(() => {
    if (state) void planifierRituels(repondu)
  }, [state?.family.id, repondu, notifs, jourVu]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => ecouterRituels(() => (autreChose.current(), navigate('maison'))), []) // eslint-disable-line react-hooks/exhaustive-deps
  // les notifications des proches (une tâche confiée, une réponse) : cet iPhone s'inscrit une fois connecté, et un
  // toucher ouvre « À faire », ou la publication commentée (lib/push.ts)
  const ouvrirPush = useRef<(o: OuvrirPush) => void>(() => undefined)
  const suiteDuPush = (o: OuvrirPush) => {
    if (o.chemin) return ouvrirWidget(o.chemin)
    if (o.ecran === 'recus') return ouvrirWidget(o.geste ? 'recus/' + o.geste : 'recus')
    if (o.ecran === 'attention' && o.attention && (!state || o.maison === state.family.id)) return ouvrirWidget('attentions/' + o.attention)
    if (o.ecran === 'afaire') return ouvrirWidget('afaire')
    autreChose.current()
    if (o.ecran === 'fil') {
      if (o.publication && state && o.maison === state.family.id) setAVoir({ k: 'fil', id: o.publication })
      else navigate('fil')
    } else if (o.ecran === 'jeux' && o.jeu && (!state || o.maison === state.family.id)) {
      // une invitation à jouer : la salle du jeu (planche.tsx, LiveInvites)
      // (gardée aussi le temps que l'écran qui l'ouvre soit prêt, au démarrage depuis la notification)
      try { sessionStorage.setItem('nidoo.jeu-invite', o.jeu) } catch { /* rien */ }
      window.dispatchEvent(new CustomEvent('nidoo-ouvrir-jeu', { detail: o.jeu }))
    } else if (o.ecran === 'deux' && o.enfant && (!state || o.maison === state.family.id)) {
      // l'autre parent d'un enfant propose, ou répond : ses deux maisons
      navigate('maison')
      recevoirEnfant({ enfant: o.enfant })
    } else if (o.ecran === 'cours' && o.enfant && state && o.maison === state.family.id) {
      demanderOrganiser({ seg: 'agenda', planning: o.enfant })
      navigate('organiser')
    } else if (o.ecran === 'nuits' && (!state || o.maison === state.family.id)) {
      // les nuits partagées avec l'autre parent : la feuille de nuit de ce bébé
      navigate('maison')
      demanderNuits({ bebe: o.enfant ?? null })
    } else if (o.ecran === 'partages' && o.enfant && (!state || o.maison === state.family.id)) {
      // la fiche d'un enfant, confiée à quelqu'un sans Nidoo, vient d'être ouverte (ou à corriger) : « Gérer les partages »
      try { sessionStorage.setItem('nidoo.ouvrir-partages', o.enfant) } catch { /* rien */ }
      navigate('famille')
      window.dispatchEvent(new CustomEvent('nidoo-ouvrir-partages'))
    } else if (o.ecran === 'bienvenue') {
      // ma demande est acceptée : sa porte s'ouvre toute seule (ArriveeMaison), rien ne passe devant
      if (state && o.maison && o.maison !== state.family.id) void open(o.maison)
      else void reload().catch(() => undefined)
    } else if (o.ecran === 'demandes') {
      // quelqu'un frappe à la porte (Elisa, 21 déc.) : Notre famille › Réglages › Demandes en attente, pour accepter
      // ou refuser d'un toucher ; les demandes sont relues d'abord (l'appli dormait peut-être depuis longtemps)
      try { sessionStorage.setItem('nidoo.ouvrir-demandes', o.maison ?? '1') } catch { /* rien */ }
      navigate('famille')
      void reload().catch(() => undefined).finally(() => window.dispatchEvent(new CustomEvent('nidoo-ouvrir-demandes')))
    }
  }
  // dans la démo (tests), le même chemin sans notification
  useEffect(() => { if (import.meta.env.MODE === 'demo') (window as Window & { __ouvrirPush?: (o: OuvrirPush) => void }).__ouvrirPush = (o) => ouvrirPush.current(o) }, [])
  // La notification vient d'une autre de mes maisons (26 déc. : on restait dans celle qui était ouverte, et la tâche n'y était pas) :
  // on y passe d'abord, puis on ouvre ce qu'elle montre. Au démarrage, on attend de savoir quelle maison s'ouvre.
  const [aOuvrir, setAOuvrir] = useState<{ o: OuvrirPush; passe?: boolean } | null>(null)
  ouvrirPush.current = (o) => (o.maison && o.ecran !== 'bienvenue' ? setAOuvrir({ o }) : suiteDuPush(o))
  useEffect(() => {
    if (!aOuvrir || !state) return
    const { o, passe } = aOuvrir
    // (une maison qu'on a quittée depuis : on reste ici, la notification n'ouvre rien d'autre)
    if (o.maison !== state.family.id && !passe && circles.some((c) => c.family.id === o.maison)) {
      setAOuvrir({ o, passe: true })
      // (pas de réseau : on n'attend pas qu'elle s'ouvre un autre jour)
      return void open(o.maison!).catch(() => undefined).finally(() => window.setTimeout(() => setAOuvrir((x) => (x?.passe && x.o === o ? null : x)), 1500))
    }
    if (o.maison !== state.family.id && passe) return
    setAOuvrir(null)
    if (o.maison === state.family.id) suiteDuPush(o)
  }, [aOuvrir, state?.family.id]) // eslint-disable-line react-hooks/exhaustive-deps
  // les noms de la maison ne se traduisent pas (« Rose » est une petite fille, pas une couleur)
  if (state) garderLesNoms([state.family.name, state.pet?.name, ...state.members.flatMap((m) => [m.display_name, m.display_name.split(' ')[0].replace(/^(?:Bébé|Mamie|Mamy|Papi|Papy|Tata|Tonton|Petite?|Le|La)$/, '')]), ...circles.map((c) => c.family.name)])
  if (state) garderLesMots(state)
  // ce que ce téléphone se rappelle de moi si je me déconnecte (« La dernière fois… », lib/dernierCompte.ts)
  useEffect(() => {
    if (state) majDernier({ prenom: state.me.display_name, avatar: state.me.avatar, maison: state.family.name, type: state.family.house_type, responsable: state.me.role === 'responsable' })
  }, [state?.me.display_name, state?.me.avatar, state?.me.role, state?.family.name, state?.family.house_type]) // eslint-disable-line react-hooks/exhaustive-deps
  // (devant la porte d'une maison aussi : c'est ainsi que cet iPhone apprend que ma demande est acceptée)
  const connecte = !!state || requests.length > 0
  useEffect(() => (connecte ? brancherPush({ enregistrer: (jeton) => api.enregistrerAppareil(jeton), ouvrir: (o) => ouvrirPush.current(o) }) : undefined), [connecte, api])
  // un événement ne sonne plus : les notifications posées par une version d'avant s'en vont (lib/rappelsEvenements.ts)
  useEffect(() => void retirerRappelsEvenements(), [])
  // les rappels de mes tâches, le matin de leur jour limite (lib/rappelsTaches.ts)
  const tachesSignature = state ? state.items.filter((t) => t.kind === 'tache' && t.echeance && !t.done).map((t) => `${t.id}:${t.echeance}:${t.heure ?? ''}:${t.title}:${t.assigned_to ?? ''}:${t.aussi_a?.join(',') ?? ''}`).join('|') : ''
  useEffect(() => {
    if (state) void planifierRappelsTaches(state.family.id, state.items, state.me.id)
  }, [tachesSignature, state?.me.id, notifs, jourVu]) // eslint-disable-line react-hooks/exhaustive-deps
  // le minuteur d'une recette a sonné, on touche la notification : la recette s'ouvre, sur sa préparation
  useEffect(() => {
    const ouvrir = (recette: string) => {
      autreChose.current()
      demanderOrganiser({ seg: 'course', recette })
      navigate('organiser')
    }
    ecouterMinuteurs(ouvrir)
    // dans la démo (tests), le même chemin sans notification
    if (import.meta.env.MODE === 'demo') (window as Window & { __ouvrirRecette?: (id: string) => void }).__ouvrirRecette = ouvrir
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  // La date de profil est privée. Seul un ajout explicite crée un événement.
  useEffect(() => {
    if (!state) return
    void synchroniserNaissance(api)
      .then((change) => { if (change) void reload().catch(() => undefined) })
  }, [api, state?.family.id, state?.me.id]) // eslint-disable-line react-hooks/exhaustive-deps
  // le widget « Urgences » : le prénom de mon contact principal (gardé sur ce téléphone)
  useEffect(() => partagerAuWidgetUrgences(), [])
  // Un seul abonnement natif, avec l'onglet et les retours du rendu courant.
  const ouvrirWidget: (chemin: string) => void = useFixe((chemin: string) => {
    // le widget d'une maison précise (28 déc.) : elle s'ouvre d'abord, puis l'endroit demandé
    const chez = cheminChez(chemin)
    if (chez) return state?.family.id === chez.maison ? ouvrirWidget(chez.chemin) : setAOuvrir({ o: { maison: chez.maison, chemin: chez.chemin } })
    setAOuvrir(null)
    setAVoir(null)
    if (chemin !== 'maison') autreChose.current()
    // un lien d'invitation a ouvert l'appli : l'accueil (ou « Une autre maison ? ») l'attend
    const invitation = invitationDuChemin(chemin)
    if (invitation) return recevoirInvitation(invitation)
    // « Partager › NIDOO » dans une autre appli : Courses, « Un lien », la page se lit
    const partageRecu = partageDuChemin(chemin)
    if (partageRecu !== null) return partageRecu ? recevoirPartage(partageRecu) : undefined
    // le lien d'un enfant, reçu de son autre parent : l'accueil l'ouvre
    const enfant = enfantDuChemin(chemin)
    if (enfant) { navigate('maison'); return recevoirEnfant({ jeton: enfant }) }
    // le widget « Ses deux maisons » : la page de cet enfant
    const deux = deuxDuChemin(chemin)
    const demande = demandeDuChemin(chemin)
    const urgence = urgenceDuChemin(chemin)
    const photo = photoDuChemin(chemin)
    const publication = publicationDuChemin(chemin)
    const nuits = nuitsDuChemin(chemin)
    // Les feuilles de Maison sont rendues en dehors de leur onglet. Un simple changement
    // de page ne les ferme pas, notamment quand Urgences s'ouvre depuis la même page.
    if (deux || demande || urgence || photo || publication || nuits || chemin === 'recus' ||
        chemin.startsWith('recus/') || chemin === 'compagnon' || chemin === 'inviter' ||
        ANCIENS[chemin] || TABS.some((t) => t.key === chemin)) {
      relit.current = null
      commencerWidget()
      setAttention(null)
      setPublication(null)
      if (!urgence) setUrgences(null)
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    }
    if (deux) { navigate('maison'); return recevoirEnfant({ enfant: deux }) }
    if (nuits) {
      // le widget « Les nuits », l'île dynamique ou l'écran verrouillé : la feuille de nuit de ce bébé
      navigate('maison')
      demanderNuits(nuits)
    } else if (photo) {
      // le widget « Photos et dessins » : le défi du jour, une photo à envoyer, celle qu'on m'a envoyée
      navigate('maison')
      if (photo.k === 'voir') setAVoir({ k: 'attention', id: photo.id })
      else demanderPhoto(photo)
    } else if (publication) {
      setAVoir({ k: 'fil', id: publication })
    } else if (urgence) {
      // le widget « Urgences » : « Qui appeler ? », le message prêt, ou un contact
      setNumeroUrgence((n) => n + 1)
      setUrgences(urgence)
    } else if (chemin.startsWith('recus/') && chemin.length > 6) {
      navigate('maison')
      setAVoir({ k: 'geste', id: chemin.slice(6) })
    } else if (chemin === 'recus') {
      navigate('maison')
      setAttention({})
      void reload().catch(() => undefined)
    } else if (chemin === 'compagnon') {
      // « Notre compagnon » : sa page, par-dessus la Maison
      navigate('maison')
      demanderCompagnon(chemin)
    } else if (chemin === 'inviter') {
      // un widget, seul dans la maison (22 déc.) : « Invite ta famille », l'invitation de Notre famille
      demanderInviter()
      navigate('famille')
    } else if (demande) {
      // l'agenda (et la fiche de l'événement), les tâches ou les courses
      navigate('organiser')
      if (demande.evt && !state?.events.some(e => e.id === demande.evt)) {
        // Le widget peut connaître un rendez-vous avant le cache local.
        demanderOrganiser({ seg: 'agenda' })
        setAVoir({ k: 'agenda', id: demande.evt, demande })
      } else demanderOrganiser(demande)
    } else if (ANCIENS[chemin]) navigate(ANCIENS[chemin])
    else if (chemin === 'famille' || TABS.some((t) => t.key === chemin)) navigate(chemin as Tab)
  })
  useEffect(() => ecouterWidgets(ouvrirWidget), [ouvrirWidget])
  // une invitation arrive alors qu'on a déjà une maison : « Notre famille » s'ouvre dessus (Family.tsx)
  useInvitationRecue(() => navigate('famille'), !!state)
  const [guide, setGuide] = useState(() => {
    try {
      return !localStorage.getItem(GUIDE)
    } catch {
      return false
    }
  })
  // « On installe la maison » (Elisa, 17 déc.) : les questions de départ, à la première entrée (elle est notée par
  // Onboarding.tsx), ou reprises depuis la carte de l’accueil. Elles remplacent le guide : il ne suit pas derrière.
  const maison = state?.family.id
  const [installation, setInstallation] = useState<string | null>(null)
  // à la suite de la création, dans le même ciel : posées avant que la maison ne s'affiche, et sans fondu (on la voyait
  // passer un instant entre « Invite ta famille » et les questions)
  const [aLaSuite, setALaSuite] = useState(false)
  // tout juste accepté dans une maison (Elisa, 21 déc.) : la porte d'abord (« Bienvenue chez toi, Ely ! »), et les
  // questions de départ derrière elle, une fois passée
  const porteDAbord = !!state && !!maison && nidADecouvrir(maison) && arriveeAcceptee(state)
  useLayoutEffect(() => {
    const i = maison ? lireInstallation(maison) : null
    if (maison && i && !i.pause && !porteDAbord) (setInstallation(maison), setALaSuite(true))
  }, [maison]) // eslint-disable-line react-hooks/exhaustive-deps
  const installe = !!maison && installation === maison
  // « Découvrir mon nid » (Elisa, 17 déc.) : le film de Panda qui ouvre la porte, juste avant la maison. « fondu » : après
  // les questions, par-dessus elles ; « seul » : à l'ouverture de l'appli, une fois, pour ceux qui étaient déjà là.
  const [nid, setNid] = useState<'fondu' | 'seul' | 'ouvert' | null>(null)
  useLayoutEffect(() => {
    if (!maison || !nidADecouvrir(maison)) return
    // (les questions d'abord ; ni sur une page ouverte depuis un raccourci, ni sur un lien partagé)
    const i = lireInstallation(maison)
    if ((i && !i.pause && !porteDAbord) || demande.current || partage) return
    setNid('seul')
  }, [maison]) // eslint-disable-line react-hooks/exhaustive-deps
  // « Bienvenue chez toi, Ely ! » : retenu quand la porte s'affiche (ses mots ne changent pas pendant qu'on la passe)
  const [arrivee, setArrivee] = useState<{ prenom: string; maison: string } | null>(null)
  if (nid === 'seul' && !arrivee && state && porteDAbord) setArrivee({ prenom: state.me.display_name.split(' ')[0], maison: state.family.name })
  if (!nid && arrivee) setArrivee(null)
  const auNid = !!nid && nid !== 'ouvert'
  // « Dis Siri » en plein écran, pour ceux dont la maison est déjà installée (l'idée de la page Courses)
  const [siriSeul, setSiriSeul] = useState(false)
  useEffect(() => {
    const ouvrir = () => setSiriSeul(true)
    window.addEventListener(OUVRIR_SIRI, ouvrir)
    return () => window.removeEventListener(OUVRIR_SIRI, ouvrir)
  }, [])
  const installer = () => {
    if (!state) return
    if (lireInstallation(state.family.id)) reprendreInstallation(state.family.id)
    else preparerInstallation(state.family.id, enfantsDe([state.me]).length ? 'rejoint' : 'cree')
    setALaSuite(false)
    setInstallation(state.family.id)
  }
  const allerFixe = useFixe(go), publicationFixe = useFixe(ouvrirPublication), installerFixe = useFixe(installer), guider = useFixe(() => setGuide(true))
  const quitterRaccourci = useFixe(() => navigate(raccourciFil?.retour ?? 'maison', false))
  const raccourciId = raccourciFil?.id
  const retourRaccourci = raccourciFil?.retour === 'organiser' ? 'Organiser' : 'Maison'
  const raccourciFixe = useMemo(() => (raccourciId ? { id: raccourciId, retour: retourRaccourci, onClose: quitterRaccourci, onFil: () => setPublication(null) } : undefined), [raccourciId, retourRaccourci, quitterRaccourci])
  const fermerInstallation = () => {
    closeGuide()
    if (!maison || !nidADecouvrir(maison)) return setInstallation(null)
    // le film arrive en fondu par-dessus les questions, qui s'en vont ensuite : la maison ne se voit pas avant l'heure
    setNid('fondu')
    window.setTimeout(() => setInstallation(null), 640)
  }
  const closeGuide = () => {
    setGuide(false)
    try {
      localStorage.setItem(GUIDE, '1')
    } catch {
      /* le guide reviendra au prochain lancement, sans gravité */
    }
  }
  // L'import attend la maison et la fin du guide ; aucun article n'est écrit sans confirmation.
  // Un deuxième partage remplace le premier, même par-dessus une recette ou une autre fiche déjà ouverte.
  const enCours = useRef<{ id: string; maison: string } | null>(null)
  useEffect(() => {
    if (!partage || !state || status !== 'ready' || guide || installe || nid) return
    const { id, url } = partage, maison = state.family.id
    if (enCours.current?.id === id && enCours.current.maison === maison) return
    enCours.current = { id, maison }
    partageOuvert(id)
    commencerWidget()
    setAttention(null)
    setUrgences(null)
    setAVoir(null)
    demanderOrganiser({ seg: 'course', partage: { id, url, fermer: () => fermerPartage(id) } })
    navigate('organiser')
  }, [partage?.id, state, status, guide, installe, nid]) // eslint-disable-line react-hooks/exhaustive-deps
  const drawingsUnseen = useUnseenDrawings(state).length
  // la garde alternée : les demandes de l'autre parent, comptées sur Maison elles aussi
  const demandesDeux = useDemandesDeux(state?.family.id, state?.me.id)
  // du nouveau dans le fil depuis la dernière fois qu'on l'a ouvert
  const [filVu, setFilVu] = useState(() => {
    try {
      return localStorage.getItem(FIL_VU) ?? ''
    } catch {
      return ''
    }
  })
  useEffect(() => {
    if (tab !== 'fil' || !state || raccourciFil) return
    const t = new Date().toISOString()
    setFilVu(t)
    try {
      localStorage.setItem(FIL_VU, t)
    } catch {
      /* sans conséquence */
    }
  }, [tab, raccourciFil, state?.moments.length, state?.folderItems.length]) // eslint-disable-line react-hooks/exhaustive-deps
  // les publications, les commentaires et ce qui arrive dans les albums, des autres, depuis la dernière visite
  const filNonLus = state
    ? state.moments.filter((m) => !m.hors_fil && m.member_id !== state.me.id && m.created_at > filVu).length +
      state.folderItems.filter((i) => i.author_id !== state.me.id && !i.source_moment_id && i.created_at > filVu).length
    : 0
  // « Pendant ton absence » (Elisa, 25 déc.) : ce qu'on a reçu depuis la dernière fois s'ouvre tout seul
  const absence = useAbsence(state, { pret: status === 'ready' && !chargeEncore && !demarrage, libre: !guide && !installe && !nid && !attention && !urgences && !siriSeul && !partage, filVu })
  autreChose.current = absence.pourAutreChose
  const { attentionsVues } = absence
  useEffect(() => { if (attention) attentionsVues() }, [attention, attentionsVues])
  // une seule attention, et rien d'autre : elle s'ouvre directement
  const seule = absence.lignes?.length === 1 && absence.lignes[0].ou.k === 'attentions' && !absence.lignes[0].detail ? absence.lignes[0].ou : null
  useEffect(() => {
    if (!seule) return
    absence.fermer()
    setAttention({ dessin: seule.dessin, partout: true })
  }, [!!seule]) // eslint-disable-line react-hooks/exhaustive-deps
  const ouvrirRecu = (ou: Ou) => {
    // les attentions se découvrent l'une après l'autre, par-dessus ; le reste du récap attend derrière
    if (ou.k === 'attentions') return setAttention({ dessin: ou.dessin, partout: true })
    absence.fermer()
    if (ou.k === 'publication') ouvrirPublication(ou.id)
    else if (ou.k === 'defi') (navigate('maison', false), demanderPhoto({ k: 'defi' }))
    else if (ou.k === 'album') demanderAlbum(ou.id)
    else if (ou.k === 'taches') (demanderOrganiser({ seg: 'tache' }), navigate('organiser'))
    else window.dispatchEvent(new CustomEvent('nidoo-ouvrir-jeu', { detail: ou.id }))
  }
  const fermerAttention = () => {
    setAttention(null)
    // tout est découvert, ou remis à plus tard : le récap ne revient que s'il reste autre chose
    if (absence.lignes?.every((l) => l.ou.k === 'attentions')) absence.fermer()
  }
  const unseen = (state ? state.thoughts.filter((t) => t.to_member === state.me.id && !t.seen_at).length : 0) + drawingsUnseen

  return (
    <div className="app-clavier flex items-center justify-center" style={{ height: 'var(--app-height, 100%)', transform: decale ? 'translateY(var(--app-top, 0px))' : undefined }} data-keyboard={keyboard || undefined}>
      <div className={`app-frame relative h-full w-full overflow-hidden bg-fond sm:h-[min(880px,96vh)] sm:max-w-[410px] sm:rounded-[48px] sm:shadow-[0_40px_100px_-30px_rgba(29,26,43,0.45)] ${status === 'ready' && state ? 'nidoo-interieur' : ''}`} style={{maxHeight:'100%'}}>
        {(chargeEncore || demarrage) && status !== 'error' && <Demarrage part={!chargeEncore && demarrage === 'part'} />}
        {status === 'error' && (
          <Splash>
            <p className="mt-6 font-rond text-titre2">Connexion impossible</p>
            <p className="mt-1 max-w-[270px] text-sous text-brume">{error}</p>
            <Btn className="mt-6 max-w-[220px]" onClick={retry}>Réessayer</Btn>
          </Splash>
        )}
        {status === 'ready' && !state && (requests.length || resteDevant ? <Waiting /> : !avantFilm && <Onboarding />)}
        {status === 'ready' && state && (
          <>
            {/* plus personne n'est suivi */}
            <FinDuPartage key={`fin-partage-${state.family.id}`} />
            {/* mon agenda de l'iPhone, s'il est synchronisé : relu à l'ouverture */}
            <SuiviAgenda key={`agenda-${state.family.id}`} />
            {/* ce qui a été dit à Siri sans réseau */}
            <SuiviSiri key={`siri-${state.family.id}`} />
            <FeuillesEnPause pause={!!urgences}>
              <div ref={panes} data-sans-place="ici" className="nidoo-panes relative h-full" key={state.family.id} data-sens={sens ?? undefined}>
                <div id="nidoo-tab-maison" data-tab="maison" hidden={tab !== 'maison' && parti?.tab !== 'maison'} className={`h-full ${ongletClasse('maison')}`}><PageMaison vue={tab === 'maison'} go={allerFixe} ouvrirPublication={publicationFixe} onInstaller={installerFixe} active={tab === 'maison' && !installe && !auNid} /></div>
                {visited.includes('fil') && <div id="nidoo-tab-fil" data-tab="fil" hidden={tab !== 'fil' && parti?.tab !== 'fil'} className={`h-full ${ongletClasse('fil')}`}>
                  <PageFil vue={tab === 'fil'} raccourci={raccourciFixe} retour={retourDe('fil')} />
                </div>}
                {visited.includes('organiser') && <div id="nidoo-tab-organiser" data-tab="organiser" hidden={tab !== 'organiser' && parti?.tab !== 'organiser'} className={`h-full ${ongletClasse('organiser')}`}><PageOrganiser vue={tab === 'organiser'} retour={retourDe('organiser')} /></div>}
                {visited.includes('envies') && <div id="nidoo-tab-envies" data-tab="envies" hidden={tab !== 'envies' && parti?.tab !== 'envies'} className={`h-full ${ongletClasse('envies')}`}><PageEnvies vue={tab === 'envies'} retour={retourDe('envies')} /></div>}
                {visited.includes('famille') && <div id="nidoo-tab-famille" data-tab="famille" hidden={tab !== 'famille' && parti?.tab !== 'famille'} className={`h-full ${ongletClasse('famille')}`}><PageFamille vue={tab === 'famille'} onGuide={guider} retour={retourDe('famille')} /></div>}
                {venuDe && !parti && <BordRetour key={tab} page={() => pan(tab)} dessous={() => pan(venuDe)} onRetour={() => navigate(venuDe, false, 'glisse')} />}
              </div>
            </FeuillesEnPause>

            {/* Barre d'onglets flottante en verre */}
            {/* clavier ouvert : la barre s'efface ; elle ne revient qu'une fois l'appli revenue à sa taille, en glissant
                d'en bas (Elisa, 21 novembre : « quand on ajoute une tâche, la barre de nav remonte, redescend ») */}
            <div className={`nav-voile ${keyboard ? 'cachee' : ''}`} aria-hidden="true" />
            <nav data-sans-place="" className={`ios-tabbar absolute inset-x-5 z-30 flex h-[66px] items-center rounded-full p-1.5 ${keyboard ? 'barre-cachee' : ''}`} style={{ bottom: 'var(--nidoo-nav-bottom)' }} aria-label="Navigation principale">
              <div className="nidoo-nav-marque" aria-hidden="true"><img src="./panda.webp" alt="" width={36} height={36} /> <span>Nidoo</span></div>
              <span aria-hidden="true" className="ios-tab-selection" style={{width:`calc((100% - 12px) / ${TABS.length})`,transform:`translateX(${TABS.findIndex(t => t.key === tab) * 100}%)`}} />
              {TABS.map((t) => {
                const on = tab === t.key
                const n = on ? 0 : t.key === 'maison' ? unseen + demandesDeux : t.key === 'famille' ? state.requests.length : 0
                const nouveau = !on && t.key === 'fil' && filNonLus > 0
                const annonce = n && t.key === 'maison'
                  ? [unseen && `${unseen} attention${unseen === 1 ? '' : 's'} à découvrir`, demandesDeux && `${demandesDeux} demande${demandesDeux === 1 ? '' : 's'} pour la garde`].filter(Boolean).join(', ')
                  : n ? `${n} demande${n === 1 ? '' : 's'} en attente` : nouveau ? 'Du nouveau dans le fil' : ''
                return (
                  <button
                    key={t.key}
                    onClick={() => {
                      select()
                      navigate(t.key)
                    }}
                    aria-current={on ? 'page' : undefined}
                    aria-label={annonce ? `${t.label}. ${annonce}` : t.label}
                    aria-controls={visited.includes(t.key) ? `nidoo-tab-${t.key}` : undefined}
                    className={`nidoo-nav-bouton relative z-10 flex h-full min-w-0 flex-1 flex-col items-center justify-center gap-[3px] rounded-full transition-colors duration-200 ${on ? 'text-teinte-fonce' : 'text-encre/75'}`}
                  >
                    <span key={on ? `${t.key}-on` : t.key} className={on ? 'onglet-saut' : 'inline-flex'}>
                      <t.icon size={23} strokeWidth={on ? 2.4 : 2} fill={on ? 'currentColor' : 'none'} fillOpacity={on ? 0.18 : 0} />
                    </span>
                    <span className={`onglet-nom text-[11.5px] leading-none tracking-normal ${on ? 'font-semibold' : 'font-medium'}`}>{t.label}</span>
                    {nouveau && <span aria-hidden="true" className="nidoo-nav-signal absolute left-1/2 top-[6px] ml-[7px] h-[11px] w-[11px] rounded-full bg-teinte ring-2 ring-white" />}
                    {n > 0 && (
                      <span aria-hidden="true" className="nidoo-nav-signal absolute left-1/2 top-[3px] ml-[3px] h-[18px] min-w-[18px] rounded-full bg-rouge px-[5px] text-center text-[11px] font-bold leading-[18px] tabular-nums text-white ring-2 ring-white">
                        {n > 9 ? '9+' : n}
                      </span>
                    )}
                  </button>
                )
              })}
            </nav>

            {(tab === 'maison' || attention?.partout) && attention && !guide && !installe && !nid && <Incoming dessinPrioritaire={attention.dessin} onClose={fermerAttention} />}
            {!!absence.lignes?.length && !seule && !attention && <AbsenceSheet lignes={absence.lignes} state={state} onOuvrir={ouvrirRecu} onClose={absence.fermer} />}
            <MessageFuseau key={`fuseau-${state.family.id}`} state={state} libre={!chargeEncore && !demarrage && !guide && !installe && !nid && !attention && !urgences && !siriSeul && !partage && !absence.lignes} />
            {tab !== 'maison' && !guide && !installe && !nid && !attention && !absence.lignes && <DrawingBanner apres={absence.montrees} onOpen={(dessin) => {
              navigate('maison', false)
              setAttention({ dessin })
            }} />}
            {guide && !installe && !nid && <Guide onClose={closeGuide} />}
            {installe && <Installation key={`installation-${maison}`} aLaSuite={aLaSuite} nid={!!maison && nidADecouvrir(maison)} onFini={fermerInstallation} />}
            {siriSeul && !installe && !nid && <SiriSeul onClose={() => setSiriSeul(false)} />}
            {nid && maison && state && (arrivee ? <ArriveeMaison key={`arrivee-${maison}`} prenom={arrivee.prenom} type={state.family.house_type} pret={demarrage !== 'la'}
              moi={state.me} proches={ordreAccueil(state.members, state.me.id)} compagnon={state.pet ? { espece: state.pet.species, nom: state.pet.name } : null}
              onOuvre={() => {
                nidDecouvert(maison)
                setNid('ouvert')
                closeGuide()
                // l'accueil de Panda sur la maison ne redit pas bienvenue : la porte vient de le faire
                marquerScene(`bienvenue:${state.me.id}`)
                // « Entrer dans la maison » y mène tout droit : les questions attendent sur l'accueil et dans les réglages
                // (l'audit du 25 déc.)
                suspendreInstallation(maison)
              }}
              onEntrer={() => setNid(null)} />
            : <DecouvrirNid key={`nid-${maison}`} seul={nid === 'seul'} direct={entreeDirecte(maison)}
              onOuvre={() => {
                nidDecouvert(maison)
                setNid('ouvert')
                if (entreeDirecte(maison)) closeGuide()
              }}
              onEntrer={() => setNid(null)} />)}
            <LiveInvites pause={installe || auNid} />
            {urgences && (
              <div className="absolute inset-0 z-50">
                <UrgencesSheet key={`${numeroUrgence}-${urgences}`} mode={urgences} onClose={() => setUrgences(null)} />
              </div>
            )}
          </>
        )}
        {/* l'appareil photo de Nidoo, par-dessus les feuilles */}
        <AppareilHote />
        <ActionSheetHost />
        <Toasts />
      </div>
      {/* dans l'appli iPhone (dans un navigateur, Safari pose déjà son « OK ») */}
      {keyboard && clavierNatif() && <BarreOk />}
    </div>
  )
}
