import { useSortieJeu, AutresJeux } from './sortieJeu'
// « À deux, on porte ! » : deux porteurs, une planche, un objet fragile et un parcours d'obstacles.
// Trois façons de jouer : à deux sur le même téléphone (un pouce chacun), chacun sur son téléphone
// (en direct, par le canal de « Dessiner à deux »), ou avec le compagnon de la famille quand on est seul (Elisa, 29 déc. :
// « est-ce qu'on peut mettre le compagnon debout ? », « le nom qu'ils ont choisi avec la tête du compagnon, dans tous les
// jeux »). Chaque compagnon a son dessin debout : lib/compagnonDebout.ts.
// Le moteur est dans src/lib/porte.ts ; ici, l'écran, les commandes et les nouvelles entre les deux téléphones.
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { placePrenom } from '../lib/elision'
import { ArrowRight, Check, Hand, Lightbulb, Lock, OctagonAlert, Pointer, RotateCcw, Smartphone, Star, Timer, TriangleAlert, Trophy, UsersRound, X } from 'lucide-react'
import { debout, passant } from '../lib/compagnonDebout'
import { compagnonJeu } from '../lib/compagnonJeu'
import { CORPS } from '../lib/corps'
import { select, success, tap, warn } from '../lib/haptic'
import { lookOf, type Look } from '../lib/look'
import { MAINS } from '../lib/mains'
import { persoOf } from '../lib/persos'
import {
  allureDe, animalLa, consigneMarche, E_MAX, E_OK, ecart, enSecondes, etoileSuivante, etoiles, LONG, motsDeFin, NIVEAUX, nouveauRobot, nouvellePartie, pas, robot, sArreter, Seance, sol,
  type Allure, type Etape, type Niveau, type Partie, type Robot, type Suite, type Zone,
} from '../lib/porte'
import { jouer, precharger, type Son } from '../lib/sons'
import { EN_LIGNE, useHome } from '../lib/store'
import type { LiveEvent, LiveRoom, Member } from '../lib/types'
import { Character } from './Character'
import { GameTile, type Joueurs } from './gamePresentation'
import { Avatar, Btn, Confettis, encadrerFocus, Page } from './ui'
import { Serie, SeriePetite } from './serie'
import { TeteCompagnon } from './teteCompagnon'
import { duelGarde, garderDuel } from '../lib/repriseJeu'
import { garderSerie, serieGardee } from '../lib/series'
import { Rangee } from './rangee'
import { CompteurEtoiles } from './stars'
import { Repli } from './gestes'

// ───────── Les records : sur le compte (la base), avec une copie sur l'appareil ─────────
// La copie sert tout de suite (les niveaux ouverts, les étoiles affichées) et quand le réseau manque ;
// ce qu'elle a de mieux que le compte y est envoyé à la prochaine ouverture du jeu.

type Records = Record<number, { e: number; t: number }>
const cle = (membre: string) => `nidoo.porte.${membre}`
function lireRecords(membre: string): Records {
  try {
    // (les tout premiers records étaient gardés sans le nom du membre)
    const ancien = localStorage.getItem('nidoo.porte')
    if (ancien && !localStorage.getItem(cle(membre))) localStorage.setItem(cle(membre), ancien)
    if (ancien) localStorage.removeItem('nidoo.porte')
    return JSON.parse(localStorage.getItem(cle(membre)) ?? '{}') as Records
  } catch {
    return {}
  }
}
function ecrireRecords(membre: string, r: Records) {
  try {
    localStorage.setItem(cle(membre), JSON.stringify(r))
  } catch {
    /* tant pis : la copie ne sera pas retenue */
  }
}
const mieux = (x: { e: number; t: number }, y?: { e: number; t: number }) => !y || x.e > y.e || (x.e === y.e && x.t < y.t)
function noterRecord(membre: string, i: number, e: number, t: number) {
  const r = lireRecords(membre)
  const neuf = { e, t: Math.round(t * 10) / 10 }
  if (mieux(neuf, r[i])) r[i] = neuf
  ecrireRecords(membre, r)
  return r
}
/** Le meilleur des deux, niveau par niveau. */
function fusion(x: Records, y: Records): Records {
  const r: Records = { ...x }
  for (const [k, v] of Object.entries(y)) if (mieux(v, r[Number(k)])) r[Number(k)] = v
  return r
}

// ───────── Qui porte ─────────

export type ModePorte =
  /** seul : je porte derrière, le compagnon devant */
  | { k: 'panda' }
  /** à deux sur ce téléphone : moi à gauche, l'autre à droite */
  | { k: 'ensemble'; avec: Member }
  /** chacun sur son téléphone : celui qui invite porte derrière */
  | { k: 'direct'; avec: Member; session: string; hote: boolean }

/** Un porteur à l'écran : sa largeur, la hauteur de ses mains au-dessus du sol. */
type Tenue = { l: number; mains: number; look?: Look }
/** seul, c'est le compagnon de la famille qui porte devant, debout */
const HAUT_COMPAGNON = 105
function tenueCompagnon(): Tenue {
  const d = debout()
  return { l: HAUT_COMPAGNON * d.haut * d.large, mains: HAUT_COMPAGNON * d.haut * d.mains }
}
function tenue(m: Member): Tenue {
  const look = lookOf(m.avatar, m.user_id ?? m.id)
  const p = persoOf(look)
  // les enfants et les bébés sont plus petits que les grands
  const l = 82 * ([1, 0.93, 0.8, 0.66][look.a] ?? 1)
  const h = (l * 440) / 300
  const mn = MAINS[p.id]
  const pieds = CORPS[p.id]?.[4] ?? 0.99
  return { l, mains: mn ? (pieds - (mn[1] + mn[3]) / 2) * h : h * 0.33, look }
}

const STYLE = `
.porte-animal { transition: opacity .28s ease, transform .28s cubic-bezier(.3,1.4,.5,1); transform-origin: 50% 100%; }
.porte-animal[data-etat="non"] { opacity: 0; transform: translateY(14px) scale(.6); }
.porte-animal[data-etat="vient"] { opacity: .6; transform: translateY(5px) scale(.85); }
.porte-animal[data-etat="la"] { opacity: 1; transform: none; }
.porte-signe > svg { display: none; }
.porte-signe[data-etat="bien"] > .bien, .porte-signe[data-etat="attention"] > .attention, .porte-signe[data-etat="danger"] > .danger { display: block; }
.porte-consigne { transition: background-color .2s ease, color .2s ease; }
.porte-alerte { transition: opacity .2s ease, transform .2s ease; }
.porte-alerte[data-on="0"] { opacity: 0; transform: translateY(6px) scale(.8); }
.porte-touche:active { opacity: 1; }
.porte-touche { transition: transform .08s ease, filter .08s ease; -webkit-tap-highlight-color: transparent; touch-action: none; }
.porte-touche[data-appui="1"] { transform: translateY(3px) scale(.985); filter: brightness(.93); }
@keyframes porte-saut { 0%,100% { transform: translateY(0) } 40% { transform: translateY(-16px) } }
.porte-joie { animation: porte-saut .55s ease-in-out 3; }
@keyframes porte-compte { from { transform: scale(1.7); opacity: 0 } 30% { opacity: 1 } to { transform: scale(1); opacity: 1 } }
.porte-compte { animation: porte-compte .5s cubic-bezier(.2,1.3,.4,1) both; }
@media (prefers-reduced-motion: reduce) { .porte-joie, .porte-compte { animation: none; } }
`

const VUE = 400
const CRIS: Record<string, Son> = { chat: 'chat', chien: 'chien', lapin: 'lapin' }
const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

/** Le sol : l'herbe, le chemin, et ce qu'il y a dessus (boue, verglas, bosses). */
function Sol({ n, base }: { n: Niveau; base: number }) {
  const x0 = -420
  const x1 = n.long + 760
  const haut = base + 70
  const y = (x: number) => haut - base - sol(n, x).h
  const ligne = (a: number, b: number, dy = 0) => {
    const pts: string[] = []
    for (let x = a; x <= b; x += 12) pts.push(`${(x - x0).toFixed(1)},${(y(x) + dy).toFixed(1)}`)
    pts.push(`${(b - x0).toFixed(1)},${(y(b) + dy).toFixed(1)}`)
    return pts.join(' ')
  }
  return (
    <svg className="absolute bottom-0" style={{ left: x0, width: x1 - x0, height: haut }} viewBox={`0 0 ${x1 - x0} ${haut}`} aria-hidden>
      <polygon points={`0,${haut} ${ligne(x0, x1)} ${x1 - x0},${haut}`} fill={n.herbe} />
      <polyline points={ligne(x0, x1, 1.5)} fill="none" stroke="rgba(29,26,43,0.10)" strokeWidth={3} />
      {/* le chemin */}
      <polyline points={ligne(x0 + 20, x1 - 20, 9)} fill="none" stroke="#F1E3C6" strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" />
      {n.zones.map((z, i) => {
        if (z.k === 'boue')
          return (
            <g key={i}>
              <polyline points={ligne(z.x, z.x + z.l, 8)} fill="none" stroke="#8A5A3B" strokeWidth={19} strokeLinecap="round" />
              <polyline points={ligne(z.x + 14, z.x + z.l - 14, 5)} fill="none" stroke="#A8714B" strokeWidth={5} strokeLinecap="round" strokeDasharray="16 22" />
            </g>
          )
        if (z.k === 'glace')
          return (
            <g key={i}>
              <polyline points={ligne(z.x, z.x + z.l, 8)} fill="none" stroke="#BFE6FA" strokeWidth={19} strokeLinecap="round" />
              <polyline points={ligne(z.x + 12, z.x + z.l - 12, 4)} fill="none" stroke="#FFFFFF" strokeWidth={3.5} strokeLinecap="round" strokeDasharray="22 18" />
            </g>
          )
        if (z.k === 'bosse')
          return (
            <g key={i}>
              <ellipse cx={z.x - x0} cy={y(z.x) + 4} rx={17} ry={10} fill="#C9A06E" />
              <ellipse cx={z.x - x0 - 4} cy={y(z.x) + 1} rx={7} ry={3.5} fill="#DDBB8E" />
            </g>
          )
        return null
      })}
      {/* la ligne d'arrivée, devant la maison */}
      <rect x={n.long - x0 - 5} y={y(n.long) + 1} width={LONG + 10} height={15} rx={4} fill="#fff" opacity={0.9} />
      {Array.from({ length: 8 }, (_, i) => (
        <rect key={i} x={n.long - x0 - 5 + i * 20} y={y(n.long) + 1 + (i % 2 ? 7.5 : 0)} width={20} height={7.5} fill="#2B2540" opacity={0.75} />
      ))}
    </svg>
  )
}

/** Le décor : des arbres, des fleurs, la maison où l'on livre. */
function Decor({ n, base }: { n: Niveau; base: number }) {
  const libre = (x: number) => !n.zones.some((z) => z.k === 'animal' && Math.abs(z.x - x) < 70)
  const arbres: number[] = []
  for (let x = -260, i = 0; x < n.long - 120; x += 310 + ((i * 97) % 130), i++) if (libre(x)) arbres.push(x)
  const neige = n.herbe.startsWith('#E')
  return (
    <>
      {arbres.map((x, i) => (
        <img
          key={x}
          src={`./art/${neige ? 'avent-sapin' : i % 3 === 2 ? 'deco-fleurs' : 'deco-arbre'}.webp`}
          alt=""
          draggable={false}
          className="absolute max-w-none select-none"
          style={{ left: x - (i % 3 === 2 && !neige ? 30 : neige ? 34 : 62), bottom: base + sol(n, x).h - (i % 3 === 2 && !neige ? 2 : 6), width: i % 3 === 2 && !neige ? 60 : neige ? 68 : 124, opacity: 0.96 }}
        />
      ))}
      <img src="./art/maison-maison.webp" alt="" draggable={false} className="absolute max-w-none select-none" style={{ left: n.long + LONG + 60, bottom: base - 16, width: 230 }} />
    </>
  )
}

type Phase = 'attente' | 'decompte' | 'jeu' | 'chute' | 'fin' | 'parti'

/** La partie elle-même, en plein écran. */
export function PorteJeu({ mode, niveau: depart, onClose, autresJeux = onClose, onRecords, onNiveau }: { mode: ModePorte; niveau: number; onClose: () => void; autresJeux?: () => void; onRecords?: (r: Records) => void; /** on passe à un autre niveau */ onNiveau?: (i: number) => void }) {
  const { state, api, reload } = useHome()
  const { me, family } = state
  const direct = mode.k === 'direct'
  /** en démo, le proche invité est fictif : il joue tout seul, chez nous */
  const fictif = direct && !EN_LIGNE
  const hote = mode.k !== 'direct' || mode.hote
  const session = mode.k === 'direct' ? mode.session : ''
  /** le côté que je porte (à deux sur ce téléphone : les deux) */
  const monCote: 'a' | 'b' = hote ? 'a' : 'b'
  const [idx, setIdx] = useState(depart)
  const n = NIVEAUX[idx]
  const [phase, setPhase] = useState<Phase>(direct ? 'attente' : 'decompte')
  const [compte, setCompte] = useState(3)
  const sortie = useSortieJeu(onClose, phase === 'decompte' || phase === 'jeu' ? {
    message: direct && !fictif ? 'La partie continue en direct. Si tu quittes, elle s’arrête pour vous deux.' : 'Si tu quittes, tu reprendras ce niveau depuis le début.',
    quitter: () => true,
  } : undefined)
  const suspendu = sortie.visible && (!direct || fictif)
  // les livraisons réussies d'affilée (la flamme, serie.tsx)
  const [suite, setSuite] = useState(() => serieGardee(me.id, 'porte').n)
  const [bilan, setBilan] = useState<{
    gagne: boolean; e: number; temps: number; titre: string; mot: string; gain: number
    /** le record du niveau : battu à l'instant, ou celui qui reste à battre */
    record: { t: number; nouveau: boolean } | null
    /** jusqu'où on est allés (0 à 1), quand c'est tombé */
    chemin: number
  } | null>(null)
  const [dims, setDims] = useState<{ w: number; h: number } | null>(null)
  const [sansReponse, setSansReponse] = useState(false)

  // qui est à gauche (derrière), qui est à droite (devant)
  const autre = mode.k === 'panda' ? null : mode.avec
  const gauche = hote ? me : autre!
  const droite = hote ? autre : me
  const tA = useMemo(() => tenue(gauche), [gauche])
  const tB = useMemo(() => (droite ? tenue(droite) : tenueCompagnon()), [droite])

  // ───── l'état du jeu, hors de React (60 images par seconde) ─────
  const g = useRef<Partie>(nouvellePartie())
  const appui = useRef({ a: false, b: false })
  /** où en est chacun par rapport à l'autre : la consigne au-dessus de son bouton en vient */
  const allures = useRef<{ a: Allure; b: Allure }>({ a: 'va', b: 'va' })
  const [allure, setAllure] = useState(allures.current)
  const rb = useRef<Robot>(nouveauRobot())
  /** chacun sur son téléphone : ce qu'on reçoit, ce qu'on envoie (src/lib/porte.ts) */
  const seance = useRef<Seance | null>(null)
  const ph = useRef<Phase>(phase)
  ph.current = phase
  const niv = useRef(n)
  niv.current = n
  const marche = useRef({ a: 0, b: 0 })
  const chute = useRef({ t: 0, x: 0, y: 0, r: 0 })
  const vus = useRef<Record<number, string>>({})

  // en démo seulement : une prise pour les essais automatiques (lire où en est la partie)
  useEffect(() => {
    if (import.meta.env.MODE !== 'demo') return
    const w = window as unknown as { __porte?: unknown }
    w.__porte = { partie: () => g.current, phase: () => ph.current }
    return () => {
      delete w.__porte
    }
  }, [])

  const scene = useRef<HTMLDivElement>(null)
  const monde = useRef<HTMLDivElement>(null)
  const ciel = useRef<HTMLDivElement>(null)
  const loinDecor = useRef<HTMLDivElement>(null)
  const elA = useRef<HTMLDivElement>(null)
  const elB = useRef<HTMLDivElement>(null)
  const planche = useRef<HTMLDivElement>(null)
  const teinteP = useRef(0)
  const objet = useRef<HTMLImageElement>(null)
  const jauge = useRef<HTMLDivElement>(null)
  const etatJauge = useRef<HTMLSpanElement>(null)
  const repere = useRef<HTMLDivElement>(null)
  const chrono = useRef<HTMLSpanElement>(null)
  const bulleA = useRef<HTMLDivElement>(null)
  const bulleB = useRef<HTMLDivElement>(null)
  const reve = useRef<HTMLDivElement>(null)
  const animaux = useRef<Record<number, HTMLDivElement | null>>({})

  const ech = dims ? dims.w / VUE : 1
  const base = dims ? Math.round(Math.max(92, Math.min(170, (dims.h / ech) * 0.22))) : 120

  useEffect(() => {
    const el = scene.current
    if (!el) return
    const mesure = () => setDims({ w: el.clientWidth, h: el.clientHeight })
    mesure()
    const ro = new ResizeObserver(mesure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    precharger('etoiles', 'chat', 'chien', 'lapin', 'jouet')
  }, [])

  /** (Re)partir : tout remettre à zéro et compter 3, 2, 1. */
  const lancer = (i: number) => {
    g.current = seance.current ? seance.current.g : nouvellePartie()
    rb.current = nouveauRobot()
    appui.current = { a: false, b: false }
    setEnfonce({ a: false, b: false })
    allures.current = { a: 'va', b: 'va' }
    setAllure(allures.current)
    marche.current = { a: 0, b: 0 }
    vus.current = {}
    setBilan(null)
    setIdx(i)
    onNiveau?.(i)
    setCompte(3)
    setPhase('decompte')
  }

  // le décompte
  useEffect(() => {
    if (suspendu || phase !== 'decompte') return
    if (compte === 0) {
      const t = window.setTimeout(() => setPhase('jeu'), 450)
      return () => window.clearTimeout(t)
    }
    tap()
    const t = window.setTimeout(() => setCompte((c) => c - 1), 750)
    return () => window.clearTimeout(t)
  }, [phase, compte, suspendu])

  // ───── chacun sur son téléphone : le canal ─────
  const etape = (): Etape => (ph.current === 'chute' ? 'fin' : ph.current)
  const suivre = (x: Suite) => {
    if (x.lancer !== undefined) lancer(x.lancer)
    if (x.parti && ph.current !== 'fin' && ph.current !== 'chute') setPhase('parti')
  }
  useEffect(() => {
    if (!direct) return
    let r: LiveRoom | null = null
    // en démo, le proche est fictif : il « arrive », puis c'est un robot qui porte son côté
    const s = fictif ? null : new Seance(me.id, hote, depart, (m) => r?.send(m))
    r = api.joinLive(family.id, session, me.id, (e: LiveEvent) => {
      if (!s) return void (e.t === 'hello' && ph.current === 'attente' && lancer(depart))
      if (e.t === 'hello' || e.t === 'bye' || e.t === 'p-go' || e.t === 'p-x' || e.t === 'p-fin' || e.t === 'p-ping' || e.t === 'p-pong') suivre(s.recoit(e, etape(), performance.now()))
    })
    seance.current = s
    s?.arrive()
    // personne ne répond : on le dit
    const t = window.setTimeout(() => ph.current === 'attente' && setSansReponse(true), 40000)
    return () => {
      window.clearTimeout(t)
      s?.part()
      r?.leave()
      seance.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /** La partie est finie : les étoiles du niveau, le record, et les étoiles pour la maison. */
  const finir = () => {
    const p = g.current
    const gagne = p.fin === 'gagne'
    const i = NIVEAUX.indexOf(niv.current)
    const e = gagne ? etoiles(niv.current, p.t, p.pic) : 0
    setSuite(garderSerie(me.id, 'porte', { n: gagne ? serieGardee(me.id, 'porte').n + 1 : 0 }).n)
    // le record d'avant (meilleures étoiles, puis meilleur temps) : battu, ou à battre
    const avant = lireRecords(me.id)[i]
    const record = gagne ? (mieux({ e, t: p.t }, avant) ? { t: p.t, nouveau: true } : { t: avant!.t, nouveau: false }) : avant ? { t: avant.t, nouveau: false } : null
    if (gagne) {
      success()
      jouer('etoiles', 0.7)
      onRecords?.(noterRecord(me.id, i, e, p.t))
      // sur le compte : le record, et une étoile pour la maison par étoile gagnée pour la première fois
      // (si ça ne passe pas — pas de réseau, niveau pas encore ouvert sur le compte — ce sera envoyé plus tard)
      api
        .porteFini(family.id, i, e, p.t)
        .then(({ gain }) => {
          if (!gain) return
          setBilan((b) => b && { ...b, gain })
          void reload().catch(() => undefined)
        })
        .catch(() => undefined)
    } else warn()
<<<<<<< HEAD
    // avec le prénom de l'autre porteur (le compagnon quand on joue seul) ; à deux sur ce téléphone, les deux
    const noms = { a: gauche?.display_name ?? '', b: droite?.display_name ?? compagnonJeu().nom }
    const { titre, texte } = motsDeFin(p, niv.current, noms, mode.k === 'ensemble' ? null : monCote)
=======
    // avec le prénom de l'autre porteur (Mochi quand on joue seul) ; à moi, on dit « toi », même à deux sur ce téléphone
    const noms = { a: gauche?.display_name ?? '', b: droite?.display_name ?? MOCHI }
    const { titre, texte } = motsDeFin(p, niv.current, noms, monCote, mode.k === 'ensemble')
>>>>>>> origin/main
    setBilan({ gagne, e, temps: p.t, titre, mot: texte, gain: 0, record, chemin: Math.max(0, Math.min(1, p.a.x / niv.current.long)) })
    setPhase('fin')
  }

  // ───── la boucle : faire avancer, puis dessiner ─────
  useEffect(() => {
    if (!dims || suspendu) return
    let raf = 0
    let avant = performance.now()
    let fige = false
    const boucle = (ts: number) => {
      const dt = Math.min(0.05, Math.max(0, (ts - avant) / 1000))
      avant = ts
      const nv = niv.current
      if (seance.current) {
        // chacun sur son téléphone : la séance fait avancer mon côté, et donne de mes nouvelles
        g.current = seance.current.g
        suivre(seance.current.tour(nv, appui.current[monCote], etape(), ts, dt))
      }
      const p = g.current
      if (!seance.current && ph.current === 'jeu' && !p.fin) {
        if (mode.k === 'ensemble') pas(nv, p, appui.current.a, appui.current.b, dt)
        else pas(nv, p, appui.current.a, robot(nv, p, 'b', rb.current, mode.k === 'panda', Math.random, appui.current.a), dt)
      }
      if (ph.current === 'jeu' && p.fin) {
        if (p.fin === 'tombe') {
          chute.current = { t: 0, x: 0, y: 0, r: 0 }
          ph.current = 'chute'
          setPhase('chute')
          jouer('jouet', 0.6)
        } else {
          ph.current = 'fin'
          finir()
        }
      }
      if (ph.current === 'chute') {
        const c = chute.current
        c.t += dt
        if (c.t > 1.05) {
          ph.current = 'fin'
          finir()
        }
      }
      // fini, ou l'autre est parti : ils s'arrêtent de marcher ; une fois immobiles, plus rien à redessiner
      const immobile = (!!p.fin || ph.current === 'parti') && sArreter(p, dt) && ph.current !== 'chute'
      if (!immobile || !fige) dessiner(dt)
      fige = immobile
      raf = requestAnimationFrame(boucle)
    }
    const dessiner = (dt: number) => {
      const p = g.current
      const nv = niv.current
      const sa = sol(nv, p.a.x).h
      const sb = sol(nv, p.b.x).h
      const cam = Math.max(-140, Math.min(nv.long + LONG + 330 - VUE, (p.a.x + p.b.x) / 2 - VUE / 2 + 46))
      if (monde.current) monde.current.style.transform = `translate3d(${(-cam * ech).toFixed(2)}px,0,0) scale(${ech})`
      if (ciel.current) ciel.current.style.transform = `translate3d(${(-cam * ech * 0.18).toFixed(2)}px,0,0)`
      if (loinDecor.current) loinDecor.current.style.transform = `translate3d(${(-(cam + 140) * ech * 0.3).toFixed(2)}px,0,0)`
      // les porteurs : ils se dandinent en marchant
      const mr = marche.current
      mr.a += p.a.v * dt * 0.12
      mr.b += p.b.v * dt * 0.12
      const pose = (el: HTMLDivElement | null, x: number, h: number, l: number, cadence: number, v: number) => {
        if (!el) return
        const bob = v > 4 ? Math.abs(Math.sin(cadence)) * 2.6 : 0
        el.style.transform = `translate3d(${(x - l / 2).toFixed(2)}px,${(-(base + h - 5 + bob)).toFixed(2)}px,0) rotate(${(v > 4 ? Math.sin(cadence) * 1.8 : 0).toFixed(2)}deg)`
      }
      pose(elA.current, p.a.x, sa, tA.l, mr.a, p.a.v)
      pose(elB.current, p.b.x, sb, tB.l, mr.b, p.b.v)
      // la planche, d'une paire de mains à l'autre
      const x1 = p.a.x - 18, y1 = base + sa - 5 + tA.mains
      const x2 = p.b.x + 18, y2 = base + sb - 5 + tB.mains
      const long = Math.hypot(x2 - x1, y2 - y1)
      const angle = Math.atan2(y2 - y1, x2 - x1)
      if (planche.current) {
        // la largeur et la teinte ne changent que d'un cran à la fois : les réécrire à chaque image faisait tout recalculer
        const large = `${Math.round(long)}px`
        if (planche.current.style.width !== large) planche.current.style.width = large
        planche.current.style.transform = `translate3d(${x1.toFixed(2)}px,${(-y1 + 5).toFixed(2)}px,0) rotate(${(-angle).toFixed(4)}rad)`
        const tension = Math.round(Math.min(1, Math.max(0, (Math.abs(ecart(p)) - E_OK) / (E_MAX - E_OK))) * 8) / 8
        if (teinteP.current !== tension) {
          teinteP.current = tension
          planche.current.style.filter = tension > 0 ? `saturate(${1 + tension}) hue-rotate(${(-22 * tension).toFixed(0)}deg)` : ''
        }
      }
      // l'objet : il glisse vers celui qui traîne, et tangue quand l'équilibre se perd
      if (objet.current) {
        const e = ecart(p)
        const u = 0.5 - Math.max(-0.3, Math.min(0.3, (e / E_MAX) * 0.3))
        let ox = x1 + (x2 - x1) * u
        let oy = y1 + (y2 - y1) * u + 5
        let rot = (-angle * 180) / Math.PI + Math.sin(p.t * 9) * Math.min(1, p.w) * 15
        if (ph.current === 'chute' || (ph.current === 'fin' && p.fin === 'tombe')) {
          // il bascule et tombe par terre
          const c = chute.current
          const sens = p.cause === 'devant' ? -1 : 1
          const t = Math.min(c.t, 0.75)
          ox += sens * t * 46
          const solIci = base + sol(nv, ox).h - 4
          oy = Math.max(solIci, oy + 60 * t - 520 * t * t)
          rot += sens * Math.min(1, t / 0.6) * 96
        } else if (p.fin === 'gagne') rot = (-angle * 180) / Math.PI
        objet.current.style.transform = `translate3d(${(ox - nv.taille / 2).toFixed(2)}px,${(-oy).toFixed(2)}px,0) rotate(${rot.toFixed(2)}deg)`
      }
      // l'équilibre, le chemin parcouru, le temps
      if (jauge.current) {
        const w = Math.min(1, p.w)
        jauge.current.style.transform = `scaleX(${w.toFixed(3)})`
        // la couleur ne suffit pas : un signe la suit (coche, triangle, panneau)
        const etat = w < 0.4 ? 'bien' : w < 0.7 ? 'attention' : 'danger'
        if (jauge.current.dataset.etat !== etat) {
          jauge.current.dataset.etat = etat
          jauge.current.style.background = w < 0.4 ? '#3CB179' : w < 0.7 ? '#F5A524' : '#E5484D'
        }
        if (etatJauge.current && etatJauge.current.dataset.etat !== etat) etatJauge.current.dataset.etat = etat
      }
      if (repere.current) repere.current.style.transform = `translate3d(${(Math.max(0, Math.min(1, p.a.x / nv.long)) * 100).toFixed(2)}%,0,0)`
      if (chrono.current) {
        const txt = fmt(p.t)
        if (chrono.current.textContent !== txt) chrono.current.textContent = txt
      }
      // « Attends-moi ! » au-dessus de celui qui va trop vite
      const e = ecart(p)
      const dit = (el: HTMLDivElement | null, on: boolean) => {
        if (el && el.dataset.on !== (on ? '1' : '0')) el.dataset.on = on ? '1' : '0'
      }
      const joue = ph.current === 'jeu'
      if (joue) {
        const x = { a: allureDe(p, 'a', allures.current.a), b: allureDe(p, 'b', allures.current.b) }
        if (x.a !== allures.current.a || x.b !== allures.current.b) {
          allures.current = x
          setAllure(x)
        }
      }
      dit(bulleB.current, joue && e > E_OK)
      dit(bulleA.current, joue && e < -E_OK)
      dit(reve.current, joue && mode.k === 'panda' && p.t < rb.current.distrait)
      // les animaux : ils arrivent, s'assoient, repartent
      nv.zones.forEach((z, i) => {
        if (z.k !== 'animal') return
        const el = animaux.current[i]
        if (!el) return
        const { la, vient } = animalLa(z, p.t)
        const etat = ph.current === 'decompte' || ph.current === 'attente' ? 'non' : la ? 'la' : vient ? 'vient' : 'non'
        if (vus.current[i] !== etat) {
          vus.current[i] = etat
          el.dataset.etat = etat
          // son cri quand il s'assoit, si on est tout près
          if (etat === 'la' && joue && Math.abs(z.x - p.b.x) < 260) jouer(CRIS[z.qui], 0.35)
        }
      })
    }
    raf = requestAnimationFrame(boucle)
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dims, ech, base, tA, tB, suspendu])

  // ───── les commandes : on appuie pour avancer, on lâche pour s'arrêter (Elisa, 27 déc. : toujours ; le réglage « Toucher »,
  // un toucher pour partir et un autre pour s'arrêter, la faisait marcher toute seule) ─────
  const [enfonce, setEnfonce] = useState({ a: false, b: false })
  /** le doigt posé sur chaque bouton */
  const doigts = useRef<{ a: number | null; b: number | null }>({ a: null, b: null })
  const presser = (c: 'a' | 'b', on: boolean) => {
    if (!on) doigts.current[c] = null
    if (appui.current[c] === on) return
    appui.current[c] = on
    setEnfonce({ ...appui.current })
  }
  useEffect(() => {
    // au clavier (sur ordinateur) : A ou ← pour la gauche, L ou → pour la droite, espace pour son côté
    const cote = (k: string): 'a' | 'b' | null => {
      const t = k.toLowerCase()
      if (t === ' ') return mode.k === 'ensemble' ? 'a' : monCote
      if (mode.k !== 'ensemble') return ['a', 'q', 'l', 'arrowleft', 'arrowright'].includes(t) ? monCote : null
      return t === 'a' || t === 'q' || t === 'arrowleft' ? 'a' : t === 'l' || t === 'p' || t === 'arrowright' ? 'b' : null
    }
    const bas = (e: KeyboardEvent) => {
      if (document.querySelector('[role="alertdialog"]') || (e.key === ' ' && e.target instanceof HTMLButtonElement)) return
      const c = cote(e.key)
      if (!c) return
      e.preventDefault()
      presser(c, true)
    }
    const haut = (e: KeyboardEvent) => {
      const c = cote(e.key)
      if (c) presser(c, false)
    }
    const lache = () => {
      presser('a', false)
      presser('b', false)
    }
    window.addEventListener('keydown', bas)
    window.addEventListener('keyup', haut)
    window.addEventListener('blur', lache)
    // un doigt levé arrête toujours, même si le bouton ne l'a pas su (deux doigts, une alerte de l'iPhone, l'appli quittée)
    const leve = (e: PointerEvent) => {
      for (const c of ['a', 'b'] as const) if (doigts.current[c] === e.pointerId) presser(c, false)
    }
    const plusUn = (e: TouchEvent) => {
      if (!e.touches.length) for (const c of ['a', 'b'] as const) if (doigts.current[c] !== null) presser(c, false)
    }
    const cachee = () => { if (document.hidden) lache() }
    window.addEventListener('pointerup', leve)
    window.addEventListener('pointercancel', leve)
    window.addEventListener('touchend', plusUn)
    window.addEventListener('touchcancel', plusUn)
    document.addEventListener('visibilitychange', cachee)
    return () => {
      window.removeEventListener('pointerup', leve)
      window.removeEventListener('pointercancel', leve)
      window.removeEventListener('touchend', plusUn)
      window.removeEventListener('touchcancel', plusUn)
      document.removeEventListener('visibilitychange', cachee)
      window.removeEventListener('keydown', bas)
      window.removeEventListener('keyup', haut)
      window.removeEventListener('blur', lache)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode.k, monCote])

  const touche = (c: 'a' | 'b', qui: Member | null, teinte: [string, string], seul: boolean) => {
    // à deux sur ce téléphone, chacun n'a que la moitié de la largeur : « l'autre » se passe de prénom
    const attendu = !seul ? '' : c === 'a' ? (droite?.display_name ?? compagnonJeu().nom) : (gauche?.display_name ?? '')
    const consigne = consigneMarche(allure[c], enfonce[c], attendu)
    const arret = allure[c] === 'vite' || allure[c] === 'bloque'
    return (
      <div className="flex min-w-0 flex-1 flex-col items-center gap-2">
        {/* quoi faire du doigt, maintenant (audit du 25 déc.) ; les bulles drôles restent près des personnages. Toujours la
            même hauteur : le bouton ne bouge pas sous le pouce */}
        <div className="grid h-11 w-full place-items-center">
          <p role="status" className={`porte-consigne flex max-w-full items-center gap-1.5 rounded-full px-3.5 py-1.5 text-center font-semibold leading-tight shadow-carte ${seul ? 'text-sous' : 'text-note'} ${arret ? 'bg-[#FFF0DB] text-[#7A3E00]' : 'bg-white text-encre'}`}>
            {arret ? <Hand size={16} strokeWidth={2.5} className="shrink-0" aria-hidden="true" /> : <Pointer size={16} strokeWidth={2.5} className="shrink-0 text-teinte" aria-hidden="true" />}
            <span className="line-clamp-2">{consigne}</span>
          </p>
        </div>
        <button
          type="button"
          data-appui={enfonce[c] ? '1' : '0'}
          aria-label={`${qui && !seul ? `${qui.id === me.id ? 'Toi' : qui.display_name}, avancer` : 'Avancer'} : garder le doigt posé`}
          aria-pressed={enfonce[c]}
          // VoiceOver et les commutateurs ne savent pas garder le doigt posé : leur toucher fait partir, puis arrête
          onClick={(e) => { if (e.detail === 0) presser(c, !appui.current[c]) }}
          onPointerDown={(e) => {
            e.preventDefault()
            // (un second doigt sur le même bouton ne compte pas : c'est le premier qui marche)
            if (doigts.current[c] !== null && appui.current[c]) return
            doigts.current[c] = e.pointerId
            try {
              e.currentTarget.setPointerCapture(e.pointerId)
            } catch {
              /* pas grave */
            }
            presser(c, true)
          }}
          onLostPointerCapture={(e) => { if (doigts.current[c] === e.pointerId) presser(c, false) }}
          onContextMenu={(e) => e.preventDefault()}
          className="porte-touche flex h-[96px] w-full min-w-0 select-none items-center justify-center gap-3 rounded-[30px] px-4 text-left shadow-[0_10px_24px_-10px_rgba(29,26,43,0.45)]"
          style={{ background: `linear-gradient(160deg, ${teinte[0]}, ${teinte[1]})`, WebkitUserSelect: 'none', WebkitTouchCallout: 'none' } as CSSProperties}
        >
          {qui && <span className={`shrink-0 ${seul ? '' : 'max-[359px]:hidden'}`}><Avatar m={qui} size={seul ? 56 : 48} ring /></span>}
          <span className="min-w-0">
            <span className="block truncate font-rond text-titre3 text-white drop-shadow-xs">{!seul && qui ? (qui.id === me.id ? 'Toi' : qui.display_name) : enfonce[c] ? 'Tu avances' : 'Avancer'}</span>
            <span className="block text-legende font-semibold text-white">{seul ? (c === 'a' ? 'Tu portes derrière' : 'Tu portes devant') : c === 'a' ? 'Derrière' : 'Devant'}</span>
          </span>
        </button>
      </div>
    )
  }

  useEffect(() => {
    if (sortie.visible) { presser('a', false); presser('b', false) }
  }, [sortie.visible])
  const ecran = useRef<HTMLDivElement>(null)
  const retourJeu = useRef(sortie.demander)
  retourJeu.current = sortie.demander
  useEffect(() => {
    const el = ecran.current
    if (el) return encadrerFocus(el, el, () => retourJeu.current())
  }, [])
  const nomAutre = autre?.display_name ?? compagnonJeu().nom
  const suivant = idx + 1 < NIVEAUX.length ? idx + 1 : null
  const rejouer = (i: number) => {
    if (seance.current) suivre(seance.current.relancer(i))
    else lancer(i)
  }

  return (
    <>
    <div ref={ecran} tabIndex={-1} data-sortie="fondu" data-sans-place className="porte-page outline-hidden anim-fondu absolute inset-0 z-40 flex select-none flex-col overflow-hidden" role="dialog" aria-modal="true" aria-label={`À deux, on porte ! ${n.nom}`} style={{ ['--ciel-a' as string]: n.ciel[0], ['--ciel-b' as string]: n.ciel[1], touchAction: 'none' }}>
      <style>{STYLE}</style>
      {/* en haut : quitter, le niveau, le temps ; l'équilibre ; le chemin parcouru */}
      <div className="relative z-10 px-4" style={{ paddingTop: 'calc(var(--sat) + 10px)' }}>
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => { tap(); sortie.demander() }} aria-label="Quitter la partie" className="jeu-barre-bouton min-h-11 w-11 shrink-0 justify-center">
            <X size={20} strokeWidth={2.4} />
          </button>
          <div className="min-w-0 flex-1">
            <p className="truncate font-rond text-titre3 leading-tight">{n.nom}</p>
            <p className="truncate text-legende text-brume">Avec {nomAutre} · niveau {idx + 1}</p>
          </div>
          {phase !== 'fin' && <SeriePetite n={suite} doux />}
          <span ref={chrono} className="rounded-full bg-white/80 px-3 py-1.5 font-rond text-sous tabular-nums shadow-carte" aria-label="Temps">0:00</span>
        </div>
        <div className="mt-3 flex items-center gap-2">
          <span className="w-[70px] shrink-0 text-legende font-semibold text-brume">Équilibre</span>
          <div className="h-3 flex-1 overflow-hidden rounded-full bg-white/70 shadow-[inset_0_0_0_0.5px_rgba(29,26,43,0.08)]" role="meter" aria-label="Équilibre perdu">
            <div ref={jauge} className="h-full w-full origin-left rounded-full" style={{ transform: 'scaleX(0)', background: '#3CB179' }} />
          </div>
          <span ref={etatJauge} data-etat="bien" className="porte-signe grid h-6 w-6 shrink-0 place-items-center rounded-full bg-white/85" aria-hidden="true">
            <Check size={15} strokeWidth={3} className="bien text-[#1E7F50]" />
            <TriangleAlert size={15} strokeWidth={2.6} className="attention text-[#9A5B00]" />
            <OctagonAlert size={16} strokeWidth={2.6} className="danger text-[#C2262B]" />
          </span>
        </div>
        <div className="relative mt-3 h-6">
          <div className="absolute inset-x-3 top-[11px] h-[3px] rounded-full bg-white/80" />
          <img src="./art/maison-maison.webp" alt="" className="absolute -right-0.5 -top-1 h-7 w-7 object-contain" />
          <div className="absolute inset-x-3 top-0 h-6">
            {/* aussi large que le chemin : glisser de 40 %, c'est 40 % du chemin, sans rien remettre en page */}
            <div ref={repere} className="absolute inset-x-0 top-0 h-6 will-change-transform">
              <img src={`./art/${n.objet}.webp`} alt="" className="-ml-3 h-6 w-6 object-contain drop-shadow-sm" />
            </div>
          </div>
        </div>
      </div>

      {/* la scène */}
      <div ref={scene} className="relative min-h-0 flex-1 overflow-hidden">
        <div ref={ciel} className="pointer-events-none absolute inset-y-0 left-0 w-[300%] will-change-transform" aria-hidden>
          {[6, 30, 58, 84].map((x, i) => (
            <img key={x} src="./art/stickers/nuage.webp" alt="" className="absolute opacity-80" style={{ left: `${x / 3}%`, top: `${[16, 5, 22, 9][i]}%`, width: [62, 84, 54, 72][i] }} />
          ))}
        </div>
        {dims && (
          <div ref={loinDecor} className="pointer-events-none absolute left-0 w-[260%] will-change-transform" style={{ bottom: base * ech - 6, height: 150 }} aria-hidden>
            <svg viewBox="0 0 1300 150" preserveAspectRatio="none" className="h-full w-full">
              {[[90, 190, 96], [330, 150, 70], [560, 220, 118], [830, 170, 82], [1060, 210, 104], [1260, 140, 66]].map(([cx, rx, ry]) => (
                <ellipse key={cx} cx={cx} cy={150} rx={rx} ry={ry} fill={n.herbe} opacity={0.42} />
              ))}
            </svg>
          </div>
        )}
        <img src="./art/stickers/soleil.webp" alt="" className="pointer-events-none absolute right-5 top-2 w-[52px] opacity-90" />
        {dims && (
          <div key={idx} ref={monde} className="absolute bottom-0 left-0 h-0 w-0 will-change-transform" style={{ transformOrigin: '0 100%' }}>
            <Decor n={n} base={base} />
            <Sol n={n} base={base} />
            {/* les animaux qui viennent s'asseoir sur le chemin */}
            {n.zones.map((z: Zone, i) =>
              z.k === 'animal' ? (
                <div key={i} ref={(el) => { animaux.current[i] = el }} data-etat="non" className="porte-animal absolute" style={{ left: z.x - 25, bottom: base + sol(n, z.x).h - 6, width: 50 }}>
                  <span className="absolute -top-6 left-1/2 grid h-6 w-6 -translate-x-1/2 place-items-center rounded-full bg-white font-rond text-sous text-[#E5484D] shadow-carte">!</span>
                  <img src={`./art/pet-${passant(z.qui, mode.k === 'panda')}.webp`} alt="" draggable={false} className="block w-full" />
                </div>
              ) : null,
            )}
            {/* derrière : le porteur de gauche ; devant : celui de droite */}
            <div ref={elA} className="absolute bottom-0 left-0 will-change-transform" style={{ width: tA.l, transformOrigin: '50% 100%' }}>
              <div ref={bulleA} data-on="0" className="porte-alerte absolute -top-7 left-1/2 w-max -translate-x-1/2 rounded-full bg-white px-2.5 py-1 text-legende font-semibold text-[#E5484D] shadow-carte">Doucement !</div>
              <div className={bilan?.gagne ? 'porte-joie' : ''}>{tA.look && <Character look={tA.look} still className="block w-full" />}</div>
            </div>
            <div ref={elB} className="absolute bottom-0 left-0 will-change-transform" style={{ width: tB.l, transformOrigin: '50% 100%' }}>
              <div ref={bulleB} data-on="0" className="porte-alerte absolute -top-7 left-1/2 w-max -translate-x-1/2 rounded-full bg-white px-2.5 py-1 text-legende font-semibold text-[#E5484D] shadow-carte">Attends-moi !</div>
              <div ref={reve} data-on="0" className="porte-alerte absolute -top-12 left-1/2 flex w-max -translate-x-1/2 items-center gap-1 rounded-full bg-white px-2.5 py-1 text-legende font-semibold text-teinte-fonce shadow-carte">
                <img src="./art/stickers/papillon.webp" alt="" className="h-5 w-5" /> Oh, un papillon…
              </div>
              <div className={bilan?.gagne ? 'porte-joie' : ''} style={{ animationDelay: '0.12s' }}>
                {tB.look ? <Character look={tB.look} still className="block w-full" /> : <img src={debout().dessin} alt="" draggable={false} className="block w-full" />}
              </div>
            </div>
            <div
              ref={planche}
              className="absolute bottom-0 left-0 h-[10px] rounded-full will-change-transform"
              style={{ transformOrigin: '0 50%', background: 'linear-gradient(to bottom, #E2B983, #C99862)', boxShadow: 'inset 0 0 0 1px rgba(120,78,40,0.35), 0 3px 5px -2px rgba(29,26,43,0.35)' }}
            >
              <span className="absolute inset-x-2 top-1/2 block -translate-y-1/2 border-t border-dashed border-white/80" />
            </div>
            <img ref={objet} src={`./art/${n.objet}.webp`} alt="" draggable={false} className="absolute bottom-0 left-0 max-w-none select-none will-change-transform" style={{ width: n.taille, transformOrigin: '50% 100%' }} />
          </div>
        )}

        {phase === 'decompte' && (
          <div className="pointer-events-none absolute inset-0 grid place-items-center">
            <span key={compte} className="porte-compte font-rond text-[92px] leading-none text-white" style={{ textShadow: '0 6px 22px rgba(29,26,43,0.35)' }}>
              {compte || 'Partez !'}
            </span>
          </div>
        )}
      </div>

      {/* en bas : un bouton par porteur ; la partie finie, ils s'effacent (leur coin violet dépassait sous celui de la
          carte de fin, Elisa, 21 déc. : « soucis de contour ») */}
      <div className={`relative z-10 flex gap-3 px-4 pt-2 transition-opacity duration-200 ${phase === 'fin' ? 'pointer-events-none opacity-0' : ''}`} style={{ paddingBottom: 'calc(var(--sab) + 14px)' }}>
        {mode.k === 'ensemble' ? (
          <>
            {touche('a', gauche, ['#A98CF0', '#7C5CE0'], false)}
            {touche('b', droite, ['#FFB088', '#F0845C'], false)}
          </>
        ) : (
          touche(monCote, me, monCote === 'a' ? ['#A98CF0', '#7C5CE0'] : ['#FFB088', '#F0845C'], true)
        )}
      </div>

      {/* on attend l'autre */}
      {phase === 'attente' && autre && (
        <div data-sortie="carte" className="absolute inset-0 z-20 flex items-center justify-center bg-black/35 px-6 backdrop-blur-xs">
          <div className="anim-pop w-full max-w-[340px] rounded-[32px] bg-fond px-5 pb-5 pt-6 text-center shadow-[0_30px_80px_-20px_rgba(29,26,43,0.5)]">
            <span className="anim-bat mx-auto flex w-fit"><Avatar m={autre} size={76} /></span>
            <p className="mt-4 font-rond text-titre2">{sansReponse ? `${autre.display_name} ne répond pas` : hote ? `On attend ${autre.display_name}…` : `${autre.display_name} prépare la partie…`}</p>
            <p className="mt-1 text-sous text-brume">{sansReponse ? 'Vous pourrez réessayer plus tard, quand vous serez là en même temps.' : hote ? 'L’invitation s’affiche dans Nidoo sur son téléphone. La partie démarre dès qu’il ou elle arrive.' : 'Tu porteras devant, à droite. Ça commence dans un instant.'}</p>
            <Btn kind="gris" className="mt-5" onClick={onClose}>{sansReponse ? 'Fermer' : 'Annuler'}</Btn>
          </div>
        </div>
      )}
      {phase === 'parti' && (
        <div data-sortie="carte" className="absolute inset-0 z-20 flex items-center justify-center bg-black/35 px-6 backdrop-blur-xs">
          <div className="anim-pop w-full max-w-[340px] rounded-[32px] bg-fond px-5 pb-5 pt-6 text-center shadow-[0_30px_80px_-20px_rgba(29,26,43,0.5)]">
            <p className="font-rond text-titre2">{nomAutre} n’est plus là</p>
            <p className="mt-1 text-sous text-brume">La planche est trop lourde pour une seule personne. On réessaie plus tard ?</p>
            <Btn className="mt-5" onClick={autresJeux}>Voir les autres jeux</Btn>
          </div>
        </div>
      )}

      {/* la fin (Elisa, 21 déc. : « améliore l'UI UX ») : l'objet livré (ou renversé) en médaillon, avec les deux porteurs ;
          le titre et la phrase ; les étoiles ; le temps et le record côte à côte ; un conseil pour l'étoile suivante ; une
          seule grande action (la suite, ou réessayer), et « Rejouer » et « Quitter » plus discrets, côte à côte.
          Les confettis tombent derrière la carte, pas sur ses boutons. */}
      {phase === 'fin' && bilan && (
        <div data-sortie="feuille" className="absolute inset-0 z-20 flex items-end justify-center px-4" style={{ paddingBottom: 'calc(var(--sab) + 14px)' }}>
          {/* le voile vient en douceur : d'un coup, tout l'écran s'assombrissait (27 déc.) */}
          <div className="anim-fondu absolute inset-0 bg-black/30" aria-hidden="true" />
          {bilan.gagne && <Confettis derriere />}
          <div className="anim-monte relative z-10 w-full max-w-[420px] rounded-[32px] bg-fond px-5 pb-5 pt-14 text-center shadow-[0_30px_80px_-20px_rgba(29,26,43,0.5)]" role="status">
            {/* le médaillon : l'objet, et l'équipe en bas */}
            <div className="absolute -top-12 left-1/2 -translate-x-1/2">
              <div className={`grid h-[96px] w-[96px] place-items-center rounded-full shadow-[0_10px_24px_-8px_rgba(29,26,43,0.35)] ring-[5px] ring-fond ${bilan.gagne ? 'bg-[#FFF3D6]' : 'bg-[#FFE4E1]'}`}>
                <img src={`./art/${n.objet}.webp`} alt="" className="h-[62px] w-[62px] object-contain" style={bilan.gagne ? undefined : { transform: 'rotate(-28deg) translateY(4px)', filter: 'saturate(0.8)' }} />
              </div>
              <span className="absolute -bottom-1 -left-3 rounded-full ring-[3px] ring-fond"><Avatar m={me} size={34} /></span>
              <span className="absolute -bottom-1 -right-3 rounded-full ring-[3px] ring-fond">{autre ? <Avatar m={autre} size={34} /> : <TeteCompagnon taille={34} />}</span>
            </div>
            <p className="font-rond text-titre1 leading-tight">{bilan.titre}</p>
            <p className={`mx-auto mt-1 max-w-[320px] text-sous leading-snug text-brume [text-wrap:balance] ${bilan.gagne && suite >= 2 ? 'porte-secondaire' : ''}`}>{bilan.mot}</p>
            {bilan.gagne && suite >= 2 && <Serie n={suite} place="page" doux />}
            {bilan.gagne ? (
              <>
                <div className="mt-3 flex items-end justify-center gap-1.5" aria-label={`${bilan.e} étoile${bilan.e > 1 ? 's' : ''} sur 3`}>
                  {[1, 2, 3].map((i) => (
                    <Star key={i} size={i === 2 ? 50 : 40} strokeWidth={1.6} className={`anim-pop ${i === 2 ? '-translate-y-1.5' : ''}`} style={{ animationDelay: `${i * 0.16}s`, filter: i <= bilan.e ? 'drop-shadow(0 3px 6px rgba(224,154,26,0.35))' : undefined }} fill={i <= bilan.e ? '#F5B83D' : '#EEEAF6'} color={i <= bilan.e ? '#E09A1A' : '#D6D1E3'} />
                  ))}
                </div>
                {bilan.gain > 0 && (
                  <p className="anim-pop mx-auto mt-2 flex w-fit items-center gap-1.5 rounded-full bg-[#FFF3D6] px-3 py-1 text-note font-bold text-[#8A5A00]">
                    <img src="./art/picto-etoile.webp" alt="" className="h-[18px] w-[18px]" /> +{bilan.gain} étoile{bilan.gain > 1 ? 's' : ''} pour la maison
                  </p>
                )}
                {/* le temps et le record, côte à côte */}
                <div className="mt-3.5 grid grid-cols-2 gap-2">
                  <div className="rounded-[18px] bg-remplissage px-3 py-2 text-left">
                    <p className="flex items-center gap-1 text-mini font-semibold uppercase tracking-[0.04em] text-brume"><Timer size={13} strokeWidth={2.4} aria-hidden="true" /> Temps</p>
                    <p className="font-rond text-titre3 leading-tight text-encre">{enSecondes(bilan.temps)}</p>
                  </div>
                  <div className={`rounded-[18px] px-3 py-2 text-left ${bilan.record?.nouveau ? 'bg-[#FFF3D6]' : 'bg-remplissage'}`}>
                    <p className={`flex items-center gap-1 text-mini font-semibold uppercase tracking-[0.04em] ${bilan.record?.nouveau ? 'text-[#8A5A00]' : 'text-brume'}`}><Trophy size={13} strokeWidth={2.4} aria-hidden="true" /> {bilan.record?.nouveau ? 'Nouveau record' : 'Record'}</p>
                    <p className={`font-rond text-titre3 leading-tight ${bilan.record?.nouveau ? 'text-[#8A5A00]' : 'text-encre'}`}>{bilan.record?.nouveau ? 'Bravo !' : bilan.record ? enSecondes(bilan.record.t) : '—'}</p>
                  </div>
                </div>
                <p className={`${suite >= 2 ? 'porte-secondaire' : ''} mt-2.5 flex items-start justify-center gap-1.5 text-left text-note font-semibold ${bilan.e >= 3 ? 'text-[#2F7D4E]' : 'text-teinte-fonce'}`}>
                  {bilan.e < 3 && <Lightbulb size={16} strokeWidth={2.4} className="mt-px shrink-0" aria-hidden="true" />}
                  <span>{etoileSuivante(bilan.e, n)}</span>
                </p>
              </>
            ) : (
              // c'est tombé : jusqu'où on est allés, sur le chemin de la maison
              <div className="mx-auto mt-3.5 max-w-[320px]">
                <div className="flex items-center justify-between text-mini font-semibold text-brume">
                  <span>Départ</span><span>{Math.round(bilan.chemin * 100)} % du chemin</span><span>Maison</span>
                </div>
                <div className="relative mt-1 h-2.5 overflow-hidden rounded-full bg-remplissage">
                  <span className="absolute inset-y-0 left-0 rounded-full bg-[#F58B5C]" style={{ width: `${Math.max(4, bilan.chemin * 100)}%` }} />
                </div>
                {bilan.record && <p className="mt-2 text-note text-brume">Ton record sur ce niveau : {enSecondes(bilan.record.t)}</p>}
              </div>
            )}
            {direct && !hote && !fictif ? (
              <p className="mt-4 text-sous text-brume">{nomAutre} choisit la suite…</p>
            ) : (
              <div className="mt-4 flex flex-col gap-2">
                {bilan.gagne && suivant !== null ? (
                  <Btn onClick={() => rejouer(suivant)}>Niveau suivant · {NIVEAUX[suivant].nom} <ArrowRight size={18} strokeWidth={2.6} aria-hidden="true" /></Btn>
                ) : (
                  <Btn onClick={() => rejouer(idx)}><RotateCcw size={18} strokeWidth={2.4} aria-hidden="true" /> {bilan.gagne ? 'Rejouer ce niveau' : 'Réessayer'}</Btn>
                )}
                {bilan.gagne && suivant !== null && (
                  <Btn kind="teinte" onClick={() => rejouer(idx)}><RotateCcw size={17} strokeWidth={2.4} aria-hidden="true" /> Rejouer</Btn>
                )}
              </div>
            )}
            <AutresJeux ouvrir={autresJeux} />
          </div>
        </div>
      )}
    </div>
    {sortie.question}
    </>
  )
}

// ───────── Le choix : avec qui, où, quel niveau ─────────

type PorteGardee = { avec: string | null; niveau: number }

export function PortePage({ onClose, repris = false }: { onClose: () => void; /** l'appli est repartie de zéro : le niveau qu'on jouait repart du 3, 2, 1 (lib/repriseJeu.ts) */ repris?: boolean }) {
  const { state, api, reload, toast } = useHome()
  const { me, members, family } = state
  // seulement ceux qui ont Nidoo sur leur téléphone, comme dans tous les jeux (Elisa, 25 déc.)
  const autres = members.filter((m) => m.user_id && m.id !== me.id)
  const [avec, setAvec] = useState<string>('panda')
  const [ou, setOu] = useState<'ici' | 'direct'>('ici')
  const [records, setRecords] = useState<Records>(() => lireRecords(me.id))
  // Les records du compte : on prend le meilleur des deux, et ce que l'appareil a de mieux part sur le compte
  // (les livraisons faites avant, ou sans réseau, comptent alors pour la maison).
  useEffect(() => {
    let vivant = true
    void (async () => {
      try {
        let compte = await api.porteRecords(family.id, me.id)
        const ici = lireRecords(me.id)
        let gain = 0
        for (let i = 0; i < NIVEAUX.length; i++) {
          if (!ici[i] || !mieux(ici[i], compte[i])) continue
          try {
            gain += (await api.porteFini(family.id, i, ici[i].e, Math.max(5, ici[i].t))).gain
          } catch {
            break
          }
        }
        if (gain) {
          compte = await api.porteRecords(family.id, me.id)
          toast(`+${gain} étoile${gain > 1 ? 's' : ''} pour la maison : vos livraisons comptent.`)
          void reload().catch(() => undefined)
        }
        const tout = fusion(ici, compte)
        ecrireRecords(me.id, tout)
        if (vivant) setRecords(tout)
      } catch {
        /* pas de réseau : on garde la copie de l'appareil */
      }
    })()
    return () => {
      vivant = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const [partie, setPartie] = useState<{ mode: ModePorte; niveau: number } | null>(() => {
    const g = repris ? duelGarde<PorteGardee>('porte') : null
    if (!g || !NIVEAUX[g.niveau]) return null
    const m = g.avec ? members.find((x) => x.id === g.avec) : null
    return g.avec && !m ? null : { mode: m ? { k: 'ensemble', avec: m } : { k: 'panda' }, niveau: g.niveau }
  })
  // (chacun sur son téléphone, l'autre n'attend pas : on revient sur la page du jeu)
  const garderNiveau = (niveau: number) => partie && partie.mode.k !== 'direct' && garderDuel('porte', { avec: partie.mode.k === 'ensemble' ? partie.mode.avec.id : null, niveau } satisfies PorteGardee)
  useEffect(() => {
    if (partie) garderNiveau(partie.niveau)
    else garderDuel('porte', null)
  }, [partie]) // eslint-disable-line react-hooks/exhaustive-deps
  const [occupe, setOccupe] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)
  const proche = autres.find((m) => m.id === avec) ?? null
  // le niveau proposé par le bouton : le premier pas encore réussi, sinon le dernier
  const proposition = Math.max(0, NIVEAUX.findIndex((_, i) => !records[i]) === -1 ? NIVEAUX.length - 1 : NIVEAUX.findIndex((_, i) => !records[i]))
  // celui que je choisis à la place ; un niveau réussi, et la page propose le suivant
  const [choisi, setNiveau] = useState<number | null>(null)
  useEffect(() => setNiveau(null), [proposition])
  const niveau = choisi ?? proposition

  const jouerNiveau = async (i: number) => {
    if (occupe) return
    tap()
    setErreur(null)
    if (!proche) return setPartie({ mode: { k: 'panda' }, niveau: i })
    if (ou === 'ici') return setPartie({ mode: { k: 'ensemble', avec: proche }, niveau: i })
    setOccupe(true)
    try {
      const session = await api.inviteLive(family.id, me.id, proche.id, 'porte')
      setPartie({ mode: { k: 'direct', avec: proche, session, hote: true }, niveau: i })
    } catch {
      setErreur(`Impossible de prévenir ${proche.display_name}. Vérifie ta connexion et réessaie.`)
    } finally {
      setOccupe(false)
    }
  }

  const choix = (id: string, label: string, image: ReactNode) => (
    <button key={id} type="button" aria-pressed={avec === id} onClick={() => { select(); setAvec(id) }} className={`choix-perso presse flex ${placePrenom(label, 'w-[70px]', 'w-max min-w-[70px] max-w-[100px]')} shrink-0 flex-col items-center gap-1`}>
      <span className="rond-perso">{image}</span>
      <span className={`prenom-2 text-sous ${avec === id ? 'font-semibold text-teinte-fonce' : ''}`}>{label}</span>
    </button>
  )

  return (
    <>
      {/* tout tient dans l'écran, dans l'ordre où on décide (la revue design du 26 déc. : le bouton « Jouer » arrivait avant le
          choix du niveau, et la règle était écrite trois fois) : la règle, avec qui, quel niveau, et le bouton en bas */}
      <Page title="On porte !" onClose={onClose} trailing={<CompteurEtoiles />}>
        <div className="groupe mx-4 p-3.5 shadow-carte">
          <div className="flex items-center gap-4">
            <span className="grid h-[76px] w-[76px] shrink-0 place-items-center rounded-[18px] bg-[#FDEBEF] max-[359px]:hidden"><img src="./art/jeu-porte.webp" alt="" className="h-[62px] w-[62px] object-contain" /></span>
            <div className="min-w-0 flex-1">
              <p className="text-corps font-semibold leading-snug">Ramenez l’objet fragile à la maison, sans le faire tomber.</p>
              <p className="mt-1 text-note text-brume">Garde le doigt posé pour marcher, lève-le pour t’arrêter.</p>
            </div>
          </div>
        </div>

        <h2 className="mt-6 text-center font-rond text-titre3">Avec qui ?</h2>
        <Rangee ecart={16} choisi={proche ? proche.id : 'panda'} className="rangee-persos mt-1 px-5">
          {choix('panda', compagnonJeu().nom, <TeteCompagnon taille={58} />)}
          {autres.map((m) => choix(m.id, m.display_name, <Avatar m={m} size={58} />))}
        </Rangee>
        <Repli ferme={!proche}>
          <div className="mx-4 grid grid-cols-2 gap-2.5 px-0.5 pb-1 pt-3">
            {(
              [
                ['ici', 'Même téléphone', 'Un pouce chacun', UsersRound],
                ['direct', 'Chacun le sien', 'En direct, à distance', Smartphone],
              ] as const
            ).map(([k, titre, sous, Icone]) => (
              <button
                key={k}
                type="button"
                aria-pressed={ou === k}
                tabIndex={proche ? undefined : -1}
                onClick={() => { select(); setOu(k) }}
                className={`presse groupe flex items-center gap-2.5 px-3 py-3 text-left shadow-carte ${ou === k ? 'ring-2 ring-teinte' : ''}`}
              >
                <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full max-[359px]:hidden ${ou === k ? 'bg-teinte-doux text-teinte-fonce' : 'bg-remplissage text-brume'}`}><Icone size={18} strokeWidth={2.3} aria-hidden="true" /></span>
                <span className="min-w-0">
                  <span className="block text-sous font-semibold leading-tight">{titre}</span>
                  <span className="mt-0.5 block text-mini leading-tight text-brume">{sous}</span>
                </span>
              </button>
            ))}
          </div>
        </Repli>
        {erreur && <p role="alert" className="mx-5 mt-2 text-center text-note font-semibold text-[#C2362F]">{erreur}</p>}

        <div className="mx-5 mt-6 flex items-baseline justify-between gap-3">
          <h2 className="font-rond text-titre3">Niveau {niveau + 1}</h2>
          <p className="min-w-0 truncate text-sous text-brume" aria-live="polite">{NIVEAUX[niveau].nom}</p>
        </div>
        <div className="mx-4 mt-2.5 grid grid-cols-4 gap-2" role="group" aria-label="Le niveau">
          {NIVEAUX.map((n, i) => {
            const ouvert = i === 0 || !!records[i - 1]
            const r = records[i]
            return (
              <button
                key={n.nom}
                type="button"
                disabled={!ouvert || occupe}
                aria-pressed={niveau === i}
                onClick={() => { select(); setNiveau(i) }}
                aria-label={ouvert ? `Niveau ${i + 1} : ${n.nom}${r ? `, ${r.e} étoile${r.e > 1 ? 's' : ''} sur 3` : ''}` : `Niveau ${i + 1} : à débloquer en finissant le précédent`}
                className="porte-niveau presse"
              >
                {/* fermé, on devine déjà ce qu'il y aura à porter */}
                <span className="porte-niveau-art" style={{ background: ouvert ? `linear-gradient(to bottom, ${n.ciel[0]}, ${n.ciel[1]})` : undefined }}>
                  <img src={`./art/${n.objet}.webp`} alt="" />
                  {!ouvert && <span className="porte-niveau-cadenas" aria-hidden="true"><Lock size={12} strokeWidth={2.6} /></span>}
                </span>
                <span className="flex gap-px" aria-hidden="true">
                  {ouvert ? [1, 2, 3].map((k) => (
                    <Star key={k} size={13} strokeWidth={1.8} fill={r && k <= r.e ? '#F5B83D' : 'transparent'} color={r && k <= r.e ? '#E09A1A' : '#B9B3CA'} />
                  )) : <span className="text-mini font-bold leading-[13px] text-brume">{i + 1}</span>}
                </span>
              </button>
            )
          })}
        </div>

        <div className="porte-bas">
          <Btn disabled={occupe} onClick={() => void jouerNiveau(niveau)}>{occupe ? 'Un instant…' : proche && ou === 'direct' ? `Inviter ${proche.display_name}` : `Jouer avec ${proche ? proche.display_name : compagnonJeu().nom}`}</Btn>
        </div>
      </Page>
      {partie && <PorteJeu key={`${partie.mode.k}-${partie.niveau}-${'session' in partie.mode ? partie.mode.session : ''}`} mode={partie.mode} niveau={partie.niveau} onClose={() => setPartie(null)} autresJeux={onClose} onNiveau={garderNiveau} onRecords={setRecords} />}
    </>
  )
}

/** La tuile du jeu, dans « Jouer ensemble ». */
export function PorteTuile({ onOpen, joueurs }: { onOpen: () => void; joueurs?: Joueurs }) {
  return <GameTile kind="porte" art="jeu-porte" name="On porte !" hint="Marcher ensemble" joueurs={joueurs} onClick={() => (tap(), onOpen())} />
}
