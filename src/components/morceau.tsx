import { memo, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import type { Piece } from '../lib/marionnettes'

/** La largeur de la figurine à l'écran, avant même qu'elle ne s'affiche ; quand on l'agrandit (« Mon personnage », de près),
 *  ses membres se redessinent plus finement. */
export function useLargeur(ref: RefObject<HTMLElement>): number {
  const [largeur, setLargeur] = useState(0)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const mesurer = () => setLargeur((l) => (el.offsetWidth > l * 1.12 ? el.offsetWidth : l))
    mesurer()
    if (typeof ResizeObserver === 'undefined') return
    // une seule fois, quand le zoom est fini
    let t = 0
    const o = new ResizeObserver(() => {
      window.clearTimeout(t)
      t = window.setTimeout(mesurer, 140)
    })
    o.observe(el)
    return () => {
      window.clearTimeout(t)
      o.disconnect()
    }
  }, [ref])
  return largeur
}

/** Dessiné deux fois plus fin que l'écran : le membre bouge et respire, le navigateur le pose entre deux pixels ; à la taille
 *  juste, il gardait à peine la moitié de la netteté de la figurine fixe (mesuré : 62 % sur Safari ; ainsi, 96 %). */
const FINESSE = 2.2

/** Un membre d'une marionnette (un personnage, un compagnon) : dessiné une fois sur sa petite toile, à la taille où on le
 *  voit (`largeur` : celle de toute la figurine, en points), puis plus jamais. Une toile, et pas une image : elle est là
 *  tout de suite, sans un instant de vide quand la marionnette remplace la figurine fixe. */
export const Morceau = memo(function Morceau({ planche, piece: q, largeur, className = '', refer }: { planche: CanvasImageSource; piece: Piece | undefined; largeur: number; className?: string; refer?: RefObject<HTMLCanvasElement> }) {
  const mien = useRef<HTMLCanvasElement>(null)
  const ref = refer ?? mien
  // la planche est à l'échelle d'une figurine de q.sw / q.w pixels de large
  const k = q && largeur ? Math.min(1, (largeur * (window.devicePixelRatio || 1) * FINESSE) / (q.sw / q.w)) : 0
  const w = q ? Math.max(1, Math.round(q.sw * k)) : 1, h = q ? Math.max(1, Math.round(q.sh * k)) : 1
  useLayoutEffect(() => {
    const c = ref.current?.getContext('2d')
    if (!c || !q || !k) return
    c.clearRect(0, 0, w, h)
    c.imageSmoothingQuality = 'high'
    c.drawImage(planche, q.sx, q.sy, q.sw, q.sh, 0, 0, w, h)
  }, [planche, q, w, h, k]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!q) return null
  return <canvas ref={ref} width={w} height={h} aria-hidden className={`pointer-events-none absolute max-w-none ${className}`} style={{ left: `${q.l * 100}%`, top: `${q.t * 100}%`, width: `${q.w * 100}%`, height: `${q.h * 100}%` }} />
})
