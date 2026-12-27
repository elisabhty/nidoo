import { RotateCcw, RotateCw } from 'lucide-react'
import { elideDe } from '../lib/elision'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { animationsCalmes } from '../lib/fete'
import { select, tap } from '../lib/haptic'
import { PANDA, type PieceTour, type TourState } from '../lib/parties'
import { compagnonJeu } from '../lib/compagnonJeu'
import { TeteCompagnon } from './teteCompagnon'
import { langue } from '../langues/parole'
import { jouer } from '../lib/sons'
import { BORD, contour, FORMES, hauteurDeDepart, LIGNE_CHUTE, Monde, SOCLE, type Piece } from '../lib/tour'
import type { Member, Partie } from '../lib/types'

// La tour : on glisse la forme reçue, on la tourne, on la lâche. La physique tourne ici, dans le téléphone de
// celui qui joue ; une fois tout calmé (ou tombé), la tour posée part à la base.

type Props = { p: Partie; me: string; members?: Member[]; busy: boolean; act: (a: Record<string, unknown>) => Promise<Record<string, unknown> | null> }

const RAYON_MAX = Math.max(...FORMES.flatMap((f) => f.pts.map(([x, y]) => Math.hypot(x, y))))
const PAS_ANGLE = Math.PI / 4
/** Jusqu'où la vue s'élargit pour suivre une pièce : un peu plus que le bord, et le bas du socle. */
const LARGEUR_VUE = BORD + RAYON_MAX + 30
const BAS_VUE = LIGNE_CHUTE + RAYON_MAX
const nomDe = (members: Member[], id: string | undefined, me: string) => (id === PANDA ? compagnonJeu().nom : id === me ? 'Toi' : (members.find((m) => m.id === id)?.display_name ?? 'Un proche'))
/** « de Mamie », « de toi », « de Biscuit » (le compagnon de la famille) */
const deQui = (members: Member[], id: string | undefined, me: string) => (id === PANDA ? elideDe(compagnonJeu().nom) : id === me ? 'de toi' : elideDe(nomDe(members, id, me)))

type Trace = { k: number; pts: { x: number; y: number }[]; dort?: boolean }

/** Une pièce en feutrine : sa couleur, un bord plus foncé et une couture en pointillés. */
function dessinerPiece(ctx: CanvasRenderingContext2D, t: Trace, s: number, ox: number, oy: number, opts: { fantome?: boolean; lueur?: boolean } = {}) {
  const f = FORMES[t.k] ?? FORMES[0]
  const pts = t.pts.map((v) => ({ x: ox + v.x * s, y: oy + v.y * s }))
  const cx = pts.reduce((a, v) => a + v.x, 0) / pts.length
  const cy = pts.reduce((a, v) => a + v.y, 0) / pts.length
  const chemin = (k = 1) => {
    ctx.beginPath()
    pts.forEach((v, i) => {
      const x = cx + (v.x - cx) * k
      const y = cy + (v.y - cy) * k
      if (i) ctx.lineTo(x, y)
      else ctx.moveTo(x, y)
    })
    ctx.closePath()
  }
  ctx.save()
  if (opts.fantome) ctx.globalAlpha = 0.92
  if (opts.lueur) {
    ctx.shadowColor = 'rgba(255, 201, 77, 0.95)'
    ctx.shadowBlur = 16 * s
  } else {
    ctx.shadowColor = 'rgba(60, 40, 120, 0.22)'
    ctx.shadowBlur = 6 * s
    ctx.shadowOffsetY = 3 * s
  }
  chemin()
  const haut = Math.min(...pts.map((v) => v.y))
  const bas = Math.max(...pts.map((v) => v.y))
  const g = ctx.createLinearGradient(0, haut, 0, bas)
  g.addColorStop(0, f.couleur)
  g.addColorStop(1, f.fonce + 'D0')
  ctx.fillStyle = g
  ctx.fill()
  ctx.shadowColor = 'transparent'
  ctx.lineJoin = 'round'
  ctx.lineWidth = 2 * s
  ctx.strokeStyle = f.fonce
  ctx.stroke()
  // la couture
  const r = Math.max(...pts.map((v) => Math.hypot(v.x - cx, v.y - cy)))
  chemin(Math.max(0.5, 1 - (6 * s) / r))
  ctx.setLineDash([3.5 * s, 3 * s])
  ctx.lineWidth = 1.4 * s
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)'
  ctx.stroke()
  ctx.restore()
}

/** Une feuille de dessin hors de l'écran, à la taille voulue (vidée). */
function feuilleDe(c: HTMLCanvasElement | null, l: number, h: number): HTMLCanvasElement {
  const f = c ?? document.createElement('canvas')
  if (f.width !== l || f.height !== h) {
    f.width = l
    f.height = h
  } else f.getContext('2d')?.clearRect(0, 0, l, h)
  return f
}

/** Le ciel, deux nuages et deux collines : la tour n'est pas posée dans le vide. */
function dessinerCiel(ctx: CanvasRenderingContext2D, largeur: number, hauteur: number) {
  const ciel = ctx.createLinearGradient(0, 0, 0, hauteur)
  ciel.addColorStop(0, '#EAE3FF')
  ciel.addColorStop(1, '#FFF4EA')
  ctx.fillStyle = ciel
  ctx.fillRect(0, 0, largeur, hauteur)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)'
  for (const [nx, ny, r] of [[0.2, 0.3, 15], [0.8, 0.19, 19]] as const) {
    ctx.beginPath()
    for (const [dx, dy, k] of [[-1.25, 0.25, 0.75], [0, 0, 1.1], [1.25, 0.3, 0.8]] as const) {
      ctx.moveTo(largeur * nx + dx * r + r * k, hauteur * ny + dy * r)
      ctx.arc(largeur * nx + dx * r, hauteur * ny + dy * r, r * k, 0, Math.PI * 2)
    }
    ctx.fill()
  }
  for (const [couleur, h, sens] of [['#DDF0D3', 46, 1], ['#C6E5B8', 27, -1]] as const) {
    ctx.fillStyle = couleur
    ctx.beginPath()
    ctx.moveTo(0, hauteur)
    ctx.lineTo(0, hauteur - h * (sens > 0 ? 0.55 : 1))
    ctx.quadraticCurveTo(largeur * 0.5, hauteur - h * 1.5, largeur, hauteur - h * (sens > 0 ? 1 : 0.5))
    ctx.lineTo(largeur, hauteur)
    ctx.closePath()
    ctx.fill()
  }
}

/** Les repères de hauteur, tous les 100, et le socle sur son pied. */
function dessinerSocle(ctx: CanvasRenderingContext2D, largeur: number, hauteur: number, s: number, ox: number, oy: number) {
  ctx.save()
  ctx.strokeStyle = 'rgba(112, 80, 213, 0.13)'
  ctx.fillStyle = 'rgba(102, 70, 204, 0.45)'
  ctx.font = `700 ${11}px Nunito, system-ui, sans-serif`
  ctx.setLineDash([4, 6])
  ctx.textAlign = 'right'
  for (let h = 100; h < 6000; h += 100) {
    const y = oy - h * s
    if (y < -10 || y > hauteur) continue
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(largeur, y)
    ctx.stroke()
    ctx.fillText(`${h / 10} cm`, largeur - 8, y - 4)
  }
  ctx.restore()
  const sl = SOCLE.largeur * s
  const se = SOCLE.epaisseur * s
  ctx.save()
  ctx.fillStyle = '#B98C63'
  ctx.fillRect(ox - sl * 0.18, oy + se - 2, sl * 0.36, hauteur)
  ctx.shadowColor = 'rgba(60, 40, 120, 0.25)'
  ctx.shadowBlur = 8
  ctx.shadowOffsetY = 3
  ctx.fillStyle = '#D9AE82'
  ctx.beginPath()
  ctx.roundRect(ox - sl / 2, oy, sl, se, 9 * s)
  ctx.fill()
  ctx.shadowColor = 'transparent'
  ctx.setLineDash([4 * s, 3.5 * s])
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)'
  ctx.lineWidth = 1.4 * s
  ctx.beginPath()
  ctx.roundRect(ox - sl / 2 + 5 * s, oy + 5 * s, sl - 10 * s, se - 10 * s, 6 * s)
  ctx.stroke()
  ctx.restore()
}

/** Toute la place qui reste entre les joueurs et les boutons. */
const PLEINE = 'clamp(190px, min(135vw, calc(var(--libre, 100svh) - 392px)), 540px)'

export function TourJeu({ p, me, members = [], busy, act }: Props) {
  const s0 = p.state as TourState
  const pieces = useMemo(() => s0.pieces ?? [], [s0.pieces])
  const aMoi = p.status === 'en_cours' && p.turn === me
  const canvas = useRef<HTMLCanvasElement>(null)
  const boite = useRef<HTMLDivElement>(null)
  const [largeur, setLargeur] = useState(358)
  const [hauteur, setHauteur] = useState(330)
  /** la feuille garde sa taille quand la carte de fin arrive et que la scène rapetisse : la refaire à chaque image la vidait un
   *  instant sur l'iPhone, et la tour clignotait (Elisa, 27 déc. : « quand le bravo est arrivé, ça a flashé »). Posée en bas
   *  de la scène, elle suit d'elle-même ; seul un bout de ciel sort par le haut. */
  const feuille = useRef({ l: 0, h: 0 })
  /** la hauteur de la scène en pleine partie, connue même quand elle est rapetissée : la feuille est taillée une fois pour toutes */
  const pleine = useRef<HTMLElement>(null)
  /** la tour d'avant s'efface, le temps que la suivante commence (la revanche) */
  const derniere = useRef<{ traces: { k: number; pts: { x: number; y: number }[] }[]; partie: string }>({ traces: [], partie: p.id })
  const adieu = useRef<{ traces: { k: number; pts: { x: number; y: number }[] }[]; t0: number } | null>(null)
  const echelle = useRef(1)
  const cadrage = useRef<{ s: number; oy: number; t: number } | null>(null)
  const horloge = useRef({ t: 0, reste: 0 })
  // ce qui ne bouge pas (le ciel ; le socle et les pièces posées) est dessiné une fois, à part : à chaque image, on ne
  // redessine que la pièce qu'on tient ou celles qui tombent (Elisa, 26 déc. : « et la fluidité des jeux ? »)
  const ciel = useRef<{ c: HTMLCanvasElement; cle: string } | null>(null)
  const fixe = useRef<{ c: HTMLCanvasElement; cle: string } | null>(null)
  const sommet = useMemo(() => new Monde(pieces).sommet(), [pieces])
  const depart = hauteurDeDepart(sommet)
  const [x, setX] = useState(0)
  const [angle, setAngle] = useState(0)
  const [phase, setPhase] = useState<'vise' | 'chute' | 'envoi'>('vise')
  const [tombe, setTombe] = useState(false)
  const monde = useRef<Monde | null>(null)
  const glisse = useRef<{ id: number; dx: number } | null>(null)
  const arrivee = useRef<{ i: number; t0: number } | null>(null)
  const enChute = useRef(false)
  // le panda joue par ce téléphone quand c'est son tour (un des joueurs regarde la partie)
  const pourPanda = useRef(false)
  const tourPanda = p.status === 'en_cours' && p.turn === PANDA && p.players.includes(me)
  const chute = useRef<number | null>(null)

  // en partant, l'iPhone récupère tout de suite la mémoire de ces deux feuilles
  useEffect(() => () => {
    for (const f of [ciel, fixe]) {
      if (f.current) f.current.c.width = f.current.c.height = 0
      f.current = null
    }
  }, [])

  // la largeur réelle de l'écran
  useEffect(() => {
    const el = boite.current
    if (!el) return
    const mesurer = () => {
      setLargeur(el.clientWidth)
      setHauteur(el.clientHeight)
    }
    const ro = new ResizeObserver(mesurer)
    ro.observe(el)
    mesurer()
    return () => ro.disconnect()
  }, [])

  // une nouvelle tour (le coup d'un proche) : on repart du début, et la dernière pièce arrive en tombant
  const cle = `${p.id}:${pieces.length}:${p.status}`
  const vu = useRef<string>('')
  // (avant que ça s'affiche : sinon, une image de l'ancienne tour avec la nouvelle partie)
  useLayoutEffect(() => {
    if (vu.current === cle) return
    const premier = !vu.current
    if (!premier && derniere.current.partie !== p.id && !animationsCalmes()) adieu.current = { traces: derniere.current.traces, t0: 0 }
    derniere.current.partie = p.id
    vu.current = cle
    horloge.current = { t: 0, reste: 0 }
    monde.current = null
    enChute.current = false
    chute.current = null
    const pandaVu = pourPanda.current
    pourPanda.current = false
    arrivee.current = null
    setPhase('vise')
    setTombe(!!s0.tombe)
    setX(0)
    setAngle(0)
    if (pieces.length && s0.dernier && s0.dernier !== me && !(s0.dernier === PANDA && pandaVu) && !s0.tombe) arrivee.current = { i: pieces.length - 1, t0: performance.now() + (premier ? 250 : 0) }
  }, [cle, pieces.length, s0.dernier, s0.tombe, me, p.id])

  // ── le dessin ──
  const dessiner = (now: number) => {
    const c = canvas.current
    if (!c) return false
    const ctx = c.getContext('2d')
    if (!ctx) return false
    const dpr = window.devicePixelRatio || 1
    const T = feuille.current
    const grande = Math.max(hauteur, pleine.current?.offsetHeight ?? 0)
    if (T.l !== largeur || grande > T.h) {
      T.l = largeur
      T.h = grande
      c.width = Math.round(largeur * dpr)
      c.height = Math.round(grande * dpr)
      c.style.height = `${grande}px`
    }
    const H = T.h
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    // Un même repère pour la visée tactile, le socle et les pièces en mouvement.
    const m = monde.current
    let anime = false
    let brillante = -1
    const traces = m?.contours() ?? pieces.map((q, i) => {
      let piece: Piece = q
      const ar = arrivee.current
      if (ar?.i === i) {
        const age = now - ar.t0
        const t = Math.min(1, Math.max(0, age / 520))
        piece = { ...q, y: q.y - 190 * (1 - t * t) }
        if (age < 1900) {
          anime = true
          if (t === 1) brillante = i
        } else arrivee.current = null
      }
      return { k: q.k, pts: contour(piece), dort: ar?.i !== i }
    })
    derniere.current.traces = traces
    let demiLargeur = BORD + RAYON_MAX
    let haut = depart - RAYON_MAX
    let bas = SOCLE.epaisseur + 12
    for (const trace of traces) {
      for (const pt of trace.pts) {
        // une pièce qui tombe à côté sort par le bas : la vue ne recule plus jusqu'à elle (la tour finissait minuscule,
        // en haut d'un poteau)
        demiLargeur = Math.max(demiLargeur, Math.min(Math.abs(pt.x), LARGEUR_VUE))
        haut = Math.min(haut, pt.y)
        bas = Math.max(bas, Math.min(pt.y, BAS_VUE))
      }
    }
    const cible = Math.min((largeur - 20) / (2 * demiLargeur), (hauteur - 24) / (bas - haut))
    if (cible <= 0) return false
    const avant = cadrage.current
    const progression = avant ? 1 - Math.exp(-Math.min(32, now - avant.t) / 105) : 1
    const s = avant && Math.abs(cible - avant.s) > 0.0005 ? avant.s + (cible - avant.s) * progression : cible
    const origine = H - 12 - bas * s
    const oy = avant && Math.abs(origine - avant.oy) > 0.15 ? avant.oy + (origine - avant.oy) * progression : origine
    cadrage.current = { s, oy, t: now }
    anime ||= s !== cible || oy !== origine
    echelle.current = s
    const ox = largeur / 2

    // le ciel, une fois pour toutes
    const cleCiel = `${c.width}:${c.height}:${dpr}`
    if (ciel.current?.cle !== cleCiel) {
      const f = feuilleDe(ciel.current?.c ?? null, c.width, c.height)
      const x2 = f.getContext('2d')
      if (!x2) return false
      x2.setTransform(dpr, 0, 0, dpr, 0, 0)
      dessinerCiel(x2, largeur, H)
      ciel.current = { c: f, cle: cleCiel }
    }
    const calque = (f: HTMLCanvasElement) => ctx.drawImage(f, 0, 0, largeur, H)
    calque(ciel.current.c)
    // le socle et les pièces qui dorment : redessinés seulement si l'une d'elles se réveille, ou pendant que la vue s'ajuste
    if (s !== cible || oy !== origine) {
      dessinerSocle(ctx, largeur, H, s, ox, oy)
      for (const t of traces) if (t.dort) dessinerPiece(ctx, t, s, ox, oy)
      if (fixe.current) fixe.current.cle = ''
    } else {
      const cleFixe = `${cleCiel}:${s}:${oy}:${traces.map((t, i) => (t.dort ? `${i},${t.k},${t.pts[0].x.toFixed(2)},${t.pts[0].y.toFixed(2)}` : '')).join(';')}`
      if (fixe.current?.cle !== cleFixe) {
        const f = feuilleDe(fixe.current?.c ?? null, c.width, c.height)
        const x2 = f.getContext('2d')
        if (!x2) return false
        x2.setTransform(dpr, 0, 0, dpr, 0, 0)
        dessinerSocle(x2, largeur, H, s, ox, oy)
        for (const t of traces) if (t.dort) dessinerPiece(x2, t, s, ox, oy)
        fixe.current = { c: f, cle: cleFixe }
      }
      calque(fixe.current.c)
    }

    // la tour d'avant s'efface en se tassant un peu
    const part = adieu.current
    if (part) {
      part.t0 ||= now
      const t = Math.min(1, (now - part.t0) / 260)
      if (t < 1) {
        anime = true
        ctx.save()
        ctx.globalAlpha = 1 - t
        for (const q of part.traces) dessinerPiece(ctx, q, s, ox, oy + 26 * t * t)
        ctx.restore()
      } else adieu.current = null
    }

    // les pièces qui bougent
    traces.forEach((trace, i) => { if (!trace.dort) dessinerPiece(ctx, trace, s, ox, oy, { lueur: i === brillante }) })

    // la pièce à lâcher, et son fil d'aplomb
    if (aMoi && phase === 'vise') {
      const pv: Piece = { k: s0.prochaine, x, y: depart, a: angle }
      const xs = ox + x * s
      ctx.save()
      ctx.setLineDash([3, 5])
      ctx.strokeStyle = 'rgba(102, 70, 204, 0.45)'
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.moveTo(xs, oy + depart * s)
      ctx.lineTo(xs, H)
      ctx.stroke()
      ctx.restore()
      dessinerPiece(ctx, { k: pv.k, pts: contour(pv) }, s, ox, oy, { fantome: true })
    }
    return anime
  }

  // on redessine à chaque changement, et tant que quelque chose bouge
  useEffect(() => {
    let raf = 0
    const boucle = (now: number) => {
      const m = monde.current
      if (enChute.current && m) {
        const h = horloge.current
        h.reste += h.t ? Math.min(64, now - h.t) : 1000 / 60
        h.t = now
        while (h.reste >= 1000 / 60) {
          m.pas()
          h.reste -= 1000 / 60
        }
        if (chute.current === null && m.tombees().length > 0) {
          // patatras : on laisse encore tomber un peu, pour voir
          chute.current = m.temps
          setTombe(true)
          jouer('jouet', 0.6)
        }
        // la tour est tombée : on attend que les pièces en l'air soient sorties par le bas et que le reste se pose, sans
        // dépasser quelques secondes (elles restaient figées en plein vol)
        const depuis = chute.current === null ? 0 : m.temps - chute.current
        const enLAir = m.corps.some((q) => q.y > LIGNE_CHUTE && q.y < BAS_VUE + RAYON_MAX)
        const fini = chute.current !== null ? depuis > 4.5 || (depuis > 1.4 && !enLAir && m.calme()) : m.calme()
        if (fini || m.temps > 14) {
          enChute.current = false
          setPhase('envoi')
        }
      }
      const encore = dessiner(now)
      if (enChute.current || encore || glisse.current) raf = requestAnimationFrame(boucle)
    }
    raf = requestAnimationFrame(boucle)
    return () => cancelAnimationFrame(raf)
  }) // eslint-disable-line react-hooks/exhaustive-deps

  // tout s'est calmé (ou la tour est tombée) : on envoie la tour posée
  useEffect(() => {
    if (phase !== 'envoi' || !monde.current) return
    const m = monde.current
    const tomb = m.tombees().length > 0
    void act({ t: 'pose', k: s0.prochaine, tas: m.etat().map((q) => [q.x, q.y, q.a]), tombe: tomb, ...(pourPanda.current ? { pour: 'panda' } : {}) }).then((r) => {
      if (!r) {
        // pas envoyé (réseau) : on peut réessayer
        monde.current = null
        chute.current = null
        pourPanda.current = false
        setTombe(false)
        setPhase('vise')
      }
    })
  }, [phase]) // eslint-disable-line react-hooks/exhaustive-deps

  // au tour du panda : il réfléchit un instant, puis lâche sa pièce sous nos yeux
  useEffect(() => {
    if (!tourPanda || phase !== 'vise' || pourPanda.current) return
    // Les essais physiques du panda peuvent être longs sur mobile.
    let piece: Piece | null = null
    let pret = false
    let actif = true
    const lancer = () => {
      if (!actif || !pret || !piece || monde.current) return
      pourPanda.current = true
      const m = new Monde(pieces)
      m.ajouter(piece)
      monde.current = m
      chute.current = null
      enChute.current = true
      setPhase('chute')
    }
    const secours = () => {
      piece = { k: s0.prochaine, x: 0, y: depart, a: 0 }
      lancer()
    }
    let worker: Worker | undefined
    try {
      worker = new Worker(new URL('../lib/tourPanda.worker.ts', import.meta.url), { type: 'module' })
      worker.onmessage = (e: MessageEvent<Piece>) => { piece = e.data; lancer() }
      worker.onerror = secours
      worker.postMessage({ pieces, prochaine: s0.prochaine })
    } catch { secours() }
    const t = window.setTimeout(() => { pret = true; lancer() }, 1300)
    return () => {
      actif = false
      window.clearTimeout(t)
      worker?.terminate()
    }
  }, [tourPanda, phase, cle]) // eslint-disable-line react-hooks/exhaustive-deps

  const lacher = () => {
    if (!aMoi || phase !== 'vise' || busy) return
    tap()
    const m = new Monde(pieces)
    m.ajouter({ k: s0.prochaine, x, y: depart, a: angle })
    monde.current = m
    chute.current = null
    enChute.current = true
    setPhase('chute')
  }
  const tourner = (sens: 1 | -1) => {
    select()
    setAngle((a) => a + sens * PAS_ANGLE)
  }

  // glisser la pièce du doigt, n'importe où sur la scène
  const versMonde = (clientX: number) => {
    const r = canvas.current!.getBoundingClientRect()
    return (clientX - r.left - largeur / 2) / echelle.current
  }
  const borne = (v: number) => Math.max(-BORD, Math.min(BORD, v))

  const forme = FORMES[s0.prochaine] ?? FORMES[0]
  const posees = pieces.filter((q) => q.y < LIGNE_CHUTE).length
  const haut = Math.max(0, Math.round(-sommet / 10))
  const dernier = pieces.length ? (pieces[pieces.length - 1] as PieceTour) : null

  return (
    <div>
      {/* toujours la même hauteur, d'un tour à l'autre : la tour ne descend plus (Elisa, 21 déc. : « le cadre est en haut,
          après il est en bas, ça saute ») */}
      <div className="mb-2.5 grid min-h-[2.75rem] place-items-center text-center">
      {aMoi && !tombe && (
        <p className="px-2 text-center text-note leading-snug text-brume">
          {/* les gestes, le temps de les apprendre ; ensuite, ce que l'autre vient de poser */}
          {posees < 3 || !dernier ? 'Glisse ta forme, tourne-la, puis lâche-la.' : langue() !== 'fr' ? `Dernière forme : ${FORMES[dernier.k]?.nom ?? 'une forme'}.` : `Dernière forme : ${(FORMES[dernier.k]?.nom ?? 'une forme').replace(/^une? /, '')} ${deQui(members, dernier.par, me)}.`}
        </p>
      )}
        {tourPanda && !tombe && (
          <div className="pointer-events-none mx-auto flex w-fit items-center gap-2 rounded-full bg-white/95 py-1 pl-1 pr-3 shadow-carte">
            <TeteCompagnon taille={32} />
            <span className="text-note font-bold text-encre">{phase === 'vise' ? `${compagnonJeu().nom} réfléchit…` : phase === 'chute' ? `${compagnonJeu().nom} lâche sa pièce !` : `${compagnonJeu().nom} a joué.`}</span>
          </div>
        )}
        {tombe && (
          <div className="tour-patatras pointer-events-none text-center">
            <span className="rounded-full bg-white/95 px-5 py-2 font-rond text-titre2 text-[#E5484D] shadow-carte">Patatras !</span>
          </div>
        )}
      </div>
      <div ref={boite} className="tour-boite relative overflow-hidden rounded-[24px] shadow-carte" style={{ height: PLEINE, touchAction: aMoi ? 'none' : 'pan-y' }}>
        <i ref={pleine} className="invisible absolute w-0" style={{ height: PLEINE }} aria-hidden="true" />
        <canvas
          ref={canvas}
          className="absolute inset-x-0 bottom-0 block w-full"
          role="img"
          aria-label={`La tour : ${posees} pièces, ${haut} centimètres de haut.${aMoi && phase === 'vise' ? ` Ta forme : ${forme.nom}.` : ''}`}
          onPointerDown={(e) => {
            if (!aMoi || phase !== 'vise') return
            ;(e.target as Element).setPointerCapture(e.pointerId)
            const wx = versMonde(e.clientX)
            // on attrape la pièce où qu'on touche : elle garde son écart avec le doigt
            glisse.current = { id: e.pointerId, dx: Math.abs(wx - x) < 70 ? x - wx : 0 }
            if (!glisse.current.dx) setX(borne(wx))
          }}
          onPointerMove={(e) => {
            if (!glisse.current || glisse.current.id !== e.pointerId) return
            setX(borne(versMonde(e.clientX) + glisse.current.dx))
          }}
          onPointerUp={() => (glisse.current = null)}
          onPointerCancel={() => (glisse.current = null)}
        />
        {/* où en est la tour, posé sur la scène */}
        <span className="tour-mesure" aria-hidden="true"><b>{haut} cm</b>{posees} {posees > 1 ? 'pièces' : 'pièce'}</span>
      </div>
      {aMoi && (
        <div className="mt-3 flex items-center gap-2.5">
          <button aria-label="Tourner vers la gauche" disabled={phase !== 'vise' || busy} onClick={() => tourner(-1)} className="presse flex h-[54px] w-[54px] shrink-0 items-center justify-center rounded-full bg-teinte-doux text-teinte-fonce btn-desactive">
            <RotateCcw size={22} strokeWidth={2.5} />
          </button>
          <button disabled={phase !== 'vise' || busy} onClick={lacher} className="presse ios-primary flex h-[54px] flex-1 items-center justify-center rounded-full text-corps font-bold text-white btn-desactive">
            {phase === 'vise' ? 'Lâcher' : phase === 'chute' ? 'Ça tombe…' : 'Un instant…'}
          </button>
          <button aria-label="Tourner vers la droite" disabled={phase !== 'vise' || busy} onClick={() => tourner(1)} className="presse flex h-[54px] w-[54px] shrink-0 items-center justify-center rounded-full bg-teinte-doux text-teinte-fonce btn-desactive">
            <RotateCw size={22} strokeWidth={2.5} />
          </button>
        </div>
      )}
      {/* la règle, quand on attend : la place sous la tour, sinon, est aux boutons (tout tient dans l'écran, 12 déc.) */}
      {!aMoi && p.status === 'en_cours' && <p className="mt-3 grid h-[54px] place-items-center text-center text-note text-brume">Celui qui fait tomber une pièce a perdu. On te prévient à ton tour.</p>}
      {/* la partie finie : la même place en bas, pour que la tour reste où elle était, jusqu'à ce que la carte de fin arrive */}
      {p.status !== 'en_cours' && <div className="fin-range mt-3 h-[54px]" aria-hidden="true" />}
    </div>
  )
}
