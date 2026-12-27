import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type MutableRefObject, type ReactNode, type RefObject } from 'react'
import { flushSync } from 'react-dom'
import { aLEcran, animable } from '../lib/animer'
import { bonds } from '../lib/jeuCompagnon'
import { envie, ou as ouAller, papillonA, sortieA, trot, type Envie, type Sortie } from '../lib/vieLibre'
import { clipCompagnon } from './clipCompagnon'
import { ClipPandaJoue } from './clipPanda'
import { arreter, cadresFin, cadresOmbre, caler, joueSurLui, pose, recul, reculPour, tete } from './jeuCompagnon'

// Le compagnon vit même quand on ne lui demande rien (Elisa, 26 déc. 2026 : « ils sont trop statiques »), sur sa page et dans
// le jardin de l'accueil : il se lève et se promène (sa vidéo), trotte d'un coin à l'autre, court après un papillon, et reste
// là où il s'est arrêté. Habillé, il fait le même chemin par bonds, avec son habit (ses vidéos le montrent sans).
// Où il va : lib/vieLibre.ts. Rien ne bouge hors de l'écran, ni quand l'iPhone demande moins d'animations.

type EnCours = { id: number; s: Sortie; papillon: boolean; video: boolean }
export type VieLibre = {
  /** il se promène ou il trotte : ses petits gestes attendent */
  occupe: boolean
  /** le dessin attend, droit, que sa vidéo parte de lui */ immobile: boolean
  /** la vidéo est à sa place : son dessin se cache */ cache: boolean
  /** la queue bat pendant qu'il trotte (change à chaque fois) */ trotte: number
  /** 1 ou −1 : de quel côté il est tourné */ sens: 1 | -1
  clip: ReactNode
  papillon: ReactNode
  /** où il est, en largeurs de lui */ ou: MutableRefObject<number>
  /** aller quelque part, par petits bonds ; rend la durée (s), 0 s'il est déjà occupé. `appele` : on s'occupe de lui, et il vient */ trotter: (vers: number, appele?: boolean) => number
  /** se promener, avec un papillon ou non ; rend la durée (s) */ sortir: (vers: number, papillon: boolean) => number
}

export function useVieLibre({ species, habille, stop, seul, zone, ampleur = 1, profond = false, nuit = false, pasDeTrot = 0.2, lui, ombre, figure, suiveurs, ou, debut = 1300 }: {
  species: string
  /** il porte quelque chose */ habille: boolean
  /** on s'occupe de lui : il s'arrête là où il en est */ stop: boolean
  /** il choisit tout seul quoi faire (sur sa page) ; sinon, on le lui demande (l'accueil) */ seul: boolean
  /** jusqu'où il va, à gauche et à droite, en largeurs de lui */ zone: [number, number]
  ampleur?: number
  /** sa prairie a de la profondeur, et son saut y tient sous l'heure de l'iPhone */ profond?: boolean
  /** le soir, une luciole */ nuit?: boolean
  pasDeTrot?: number
  lui: RefObject<HTMLSpanElement>; ombre?: RefObject<HTMLSpanElement>; figure: RefObject<HTMLSpanElement>
  /** ce qui l'accompagne (sa bulle, sur l'accueil) */ suiveurs?: RefObject<HTMLSpanElement>
  ou: MutableRefObject<number>
  debut?: number
}): VieLibre {
  const film = useRef<HTMLSpanElement>(null), aile = useRef<HTMLSpanElement>(null)
  const [cours, setCours] = useState<EnCours | null>(null)
  const [cache, setCache] = useState(false)
  const [trotte, setTrotte] = useState(0)
  const [enTrot, setEnTrot] = useState(false)
  const [sens, setSens] = useState<1 | -1>(1)
  const pris = useRef(false), refusee = useRef(false), arret = useRef(stop), minuteur = useRef(0)
  arret.current = stop
  const clip = clipCompagnon(species)
  const duree = clip ? clip.images / clip.fps : 5
  const elements = () => [lui.current, suiveurs?.current ?? null]

  /** il se pose : sa place devient la sienne, sans animation qui la retient */
  const poser = useCallback((x: number) => {
    ou.current = x
    if (lui.current) lui.current.style.transform = x ? pose(x, 1, profond) : ''
    if (suiveurs?.current) suiveurs.current.style.transform = x ? pose(x, 1, false) : ''
    for (const el of [lui.current, suiveurs?.current ?? null, figure.current, ombre?.current ?? null, film.current, aile.current]) arreter(el, 'vie')
    pris.current = false
  }, [lui, suiveurs, figure, ombre, ou, profond])

  const chemin = (n: number, x: (o: number) => number, e: (o: number) => number = () => 1, monte: (o: number) => number = () => 0) => {
    const [a, b] = elements()
    const l = Array.from({ length: n + 1 }, (_, i) => ({ o: i / n, x: x(i / n), e: e(i / n) }))
    return (d: number) => {
      joueSurLui(a, l.map((q) => ({ offset: q.o, transform: pose(q.x, q.e, profond) })), d, true, 'vie')
      joueSurLui(b, l.map((q) => ({ offset: q.o, transform: `translate(${(q.x * 100).toFixed(2)}%, ${(-monte(q.o) * 100).toFixed(1)}%)` })), d, true, 'vie')
    }
  }
  const sauts = (l: { o: number; y: number; a: number; sx: number; sy: number }[], d: number) => {
    const w = lui.current?.offsetWidth ?? 60
    joueSurLui(figure.current, l.map((q) => ({ offset: q.o, transform: `translateY(${(-q.y * w).toFixed(2)}px) rotate(${q.a.toFixed(2)}deg) scale(${q.sx.toFixed(3)}, ${q.sy.toFixed(3)})` })), d, true, 'vie')
    joueSurLui(ombre?.current ?? null, l.map((q) => ({ offset: q.o, transform: `scale(${(1 - q.y * 0.6).toFixed(3)})`, opacity: 1 - q.y })), d, true, 'vie')
  }

  const trotter = useCallback((vers: number, appele = false) => {
    const de = ou.current
    if (pris.current || (arret.current && !appele) || !animable() || !lui.current || Math.abs(vers - de) < 0.06) return 0
    pris.current = true
    setEnTrot(true)
    setTrotte((n) => n + 1)
    setSens(vers > de ? 1 : -1)
    const t = trot(de, vers, pasDeTrot)
    chemin(t.poses.length - 1, (o) => t.poses[Math.round(o * (t.poses.length - 1))].x)(t.duree)
    sauts(t.poses, t.duree)
    minuteur.current = window.setTimeout(() => { poser(vers); setEnTrot(false) }, t.duree * 1000)
    return t.duree
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pasDeTrot, poser])

  const sensRef = useRef(sens)
  sensRef.current = sens
  const sortir = useCallback((vers: number, papillon: boolean) => {
    if (pris.current || arret.current || !animable() || !lui.current) return 0
    pris.current = true
    setCours({ id: Date.now() + Math.random(), s: { de: ou.current, vers, sens: sensRef.current, ampleur, zone: [zone[0], zone[1]] }, papillon, video: !!clip && !habille && !refusee.current })
    return duree
  }, [ampleur, clip, habille, duree, ou, lui, zone[0], zone[1]]) // eslint-disable-line react-hooks/exhaustive-deps

  /** la promenade commence : avec sa vidéo (dès sa première image), ou par bonds */
  const partir = (c: EnCours, video: boolean) => {
    const e = video && profond ? recul(species, reculPour(lui.current, species)) : () => 1
    chemin(Math.round(duree * 30), (o) => sortieA(species, c.s, o * duree), (o) => e(o * duree), (o) => (video ? tete(species, o * duree) : bonds(species, duree)[Math.round(o * Math.round(duree * 30))]?.y ?? 0))(duree)
    if (video) {
      setCache(true)
      joueSurLui(ombre?.current ?? null, cadresOmbre(species, duree, c.s.sens), duree, true, 'vie')
      const fin = cadresFin(species, duree)
      if (fin) joueSurLui(film.current, fin, duree, true, 'vie')
    } else sauts(bonds(species, duree), duree)
    if (c.papillon) {
      const w = lui.current?.offsetWidth ?? 60, n = Math.round(duree * 30)
      joueSurLui(aile.current, Array.from({ length: n + 1 }, (_, i) => {
        const p = papillonA(species, c.s, (i / n) * duree), q = papillonA(species, c.s, (i / n) * duree + 0.05)
        return { offset: i / n, opacity: p.o, transform: `translate(${(p.x * w).toFixed(1)}px, ${(-p.h * w).toFixed(1)}px) rotate(${Math.max(-32, Math.min(32, (q.x - p.x) * 260)).toFixed(0)}deg)` }
      }), duree, true, 'vie')
    }
  }
  const finir = (c: EnCours) => {
    poser(c.s.vers)
    setCours(null)
    setCache(false)
  }
  // habillé (ou sans vidéo) : par bonds, tout de suite
  useLayoutEffect(() => {
    if (!cours || cours.video) return
    setTrotte((n) => n + 1)
    partir(cours, false)
    minuteur.current = window.setTimeout(() => finir(cours), duree * 1000)
  }, [cours?.id, cours?.video]) // eslint-disable-line react-hooks/exhaustive-deps

  // on s'occupe de lui : il s'assoit là où il en est
  useLayoutEffect(() => {
    if (!stop) return
    window.clearTimeout(minuteur.current)
    if (!pris.current) return
    const el = lui.current
    const x = el ? new DOMMatrixReadOnly(getComputedStyle(el).transform).m41 / Math.max(1, el.offsetWidth) : 0
    poser(Math.max(Math.min(-1.2, zone[0] - 0.15), Math.min(Math.max(1.2, zone[1] + 0.15), x)))
    setCours(null)
    setCache(false)
    setEnTrot(false)
    figure.current?.animate([{ transform: 'scale(1.06, 0.92)' }, { transform: 'scale(0.98, 1.03)' }, { transform: 'none' }], { duration: 260, easing: 'ease-out' })
  }, [stop]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => window.clearTimeout(minuteur.current), [])

  // tout seul : une envie après l'autre
  const [gauche, droite] = zone
  useEffect(() => {
    if (!seul || stop || !animable()) return
    let t = 0
    let avant: Envie | null = null
    const suite = (attente: number) => {
      t = window.setTimeout(() => {
        if (pris.current || !aLEcran(lui.current)) return suite(900)
        const e = avant ? envie(avant, Math.random()) : 'papillon'
        avant = e
        const vers = ouAller(ou.current, [gauche, droite], Math.random())
        const d = e === 'trotte' ? trotter(vers) : sortir(vers, e === 'papillon')
        suite(d * 1000 + 1500 + Math.random() * 2300)
      }, attente)
    }
    suite(debut)
    return () => window.clearTimeout(t)
  }, [seul, stop, gauche, droite, debut, trotter, sortir, lui, ou])

  const video = !!cours?.video
  return {
    occupe: !!cours || enTrot, immobile: video, cache: video && cache, trotte, sens, ou, trotter, sortir,
    clip: cours && video && clip ? (
      <span ref={film} className="pointer-events-none absolute inset-0 block" style={{ transformOrigin: '50% 100%' }}>
        <ClipPandaJoue
          key={cours.id}
          clip={clip}
          net
          onDebut={() => partir(cours, true)}
          onImage={(t) => caler([lui.current, suiveurs?.current ?? null, ombre?.current ?? null, film.current, aile.current], t, 'vie')}
          onFondu={() => flushSync(() => setCache(false))}
          onFin={() => {
            // la vidéo n'a pas voulu (économie d'énergie) : il y va par bonds, et on ne la lui redemande plus
            if (!lui.current?.getAnimations().some((a) => a.id === 'vie')) {
              refusee.current = true
              return setCours({ ...cours, video: false })
            }
            finir(cours)
          }}
        />
      </span>
    ) : null,
    papillon: cours?.papillon ? <span key={cours.id} ref={aile} aria-hidden className={`pointer-events-none absolute bottom-0 left-1/2 z-[3] block opacity-0 ${profond ? '-ml-[10%] w-[20%]' : '-ml-[17%] w-[34%]'}`}>{nuit ? <Luciole /> : <Papillon />}</span> : null,
  }
}

/** Un petit papillon de feutrine, qui bat des ailes. */
function Papillon() {
  const id = useId().replace(/:/g, '')
  const aile = (c: string): CSSProperties => ({ transformOrigin: '50% 50%', transformBox: 'view-box' as CSSProperties['transformBox'], animation: `${c} 0.24s ease-in-out infinite alternate` })
  return (
    <svg viewBox="0 0 48 40" className="block w-full overflow-visible drop-shadow-[0_2px_2px_rgba(29,26,43,0.18)]">
      <defs>
        <linearGradient id={`${id}h`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#C9B4FF" /><stop offset="1" stopColor="#9C7BEA" /></linearGradient>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFC2D8" /><stop offset="1" stopColor="#F48DB4" /></linearGradient>
      </defs>
      {([1, -1] as const).map((c) => (
        <g key={c} transform={c < 0 ? 'translate(48 0) scale(-1 1)' : undefined}>
          <g style={aile('aileBat')}>
            <path d="M24 20 C 26 6 38 0 44 5 C 49 10 42 21 24 20 Z" fill={`url(#${id}h)`} />
            <path d="M24 20 C 38 19 43 26 40 32 C 36 38 26 33 24 20 Z" fill={`url(#${id}b)`} />
            <circle cx="38" cy="10" r="2.6" fill="#fff" opacity="0.85" />
            <circle cx="35.5" cy="28.5" r="1.9" fill="#fff" opacity="0.8" />
          </g>
        </g>
      ))}
      <path d="M24 12 V29" stroke="#5A4632" strokeWidth="3.4" strokeLinecap="round" />
      <path d="M23.4 12 C 22 7 19 5 17 5.4 M24.6 12 C 26 7 29 5 31 5.4" fill="none" stroke="#5A4632" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  )
}

/** Le soir, une luciole. */
function Luciole() {
  return <span className="block aspect-square w-[58%] rounded-full" style={{ background: 'radial-gradient(circle, #FFFBE0 0 26%, #FFE58A 40%, rgba(255,226,122,0.35) 62%, transparent 72%)', animation: 'lueur 1.1s ease-in-out infinite' }} />
}
