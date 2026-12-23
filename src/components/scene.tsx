// La maison de l'arrivée (Elisa, 22 déc. : « un effet waouh, immersif »). Une seule scène, du choix du décor à la clé qui
// tourne : elle ne disparaît pas d'une page à l'autre, c'est la caméra qui bouge (la porte, le ciel, la fenêtre). Chaque
// réponse devient une lumière qui part du bouton et va allumer une fenêtre.
// La page laisse sa place vide (`data-vue`) ; la scène la mesure et s'y pose, dessous.
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { FENETRES } from '../lib/maisonNuit'
import { cran } from '../lib/haptic'
import { note } from '../lib/sons'
import type { HouseType } from '../lib/types'
import { IleNid, MA_FENETRE, type Nuit } from './ileNid'
import './scene.css'

/** L'île, dans son propre repère : assez grande pour rester nette quand la caméra s'approche. */
const L = 480
const H = L * 0.93
/** Où regarde la caméra : le point visé (en part de l'île) et de combien elle s'approche. */
export type Vue = {
  x: number; y: number; z: number
  /** la maison entière, même dans une petite place (sinon, une place basse en montre un morceau, à bonne taille) */ entiere?: boolean
  /** cette part de l'île reste toujours visible en hauteur, du toit à leurs pieds (petits écrans) */ tient?: number
  /** le clavier est ouvert : ce qu'on regarde dans la petite place qui reste */ petite?: Vue
  /** on lève les yeux : le toit dépasse en bas, sous la constellation et sa légende */ ciel?: boolean
}
const calme = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Un point de la maison (en % de son dessin), dans l'île. La maison : 69 % de large, posée à 19 % du bas (parcours.css). */
const surIle = (cx: number, cy: number) => ({ x: L * (0.155 + 0.69 * cx / 100), y: H * 0.81 - L * 0.69 * (1 - cy / 100) })
/** La vue sur une fenêtre. */
export const vueFenetre = (type: HouseType, i: number, z: number, dy = 0): Vue => {
  const f = FENETRES[type][Math.min(i, FENETRES[type].length - 1)]
  const p = surIle(f.cx, f.cy)
  return { x: p.x / L, y: p.y / H + dy, z }
}

export function Scene({ corps, vue: voulue, type, choisir, lumieres, mienne, eclairee = false, frappe = 0, gratte = false, deborde = false, children }: {
  corps: RefObject<HTMLDivElement>
  vue: Vue
  type: HouseType
  choisir?: (t: HouseType) => void
  /** les réponses données : autant de lumières */ lumieres: number
  /** on rejoint une maison habitée : les lumières sont celles de ma fenêtre */ mienne: boolean
  eclairee?: boolean
  /** on toque : change à chaque coup */ frappe?: number
  /** quelqu'un gratte derrière la porte */ gratte?: boolean
  /** la lumière déborde du cadre (elle s'allume) */ deborde?: boolean
  children?: ReactNode
}) {
  const cadre = useRef<HTMLDivElement>(null)
  const [place, placer] = useState<{ haut: number; h: number; l: number } | null>(null)
  const [montre, montrer] = useState(false)
  const mesurer = () => {
    const c = corps.current
    const la = c?.querySelector<HTMLElement>('.pc-page [data-vue]')
    if (!c || !la) return montrer(false)
    let haut = 0
    for (let e: HTMLElement | null = la; e && e !== c; e = e.offsetParent as HTMLElement | null) haut += e.offsetTop
    const p = { haut, h: la.offsetHeight, l: c.clientWidth }
    placer((v) => (v && Math.abs(v.haut - p.haut) < 1 && Math.abs(v.h - p.h) < 1 && v.l === p.l ? v : p))
    montrer(p.h > 40)
  }
  useLayoutEffect(mesurer)
  useEffect(() => {
    const c = corps.current
    if (!c || typeof ResizeObserver === 'undefined') return
    const o = new ResizeObserver(mesurer)
    o.observe(c)
    for (const e of c.querySelectorAll('.pc-page, [data-vue]')) o.observe(e)
    return () => o.disconnect()
  })
  // un coup à la porte : toute la maison le sent
  const secousse = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!frappe || calme()) return
    secousse.current?.animate([{ transform: 'none' }, { transform: 'translate(3px,1px) scale(1.013)' }, { transform: 'translate(-2px,0)' }, { transform: 'none' }], { duration: 250, easing: 'cubic-bezier(.3,0,.3,1)' })
  }, [frappe])
  // chaque fois qu'elle revient, elle est déjà en place : la caméra ne voyage pas depuis la page où on l'a laissée (elle
  // apparaissait énorme, puis rétrécissait : Elisa, 23 déc.)
  const [pose, poser] = useState(false)
  useEffect(() => {
    if (!montre) return poser(false)
    const t = window.setTimeout(() => poser(true), 60)
    return () => window.clearTimeout(t)
  }, [montre])

  const vue = voulue.petite && place && place.h < 132 ? voulue.petite : voulue
  const z = place ? Math.min((place.l - 24) / L, ((vue.entiere ? place.h : Math.max(196, place.h)) - 14) / H, 352 / L) * vue.z : 1
  const s = place && vue.tient ? Math.min(z, (place.h - 12) / (H * vue.tient)) : z
  const tx = place ? place.l / 2 - vue.x * L * s : 0
  // (scene.css : la constellation prend 44 % de la hauteur, sa légende 58 points)
  const ty = !place ? 0 : vue.ciel ? place.h * 0.44 + 62 - 0.05 * H * s : place.h / 2 - vue.y * H * s

  // Une réponse de plus : sa lumière s'envole, et la fenêtre s'allume quand elle arrive.
  const [allumees, allumer] = useState(lumieres)
  const [vols, setVols] = useState<{ n: number; de: { x: number; y: number }; vers: { x: number; y: number } }[]>([])
  const avant = useRef(lumieres)
  const memeMaison = useRef(mienne)
  useEffect(() => {
    const a = avant.current
    avant.current = lumieres
    if (memeMaison.current !== mienne || lumieres <= a || calme() || !place || eclairee) {
      memeMaison.current = mienne
      return allumer(lumieres)
    }
    const f = FENETRES[type]
    const i = mienne ? MA_FENETRE[type] : Math.min(lumieres - 1, f.length - 1)
    // plus de fenêtre à allumer : elle rejoint les lucioles du jardin
    const vers = mienne || lumieres <= f.length ? surIle(f[i].cx, f[i].cy) : { x: L * (0.12 + 0.76 * ((lumieres * 0.37) % 1)), y: H * 0.72 }
    if (mienne) { vers.x += (lumieres % 2 ? -1 : 1) * 14; vers.y += (lumieres > 2 ? 1 : -1) * 14 }
    setVols((v) => [...v, { n: lumieres, de: { x: (place.l / 2 - tx) / s, y: (place.h + 190 - ty) / s }, vers }])
  }, [lumieres, mienne]) // eslint-disable-line react-hooks/exhaustive-deps
  const arrivee = (n: number) => {
    setVols((v) => v.filter((x) => x.n !== n))
    allumer((a) => Math.max(a, n))
    cran()
    note(Math.min(9, 2 + n), 0, 0.12)
    note(Math.min(9, 4 + n), 0.09, 0.08)
  }

  const nuit: Nuit = mienne ? { allumees: 'toutes', mienne: Math.min(4, allumees), eclairee } : { allumees, eclairee }
  const lucioles = Math.min(12, (mienne ? 5 : 1) + allumees * 2)
  return (
    // (data-sans-place : ses habitants ont leurs propres entrées et sorties, pas celles de lib/apparitions.ts)
    <div ref={cadre} className="sv" data-sans-place="" data-la={montre || undefined} data-pose={pose || undefined} data-deborde={deborde || undefined} aria-hidden={!montre || undefined}
      style={place ? { top: place.haut, height: place.h } : { top: 0, height: 0 }}>
      <div className="sv-camera" style={{ width: L, height: H, transform: `translate3d(${tx.toFixed(1)}px,${ty.toFixed(1)}px,0) scale(${s.toFixed(4)})` }}>
        <div ref={secousse} className="sv-secousse" data-gratte={gratte || undefined}>
          <IleNid type={type} choisir={choisir} nuit={nuit}>
            {children}
          </IleNid>
        </div>
        {Array.from({ length: eclairee ? 12 : lucioles }, (_, i) => (
          <i key={i} className="sv-luciole" style={{ left: `${(i * 37 + 8) % 92 + 4}%`, top: `${58 + (i * 23) % 36}%`, '--r': `${(i * 0.71) % 3}s`, '--d': `${3.6 + (i % 5) * 0.7}s` } as React.CSSProperties} />
        ))}
        {vols.map((v) => <Lumiere key={v.n} {...v} fini={() => arrivee(v.n)} />)}
      </div>
    </div>
  )
}

/** Un habitant de la scène : il s'efface en douceur quand la page n'en a plus besoin, au lieu de disparaître. */
export function Present({ la, children }: { la: boolean; children: ReactNode }) {
  const [reste, rester] = useState(la)
  const dernier = useRef(children)
  if (la) dernier.current = children
  useEffect(() => {
    if (la) return rester(true)
    const t = window.setTimeout(() => rester(false), 420)
    return () => window.clearTimeout(t)
  }, [la])
  return la || reste ? <div className="sv-present" data-part={!la || undefined}>{dernier.current}</div> : null
}

/** La réponse, devenue lumière : du bouton à la fenêtre, en courbe. */
function Lumiere({ de, vers, fini }: { de: { x: number; y: number }; vers: { x: number; y: number }; fini: () => void }) {
  const el = useRef<HTMLSpanElement>(null)
  const fin = useRef(fini)
  fin.current = fini
  useEffect(() => {
    const e = el.current!
    let la = false
    const finir = () => { if (!la) { la = true; fin.current() } }
    // une courbe : elle part sur le côté, puis revient sur la fenêtre
    const cote = vers.x > L / 2 ? -1 : 1
    const pts = Array.from({ length: 15 }, (_, k) => {
      const t = k / 14
      const x = de.x + (vers.x - de.x) * t + Math.sin(Math.PI * t) * cote * 92
      const y = de.y + (vers.y - de.y) * (1 - (1 - t) ** 1.7)
      return { transform: `translate(${x}px,${y}px) scale(${0.5 + Math.sin(Math.PI * Math.min(1, t * 1.15)) * 0.9})`, opacity: t < 0.06 ? 0 : 1 }
    })
    const a = e.animate(pts, { duration: 880, easing: 'cubic-bezier(.35,.1,.3,1)', fill: 'both' })
    a.onfinish = finir
    const secours = window.setTimeout(finir, 1150)
    return () => { a.cancel(); window.clearTimeout(secours) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return <span ref={el} className="sv-lumiere" aria-hidden="true" />
}
