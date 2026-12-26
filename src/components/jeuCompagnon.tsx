import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { animable } from '../lib/animer'
import { ANIMAUX } from '../lib/animaux'
import { trot } from '../lib/vieLibre'
import { shopItem } from '../lib/data'
import { boiteHabit, boiteImage, depasse, HABITS, type Boite } from '../lib/habitsAnimaux'
import OMBRES from '../lib/ombresCompagnon.json'
import { bonds, jouetDe, LANCE, luiA, partieDe, posesJouet, type Pose } from '../lib/jeuCompagnon'
import { clipCompagnon } from './clipCompagnon'
import { ClipPandaJoue } from './clipPanda'

// Quand on lui donne un jouet, il joue pour de vrai (Elisa, 26 déc. 2026). On lui lance le jouet dans l'herbe ; il se lève
// (sa vidéo, déjà faite pour l'île et l'accueil), court après, tape dedans, saute de joie et revient s'asseoir. S'il porte
// quelque chose, il le pose dans l'herbe le temps de jouer, puis le remet : ses vidéos le montrent sans habit. Si le
// téléphone refuse la vidéo (économie d'énergie), son dessin fait le même chemin par petits bonds, avec son habit.
// Où il va et où va le jouet : lib/jeuCompagnon.ts.

type Phase = 'repos' | 'lance' | 'joue' | 'fondu' | 'bonds' | 'range'
/** Son habit, le temps du jeu : il s'envole, il attend dans l'herbe, il revient. */
type Vol = 'part' | 'sol' | 'revient'
export type EtatJeu = {
  /** l'enveloppe qui traverse la prairie : lui, son ombre, la main qui le caresse */
  lui: React.RefObject<HTMLSpanElement>
  /** son ombre, plus petite quand il saute */
  ombre: React.RefObject<HTMLSpanElement>
  /** sa figure (il est un peu plus petit avec un bonnet : sans lui, il reprend sa taille en douceur) */
  figure: React.RefObject<HTMLSpanElement>
  /** le dessin attend, droit, que sa vidéo parte de lui */
  immobile: boolean
  /** la vidéo est à sa place : son dessin se cache */
  cache: boolean
  /** ses habits sont dans l'herbe */
  sansHabit: boolean
  /** il fait le chemin par bonds, la queue qui bat */
  parBonds: boolean
  /** le grand saut : les cœurs */
  fete: boolean
  enCours: boolean
  clip: ReactNode
  habit: ReactNode
  jouet: ReactNode
}

const ROSE = { fil: '#F08BB4', bord: '#D4608F' }
/** Jouer des poses sur un élément ; `nom` : de quelle partie de sa vie ça vient (le jeu, ou sa vie à lui). */
export const joueSurLui = (el: HTMLElement | null, cadres: Keyframe[], duree: number, garder = true, nom: 'jeu' | 'vie' = 'jeu') => {
  if (!el || typeof el.animate !== 'function') return
  el.getAnimations().filter((a) => a.id === nom).forEach((a) => a.cancel())
  return el.animate(cadres, { duration: duree * 1000, easing: 'linear', fill: garder ? 'both' : 'none', id: nom })
}
export const arreter = (el: HTMLElement | null, nom: 'jeu' | 'vie' = 'jeu') => el?.getAnimations().filter((a) => a.id === nom).forEach((a) => a.cancel())
/** Rester calé sur sa vidéo, même si le téléphone la joue en retard. */
export const caler = (els: (HTMLElement | null)[], t: number, nom: 'jeu' | 'vie' = 'jeu') => {
  for (const el of els) for (const a of el?.getAnimations() ?? []) if (a.id === nom && a.playState !== 'finished' && Math.abs(Number(a.currentTime ?? 0) - t * 1000) > 45) a.currentTime = t * 1000
}
/** Plus il s'éloigne du milieu, plus il est loin dans l'herbe : un rien plus petit, un rien plus haut. */
export const pose = (x: number, e = 1, profond = true) => (profond ? `translate(${(x * 100).toFixed(2)}%, ${(-Math.abs(x) * 7).toFixed(2)}%) scale(${((1 - Math.abs(x) * 0.1) * e).toFixed(4)})` : `translateX(${(x * 100).toFixed(2)}%)`)
/** Son ombre reste sous ses pattes : mesurée sur sa vidéo (scripts/banc/ombres_compagnons.py). */
export const cadresOmbre = (species: string, duree: number, sens = 1): Keyframe[] => {
  const o = (OMBRES as unknown as Record<string, [number, number, number, number][]>)[species] ?? []
  return o.map(([x, l, h], i) => ({ offset: i === o.length - 1 ? 1 : Math.min(1, (i * 0.1) / duree), transform: `translateX(${(x * sens * 131).toFixed(1)}%) scale(${(Math.min(1.5, l) * (1 - Math.min(0.5, h * 0.55))).toFixed(3)}, ${(1 - Math.min(0.5, h * 0.55)).toFixed(3)})`, opacity: Math.max(0.35, 1 - h * 0.8) }))
}
/** De combien le haut de sa tête est monté, à l'instant t : sa bulle reste au-dessus, même quand il saute. */
export const tete = (species: string, t: number): number => {
  const o = (OMBRES as unknown as Record<string, [number, number, number, number][]>)[species] ?? [], i = Math.max(0, Math.min(o.length - 1, t / 0.1)), a = Math.floor(i), b = Math.min(o.length - 1, a + 1)
  return o.length ? o[a][3] + (o[b][3] - o[a][3]) * (i - a) : 0
}
/** Sa vidéo finit plus près que son dessin (le pingouin) : elle se réduit pendant le saut, et les deux se fondent sans double. */
export const cadresFin = (species: string, duree: number): Keyframe[] | null => {
  const p = partieDe(species)
  if (!p.fin) return null
  const f = `translate(${p.fin.x * 100}%, ${p.fin.y * 100}%) scale(${p.fin.e})`
  return [{ offset: 0, transform: 'none' }, { offset: p.saut[0] / duree, transform: 'none', easing: 'ease-in-out' }, { offset: p.saut[2] / duree, transform: f }, { offset: 1, transform: f }]
}
/** Il saute vers le fond de la prairie, puis revient : tout son saut reste dans l'écran (`s` : de combien il rapetisse). */
export const recul = (species: string, s: number) => (t: number) => {
  const [a, b, c] = partieDe(species).saut, m = t < b ? (t - a + 0.12) / (b - a) : (c + 0.1 - t) / 0.3, u = Math.max(0, Math.min(1, m))
  return 1 - (1 - s) * u * u * (3 - 2 * u)
}
/** De combien : la place au-dessus de ses pattes, sous l'heure de l'iPhone (sa bulle est à 56 px dessous). */
export const reculPour = (lui: HTMLElement | null, species: string) => {
  const scene = lui?.closest<HTMLElement>('.scene-compagnon'), place = lui?.parentElement
  if (!scene || !place || !lui) return 1
  const haut = place.offsetTop + place.offsetHeight - ((scene.querySelector<HTMLElement>('.scene-bulle')?.offsetTop ?? 56) - 56) - 6
  return Math.min(1, haut / (lui.offsetWidth / (clipCompagnon(species)?.dessin[3] ?? 0.55)))
}

export function useJeu(species: string, outfit: string | null, jeu: { id: number; toy?: string } | null, onFini: (id: number) => void, /** où il était quand on lui a lancé le jouet, en largeurs de lui */ ou: { current: number }): EtatJeu {
  const lui = useRef<HTMLSpanElement>(null), ombre = useRef<HTMLSpanElement>(null), figure = useRef<HTMLSpanElement>(null)
  const objet = useRef<HTMLSpanElement>(null), film = useRef<HTMLSpanElement>(null), fil = useRef<HTMLSpanElement>(null), terre = useRef<HTMLSpanElement>(null)
  const [phase, setPhase] = useState<Phase>('repos')
  const [vol, setVol] = useState<Vol | null>(null)
  const [fete, setFete] = useState(false)
  const [avance, setAvance] = useState(0)
  const id = jeu?.id ?? 0
  const porte = outfit && HABITS.includes(outfit) ? outfit : null
  // ce qu'il portait en commençant : on lui rend ça, même si sa tenue change entre-temps
  const tenue = useRef<string | null>(null)
  const attentes = useRef<number[]>([])
  const plusTard = useCallback((f: () => void, s: number) => attentes.current.push(window.setTimeout(f, s * 1000)), [])
  const clip = clipCompagnon(species)
  const duree = clip ? clip.images / clip.fps : 5
  const fini = useRef(onFini)
  fini.current = onFini

  /** la largeur de lui, et de quoi rester dans l'écran */
  const mesures = () => {
    const w = lui.current?.offsetWidth ?? 160
    const scene = lui.current?.closest<HTMLElement>('.scene-compagnon')
    return { w, k: Math.min(1, ((scene?.clientWidth ?? 390) / 2 - w * 0.2) / (w * 0.98)) }
  }
  const envoyer = (poses: Pose[], s: number) => {
    const { w, k } = mesures(), j = jouetDe(jeu?.toy), tenu = j.allure === 'tenu'
    joueSurLui(objet.current, poses.map((p) => ({ offset: p.o, transform: `translate(${(p.x * k * (tenu ? 1.24 : 1) * w).toFixed(1)}px, ${(-p.h * w).toFixed(1)}px) scale(${p.e.toFixed(3)}) rotate(${p.a.toFixed(1)}deg) scaleX(${tenu ? Math.max(-1, Math.min(1, -p.x / 0.14)).toFixed(2) : p.sens})` })), s)
    joueSurLui(terre.current, poses.map((p) => ({ offset: p.o, transform: `translateX(${(p.x * k * w).toFixed(1)}px) scale(${Math.max(0.45, 1 - Math.max(0, p.h) * 0.7).toFixed(2)})`, opacity: p.h < -0.02 ? 0 : tenu ? 0.35 : Math.max(0.3, 1 - p.h * 0.9) })), s)
    // le bout de laine traîne derrière la pelote, du côté d'où elle vient
    let cote = poses[0].x < 0 ? 1 : -1
    joueSurLui(fil.current, poses.map((p, i) => {
      const dx = i ? p.x - poses[i - 1].x : 0
      const vers = Math.abs(dx) > 0.001 ? -Math.sign(dx) : Math.sign(cote)
      cote += Math.max(-0.34, Math.min(0.34, vers - cote))
      return { offset: p.o, transform: `translate(${(p.x * k * w).toFixed(1)}px, ${(-p.h * w).toFixed(1)}px) scale(${p.e.toFixed(3)}) scaleX(${cote.toFixed(2)}) rotate(${(Math.max(0, p.h) * 70).toFixed(0)}deg)` }
    }), s)
  }

  // le jouet arrive ; il pose ce qu'il porte
  useLayoutEffect(() => {
    if (!id) return
    tenue.current = clip ? porte : null
    setPhase('lance')
    setFete(false)
    // il s'était éloigné : il accourt d'abord à sa place, le jouet est déjà en l'air
    const x0 = ou.current, court = Math.abs(x0) > 0.05 ? trot(x0, 0, 0.26) : null
    ou.current = 0
    if (lui.current) lui.current.style.transform = ''
    if (court) {
      const w = lui.current?.offsetWidth ?? 160
      joueSurLui(lui.current, court.poses.map((q) => ({ offset: q.o, transform: pose(q.x) })), court.duree, false)
      joueSurLui(figure.current, court.poses.map((q) => ({ offset: q.o, transform: `translateY(${(-q.y * w).toFixed(2)}px) rotate(${q.a.toFixed(2)}deg) scale(${q.sx.toFixed(3)}, ${q.sy.toFixed(3)})` })), court.duree, false)
    }
    setAvance(court?.duree ?? 0)
    if (tenue.current) plusTard(() => setVol('part'), court?.duree ?? 0)
    envoyer(posesJouet(species, jeu?.toy, 'lance', LANCE), LANCE)
    if (!clip) plusTard(() => partir(false), 0.7 + (court?.duree ?? 0))
    const liste = attentes, a = [lui, ombre, figure, film]
    return () => {
      liste.current.forEach((t) => window.clearTimeout(t))
      liste.current = []
      a.forEach((r) => arreter(r.current))
      setPhase('repos')
      setVol(null)
      setFete(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  /** la partie commence : avec la vidéo (dès sa première image), ou par bonds */
  function partir(video: boolean) {
    const p = partieDe(species), { w, k } = mesures()
    setPhase(video ? 'joue' : 'bonds')
    envoyer(posesJouet(species, jeu?.toy, 'partie', duree), duree)
    const x = (t: number) => luiA(p, t) * k
    const n = Math.round(duree * 30), saut = video ? recul(species, reculPour(lui.current, species)) : () => 1
    joueSurLui(lui.current, Array.from({ length: n + 1 }, (_, i) => { const t = (i / n) * duree; return { offset: i / n, transform: pose(x(t), saut(t)) } }), duree)
    if (video) {
      const fin = cadresFin(species, duree)
      if (fin) joueSurLui(film.current, fin, duree)
      joueSurLui(ombre.current, cadresOmbre(species, duree), duree)
    } else {
      const b = bonds(species, duree)
      joueSurLui(figure.current, b.map((q) => ({ offset: q.o, transform: `translateY(${(-q.y * w).toFixed(2)}px) rotate(${q.a.toFixed(2)}deg) scale(${q.sx.toFixed(3)}, ${q.sy.toFixed(3)})` })), duree)
      joueSurLui(ombre.current, b.map((q) => ({ offset: q.o, transform: `scale(${(1 - q.y * 0.55).toFixed(3)})`, opacity: 1 - q.y * 0.8 })), duree)
      plusTard(ranger, duree)
    }
    plusTard(() => setFete(true), p.saut[1])
  }
  /** c'est fini : le jouet s'efface, il remet ce qu'il portait */
  function ranger() {
    setPhase('range')
    if (tenue.current) setVol('revient')
    for (const r of [objet, terre, fil]) r.current?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380, delay: 260, fill: 'both' })
    plusTard(() => setVol(null), 0.46)
    plusTard(() => fini.current(id), 0.68)
  }

  // il est un rien plus petit avec son bonnet (il doit tenir dans son cadre) : sans lui, il reprend sa taille en douceur
  const reduit = 1 / (1 + depasse(tenue.current ?? porte, species))
  useLayoutEffect(() => {
    if (reduit === 1) return
    if (vol === 'part') joueSurLui(figure.current, [{ transform: `scale(${reduit})` }, { transform: 'none' }], 0.34, false)
    if (vol === 'revient') joueSurLui(figure.current, [{ transform: 'none' }, { transform: `scale(${reduit})` }], 0.46, false)
  }, [vol]) // eslint-disable-line react-hooks/exhaustive-deps

  const debut = useRef(false)
  useEffect(() => {
    debut.current = false
  }, [id])
  const j = jouetDe(jeu?.toy)
  const enVideo = !!clip && (phase === 'lance' || phase === 'joue' || phase === 'fondu')
  return {
    lui, ombre, figure,
    immobile: phase === 'lance' || phase === 'joue' || phase === 'fondu',
    cache: phase === 'joue',
    sansHabit: !!vol,
    parBonds: phase === 'bonds',
    fete,
    enCours: !!id,
    clip: id && enVideo ? (
      <span ref={film} className="pointer-events-none absolute inset-0 block" style={{ transformOrigin: '50% 100%' }}><ClipPandaJoue
        key={id}
        clip={clip}
        net
        attente={avance * 1000 + (porte ? 480 : 260)}
        onDebut={() => {
          debut.current = true
          if (tenue.current) setVol('sol')
          partir(true)
        }}
        onImage={(t) => {
          caler([lui.current, ombre.current, film.current, objet.current, terre.current, fil.current], t)
        }}
        // tout de suite : son dessin est là avant que la vidéo commence à s'effacer
        onFondu={() => flushSync(() => setPhase('fondu'))}
        onFin={() => {
          if (debut.current) return ranger()
          // la vidéo n'a pas voulu : il remet ce qu'il porte, et joue par bonds
          setPhase('bonds')
          if (tenue.current) setVol('revient')
          plusTard(() => {
            setVol(null)
            tenue.current = null
            partir(false)
          }, tenue.current ? 0.46 : 0.3)
        }}
      /></span>
    ) : null,
    habit: id && vol && tenue.current ? <HabitPose species={species} outfit={tenue.current} vol={vol} cote={-Math.sign(partieDe(species).arrive)} /> : null,
    jouet: id ? (
      <span aria-hidden className="pointer-events-none absolute inset-0 z-0 block">
        {/* il passe derrière lui, jamais devant son visage */}
        <span ref={terre} className="absolute bottom-[-1%] left-1/2 block h-[5%] rounded-[50%] bg-[#1C3A18]/35 blur-[4px]" style={{ width: `${Math.max(0.24, j.rayon * 2) * 100}%`, marginLeft: `${-Math.max(0.24, j.rayon * 2) * 50}%` }} />
        {jeu?.toy === 'jeu:pelote' && (
          <span ref={fil} className="absolute left-1/2 block h-[20%] w-[30%]" style={{ bottom: '-0.5%', transformOrigin: '0% 60%' }}>
            <svg viewBox="0 0 60 40" className="absolute inset-0 block h-full w-full overflow-visible">
              <path d="M10 32 C 24 38 34 36 42 30 C 50 23 58 27 55 33 C 52 38 45 35 48 31" fill="none" stroke={ROSE.bord} strokeWidth="6.4" strokeLinecap="round" />
              <path d="M10 31.4 C 24 37.4 34 35.4 42 29.4 C 50 22.4 58 26.4 55 32.4 C 52 37.4 45 34.4 48 30.4" fill="none" stroke={ROSE.fil} strokeWidth="4.4" strokeLinecap="round" strokeDasharray="4.4 2.2" />
            </svg>
          </span>
        )}
        <span ref={objet} className="absolute block aspect-square" style={{ width: `${j.taille * 100}%`, left: `${50 - j.cx * j.taille * 100}%`, bottom: `${-(1 - j.bas) * j.taille * 100}%`, transformOrigin: `${j.cx * 100}% ${j.cy * 100}%` }}>
          <img src={`./art/${shopItem(jeu?.toy ?? '')?.art ?? 'jeu-balle'}.webp`} alt="" draggable={false} className="block h-full w-full max-w-none"
            style={jeu?.toy === 'jeu:pelote' ? { clipPath: `circle(${(j.rayon / j.taille) * 100}% at ${j.cx * 100}% ${j.cy * 100}%)` } : undefined} />
        </span>
      </span>
    ) : null,
  }
}

/** Le pull, vu de face : l'objet dans son image (public/art/habit-pull-icone.webp). */
const PULL = [39 / 680, 92 / 680, 638 / 680, 572 / 680] as const

/** Où est posé son habit sur lui, et son image. */
function habitSur(species: string, outfit: string): { src: string; b: Boite; /** l'objet lui-même */ o: Boite } | null {
  const a = ANIMAUX[species] ?? ANIMAUX.chat
  if (outfit === 'habit:pull') {
    const w = a.cw * 1.22, h = (w * (PULL[3] - PULL[1])) / (PULL[2] - PULL[0]), l = a.xc - w / 2, t = a.menton - h * 0.1, e = w / (PULL[2] - PULL[0])
    return { src: 'habit-pull-icone', o: { l, t, w, h }, b: { l: l - e * PULL[0], t: t - e * PULL[1], w: e, h: e } }
  }
  const o = boiteHabit(outfit, species)
  if (!o) return null
  return outfit === 'habit:bonnet' ? { src: `habit-bonnet-${species}`, o, b: o } : { src: outfit.replace(':', '-'), o, b: boiteImage(outfit, o) }
}

/** Son habit quitte sa place, retombe dans l'herbe à côté de lui (du côté opposé au jouet), et y revient à la fin. */
function HabitPose({ species, outfit, vol, cote }: { species: string; outfit: string; vol: Vol; cote: number }) {
  const el = useRef<HTMLSpanElement>(null), sol = useRef<HTMLSpanElement>(null)
  const h = habitSur(species, outfit)
  const f = 1 / (1 + depasse(outfit, species))
  useLayoutEffect(() => {
    const e = el.current
    if (!e || !h || vol === 'sol') return
    const w = e.parentElement?.offsetWidth ?? 160
    const { o } = h
    // de sa place sur lui (rapetissé avec lui quand un bonnet dépasse) jusqu'à l'herbe, un peu derrière
    const cx = o.l + o.w / 2, cy = o.t + o.h / 2, s = outfit === 'habit:pull' ? 0.62 : 0.72
    // le bonnet passe par-dessus sa tête ; ce qu'il porte au cou s'en va par le côté, sans lui passer devant les yeux
    const arc = outfit === 'habit:bonnet' ? 0.34 : outfit === 'habit:pull' ? 0.18 : 0.06
    const x0 = (0.5 + (cx - 0.5) * f - cx) * w, y0 = (1 - (1 - cy) * f - cy) * w
    const x1 = (0.5 + cote * 0.84 - cx) * w, y1 = (0.9 - (o.h * s) / 2 - cy) * w
    const cadres: Keyframe[] = Array.from({ length: 13 }, (_, i) => {
      const k = i / 12, m = k * k * (3 - 2 * k)
      return { offset: k, transform: `translate(${(x0 + (x1 - x0) * m).toFixed(1)}px, ${(y0 + (y1 - y0) * m - 4 * arc * w * k * (1 - k)).toFixed(1)}px) rotate(${(cote * (14 * m + 26 * Math.sin(Math.PI * k))).toFixed(1)}deg) scale(${(f + (s - f) * m).toFixed(3)})` }
    })
    const revient = vol === 'revient'
    e.getAnimations().forEach((a) => a.cancel())
    e.animate(revient ? cadres.map((c) => ({ ...c, offset: 1 - (c.offset as number) })).reverse() : cadres, { duration: revient ? 460 : 480, easing: 'linear', fill: 'both' })
    sol.current?.animate([{ opacity: revient ? 1 : 0 }, { opacity: revient ? 0 : 1 }], { duration: 300, delay: revient ? 0 : 200, fill: 'both' })
  }, [vol]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!h) return null
  const boite = (b: Boite): CSSProperties => ({ left: `${b.l * 100}%`, top: `${b.t * 100}%`, width: `${b.w * 100}%`, height: `${b.h * 100}%` })
  return (
    <span aria-hidden className={`pointer-events-none absolute inset-0 block ${vol === 'sol' ? 'z-0' : 'z-[2]'}`}>
      <span ref={sol} className="absolute block h-[5%] w-[34%] rounded-[50%] bg-[#1C3A18]/30 opacity-0 blur-[4px]" style={{ left: `${33 + cote * 84}%`, top: '87.5%' }} />
      <span ref={el} className="absolute block" style={{ ...boite(h.b), transformOrigin: `${((h.o.l + h.o.w / 2 - h.b.l) / h.b.w) * 100}% ${((h.o.t + h.o.h / 2 - h.b.t) / h.b.h) * 100}%` }}>
        <img src={`./art/${h.src}.webp`} alt="" draggable={false} className="block h-full w-full max-w-none" />
      </span>
    </span>
  )
}

/** Il joue vraiment : seulement si les animations sont permises. */
export const jeuAnime = () => animable()

/** Sa vidéo, demandée d'avance quand il a des jouets : elle part tout de suite quand on joue. */
export function useClipPret(species: string, actif: boolean) {
  useEffect(() => {
    const c = clipCompagnon(species)
    if (!actif || !c || !animable()) return
    const t = window.setTimeout(() => void fetch(`./${c.src}`).then((r) => r.arrayBuffer()).catch(() => { /* elle viendra au moment de jouer */ }), 1200)
    return () => window.clearTimeout(t)
  }, [species, actif])
}
