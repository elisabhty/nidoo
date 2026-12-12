import { Eraser, Undo2 } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { select, tap } from '../lib/haptic'
import { ENCRES, FEUILLE_H, FEUILLE_W, type Dessin, type Trait } from '../lib/parties'

// Une petite ardoise pour dessiner du doigt (dessine et devine, téléphone dessiné),
// et de quoi afficher un dessin. Les traits sont gardés en points sur une feuille de 1000 × 750.

const EPAISSEURS = [7, 14, 28]
const MAX_POINTS = 6000

const pts = (p: number[]) => {
  const q = p.length === 2 ? [p[0], p[1], p[0] + 0.5, p[1] + 0.5] : p
  let s = ''
  for (let i = 0; i < q.length; i += 2) s += `${q[i]},${q[i + 1]} `
  return s
}

/** Les paillettes dorées et l'arc-en-ciel : des motifs, que chaque feuille déclare (un id par feuille). Les paillettes
 *  scintillent doucement (le motif glisse le long du trait), sauf avec « Réduire les animations ». */
function Motifs({ id }: { id: string }) {
  const calme = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  return (
    <defs>
      <pattern id={`${id}-paillettes`} width="44" height="44" patternUnits="userSpaceOnUse">
        <rect width="44" height="44" fill="#E8B23A" />
        <circle cx="6" cy="8" r="3.4" fill="#FFF7CF" />
        <circle cx="24" cy="5" r="2.2" fill="#FFFFFF" />
        <circle cx="35" cy="19" r="3.8" fill="#FFE07A" />
        <circle cx="14" cy="24" r="2.6" fill="#FFFFFF" />
        <circle cx="31" cy="36" r="2.4" fill="#FFF3B0" />
        <circle cx="5" cy="38" r="2" fill="#C98411" />
        <circle cx="21" cy="15" r="1.6" fill="#B8740C" />
        <circle cx="41" cy="7" r="1.5" fill="#FFFFFF" />
        <circle cx="18" cy="38" r="1.8" fill="#FFFFFF" />
        <path d="M27 24 l1.4 3.6 3.6 1.4 -3.6 1.4 -1.4 3.6 -1.4 -3.6 -3.6 -1.4 3.6 -1.4z" fill="#FFFFFF" />
        {!calme && <animateTransform attributeName="patternTransform" type="translate" from="0 0" to="44 44" dur="4s" repeatCount="indefinite" />}
      </pattern>
      <linearGradient id={`${id}-arcenciel`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={FEUILLE_W} y2={FEUILLE_H}>
        {['#E5484D', '#F5A524', '#FFD23F', '#2F9E5B', '#2F7FE0', '#8A5CF0', '#F27BB5'].map((c, i) => (
          <stop key={c} offset={`${(i / 6) * 100}%`} stopColor={c} />
        ))}
      </linearGradient>
    </defs>
  )
}
/** La couleur d'un trait (un motif pour les paillettes et l'arc-en-ciel). */
const encreDe = (c: number, id: string) => {
  const e = ENCRES[c] ?? ENCRES[0]
  return e === 'paillettes' || e === 'arcenciel' ? `url(#${id}-${e})` : e
}
/** L'échantillon d'une couleur, sur un bouton (CSS). */
const echantillon = (e: string) =>
  e === 'paillettes'
    ? 'radial-gradient(circle at 30% 30%, #FFFFFF 0 9%, transparent 10%), radial-gradient(circle at 68% 42%, #FFF7CF 0 8%, transparent 9%), radial-gradient(circle at 45% 72%, #FFFFFF 0 7%, transparent 8%), radial-gradient(circle at 76% 76%, #FFE07A 0 9%, transparent 10%), #E8B23A'
    : e === 'arcenciel'
      ? 'conic-gradient(#E5484D, #F5A524, #FFD23F, #2F9E5B, #2F7FE0, #8A5CF0, #F27BB5, #E5484D)'
      : e
const NOMS = ['Noir', 'Rouge', 'Bleu', 'Vert', 'Orange', 'Violet', 'Jaune', 'Rose', 'Marron', 'Gris', 'Paillettes dorées', 'Arc-en-ciel']

export function DessinVue({ d, className = '', fond = '#FFFDF8' }: { d: Dessin | null | undefined; className?: string; fond?: string }) {
  const id = useId().replace(/:/g, '')
  return (
    <svg viewBox={`0 0 ${FEUILLE_W} ${FEUILLE_H}`} className={`block w-full rounded-[18px] ${className}`} style={{ background: fond, aspectRatio: `${FEUILLE_W} / ${FEUILLE_H}` }} role="img" aria-label="Un dessin">
      <Motifs id={id} />
      {(d ?? []).map((t, i) => (
        <polyline key={i} points={pts(t.p)} fill="none" stroke={encreDe(t.c, id)} strokeWidth={t.w} strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </svg>
  )
}

export function Ardoise({ value, onChange }: { value: Dessin; onChange: (d: Dessin) => void }) {
  const id = useId().replace(/:/g, '')
  const svg = useRef<SVGSVGElement>(null)
  const [encre, setEncre] = useState(0)
  const [ep, setEp] = useState(1)
  const [cur, setCur] = useState<Trait | null>(null)
  const curRef = useRef<Trait | null>(null)
  const total = value.reduce((n, t) => n + t.p.length / 2, 0)
  // Sur iPhone, la page défilait pendant qu'on dessinait : on bloque le geste natif sur l'ardoise
  // (les écouteurs de React sont « passifs », il faut un vrai preventDefault).
  useEffect(() => {
    const el = svg.current
    if (!el) return
    const stop = (e: TouchEvent) => e.preventDefault()
    el.addEventListener('touchstart', stop, { passive: false })
    el.addEventListener('touchmove', stop, { passive: false })
    return () => {
      el.removeEventListener('touchstart', stop)
      el.removeEventListener('touchmove', stop)
    }
  }, [])

  const point = (e: React.PointerEvent) => {
    const r = svg.current!.getBoundingClientRect()
    return [Math.round(((e.clientX - r.left) / r.width) * FEUILLE_W), Math.round(((e.clientY - r.top) / r.height) * FEUILLE_H)]
  }
  const down = (e: React.PointerEvent) => {
    if (total >= MAX_POINTS) return
    svg.current?.setPointerCapture(e.pointerId)
    const t: Trait = { c: encre, w: EPAISSEURS[ep], p: point(e) }
    curRef.current = t
    setCur(t)
  }
  const move = (e: React.PointerEvent) => {
    const t = curRef.current
    if (!t) return
    const [x, y] = point(e)
    const n = t.p.length
    if (Math.hypot(x - t.p[n - 2], y - t.p[n - 1]) < 6 || total + n / 2 >= MAX_POINTS) return
    const next = { ...t, p: [...t.p, Math.max(0, Math.min(FEUILLE_W, x)), Math.max(0, Math.min(FEUILLE_H, y))] }
    curRef.current = next
    setCur(next)
  }
  const up = () => {
    const t = curRef.current
    curRef.current = null
    setCur(null)
    if (t) onChange([...value, t])
  }

  return (
    <div>
      {/* annuler et tout effacer, posés sur l'ardoise : la feuille garde toute la place (tout tient dans l'écran, 12 déc.) */}
      <div className="ardoise-feuille relative mx-auto">
        <svg
          ref={svg}
          viewBox={`0 0 ${FEUILLE_W} ${FEUILLE_H}`}
          className="block w-full touch-none select-none rounded-groupe shadow-carte ring-1 ring-black/5"
          style={{ background: '#FFFDF8', aspectRatio: `${FEUILLE_W} / ${FEUILLE_H}`, touchAction: 'none' }}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          role="img"
          aria-label="L’ardoise : dessine avec le doigt"
        >
          <Motifs id={id} />
          {[...value, ...(cur ? [cur] : [])].map((t, i) => (
            <polyline key={i} points={pts(t.p)} fill="none" stroke={encreDe(t.c, id)} strokeWidth={t.w} strokeLinecap="round" strokeLinejoin="round" />
          ))}
        </svg>
        {value.length > 0 && (
          <div className="absolute right-2 top-2 flex gap-1.5">
            <button
              aria-label="Annuler le dernier trait"
              onClick={() => {
                tap()
                onChange(value.slice(0, -1))
              }}
              className="presse flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-teinte shadow-carte"
            >
              <Undo2 size={18} strokeWidth={2.4} />
            </button>
            <button
              aria-label="Tout effacer"
              onClick={() => {
                tap()
                onChange([])
              }}
              className="presse flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-rouge shadow-carte"
            >
              <Eraser size={18} strokeWidth={2.4} />
            </button>
          </div>
        )}
      </div>
      {/* les couleurs sur une ligne qui glisse (douze, dont les paillettes et l'arc-en-ciel), les épaisseurs à droite */}
      <div className="mt-2 flex items-center gap-1">
        <div className="no-bar -my-1 flex min-w-0 flex-1 gap-0.5 overflow-x-auto py-1 pl-1" role="group" aria-label="Les couleurs">
          {ENCRES.map((c, i) => (
            <button
              key={c}
              aria-label={NOMS[i] ?? `Couleur ${i + 1}`}
              aria-pressed={encre === i}
              onClick={() => {
                select()
                setEncre(i)
              }}
              className="presse flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
            >
              <span
                className={`block h-7 w-7 rounded-full transition-transform duration-150 ${encre === i ? 'scale-105' : ''}`}
                style={{ background: echantillon(c), boxShadow: encre === i ? `0 0 0 2.5px #fff, 0 0 0 4.5px ${c === 'paillettes' ? '#E8B23A' : c === 'arcenciel' ? '#8A5CF0' : c}` : 'inset 0 0 0 1px rgba(0,0,0,0.08)' }}
              />
            </button>
          ))}
        </div>
        <div className="flex shrink-0 items-center border-l border-trait pl-1" role="group" aria-label="L’épaisseur">
          {EPAISSEURS.map((w, i) => (
            <button
              key={w}
              aria-label={['Trait fin', 'Trait moyen', 'Trait épais'][i]}
              aria-pressed={ep === i}
              onClick={() => {
                select()
                setEp(i)
              }}
              className={`presse flex h-9 w-8 items-center justify-center rounded-full ${ep === i ? 'bg-teinte-doux' : ''}`}
            >
              <span className="block rounded-full" style={{ width: 5 + i * 5, height: 5 + i * 5, background: echantillon(ENCRES[encre]) }} />
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
