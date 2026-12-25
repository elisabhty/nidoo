// « La maison s'éveille » (Elisa, 22 déc. : « améliore l'onboarding en prenant en compte les autorisations, micro,
// position, etc., pour faire quelque chose de vraiment immersif, incroyable, jamais vu »). La fin de l'installation : une
// seule scène, quatre moments, et chaque question d'iOS arrive quand on vient de toucher à ce qu'elle permet.
//   1. La voix (le micro) : la maison est éteinte. On lui dit une chose à ne pas oublier ; ses fenêtres s'allument au
//      rythme de la voix. La phrase est comprise (le jour, la personne), devient sa première tâche, puis une étoile.
//   2. De loin (Siri, 23 déc. : EveilSiri.tsx) : trois choses flottent dans la nuit ; dites à Siri, elles tombent dans la
//      maison sans ouvrir l'appli. Autorisé, on l'essaie pour de vrai, et ce qu'on a dit arrive sous nos yeux.
//   3. Le ciel (la position) : la voûte file et s'arrête sur le vrai ciel d'ici, à cette heure (lib/ciel). On le tourne
//      du doigt. Sa place sur la carte de la famille est un choix à part, juste dessous.
//   4. Le signe (les notifications) : l'étoile redescend dans la lanterne, la maison se réveille en couleurs, et le
//      premier signe est une vraie notification, avec ce qu'on lui a dit au début.
// Un « non » ne ferme aucune porte : on écrit au lieu de parler, on voit le ciel de son pays, la lanterne reste douce.
// (Un seul bouton avant chaque question d'iOS, sans « Plus tard » à côté : Apple refuse une page qui en détourne.)
import { Bell, Check, MapPin, Mic, PenLine, RotateCcw, Sparkles, X } from 'lucide-react'
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { MaisonNuit, type Maison } from '../components/maisonNuit'
import { usePartager } from '../components/ouEst'
import { Parcours, Titre, type Pied } from '../components/parcours'
import { Switch } from '../components/ui'
import { categorieDe } from '../lib/categories'
import { devinerCategorie } from '../lib/categoriesTaches'
import { Moteur, type CielPose } from '../lib/ciel/moteur'
import { CIEL_DU_PAYS, direction } from '../lib/ciel/voute'
import { lireArticle } from '../lib/courses'
import { dicteNette } from '../lib/demande'
import { Dictee, entendu, type Reconnaissance } from '../lib/dictee'
import { select, success, tap } from '../lib/haptic'
import type { Installation } from '../lib/installation'
import { autorisation, lirePosition, messagePosition, PositionErreur, POSITION_DEMO, type Autorisation } from '../lib/localisation'
import { demanderNotifications, premierSigne } from '../lib/notifications'
import { dansLePays, deVille, paysDuTelephone } from '../lib/pays'
import { lirePhrase, phraseComprise } from '../lib/phrase'
import { isoDe } from '../lib/moisGrille'
import { useTachesRepetees } from '../lib/repeter'
import { NATIF_IOS } from '../lib/pont'
import { enCours as partageEnCours } from '../lib/positions'
import { planifierRappels, rappelParDefaut, reglerRappelParDefaut } from '../lib/rappelsEvenements'
import { planifierRappelsTaches } from '../lib/rappelsTaches'
import { planifierRituels } from '../lib/rituels'
import { autorisationSiri, ramasserSiri, siriPossible } from '../lib/siri'
import { jouer, note, precharger } from '../lib/sons'
import { useHome } from '../lib/store'
import type { Pays } from '../lib/telephone'
import { SiriArrive, SiriCiel, SiriEssai } from './EveilSiri'
import './eveil.css'

export type Scene = 'voix' | 'siri' | 'position' | 'notifs'
type Dite = NonNullable<Installation['dite']>
/** ce qu'on dit à la maison : au repos, iOS demande, elle écoute, c'est compris, on écrit, la phrase s'envole, gardée */
type Voix = 'repos' | 'demande' | 'ecoute' | 'compris' | 'ecrire' | 'envol' | 'gardee'
type Ciel = 'repos' | 'cherche' | 'file' | 'pose'
/** Siri : elle montre, iOS demande, accordé (on essaie), refusé */
type Loin = 'repos' | 'demande' | 'oui' | 'non'
type Signe = 'repos' | 'demande' | 'tombe' | 'oui' | 'non' | 'web'

const calme = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
const attendre = (ms: number) => new Promise((r) => window.setTimeout(r, ms))
const NB = '\u00a0'
const EXEMPLES = ['Appeler le dentiste demain', 'Sortir les poubelles ce soir', 'Acheter un cadeau pour Mamie samedi']

export function Eveil({ scene, part, partTexte, pas, retour, suite, dite, onDite, pays, onPays, choisirPays, onSiri, seul = false, feuilles }: {
  scene: Scene; part: number | null; partTexte?: string; pas: number
  retour: () => void; suite: () => void
  dite: Dite | null; onDite: (d: Dite) => void
  pays: Pays; /** le pays affiché est le bon : on le garde */ onPays: () => void; choisirPays: () => void
  /** Siri a le droit d'écrire dans la liste */ onSiri?: (oui: boolean) => void
  /** hors de l'installation : cette scène seule, à refermer */ seul?: boolean
  feuilles?: ReactNode
}) {
  const { state, run, api, reload } = useHome()
  const moi = state.me
  const prenom = moi.display_name.split(' ')[0]
  const toile = useRef<HTMLCanvasElement>(null)
  const maison = useRef<Maison>(null)
  const moteur = useRef<Moteur | null>(null)
  const textes = useRef<HTMLDivElement>(null)
  const [pret, setPret] = useState(false)
  const vivant = useRef(true)
  const sceneVue = useRef(scene)
  sceneVue.current = scene

  // ───── la voix ─────
  const [voix, setVoix] = useState<Voix>(dite ? 'gardee' : 'repos')
  const [mots, setMots] = useState('')
  const [rien, setRien] = useState(false) // elle n'a rien entendu
  const [sansMicro, setSansMicro] = useState(false)
  const ecoute = useRef<Reconnaissance | null>(null)
  const motsVus = useRef('')
  motsVus.current = mots
  /** le souffle de la voix : chaque mot qui arrive le relance */
  const souffle = useRef(0)
  // « Sortir les poubelles tous les lundis » : elle s'en souvient chaque lundi (Elisa, 22 déc.)
  const repeteOk = useTachesRepetees(api, state.items)
  const phrase = useMemo(() => (mots.trim() ? lirePhrase(dicteNette(mots), { membres: state.members, moi: moi.id, repete: repeteOk }, 'tache') : null), [mots, state.members, moi.id, repeteOk])
  const compris = phrase ? phraseComprise(phrase, (id) => (id === moi.id ? 'toi' : state.members.find((m) => m.id === id)?.display_name ?? ''), 'tache') : ''
  const parole = useRef<HTMLParagraphElement>(null)

  // ───── de loin (Siri) ─────
  const [loin, setLoin] = useState<Loin>('repos')
  const [accordSiri, setAccordSiri] = useState<'oui' | 'non' | 'demander' | null>(null)
  /** ce qui vient d'être dit à Siri pour de vrai, et qui est arrivé dans la liste */
  const [venu, setVenu] = useState<{ nom: string; art: string | null; ou: string } | null>(null)

  // ───── le ciel ─────
  const [ciel, setCiel] = useState<Ciel>('repos')
  const [ici, setIci] = useState<{ nom: string | null; vrai: boolean; pose: CielPose | null; raison: string | null } | null>(null)
  const iciVu = useRef(ici)
  iciVu.current = ici
  const [touche, setTouche] = useState(false)
  const { partager, arreter, occupe, erreur } = usePartager()
  const jePartage = state.positions.some((x) => x.member_id === moi.id && partageEnCours(x))
  const [acces, setAcces] = useState<Autorisation | null>(null)

  // ───── le signe ─────
  const [signe, setSigne] = useState<Signe>('repos')
  const reveillee = signe === 'oui' || signe === 'web'
  const lanterne = reveillee || signe === 'non'

  /** la place de l'étoile dorée, dans le ciel : sous les textes, à droite */
  const place = () => ({ x: (toile.current?.offsetWidth ?? 390) * 0.86, y: (toile.current?.offsetHeight ?? 800) * 0.335 })
  /** la même, ou de l'autre côté quand la Lune passe juste là */
  const placeLibre = () => {
    const p = place(), l = iciVu.current ? moteur.current?.ouLune() : null
    return l && Math.hypot(l.x - p.x, l.y - p.y) < 74 ? { x: (toile.current?.offsetWidth ?? 390) * 0.13, y: p.y + 6 } : p
  }
  /** un point de la page, dans le repère du ciel */
  const dansLeCiel = (p: { x: number; y: number }) => {
    const r = toile.current!.getBoundingClientRect()
    return { x: p.x - r.left, y: p.y - r.top }
  }

  // le ciel se lève une fois, et tourne tout le long des trois scènes
  useEffect(() => {
    vivant.current = true
    let la = true
    const m = new Moteur(toile.current!, calme())
    moteur.current = m
    const ro = new ResizeObserver(() => m.mesurer())
    ro.observe(toile.current!)
    void m.charger().then(() => {
      if (!la) return
      if (dite) m.placerOr(place())
      m.partir()
      setPret(true)
    })
    precharger('etoiles', 'maison-prete')
    return () => {
      la = false
      vivant.current = false
      ro.disconnect()
      m.arreter()
      ecoute.current?.stop()
      ecoute.current = null
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // la lumière des fenêtres : elle suit la voix, puis reste
  const entendue = loin === 'oui' || !!venu
  const etat = useRef({ voix, scene, reveillee, entendue, mots: mots.length })
  etat.current = { voix, scene, reveillee, entendue, mots: mots.length }
  useEffect(() => {
    let n = 0, force = 0, avant = 0
    const tour = (t: number) => {
      n = requestAnimationFrame(tour)
      const dt = Math.min(60, t - (avant || t))
      avant = t
      const { voix: v, scene: s, reveillee: r } = etat.current
      souffle.current *= Math.exp(-dt / 330)
      const respire = 0.03 * Math.sin(t / 900)
      const vise = s === 'siri' ? (etat.current.entendue ? 0.62 : 0.3) + 0.02 * Math.sin(t / 900) + souffle.current * 0.8
        : s !== 'voix' ? (r ? 1 : 0.52)
        : v === 'ecoute' ? 0.16 + respire + souffle.current * 0.95
        : v === 'ecrire' ? 0.2 + souffle.current * 0.8 + Math.min(0.3, etat.current.mots * 0.012)
        : v === 'compris' ? 0.78 : v === 'envol' || v === 'gardee' ? 0.95
        : 0.02
      force += (vise - force) * Math.min(1, dt / (vise > force ? 90 : 260))
      maison.current?.eclairer(force, calme() ? 0 : t)
    }
    n = requestAnimationFrame(tour)
    return () => cancelAnimationFrame(n)
  }, [])

  // ce que le ciel montre dans chaque scène
  useEffect(() => {
    const m = moteur.current
    if (!m) return
    m.force = scene === 'position' ? (ciel === 'repos' || ciel === 'cherche' ? 0.62 : 1) : scene === 'notifs' ? 0.6 : 0.5
    m.centre = scene === 'position' ? 0.375 : 0.42
  }, [scene, ciel, pret])
  // les étoiles pâlissent derrière les textes
  useLayoutEffect(() => {
    const m = moteur.current, e = textes.current, c = toile.current
    if (!m || !e || !c) return
    const lire = () => { m.sousLesTextes = Math.max(0, e.getBoundingClientRect().bottom - c.getBoundingClientRect().top) }
    lire()
    const ro = new ResizeObserver(lire)
    ro.observe(e)
    return () => ro.disconnect()
  }, [pret])
  // l'étoile attend son heure près du toit, à côté de ce qu'elle va devenir
  useEffect(() => {
    const m = moteur.current, c = toile.current
    if (!m || !c || !pret || !dite || scene === 'voix') return
    if (scene === 'notifs' && signe === 'repos') void m.envoler(null, { x: c.offsetWidth * 0.85, y: c.offsetHeight * 0.475 }, 34, 1500)
    // de loin : elle se range près du toit, elle laisse la place à ce qui flotte
    if (scene === 'siri') void m.envoler(null, { x: c.offsetWidth * 0.9, y: c.offsetHeight * 0.5 }, 30, 1500)
    if (scene === 'position') void m.envoler(null, placeLibre(), 24, 1200)
  }, [scene, pret]) // eslint-disable-line react-hooks/exhaustive-deps

  // ═════ 1. la voix ═════
  const oublierEcoute = () => {
    const x = ecoute.current
    ecoute.current = null
    try { x?.stop() } catch { /* déjà arrêtée */ }
  }
  const parler = () => {
    tap()
    setRien(false)
    setMots('')
    const R = Dictee()
    if (!R) return (setSansMicro(false), setVoix('ecrire'))
    try {
      const x = new R() as Reconnaissance & { onspeechstart?: (() => void) | null }
      x.lang = 'fr-FR'
      x.continuous = false
      x.interimResults = true
      const elle = () => { if (ecoute.current === x) setVoix((v) => (v === 'demande' ? 'ecoute' : v)) }
      x.onstart = elle
      x.onspeechstart = () => { souffle.current = Math.max(souffle.current, 0.5) }
      x.onresult = (e) => {
        if (ecoute.current !== x) return
        elle()
        const t = entendu(e).replace(/\.$/, '')
        souffle.current = Math.min(1, souffle.current + 0.34 + Math.max(0, t.length - motsVus.current.length) * 0.05)
        setMots(t)
      }
      x.onerror = (e) => {
        if (ecoute.current !== x || e.error === 'aborted' || e.error === 'no-speech') return
        ecoute.current = null
        // refusé, ou pas de micro ici : on écrit, l'histoire continue
        setSansMicro(e.error !== 'network')
        setVoix('ecrire')
      }
      x.onend = () => {
        if (ecoute.current !== x) return
        ecoute.current = null
        const t = motsVus.current.trim()
        if (t) (select(), note(5, 0, 0.1), note(7, 0.12, 0.1))
        setRien(!t)
        setVoix(t ? 'compris' : 'repos')
      }
      ecoute.current = x
      setVoix('demande')
      x.start()
      // l'accord donné, l'écoute peut ne jamais partir (iOS) : on ne laisse personne devant « Un instant… »
      window.setTimeout(() => {
        if (ecoute.current !== x || etat.current.voix !== 'demande') return
        oublierEcoute()
        setSansMicro(false)
        setVoix('ecrire')
      }, 20_000)
    } catch {
      ecoute.current = null
      setVoix('ecrire')
    }
  }
  // la phrase finie, un silence suffit : pas besoin de toucher « J'ai fini »
  useEffect(() => {
    if (voix !== 'ecoute' || !mots.trim()) return
    const t = window.setTimeout(() => { try { ecoute.current?.stop() } catch { /* déjà arrêtée */ } }, 2400)
    return () => window.clearTimeout(t)
  }, [voix, mots])
  const ecrire = () => {
    tap()
    oublierEcoute()
    setMots('')
    setSansMicro(false)
    setVoix('ecrire')
  }
  const garder = async () => {
    const titre = (phrase?.titre || mots).trim().slice(0, 80)
    if (!titre || voix === 'envol') return
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    const r = parole.current?.getBoundingClientRect()
    const de = r ? dansLeCiel({ x: r.left + r.width / 2, y: r.top + r.height / 2 }) : place()
    setVoix('envol')
    success()
    const jour = phrase?.jour ?? (phrase?.repete ? isoDe(new Date()) : null)
    void run((a) => a.addItem(state.family.id, moi.id, 'tache', titre, phrase?.qui.length ? phrase.qui : null, null, undefined, jour, devinerCategorie(titre), phrase?.repete))
    const autre = !!phrase?.qui.length && !phrase.qui.includes(moi.id)
    onDite({ titre, jour, ...(autre ? { autre } : {}) })
    // la phrase se ramasse en un point de lumière, qui monte prendre sa place
    await attendre(calme() ? 0 : 430)
    if (!vivant.current) return
    jouer('etoiles', 0.55)
    moteur.current?.eclater(de, 16)
    await moteur.current?.envoler(de, place(), -70, 1750)
    if (!vivant.current) return
    setVoix('gardee')
    if (sceneVue.current === 'voix') suite()
  }

  // ═════ 2. de loin ═════
  const etatVu = useRef(state)
  etatVu.current = state
  const porte = () => maison.current?.porte() ?? { x: 0, y: 0 }
  const poser = (p: { x: number; y: number }) => {
    souffle.current = 1
    moteur.current?.eclater(dansLeCiel(p), 20)
  }
  useEffect(() => {
    if (scene !== 'siri') return
    let la = true
    void autorisationSiri().then((a) => { if (la) setAccordSiri(a) }, () => { if (la) setAccordSiri('non') })
    // dite pour de vrai pendant qu'on est là : elle arrive sous nos yeux (par le serveur, ou gardée dans l'iPhone)
    const avant = new Set([...etatVu.current.items, ...etatVu.current.events].map((i) => i.id))
    const t = window.setInterval(() => {
      const { items, events } = etatVu.current
      const i = items.find((x) => x.created_by === moi.id && !avant.has(x.id))
      const e = events.find((x) => x.created_by === moi.id && !avant.has(x.id))
      const neuf = i ? (i.kind === 'course' ? { nom: lireArticle(i.title).nom, art: null, ou: 'Dans les courses de la maison' } : { nom: i.title, art: 'picto-missions', ou: 'Dans les tâches de la maison' })
        : e ? { nom: e.title, art: categorieDe(e.kind).art, ou: 'Dans l’agenda de la famille' } : null
      if (neuf) return (window.clearInterval(t), setVenu(neuf))
      void ramasserSiri(api, etatVu.current).then((l) => (l.length ? reload() : undefined), () => undefined)
    }, 1300)
    return () => { la = false; window.clearInterval(t) }
  }, [scene]) // eslint-disable-line react-hooks/exhaustive-deps
  const autoriserSiri = async () => {
    if (loin !== 'repos') return
    // déjà répondu un autre jour : iOS ne redemande pas, l'histoire continue
    if (accordSiri !== 'demander') return (onSiri?.(accordSiri === 'oui'), suite())
    tap()
    setLoin('demande')
    const r = await autorisationSiri(true).catch(() => 'non' as const)
    if (!vivant.current) return
    setAccordSiri(r)
    setLoin(r === 'oui' ? 'oui' : 'non')
    onSiri?.(r === 'oui')
    if (r !== 'oui') return
    success()
    jouer('etoiles', 0.5)
    poser(porte())
  }

  // ═════ 3. le ciel ═════
  const montrer = async (lat: number, lon: number, nom: string | null, vrai: boolean, raison: string | null, deja = false) => {
    const m = moteur.current
    if (!m) return
    const pose = m.placer(lat, lon, deja)
    setIci({ nom, vrai, pose, raison })
    setCiel('file')
    if (!calme() && !deja) (note(0, 0.1, 0.07), note(2, 0.9, 0.06), note(4, 1.8, 0.06))
    await attendre(calme() || deja ? 60 : 3750)
    if (!vivant.current) return
    setCiel('pose')
    if (!deja) select()
    // la Lune passe juste là : l'étoile dorée lui laisse la place
    const l = placeLibre()
    if (dite && l.x !== place().x) void m.envoler(null, l, 0, 1500)
  }
  const chercher = async () => {
    if (ciel !== 'repos') return
    tap()
    setCiel('cherche')
    try {
      const p = api.mode === 'local' ? POSITION_DEMO : await lirePosition({ maximumAge: 600_000 })
      if (!vivant.current) return
      if (!Number.isFinite(p.lat) || !Number.isFinite(p.lon)) throw new PositionErreur('indisponible')
      await montrer(p.lat, p.lon, p.ville ?? null, true, null)
    } catch (e) {
      if (!vivant.current) return
      const [lat, lon] = CIEL_DU_PAYS[pays.code] ?? CIEL_DU_PAYS.FR
      await montrer(lat, lon, null, false, e instanceof PositionErreur && e.raison === 'refusee' ? null : messagePosition(e))
    }
  }
  // déjà autorisé (une autre maison, une reprise) : le ciel arrive sans rien demander
  useEffect(() => {
    if (scene !== 'position' || !pret || ciel !== 'repos') return
    let la = true
    void autorisation().then((a) => { if (la && NATIF_IOS && (a === 'active' || a === 'toujours')) void chercher() })
    return () => { la = false }
  }, [scene, pret]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (scene !== 'position') return
    const lire = () => void autorisation().then(setAcces)
    lire()
    // au retour des Réglages de l'iPhone, « Toujours » se voit aussitôt
    document.addEventListener('visibilitychange', lire)
    return () => document.removeEventListener('visibilitychange', lire)
  }, [scene, jePartage, occupe])
  // le pays changé : le ciel du pays suit (quand on n'a pas la position)
  const paysVu = useRef(pays.code)
  useEffect(() => {
    if (paysVu.current === pays.code) return
    paysVu.current = pays.code
    if (ici && !ici.vrai) {
      const [lat, lon] = CIEL_DU_PAYS[pays.code] ?? CIEL_DU_PAYS.FR
      void montrer(lat, lon, null, false, null)
    }
  }, [pays.code]) // eslint-disable-line react-hooks/exhaustive-deps

  // le doigt tourne le ciel ; un toucher bref réveille une étoile
  const doigt = useRef<{ x: number; y: number; x0: number; y0: number; t: number } | null>(null)
  const gestes = {
    onPointerDown: (e: React.PointerEvent) => {
      if (ciel !== 'pose' || scene !== 'position') return
      doigt.current = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now() }
      e.currentTarget.setPointerCapture(e.pointerId)
      moteur.current?.tenir()
    },
    onPointerMove: (e: React.PointerEvent) => {
      const d = doigt.current
      if (!d) return
      moteur.current?.glisser(e.clientX - d.x, e.clientY - d.y)
      d.x = e.clientX
      d.y = e.clientY
      if (!touche && Math.hypot(e.clientX - d.x0, e.clientY - d.y0) > 24) setTouche(true)
    },
    onPointerUp: (e: React.PointerEvent) => {
      const d = doigt.current
      doigt.current = null
      moteur.current?.lacher()
      if (!d || Math.hypot(e.clientX - d.x0, e.clientY - d.y0) > 8 || performance.now() - d.t > 450) return
      const p = dansLeCiel({ x: e.clientX, y: e.clientY })
      if (moteur.current?.toucher(p.x, p.y)) (select(), setTouche(true))
    },
    onPointerCancel: () => { doigt.current = null; moteur.current?.lacher() },
  }

  // ═════ 4. le signe ═════
  // Ce qu'elle rappellera vraiment (rappelsRegles.ts) : ma tâche, le matin de son jour, à 9 h. Sans jour, pour un autre,
  // ou passé 9 h aujourd'hui, le premier signe à venir est la question du jour, à 19 h (rituels.ts).
  const quandDite = dite?.jour ? phraseComprise({ ...lirePhrase('', { membres: [], moi: '' }, 'tache'), jour: dite.jour }, () => '', 'tache') : ''
  const sonnera = !!dite?.jour && !dite.autre && new Date(`${dite.jour.slice(0, 10)}T09:00:00`) > new Date()
  const promis = sonnera ? { titre: dite!.titre, texte: `${quandDite}, à 9${NB}h` } : { titre: 'La question du jour', texte: `${new Date().getHours() < 19 ? 'Ce soir' : 'Demain'}, à 19${NB}h` }
  const faireSigne = async () => {
    if (signe !== 'repos') return
    tap()
    setSigne('demande')
    const r = NATIF_IOS ? await demanderNotifications() : 'indisponible'
    if (!vivant.current) return
    // « rappel des événements » : vrai pour les prochains, une heure avant, sauf choix contraire
    if (r === 'oui') {
      if (!rappelParDefaut()) reglerRappelParDefaut('avant')
      // sa tâche est arrivée avant l'accord : son rappel se pose maintenant (sinon, il attendrait la prochaine ouverture)
      void planifierRappelsTaches(state.items, moi.id)
      void planifierRituels(state.answers.some((a) => a.member_id === moi.id))
      void planifierRappels(state.events)
    }
    setSigne('tombe')
    const m = moteur.current, la = maison.current
    if (m && la) {
      // rien n'a été dit à la maison : une étoile filante passe par là
      if (!dite) m.placerOr({ x: (toile.current?.offsetWidth ?? 390) * 0.9, y: -20 })
      const cible = dansLeCiel(la.lanterne())
      await m.envoler(null, cible, -80, 1500)
      if (!vivant.current) return
      m.placerOr(null)
      m.eclater(cible, r === 'non' ? 12 : 40)
    }
    setSigne(r === 'oui' ? 'oui' : r === 'non' ? 'non' : 'web')
    if (r === 'non') return
    success()
    jouer('maison-prete', 0.7)
    if (r === 'oui') void premierSigne(dite ? 'C’est noté ✨' : `Coucou ${prenom} ✨`, dite ? `${dite.titre}${quandDite ? ` (${quandDite.toLowerCase()})` : ''}. Je te ferai signe, comme ça.` : 'C’est comme ça que je te ferai signe.')
  }

  // ═════ les textes ═════
  const [ex, setEx] = useState(0)
  useEffect(() => {
    if (scene !== 'voix' || voix !== 'repos') return
    const t = window.setInterval(() => setEx((i) => i + 1), 3200)
    return () => window.clearInterval(t)
  }, [scene, voix])
  const heure = (d: Date) => `${d.getHours()}${' '}h`
  const accord = scene === 'voix' ? `${NATIF_IOS ? 'Ton iPhone te demandera ton accord. ' : ''}Elle n’écoute que quand tu touches le bouton.` : NATIF_IOS || (scene === 'siri' && siriPossible()) ? 'Ton iPhone te demandera ton accord.' : null

  const texte = ((): { cle: string; titre: ReactNode; sous?: ReactNode } => {
    if (scene === 'voix') switch (voix) {
      case 'repos': return rien
        ? { cle: 'v-rien', titre: 'Je n’ai rien entendu', sous: 'Réessaie, un peu plus près du téléphone.' }
        : { cle: 'v', titre: 'Parle à ta maison', sous: 'Dis-lui une chose à ne pas oublier. Elle t’écoute, et elle s’en souviendra.' }
      case 'demande': return { cle: 'v-demande', titre: 'Elle tend l’oreille…', sous: NATIF_IOS ? 'Ton iPhone te demande d’abord ton accord.' : 'Accepte le micro, puis parle.' }
      case 'ecoute': return { cle: 'v-ecoute', titre: '', sous: mots ? '' : 'Elle t’écoute…' }
      case 'compris': case 'envol': return { cle: 'v-ecoute', titre: '', sous: voix === 'compris' ? [compris, !phrase?.qui.length && (compris ? 'pour toute la maison' : 'Pour toute la maison')].filter(Boolean).join(' · ') : '' }
      case 'ecrire': return { cle: 'v-ecrire', titre: 'Quel rappel veux-tu créer ?', sous: sansMicro ? `Sans le micro, elle lit très bien aussi.${NATIF_IOS ? ' Tu pourras l’autoriser dans les Réglages de l’iPhone.' : ''}` : 'Une chose à ne pas oublier : elle s’en souviendra.' }
      case 'gardee': return { cle: 'v-gardee', titre: 'Elle s’en souviendra', sous: dite ? `« ${dite.titre} »` : '' }
    }
    if (scene === 'siri') {
      if (venu) return { cle: 'l-venu', titre: <><em>{venu.nom}</em>, c’est noté</>, sous: 'Voilà, c’est aussi simple que ça.' }
      if (loin === 'oui') return { cle: 'l-oui', titre: 'Siri connaît ta maison', sous: 'Essaie tout de suite, à voix haute.' }
      if (loin === 'non') return { cle: 'l-non', titre: 'Pas de souci', sous: 'Tu peux changer d’avis dans les Réglages de l’iPhone.' }
      return { cle: 'l', titre: seul ? 'Ta maison t’entend' : 'Elle t’entend de loin', sous: 'Une course, un rendez-vous, une envie\u00a0: dis-\u2060le à Siri, sans ouvrir Nidoo.' }
    }
    if (scene === 'position') {
      if (ciel === 'repos' || ciel === 'cherche') return { cle: 'c', titre: 'Et toi, tu es où ?', sous: 'Pour lever le vrai ciel au-dessus de ta maison, et te donner ta place sur la carte de la famille.' }
      if (ciel === 'file' || !ici) return { cle: 'c-file', titre: '' }
      const p = ici.pose
      const nom = p?.constellation ?? null
      return {
        cle: 'c-pose',
        titre: <>Le ciel {ici.nom ? <>au-⁠dessus {deVille(ici.nom)[0]}<em>{deVille(ici.nom)[1]}</em></> : ici.vrai ? 'au-⁠dessus de toi' : <em>{dansLePays(pays)}</em>}</>,
        sous: <>{p && nom ? <>{p.enDirect ? 'En ce moment' : `Ce soir vers ${heure(p.quand)}`}, <strong>{nom}</strong> {/^(les) /.test(nom) ? 'brillent' : 'brille'} {direction(p.vers)}.</> : 'Voilà tes étoiles.'}{!touche && ' Fais-le glisser.'}</>,
      }
    }
    switch (signe) {
      case 'repos': case 'demande': return { cle: 's', titre: 'Laisse-la te faire signe', sous: sonnera ? 'Ce que tu lui as dit, elle te le rappellera au bon moment. Rien d’inutile.' : 'Un rappel au bon moment, un proche qui pense à toi. Rien d’inutile.' }
      case 'tombe': return { cle: 's-tombe', titre: '' }
      case 'non': return { cle: 's-non', titre: 'Elle restera discrète', sous: 'Tes rappels t’attendront dans Nidoo. Tu peux changer d’avis dans les Réglages de l’iPhone.' }
      default: return { cle: 's-oui', titre: 'Ta maison est réveillée', sous: [dite && 'Elle se souvient', ici && 'elle a son ciel', signe === 'oui' && 'elle te fera signe'].filter(Boolean).join(', ').replace(/^./, (c) => c.toUpperCase()).replace(/.$/, '$&.') + (signe === 'web' ? ' Ses rappels arrivent sur l’appli iPhone.' : '') }
    }
  })()

  const pied: Pied | null = ((): Pied | null => {
    if (scene === 'voix') switch (voix) {
      case 'repos': return { label: rien ? 'Réessayer' : 'Parler à ma maison', icone: <Mic aria-hidden="true" />, go: parler, second: { label: 'Je préfère écrire', icone: <PenLine aria-hidden="true" />, go: ecrire } }
      case 'demande': return { label: 'Un instant…', attente: true, icone: null, go: () => undefined, second: { label: 'Je préfère écrire', icone: <PenLine aria-hidden="true" />, go: ecrire } }
      case 'ecoute': return { label: 'J’ai fini', ecoute: true, icone: <span className="ev-barres" aria-hidden="true"><i /><i /><i /><i /></span>, go: () => { tap(); ecoute.current?.stop() }, second: null }
      case 'compris': return { label: 'C’est ça, garde-la', icone: <Sparkles aria-hidden="true" />, go: () => void garder(), second: { label: 'Redire', icone: <RotateCcw aria-hidden="true" />, go: parler } }
      case 'ecrire': return mots.trim()
        ? { label: 'Confier à ma maison', icone: <Sparkles aria-hidden="true" />, go: () => void garder(), second: null }
        : { label: 'Plus tard', contour: true, go: suite, second: Dictee() && !sansMicro ? { label: 'Lui parler', icone: <Mic aria-hidden="true" />, go: parler } : null }
      case 'envol': return null
      case 'gardee': return { label: 'Continuer', go: suite }
    }
    if (scene === 'siri') return loin === 'demande' ? { label: 'Un instant…', attente: true, icone: null, go: () => undefined }
      : loin === 'repos' ? { label: 'Continuer', icone: accordSiri === 'demander' ? <Mic aria-hidden="true" /> : undefined, ok: accordSiri !== null, go: () => void autoriserSiri() }
      : { label: seul ? 'C’est compris' : 'Continuer', go: suite }
    if (scene === 'position') return ciel === 'repos' || ciel === 'cherche'
      ? { label: ciel === 'cherche' ? 'On te cherche…' : 'Continuer', attente: ciel === 'cherche', icone: ciel === 'cherche' ? null : <MapPin aria-hidden="true" />, go: () => void chercher() }
      : ciel === 'file' ? null
      : { label: 'Continuer', ok: !occupe, go: () => (onPays(), suite()) }
    return signe === 'repos' || signe === 'demande' ? { label: signe === 'demande' ? 'Un instant…' : 'Continuer', attente: signe === 'demande', icone: signe === 'demande' ? null : <Bell aria-hidden="true" />, go: () => void faireSigne() }
      : signe === 'tombe' ? null
      : { label: 'Continuer', go: suite }
  })()

  const avecAccord = !!accord && ((scene === 'voix' && voix === 'repos') || (scene === 'siri' && loin === 'repos' && accordSiri === 'demander') || (scene === 'position' && ciel === 'repos') || (scene === 'notifs' && signe === 'repos'))
  const parlee = voix === 'ecoute' || voix === 'compris' || voix === 'envol'
  return (
    <Parcours parDessus="direct" label="La maison s’éveille" etape="eveil" pas={pas} part={part} partTexte={partTexte} retour={() => { oublierEcoute(); if (scene === 'voix' && (voix === 'ecoute' || voix === 'compris' || voix === 'demande' || (voix === 'ecrire' && !sansMicro))) return (tap(), setMots(''), setVoix('repos')); retour() }}
      retourLabel={seul ? 'Fermer' : 'Étape précédente'} retourIcone={seul ? <X aria-hidden="true" /> : undefined} retourOff={voix === 'envol' || ciel === 'file' || signe === 'tombe'} pied={pied} feuilles={feuilles}
      fond={
        <div className="ev-fond" data-bande={reveillee ? '#4528a6' : '#1a0d4e'} data-scene={scene} data-ciel={ciel} data-reveillee={reveillee || undefined} data-pret={pret || undefined} data-accord={avecAccord || undefined} aria-hidden="true">
          <span className="ev-nuit" />
          <span className="ev-aube" />
          <canvas ref={toile} className="ev-ciel" />
          <div className="ev-monde"><MaisonNuit ref={maison} type={state.family.house_type} compagnon={state.pet?.species} lanterne={lanterne} reveillee={reveillee} attentive={scene === 'siri' || voix === 'ecoute' || voix === 'demande'} /></div>
        </div>
      }>
      <div className="ev" data-scene={scene}>
        <div ref={textes} className="ev-haut">
        <div key={texte.cle} className="ev-texte">
          {scene === 'voix' && parlee ? (
            <>
              <p ref={parole} className="ev-parole" data-part={voix === 'envol' || undefined} aria-live="polite">
                {mots ? mots.split(/\s+/).map((m, i) => <span key={i}>{m} </span>) : <span className="ev-points" aria-label="Elle t’écoute"><i /><i /><i /></span>}
              </p>
              {texte.sous && <p className="pc-sous ev-compris" key={voix}>{voix === 'compris' && <Check aria-hidden="true" />}{texte.sous}</p>}
            </>
          ) : texte.titre ? <Titre sous={texte.sous}>{texte.titre}</Titre> : null}
        </div>

        {scene === 'voix' && voix === 'repos' && !rien && <p className="ev-exemple" key={ex} aria-hidden="true">« {EXEMPLES[ex % EXEMPLES.length]} »</p>}
        {scene === 'voix' && voix === 'ecrire' && (
          <div className="ev-ecrire">
            <input className="pc-champ" style={mots.length > 18 ? { fontSize: Math.min(23, Math.max(16, (Math.min(window.innerWidth, 460) - 82) / (mots.length * 0.47))) } : undefined} aria-label="Une chose à ne pas oublier" placeholder="Appeler le dentiste demain" maxLength={80} autoComplete="off" autoCapitalize="sentences" enterKeyHint="done" value={mots}
              onChange={(e) => { souffle.current = Math.min(1, souffle.current + 0.4); setMots(e.target.value) }}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) (e.preventDefault(), mots.trim() ? void garder() : e.currentTarget.blur()) }} />
            <p ref={parole} className="ev-lu" role="status">{compris ? <><Check aria-hidden="true" /> {compris}</> : ' '}</p>
          </div>
        )}
        {scene === 'siri' && (venu ? <SiriArrive {...venu} porte={porte} onPose={poser} /> : loin === 'oui' ? <SiriEssai /> : loin !== 'non' && <SiriCiel pause={loin === 'demande'} porte={porte} onMot={() => { souffle.current = Math.min(1, souffle.current + 0.42) }} onPose={poser} />)}
        {scene === 'notifs' && (signe === 'repos' || signe === 'demande') && <Avis {...promis} quand="bientôt" fantome />}
        {scene === 'notifs' && signe === 'web' && <Avis titre={dite ? 'C’est noté' : `Coucou ${prenom}`} texte={dite ? dite.titre : 'Bienvenue chez toi.'} quand="maintenant" />}
        </div>

        <div className="ev-regard" {...gestes} />

        {scene === 'position' && ciel === 'pose' && ici && (
          <div className="ev-carte">
            {ici.vrai ? (
              <>
                <div className="ev-ligne">
                  <span className="ev-icone" aria-hidden="true"><MapPin /></span>
                  <span><b>Ma famille me voit</b><small>{jePartage ? 'Sur la carte. Tu arrêtes quand tu veux.' : 'Sur la carte, si tu veux'}</small></span>
                  <Switch on={jePartage || occupe} disabled={occupe} label="Ma famille me voit sur la carte" onChange={(v) => void (v ? partager(true) : arreter())} />
                </div>
                {erreur && !jePartage && <p className="ev-mot" role="status">{erreur.texte}</p>}
                {jePartage && NATIF_IOS && acces === 'active' && <p className="ev-mot">Pour qu’elle te voie même l’appli fermée, choisis <strong>Toujours</strong>. <a href="app-settings:" onClick={() => tap()}>Ouvrir les Réglages</a></p>}
              </>
            ) : <p className="ev-mot" role="status">{ici.raison ?? 'Sans ta position, voilà le ciel de ton pays. Tu peux changer d’avis dans les Réglages de l’iPhone.'}</p>}
            <div className="ev-ligne ev-pays">
              <span className="ev-drapeau" aria-hidden="true">{pays.drapeau}</span>
              <span>Tu es {dansLePays(pays)}</span>
              <button type="button" onClick={() => (tap(), choisirPays())}>Modifier</button>
            </div>
          </div>
        )}
        {avecAccord && <p className="ev-accord">{accord}</p>}
      </div>
    </Parcours>
  )
}

/** « Dis Siri », pour ceux qui ont déjà installé leur maison : la même scène, depuis l'idée de la page Courses. */
export function SiriSeul({ onClose }: { onClose: () => void }) {
  const fermer = () => (tap(), onClose())
  return <Eveil scene="siri" seul part={null} pas={1} retour={fermer} suite={fermer} dite={null} onDite={() => undefined} pays={paysDuTelephone()} onPays={() => undefined} choisirPays={() => undefined} />
}

/** « C'est prêt », juste après : la même lumière du matin, sans la maison. */
export const Matin = () => <div className="ev-fond" data-bande="#38208b" data-pret data-reveillee data-fin aria-hidden="true"><span className="ev-nuit" /><span className="ev-aube" /></div>

/** Une notification comme sur l'iPhone. `fantome` : pas encore là, elle attend dans le ciel. */
function Avis({ titre, texte, quand, fantome = false }: { titre: string; texte: string; quand: string; fantome?: boolean }) {
  return (
    <div className="ev-avis" data-fantome={fantome || undefined} role={fantome ? undefined : 'status'}>
      <img src="./apple-touch-icon.png" alt="" draggable={false} />
      <span><b>{titre}</b><small>{texte}</small></span>
      <time>{quand}</time>
    </div>
  )
}
