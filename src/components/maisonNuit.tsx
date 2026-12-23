// La maison de la famille, la nuit, sur son île (« La maison s'éveille », Elisa, 22 déc.). Éteinte d'abord. Ses fenêtres
// s'allument une par une, au rythme de la voix ; sa lanterne attend l'étoile. Réveillée, elle retrouve ses couleurs
// de jour. Les images de nuit viennent de celles de jour : scripts/maisons_nuit.py.
import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react'
import type { HouseType } from '../lib/types'
import { PetFigure } from './pet'

/** Chaque fenêtre (en % : gauche, haut, droite, bas), avec un peu de marge pour son halo. L'ordre est celui où elles
 *  s'allument : d'abord près de la porte, puis vers le toit. */
const FENETRES: Record<HouseType, readonly (readonly [number, number, number, number])[]> = {
  maison: [[17, 60, 37, 81], [61, 60, 81, 81], [29, 37, 44.5, 54], [50.5, 37, 66, 54]],
  appartement: [[28, 68, 43.5, 85], [63, 68, 78, 85], [31, 43, 48, 61], [57, 43, 73.5, 61], [31, 18, 48, 33.5], [57, 18, 73.5, 36.5]],
  chalet: [[57.5, 59, 75, 77], [32.5, 35.5, 47.5, 52], [50.5, 35.5, 65.5, 52]],
}

/** Le milieu de la porte (en % de l'image de la maison). */
const PORTES: Record<HouseType, readonly [number, number]> = { maison: [48.5, 77], appartement: [53, 81], chalet: [44, 75] }

export type Maison = {
  /** 0 éteinte, 1 tout allumée : chaque fenêtre suit à sa façon, comme les barres d'une musique */ eclairer(force: number, t: number): void
  /** où est la lanterne à l'écran (l'étoile vient s'y poser), et le milieu du toit */ lanterne(): { x: number; y: number }
  /** où est la porte à l'écran (ce qu'on dit à Siri entre par là) */ porte(): { x: number; y: number }
}

export const MaisonNuit = forwardRef<Maison, { type: HouseType; compagnon?: string | null; lanterne: boolean; reveillee: boolean; attentive?: boolean }>(function MaisonNuit({ type, compagnon, lanterne, reveillee, attentive }, ref) {
  const vitres = useRef<(HTMLSpanElement | null)[]>([])
  const sol = useRef<HTMLSpanElement>(null)
  const lampe = useRef<HTMLSpanElement>(null)
  const facade = useRef<HTMLSpanElement>(null)
  useImperativeHandle(ref, () => ({
    eclairer(force, t) {
      const n = FENETRES[type].length
      FENETRES[type].forEach((_, i) => {
        const e = vitres.current[i]
        if (!e) return
        // la voix monte d'étage en étage : plus elle est forte, plus on va vers le toit, et chacune vibre un peu
        const seuil = (i / n) * 0.42
        const vibre = 0.86 + 0.14 * Math.sin(t / (90 + i * 23) + i * 2.1)
        e.style.opacity = String(Math.max(0, Math.min(1, ((force - seuil) / 0.5) * vibre)))
      })
      if (sol.current) sol.current.style.opacity = String(Math.min(1, force * 0.9))
    },
    lanterne() {
      const r = lampe.current?.getBoundingClientRect()
      return r ? { x: r.left + r.width * 0.5, y: r.top + r.height * 0.49 } : { x: 0, y: 0 }
    },
    porte() {
      const r = facade.current?.getBoundingClientRect(), [x, y] = PORTES[type]
      return r ? { x: r.left + (r.width * x) / 100, y: r.top + (r.height * y) / 100 } : { x: 0, y: 0 }
    },
  }), [type])
  // les images de jour, prêtes avant le réveil
  useEffect(() => { for (const x of [`maison-${type}`, 'accueil/ile', 'deco-lanterne', 'deco-arbre', 'deco-fleurs']) new Image().src = `./art/${x}.webp` }, [type])
  /** la nuit, et le jour par-dessus qui apparaît au réveil */
  const deux = (nuit: string, jour: string) => <>
    <img src={`./art/nuit/${nuit}.webp`} alt="" draggable={false} />
    <img className="mn-jour" src={`./art/${jour}.webp`} alt="" draggable={false} />
  </>
  return (
    <div className="mn" data-decor={type} data-lanterne={lanterne || undefined} data-reveillee={reveillee || undefined} data-attentive={attentive || undefined} aria-hidden="true">
      <span className="mn-halo" />
      <span className="mn-terre">{deux('ile', 'accueil/ile')}</span>
      <span ref={sol} className="mn-sol" />
      <span className="mn-arbre">{deux('deco-arbre', 'deco-arbre')}</span>
      <span ref={facade} className="mn-maison">
        {deux(`maison-${type}`, `maison-${type}`)}
        {FENETRES[type].map(([g, h, d, b], i) => (
          <span key={i} ref={(e) => { vitres.current[i] = e }} className="mn-vitre">
            <i style={{ left: `${(g + d) / 2}%`, top: `${(h + b) / 2}%`, width: `${(d - g) * 2.7}%` }} />
            <img src={`./art/nuit/maison-${type}-vitres.webp`} alt="" draggable={false} style={{ clipPath: `inset(${h}% ${100 - d}% ${100 - b}% ${g}%)`, WebkitClipPath: `inset(${h}% ${100 - d}% ${100 - b}% ${g}%)` }} />
          </span>
        ))}
      </span>
      <span className="mn-fleurs">{deux('deco-fleurs', 'deco-fleurs')}</span>
      <span ref={lampe} className="mn-lanterne">
        <i />
        {deux('deco-lanterne', 'deco-lanterne')}
        <img className="mn-flamme" src="./art/nuit/deco-lanterne-vitres.webp" alt="" draggable={false} />
      </span>
      <span className="mn-mochi"><img src="./art/porte-panda.webp" alt="" draggable={false} /></span>
      {compagnon && <span className="mn-animal"><PetFigure pet={{ species: compagnon, outfit: null }} yeux="cligne" className="w-full" /></span>}
    </div>
  )
})
