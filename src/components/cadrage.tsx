// Cadrer une image (Elisa, 29 nov. : « pouvoir cadrer l'image, zoomer, dézoomer ») : on la fait glisser dans le cadre,
// on la rapproche à deux doigts (ou avec le curseur), et on garde exactement ce qu'on voit dans le cadre. Sert à la
// couverture d'un album, à l'affiche d'une vidéo et aux photos d'un diaporama.
import { Minus, Plus, RotateCcw, X } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as PE } from 'react'
import { createPortal } from 'react-dom'
import { select, success, tap } from '../lib/haptic'

import { rectangleCadre, type Cadre, CADRE_CENTRE } from '../lib/cadre'
export { rectangleCadre, CADRE_CENTRE, type Cadre }
const ZOOM_MAX = 4
const borne = (v: number, m: number) => Math.max(-m, Math.min(m, v))

/** L'image telle qu'on la voit dans le cadre, en JPEG. */
export async function imageCadree(src: Blob | string, ratio: number, c: Cadre, largeur = 1600): Promise<Blob> {
  const img = await chargerImage(src)
  const r = rectangleCadre(img.naturalWidth, img.naturalHeight, ratio, c)
  // jamais plus grand que ce que l'image a vraiment
  const w = Math.round(Math.min(largeur, r.sw))
  const h = Math.round(w / ratio)
  const toile = document.createElement('canvas')
  toile.width = Math.max(1, w)
  toile.height = Math.max(1, h)
  const ctx = toile.getContext('2d')!
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, r.sx, r.sy, r.sw, r.sh, 0, 0, toile.width, toile.height)
  return new Promise<Blob>((res, rej) => toile.toBlob((b) => (b ? res(b) : rej(new Error('IMAGE_ILLISIBLE'))), 'image/jpeg', 0.88))
}

export function chargerImage(src: Blob | string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const i = new Image()
    const url = typeof src === 'string' ? src : URL.createObjectURL(src)
    if (typeof src === 'string' && !src.startsWith('blob:') && !src.startsWith('data:')) i.crossOrigin = 'anonymous'
    i.onload = () => {
      if (typeof src !== 'string') URL.revokeObjectURL(url)
      res(i)
    }
    i.onerror = () => rej(new Error('IMAGE_ILLISIBLE'))
    i.src = url
  })
}

/** L'écran pour cadrer : l'image hors du cadre reste visible, voilée ; on valide ce que montre le cadre. */
export function Cadrage({
  src,
  ratio,
  titre = 'Cadrer',
  initial = CADRE_CENTRE,
  valider = 'Valider',
  onClose,
  onCadre,
  mini = 1,
}: {
  src: Blob | string
  ratio: number
  titre?: string
  initial?: Cadre
  valider?: string
  onClose: () => void
  /** le réglage choisi ; le parent en fait une image avec `imageCadree` (ou le garde, pour un diaporama) */
  onCadre: (c: Cadre) => void | Promise<void>
  /** jusqu'où on peut reculer : 1, elle remplit toujours le cadre ; moins (le diaporama), on peut la voir entière, sur son
   *  fond flou */
  mini?: number
}) {
  const [url] = useState(() => (typeof src === 'string' ? src : URL.createObjectURL(src)))
  useEffect(() => () => void (typeof src !== 'string' && URL.revokeObjectURL(url)), [src, url])
  const [taille, setTaille] = useState<{ nw: number; nh: number } | null>(null)
  const [c, setC] = useState<Cadre>(initial)
  const [occupe, setOccupe] = useState(false)
  const zone = useRef<HTMLDivElement>(null)
  const [fw, setFw] = useState(320)
  useLayoutEffect(() => {
    const z = zone.current
    if (!z) return
    const mesurer = () => {
      const r = z.getBoundingClientRect()
      // le cadre tient dans la zone, en largeur comme en hauteur
      setFw(Math.max(120, Math.min(r.width - 32, (r.height - 24) * ratio)))
    }
    mesurer()
    const o = new ResizeObserver(mesurer)
    o.observe(z)
    return () => o.disconnect()
  }, [ratio])
  const fh = fw / ratio

  // les doigts posés : un fait glisser, deux rapprochent ou éloignent
  const doigts = useRef(new Map<number, { x: number; y: number }>())
  const depart = useRef<{ c: Cadre; d: number; mx: number; my: number } | null>(null)
  const geste = () => {
    const p = [...doigts.current.values()]
    const mx = p.reduce((a, q) => a + q.x, 0) / p.length
    const my = p.reduce((a, q) => a + q.y, 0) / p.length
    const d = p.length > 1 ? Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) : 0
    return { mx, my, d }
  }
  const borner = (n: Cadre): Cadre => {
    if (!taille) return n
    const z = Math.max(mini, Math.min(ZOOM_MAX, n.z))
    const s = Math.max(fw / taille.nw, fh / taille.nh) * z
    // (plus petite que le cadre dans un sens : elle y reste au milieu)
    const mx = Math.max(0, (taille.nw * s - fw) / 2 / fw)
    const my = Math.max(0, (taille.nh * s - fh) / 2 / fh)
    return { z, x: borne(n.x, mx), y: borne(n.y, my) }
  }
  const poser = (e: PE<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    doigts.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const g = geste()
    depart.current = { c, d: g.d, mx: g.mx, my: g.my }
  }
  const bouger = (e: PE<HTMLDivElement>) => {
    if (!doigts.current.has(e.pointerId) || !depart.current) return
    doigts.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const g = geste()
    const d0 = depart.current
    const z = d0.d > 0 && g.d > 0 ? d0.c.z * (g.d / d0.d) : d0.c.z
    setC(borner({ z, x: d0.c.x + (g.mx - d0.mx) / fw, y: d0.c.y + (g.my - d0.my) / fh }))
  }
  const lever = (e: PE<HTMLDivElement>) => {
    doigts.current.delete(e.pointerId)
    const g = doigts.current.size ? geste() : null
    depart.current = g ? { c, d: g.d, mx: g.mx, my: g.my } : null
  }
  // toujours dans les bornes quand on connaît l'image et le cadre
  useEffect(() => setC((v) => borner(v)), [taille, fw]) // eslint-disable-line react-hooks/exhaustive-deps

  const s = taille ? Math.max(fw / taille.nw, fh / taille.nh) * c.z : 1
  const dw = taille ? taille.nw * s : fw
  const dh = taille ? taille.nh * s : fh
  const zoomer = (z: number) => setC((v) => borner({ ...v, z }))

  return createPortal(
    <div data-sortie="fondu" className="anim-fondu fixed inset-0 z-95 flex flex-col bg-[#0B0A10] text-white" role="dialog" aria-modal="true" aria-label={titre}>
      <div className="flex items-center justify-between gap-3 px-4" style={{ paddingTop: 'calc(var(--sat) + 10px)' }}>
        <button onClick={() => { tap(); onClose() }} className="flex h-11 w-11 items-center justify-center rounded-full bg-white/15" aria-label="Annuler">
          <X size={21} />
        </button>
        <p className="min-w-0 flex-1 truncate text-center text-corps font-semibold">{titre}</p>
        <button
          disabled={!taille || occupe}
          onClick={async () => {
            setOccupe(true)
            try {
              await onCadre(c)
              success()
            } finally {
              setOccupe(false)
            }
          }}
          className="presse flex h-11 items-center rounded-full bg-teinte px-4 text-sous font-bold text-white disabled:opacity-50"
        >
          {occupe ? '…' : valider}
        </button>
      </div>
      <div
        ref={zone}
        className="relative flex min-h-0 flex-1 touch-none select-none items-center justify-center overflow-hidden"
        onPointerDown={poser}
        onPointerMove={bouger}
        onPointerUp={lever}
        onPointerCancel={lever}
        onWheel={(e) => zoomer(c.z * (e.deltaY < 0 ? 1.08 : 1 / 1.08))}
      >
        <div className="relative" style={{ width: fw, height: fh }}>
          {mini < 1 && <span className="pointer-events-none absolute inset-0 overflow-hidden rounded-[16px]" aria-hidden="true"><img src={url} alt="" className="h-full w-full scale-125 object-cover blur-xl brightness-75" /></span>}
          <img
            src={url}
            alt=""
            draggable={false}
            onLoad={(e) => setTaille({ nw: e.currentTarget.naturalWidth, nh: e.currentTarget.naturalHeight })}
            className="pointer-events-none absolute left-1/2 top-1/2 max-w-none"
            style={{ width: dw, height: dh, transform: `translate(calc(-50% + ${c.x * fw}px), calc(-50% + ${c.y * fh}px))`, opacity: taille ? 1 : 0 }}
          />
          {/* le cadre : net dedans, voilé autour, avec sa grille des tiers */}
          <span className="pointer-events-none absolute inset-0 rounded-[16px] ring-2 ring-white/90" style={{ boxShadow: '0 0 0 9999px rgba(11,10,16,0.62)' }} />
          <span className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3 overflow-hidden rounded-[16px] opacity-40" aria-hidden="true">
            {Array.from({ length: 9 }, (_, k) => <span key={k} className="border-[0.5px] border-white/50" />)}
          </span>
        </div>
      </div>
      <div className="px-5 pt-2" style={{ paddingBottom: 'calc(var(--sab) + 16px)' }}>
        <p className="text-center text-note text-white/70">Fais glisser l’image, rapproche-la à deux doigts.</p>
        <div className="mt-3 flex items-center gap-3">
          <button onClick={() => { select(); zoomer(c.z / 1.25) }} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/15" aria-label="Dézoomer">
            <Minus size={19} />
          </button>
          <input
            type="range"
            min={mini}
            max={ZOOM_MAX}
            step={0.01}
            value={c.z}
            onChange={(e) => zoomer(Number(e.target.value))}
            className="video-trait h-11 flex-1"
            style={{ ['--fini' as string]: `${((c.z - mini) / (ZOOM_MAX - mini)) * 100}%` }}
            aria-label="Zoom"
            aria-valuetext={`${Math.round(c.z * 100)} %`}
          />
          <button onClick={() => { select(); zoomer(c.z * 1.25) }} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/15" aria-label="Zoomer">
            <Plus size={19} />
          </button>
          <button onClick={() => { tap(); setC({ ...CADRE_CENTRE, z: mini }) }} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/15" aria-label="Recentrer">
            <RotateCcw size={18} />
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
