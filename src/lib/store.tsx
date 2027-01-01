import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { SUPABASE_KEY, SUPABASE_URL } from '../config'
import { ecrireCopie, effacerCopies, lireCopie, sansLiens } from './cacheEtat'
import { createLocalBackend } from './localBackend'
import { createSupabaseBackend } from './supabaseBackend'
import { Davance } from './davance'
import { memesObjets } from './memesObjets'
import { retenirCompagnon } from './compagnonJeu'
import type { Fournisseur } from './connexionRegles'
import { rangerNuits } from './copieNuits'
import { rangerAllergies } from './copieAllergies'
import { rangerDeux } from './deuxCopie'
import type { Backend, Circle, FamilyState, MyRequest } from './types'
import { errorText } from './util'
import { persoDe } from './perso'
import { suivreSynchro } from './synchro'
import { partagerAuWidgetUrgences } from './urgencesWidget'
import { deviseDuTelephone, mettreDevise } from './devise'
import { mettreFuseau } from './fuseau'

/** Faux en démo : pas de serveur, les proches sont fictifs. */
export const EN_LIGNE = !!(SUPABASE_URL && SUPABASE_KEY)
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
/** Mon anniversaire et mes contacts d'urgence sont à mon compte, pas au téléphone (lib/perso.ts). */
const aCeCompte = (compte: string) => { if (persoDe(compte)) (rangerAllergies(), partagerAuWidgetUrgences()) }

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
  toast(text: string, tone?: 'ok' | 'err' | 'info', action?: ActionToast): number
  fermerToast(id: number): void
  /** Exécute une action, rafraîchit la maison, affiche l'erreur s'il y en a une.
   *  `tout_de_suite` : ce que l'action change, montré sans attendre le serveur (annulé si elle échoue). */
  run(fn: (api: Backend) => Promise<unknown>, ok?: string, tout_de_suite?: (s: FamilyState) => FamilyState, o?: { /** répond dès que c'est fait : la maison se relit
   *  ensuite, sans qu'on l'attende (Elisa, 28 déc. : une attention partie en 2 s ne le disait qu'au bout de 6) */ relireApres?: boolean
    /** l'erreur, dite par celui qui a lancé l'action, plutôt que par un bandeau de plus */ erreur?: (texte: string) => void }): Promise<boolean>
  open(familyId: string): Promise<void>
  reload(): Promise<void>
  /** Une écriture faite à part (sans `run`) : le temps qu'elle se fasse, aucun rechargement lu avant elle ne vient
   *  remontrer l'ancien état. */
  ecrire<T>(op: () => Promise<T>): Promise<T>
  retry(): void
  /** « Continuer avec Apple / Google » : le compte change (ou se relie), sans recharger l'écran. */
  connecter(f: Fournisseur, relier?: boolean): Promise<boolean>
}

// Un message qui apparaît ou s'efface ne change pas la maison. Seule la pile de messages s'abonne.
const Bandeaux = createContext<Toast[]>([])
export const useBandeaux = () => useContext(Bandeaux)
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
  const confirme = useRef<FamilyState | null>(null)
  const maisons = useRef(0)
  // (ce que le serveur a dit en dernier, et ce qu'on montre d'avance par-dessus : lib/davance.ts)
  const davance = useRef(new Davance<FamilyState>())
  const montrerEtat = useCallback((lu: FamilyState | null) => {
    // (ce qui n'a pas changé reste le même objet : seul ce qui a bougé se redessine)
    const next = memesObjets(etat.current, lu)
    if (etat.current === next) return
    etat.current = next
    // (tous les montants de l'appli s'écrivent dans la monnaie de la maison ouverte)
    mettreDevise(next ? next.family.devise ?? deviseDuTelephone(next.me?.telephone) : null)
    // (et sa journée change à minuit chez elle)
    mettreFuseau(next?.family.fuseau ?? null, maisons.current > 1)
    setState(next)
  }, [])
  const posees = useRef(0)
  const poser = useCallback((lu: FamilyState | null) => {
    posees.current++
    montrerEtat(davance.current.relu(lu, lu?.family.id ?? null))
  }, [montrerEtat])

  const toast = useCallback((text: string, tone: 'ok' | 'err' | 'info' = 'ok', action?: ActionToast) => {
    const id = Date.now() + Math.random()
    setToasts((t) => [...t, { id, text, tone, action }])
    // avec un bouton (« Annuler »), on laisse le temps de le toucher
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), action ? 4000 : 2800)
    return id
  }, [])
  const fermerToast = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), [])
  // Un retour au premier plan, le réseau rétabli et le temps réel peuvent annoncer le même changement.
  const signal = useRef(0)

  const lireLaMaison = useCallback(async () => {
    window.clearTimeout(signal.current)
    const ici = current.current
    const depart = changements.current
    const tour = ++tours.current
    const debut = Date.now()
    // lancé pendant une écriture : il peut lire la maison d'avant elle ; celui qui suit l'écriture le remplace
    const pendant = enCours.current > 0
    // lancé sans réseau, sur la copie de démarrage : la session n'a pas encore pu s'ouvrir, on la rouvre d'abord
    if (!uid.current) {
      const compte = await (boot = backend.start())
      if (tour !== tours.current) return
      uid.current = compte
      aCeCompte(compte)
    }
    // (la maison qu'on regardait se lit en même temps que la liste de mes maisons, sans l'attendre : c'est presque toujours elle)
    const compte = uid.current
    const obsolete = () => tour < dernierPose.current || compte !== uid.current ||
      pendant || enCours.current > 0 || changements.current !== depart
    const maison = ici ? backend.load(ici).then((v) => ({ v }), (e: unknown) => ({ e })) : null
    const [cs, rq] = await Promise.all([backend.circles(), backend.myRequests()])
    // Même une liste vide peut arriver en retard. Avant toute écriture (y compris le cache
    // et les demandes), vérifier que la lecture appartient encore à cette maison.
    if (obsolete() || current.current !== ici) return
    dernierPose.current = tour
    maisons.current = cs.length
    // Une demande qui disparaît alors que la famille est là : on vient d'être accepté, on y entre.
    const welcomed = asked.current.find((r) => r.status === 'attente' && !rq.some((x) => x.id === r.id) && cs.some((c) => c.family.id === r.family_id))
    asked.current = rq
    setRequests((prev) => (pareil(prev, rq) ? prev : rq))
    if (welcomed) current.current = welcomed.family_id
    setCircles((prev) => (pareil(prev, cs) ? prev : cs))
    rangerNuits(cs)
    rangerDeux(cs)
    rangerAllergies(cs)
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
    const lue = maison && wanted === ici ? await maison : { v: await backend.load(wanted) }
    if (obsolete() || current.current !== wanted) return
    if ('e' in lue) throw lue.e
    const next = lue.v
    poser(next)
    // Comparer deux états confirmés. L’affichage optimiste peut précéder
    // l’écriture et être identique à la réponse finale du serveur.
    if (confirme.current !== etat.current) {
      confirme.current = etat.current
      window.dispatchEvent(new Event('nidoo:maison-confirmee'))
    }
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
      window.clearTimeout(sauve.current)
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
    aCeCompte(uid.current)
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
    async (fn, ok, tout_de_suite, o) => {
      const avant = etat.current
      const vite = tout_de_suite && avant ? davance.current.montrer(tout_de_suite) : null
      const ici = avant?.family.id
      try {
        if (vite && tout_de_suite && avant) {
          const neuf = tout_de_suite(avant)
          changements.current++
          enCours.current++
          etat.current = neuf
          mettreDevise(etat.current.family.devise ?? deviseDuTelephone(etat.current.me?.telephone))
          setState(etat.current)
        }
        try {
          await fn(backend)
          vite?.ecrit()
        } finally {
          if (vite) enCours.current--
        }
      } catch (e) {
        // l'action a échoué : on revient à ce que dit le serveur ; sans réseau, à ce qu'il disait en dernier, sans cette action-là
        // (les autres, montrées d'avance ou déjà écrites, restent)
        if (vite) {
          const sans = vite.retirer()
          const avantDeRelire = posees.current
          await reload().catch(() => undefined)
          if (sans && posees.current === avantDeRelire && etat.current?.family.id === ici) montrerEtat(davance.current.vu())
        }
        if (o?.erreur) o.erreur(errorText(e))
        else toast(errorText(e), 'err')
        return false
      }
      // C'est écrit. Si la maison ne se relit pas juste après (le réseau vient de tomber), ce n'est pas un échec : on le disait raté, la
      // feuille restait ouverte, et le refaire l'écrivait deux fois. Elle se relira toute seule (lib/synchro.ts).
      if (o?.relireApres) void reload().catch(() => undefined)
      else {
        try {
          await reload()
        } catch (e) {
          // (à l'entrée dans une maison, il n'y a encore rien à montrer : là, on le dit)
          if (!etat.current) {
            toast(errorText(e), 'err')
            return false
          }
        }
      }
      if (ok) toast(ok)
      return true
    },
    [reload, toast, montrerEtat],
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
          maisons.current = vu.valeur.circles.length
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
        aCeCompte(uid.current)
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
    // Une lecture explicite (après une écriture, par exemple) absorbe aussi le signal en attente.
    // Si un proche intervient pendant la lecture, conserver une dernière lecture après celle-ci.
    let enLecture = false, encore = false, termine = false
    const demander = () => {
      if (termine || current.current !== familyId) return
      window.clearTimeout(signal.current)
      signal.current = window.setTimeout(() => {
        if (termine || current.current !== familyId) return
        if (enLecture) { encore = true; return }
        enLecture = true
        void reload().catch(() => undefined).finally(() => {
          enLecture = false
          if (encore) { encore = false; demander() }
        })
      }, 250)
    }
    const off = backend.subscribe(familyId, demander)
    // Même un aller-retour bref suffit pour agir dans un widget.
    // poser() conserve les objets inchangés pour éviter un clignotement.
    const onVisible = () => {
      if (document.visibilityState === 'visible') demander()
    }
    document.addEventListener('visibilitychange', onVisible)
    // le réseau revient : on rattrape ce qui a bougé pendant ce temps
    const onLigne = demander
    window.addEventListener('online', onLigne)
    return () => {
      termine = true
      off()
      window.clearTimeout(signal.current)
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('online', onLigne)
    }
  }, [familyId, reload])

  // La monnaie de la maison (Elisa, 27 déc. : « en fonction du pays détecté ») : le premier responsable qui ouvre l'appli donne celle de son
  // pays ; ensuite, elle ne change que dans les réglages. (Une base qui ne la connaît pas encore ne dit rien : `undefined`.)
  const sansDevise = state && state.family.devise === null && state.me.role === 'responsable' ? state.family.id : null, numero = state?.me.telephone
  useEffect(() => {
    if (sansDevise) void backend.reglerDevise(sansDevise, deviseDuTelephone(numero), { detectee: true }).then(() => reload()).catch(() => undefined)
  }, [sansDevise])

  // En attendant qu'un responsable accepte : on regarde régulièrement si la porte s'est ouverte.
  const waiting = requests.some((r) => r.status === 'attente')
  useEffect(() => {
    if (!waiting) return
    // En attendant l'entrée dans une autre maison, ne pas relire tout le fil, les jeux
    // et l'agenda toutes les quatre secondes si les demandes n'ont pas changé.
    let occupe = false, termine = false
    const verifier = async () => {
      if (occupe || document.hidden) return
      occupe = true
      try {
        const liste = await backend.myRequests()
        if (!termine && !pareil(asked.current, liste)) await reload()
      } catch { /* nouvel essai au prochain passage */ }
      finally { occupe = false }
    }
    const t = window.setInterval(verifier, 4000)
    document.addEventListener('visibilitychange', verifier)
    return () => {
      termine = true
      window.clearInterval(t)
      document.removeEventListener('visibilitychange', verifier)
    }
  }, [waiting, reload])

  const value = useMemo<Store>(
    () => {
      // le compagnon qui joue avec moi aux jeux (lib/compagnonJeu.ts), à jour avant que les écrans se redessinent
      retenirCompagnon(state?.pet)
      return ({ api: backend, status, error, circles, requests, state, toast, fermerToast, run, open, reload, ecrire, connecter, retry: () => {
        boot = null
        setAttempt((a) => a + 1)
      } })
    },
    [status, error, circles, requests, state, toast, fermerToast, run, open, reload, ecrire, connecter],
  )
  return <Ctx.Provider value={value}><Bandeaux.Provider value={toasts}>{children}</Bandeaux.Provider></Ctx.Provider>
}
