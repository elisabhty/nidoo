import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { SUPABASE_KEY, SUPABASE_URL } from '../config'
import { ecrireCopie, effacerCopies, lireCopie, sansLiens } from './cacheEtat'
import { createLocalBackend } from './localBackend'
import { createSupabaseBackend } from './supabaseBackend'
import { retenirCompagnon } from './compagnonJeu'
import type { Fournisseur } from './connexionRegles'
import { rangerNuits } from './copieNuits'
import { rangerDeux } from './deuxCopie'
import type { Backend, Circle, FamilyState, HouseType, Member, MyRequest } from './types'
import { errorText } from './util'
import { oublierPerso, persoGarde } from './persoAttente'
import { suivreSynchro } from './synchro'
import { annonceEnCours, annoncerAcceptation, enVisite, oublier, visiter } from './visite'

/** Faux en démo : pas de serveur, les proches sont fictifs. */
export const EN_LIGNE = !!(SUPABASE_URL && SUPABASE_KEY)
/** … et pendant la visite de la maison de démonstration (lib/visite.ts) : les proches y sont fictifs aussi. */
export const enLigne = () => EN_LIGNE && !enVisite()
const backend: Backend = EN_LIGNE ? createSupabaseBackend() : createLocalBackend()
const LAST = 'nidoo.maison'
/** La copie de démarrage : ce qu'on a vu la dernière fois (seulement avec le vrai serveur ; en démo tout est déjà sur l'appareil). */
type Demarrage = { circles: Circle[]; state: FamilyState }
const COPIE = 'demarrage'
/** Au-delà, les liens signés des photos de la copie peuvent ne plus être valables
 *  (ils durent 7 jours et sont renouvelés au bout de 6 : il leur reste au moins un jour quand la copie est écrite). */
const LIENS_MS = 20 * 3600000
const pareil = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b)
// Une seule connexion à la fois, même si l'effet de démarrage est relancé.
let boot: Promise<string> | null = null

/** Un bandeau ; `action` : un bouton dedans (« Annuler »), qui le ferme une fois touché. */
export type ActionToast = { label: string; run: () => void }
type Toast = { id: number; text: string; tone: 'ok' | 'err' | 'info'; action?: ActionToast }

export type Store = {
  api: Backend
  status: 'loading' | 'ready' | 'error'
  error: string | null
  circles: Circle[]
  /** Mes demandes d'entrée envoyées, en attente ou refusées. */
  requests: MyRequest[]
  state: FamilyState | null
  toasts: Toast[]
  toast(text: string, tone?: 'ok' | 'err' | 'info', action?: ActionToast): number
  fermerToast(id: number): void
  /** Exécute une action, rafraîchit la maison, affiche l'erreur s'il y en a une.
   *  `tout_de_suite` : ce que l'action change, montré sans attendre le serveur (annulé si elle échoue). */
  run(fn: (api: Backend) => Promise<unknown>, ok?: string, tout_de_suite?: (s: FamilyState) => FamilyState): Promise<boolean>
  open(familyId: string): Promise<void>
  reload(): Promise<void>
  /** Une écriture faite à part (sans `run`) : le temps qu'elle se fasse, aucun rechargement lu avant elle ne vient
   *  remontrer l'ancien état. */
  ecrire<T>(op: () => Promise<T>): Promise<T>
  retry(): void
  /** « Continuer avec Apple / Google » : le compte change (ou se relie), sans recharger l'écran. */
  connecter(f: Fournisseur, relier?: boolean): Promise<boolean>
}

const Ctx = createContext<Store | null>(null)
export const useStore = () => {
  const s = useContext(Ctx)
  if (!s) throw new Error('Store manquant')
  return s
}
/** À utiliser dans les écrans affichés une fois la maison chargée. */
export const useHome = () => {
  const s = useStore()
  if (!s.state) throw new Error('Maison non chargée')
  return { ...s, state: s.state }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Store['status']>('loading')
  const [error, setError] = useState<string | null>(null)
  const [circles, setCircles] = useState<Circle[]>([])
  const [requests, setRequests] = useState<MyRequest[]>([])
  const asked = useRef<MyRequest[]>([])
  const [state, setState] = useState<FamilyState | null>(null)
  const [toasts, setToasts] = useState<Toast[]>([])
  const [attempt, setAttempt] = useState(0)
  const current = useRef<string | null>(null)
  const uid = useRef('')
  const sauve = useRef<number | undefined>(undefined)
  // Ne remplacer la maison (et tout redessiner) que si quelque chose a vraiment changé.
  const etat = useRef<FamilyState | null>(null)
  // Ce qu'on montre tout de suite (une case cochée) ne doit pas être défait par un rechargement parti AVANT (Elisa,
  // 3 déc. : « la barre se remplit, se déremplit, puis se remplit ») : un rechargement en route, ou une notification
  // du serveur arrivée pendant l'envoi, apportait l'état d'avant. `changements` compte ce qu'on a montré d'avance,
  // `enCours` les actions qui attendent encore le serveur : tant qu'il y en a, ou si l'écran a changé depuis son
  // départ, un rechargement ne pose rien ; celui qui suit l'action posera la bonne version.
  const changements = useRef(0)
  const enCours = useRef(0)
  // les rechargements, numérotés : une réponse partie avant une autre mais arrivée après ne la remplace pas (une tâche
  // cochée qui revenait un instant dans la liste puis repartait : « ça saute », Elisa, 4 déc.)
  const tours = useRef(0)
  const dernierPose = useRef(0)
  const poser = useCallback((next: FamilyState | null) => {
    if (pareil(etat.current, next)) return
    etat.current = next
    setState(next)
  }, [])

  const toast = useCallback((text: string, tone: 'ok' | 'err' | 'info' = 'ok', action?: ActionToast) => {
    const id = Date.now() + Math.random()
    setToasts((t) => [...t, { id, text, tone, action }])
    // avec un bouton (« Annuler »), on laisse le temps de le toucher
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), action ? 4000 : 2800)
    return id
  }, [])
  const fermerToast = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), [])
  const toastRef = useRef(toast)
  toastRef.current = toast

  const lireLaMaison = useCallback(async () => {
    // la maison de démonstration est en train d'annoncer qu'on m'ouvre : on la laisse finir (lib/visite.ts)
    if (annonceEnCours()) await annonceEnCours()
    const depart = changements.current
    const tour = ++tours.current
    const debut = Date.now()
    // lancé pendant une écriture : il peut lire la maison d'avant elle ; celui qui suit l'écriture le remplace
    const pendant = enCours.current > 0
    // lancé sans réseau, sur la copie de démarrage : la session n'a pas encore pu s'ouvrir, on la rouvre d'abord
    if (!uid.current) {
      boot = null
      uid.current = await (boot = backend.start())
    }
    let [cs, rq] = await Promise.all([backend.circles(), backend.myRequests()])
    // Une demande qui disparaît alors que la famille est là : on vient d'être accepté, on y entre.
    const welcomed = asked.current.find((r) => r.status === 'attente' && !rq.some((x) => x.id === r.id) && cs.some((c) => c.family.id === r.family_id))
    asked.current = rq
    if (welcomed) await annoncerAcceptation()
    // le personnage refait en attendant : il entre avec moi, avant que la porte s'ouvre
    const perso = persoGarde()
    const chez = perso && cs.find((c) => c.family.id === perso.fid)
    if (perso && chez) {
      try {
        const { display_name, avatar, color } = perso
        await backend.updateMember(chez.me.id, { display_name, avatar, color })
        cs = cs.map((c) => (c === chez ? { ...c, me: { ...c.me, display_name, avatar, color } } : c))
        oublierPerso()
      } catch {
        /* sans réseau : au prochain rechargement */
      }
    }
    setRequests((prev) => (pareil(prev, rq) ? prev : rq))
    if (welcomed) {
      current.current = welcomed.family_id
      try {
        localStorage.setItem(LAST, welcomed.family_id)
      } catch {
        /* sans conséquence */
      }
      // plus de message en haut pour dire bienvenue : la maison qui s'ouvre le dit (les testeurs, 4 déc. ; Elisa : « pas
      // de notification en haut », « pas de messages verts »)
    }
    setCircles((prev) => (pareil(prev, cs) ? prev : cs))
    rangerNuits(cs)
    rangerDeux(cs)
    const wanted = current.current && cs.some((c) => c.family.id === current.current) ? current.current : (cs[0]?.family.id ?? null)
    current.current = wanted
    // gardée à chaque fois, pas seulement quand on la choisit : après une reconnexion, ce téléphone se croyait encore à sa
    // première ouverture, et chaque lancement passait par l'écran du film (Elisa, 25 déc.)
    try {
      if (wanted) localStorage.setItem(LAST, wanted)
      else localStorage.removeItem(LAST)
    } catch {
      /* sans conséquence */
    }
    if (!wanted) {
      poser(null)
      // plus de maison : la copie de démarrage ne doit pas la remontrer au prochain lancement
      if (EN_LIGNE) {
        window.clearTimeout(sauve.current)
        void effacerCopies()
      }
      return
    }
    const next = await backend.load(wanted)
    // (lu peut-être avant une action montrée d'avance : on le laisse au rechargement qui la suit)
    if (pendant || enCours.current > 0 || changements.current !== depart || tour < dernierPose.current) return
    dernierPose.current = tour
    poser(next)
    // la maison est à jour (et non sa copie de démarrage) : « Pendant ton absence » peut regarder (components/absence.tsx)
    window.dispatchEvent(new CustomEvent('nidoo:frais', { detail: debut }))
    if (EN_LIGNE && uid.current) {
      // la copie pour le prochain lancement, écrite un peu plus tard pour ne pas gêner l'affichage
      window.clearTimeout(sauve.current)
      const u = uid.current
      sauve.current = window.setTimeout(() => void ecrireCopie<Demarrage>(COPIE, u, { circles: cs, state: next }), 1500)
    }
  }, [poser])
  // (à jour, en cours, pas joignable : lib/synchro.ts, pour l'agenda de l'accueil)
  const reload = useCallback(() => suivreSynchro(lireLaMaison, () => !!etat.current), [lireLaMaison])

  const open = useCallback(
    async (familyId: string) => {
      current.current = familyId
      try {
        localStorage.setItem(LAST, familyId)
      } catch {
        /* préférence non mémorisée, sans conséquence */
      }
      await reload()
    },
    [reload],
  )

  const connecter = useCallback(async (f: Fournisseur, relier?: boolean) => {
    if (!(await backend.connecter(f, relier))) return false
    boot = null
    uid.current = await (boot = backend.start())
    return true
  }, [])

  const ecrire = useCallback(async <T,>(op: () => Promise<T>): Promise<T> => {
    changements.current++
    enCours.current++
    try {
      return await op()
    } finally {
      enCours.current--
    }
  }, [])

  const run = useCallback<Store['run']>(
    async (fn, ok, tout_de_suite) => {
      const avant = etat.current
      const davance = !!(tout_de_suite && avant)
      try {
        if (tout_de_suite && avant) {
          const vite = tout_de_suite(avant)
          changements.current++
          enCours.current++
          etat.current = vite
          setState(vite)
        }
        try {
          await fn(backend)
        } finally {
          if (davance) enCours.current--
        }
        await reload()
        if (ok) toast(ok)
        return true
      } catch (e) {
        // l'action a échoué : on revient à ce que dit le serveur (ou, sans réseau, à ce qu'on voyait avant)
        if (tout_de_suite) await reload().catch(() => poser(avant))
        toast(errorText(e), 'err')
        return false
      }
    },
    [reload, toast, poser],
  )

  useEffect(() => {
    let alive = true
    setStatus('loading')
    ;(async () => {
      let copie = false
      try {
        try {
          current.current = localStorage.getItem(LAST)
        } catch {
          current.current = null
        }
        // Démarrage immédiat : la maison telle qu'on l'a laissée, le temps que la version à jour arrive.
        const montrer = async (id: string) => {
          const c = await lireCopie<Demarrage>(COPIE, id)
          const vu = c && (!current.current || c.valeur.state.family.id === current.current) ? c : null
          if (!vu || !alive) return false
          const frais = Date.now() - vu.at < LIENS_MS
          setCircles(vu.valeur.circles)
          // une copie gardée par une version d'avant n'a pas encore tout (positions, nos adresses) : des listes vides
          const garde: FamilyState = { ...vu.valeur.state, positions: vu.valeur.state.positions ?? [], endroits: vu.valeur.state.endroits ?? [], endroitsPartages: vu.valeur.state.endroitsPartages ?? true }
          poser(frais ? garde : sansLiens(garde))
          setStatus('ready')
          return true
        }
        // Avant même la session (qui peut attendre le réseau pour se prolonger) : le compte gardé sur l'appareil.
        let connu: string | null = null
        if (EN_LIGNE && !etat.current) {
          try {
            connu = (JSON.parse(localStorage.getItem('nidoo.auth') ?? 'null')?.user?.id as string | undefined) ?? null
          } catch {
            connu = null
          }
          if (connu) copie = await montrer(connu)
        }
        uid.current = await (boot ??= backend.start())
        if (copie && connu !== uid.current) {
          // ce n'était pas le bon compte : on retire ce qu'on montrait
          copie = false
          poser(null)
          if (alive) setStatus('loading')
        }
        if (EN_LIGNE && !etat.current && !copie) copie = await montrer(uid.current)
        await reload()
        if (alive) setStatus('ready')
      } catch (e) {
        // sans réseau mais avec la copie : on reste sur ce qu'on voyait, la suite se rattrapera toute seule
        if (alive && !copie) {
          setError(errorText(e))
          setStatus('error')
        }
      }
    })()
    return () => {
      alive = false
    }
  }, [attempt, reload, poser])

  // Temps réel : dès qu'un proche bouge, on recharge la maison (regroupé pour éviter les rafales).
  const familyId = state?.family.id
  useEffect(() => {
    if (!familyId) return
    let timer: number | undefined
    const off = backend.subscribe(familyId, () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(() => void reload().catch(() => undefined), 250)
    })
    const onVisible = () => {
      if (document.visibilityState === 'visible') void reload().catch(() => undefined)
    }
    document.addEventListener('visibilitychange', onVisible)
    // le réseau revient : on rattrape ce qui a bougé pendant ce temps
    const onLigne = () => void reload().catch(() => undefined)
    window.addEventListener('online', onLigne)
    return () => {
      off()
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('online', onLigne)
    }
  }, [familyId, reload])

  // En attendant qu'un responsable accepte : on regarde régulièrement si la porte s'est ouverte.
  const waiting = requests.some((r) => r.status === 'attente')
  useEffect(() => {
    if (!waiting) return
    const t = window.setInterval(() => void reload().catch(() => undefined), 4000)
    return () => window.clearInterval(t)
  }, [waiting, reload])

  const value = useMemo<Store>(
    () => {
      // le compagnon qui joue avec moi aux jeux (lib/compagnonJeu.ts), à jour avant que les écrans se redessinent
      retenirCompagnon(state?.pet)
      return ({ api: backend, status, error, circles, requests, state, toasts, toast, fermerToast, run, open, reload, ecrire, connecter, retry: () => {
        boot = null
        setAttempt((a) => a + 1)
      } })
    },
    [status, error, circles, requests, state, toasts, toast, fermerToast, run, open, reload, ecrire, connecter],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

/** La maison de démonstration (lib/visite.ts) : le même magasin, sur une base en mémoire. Le vrai continue de tourner autour : c'est
 *  lui qui voit arriver la réponse à ma demande. */
export function StoreVisite({ moi, maison, onPerso, children }: { moi: { displayName: string; avatar: string; color: string }; maison: HouseType; /** il a changé son personnage */ onPerso: (m: Member) => void; children: ReactNode }) {
  const vrai = useStore()
  const [api] = useState(() => createLocalBackend({ nom: 'Maison de démonstration', maison, moi }))
  const [circles, setCircles] = useState<Circle[]>([])
  const [state, setState] = useState<FamilyState | null>(null)
  const vivant = useRef(true)
  const vu = useRef<FamilyState | null>(null)
  vu.current = state ?? vu.current
  // (avant que ses écrans se dessinent : ils demandent à la bonne base)
  useLayoutEffect(() => {
    vivant.current = true
    visiter(true)
    return () => {
      vivant.current = false
      visiter(false)
      retenirCompagnon(undefined)
      if (vu.current) oublier([vu.current.family.id, ...vu.current.members.map((m) => m.id)])
    }
  }, [])
  const reload = useCallback(async () => {
    const cs = await api.circles()
    const next = await api.load(cs[0].family.id)
    if (!vivant.current) return
    setCircles((prev) => (pareil(prev, cs) ? prev : cs))
    setState((prev) => (pareil(prev, next) ? prev : structuredClone(next)))
  }, [api])
  const fid = state?.family.id
  // mon personnage, refait ici : il me suit dehors
  const me = state?.me, avant = useRef('')
  useEffect(() => {
    if (!me) return
    const la = [me.display_name, me.avatar, me.color].join('|')
    if (avant.current && avant.current !== la) onPerso(me)
    avant.current = la
  }, [me?.display_name, me?.avatar, me?.color]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { void reload() }, [reload])
  useEffect(() => (fid ? api.subscribe(fid, () => void reload()) : undefined), [api, fid, reload])
  const run = useCallback<Store['run']>(async (fn, ok, vite) => {
    if (vite) setState((s) => (s ? vite(s) : s))
    try {
      await fn(api)
      await reload()
      if (ok) vrai.toast(ok)
      return true
    } catch (e) {
      await reload()
      vrai.toast(errorText(e), 'err')
      return false
    }
  }, [api, reload]) // eslint-disable-line react-hooks/exhaustive-deps
  const value = useMemo<Store>(() => {
    retenirCompagnon(state?.pet)
    return { api, status: 'ready', error: null, circles, requests: [], state, toasts: vrai.toasts, toast: vrai.toast, fermerToast: vrai.fermerToast, run, reload, open: reload, ecrire: (op) => op(), retry: () => undefined, connecter: async () => false }
  }, [api, circles, state, vrai.toasts, run, reload]) // eslint-disable-line react-hooks/exhaustive-deps
  return <Ctx.Provider value={value}>{state && children}</Ctx.Provider>
}
