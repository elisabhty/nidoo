import { useLayoutEffect, useRef, type ComponentPropsWithoutRef } from 'react'
import { animable } from '../lib/animer'

/** Une étape du chemin (lib/vieMaison.ts, chemin) : où passer, large de `l` %, au rang `z`. */
export type Etape = { x: number; y: number; l: number; z: number }

/** Quelqu'un dans le jardin, posé à `x` et `y` (% de la scène, le milieu de ses pieds), large de `l` %. Quand il change de
 *  place, il l'a tout de suite dans la page, et il y va à pied par une transformation, jouée par le téléphone.
 *  (Elisa, 27 déc. : « moins fluide », « au ralenti ». Avant, c'étaient `left`, `bottom` et `width` qui avançaient : la mise en
 *  page de la scène, et chaque membre du personnage, refaits à chaque image, les deux tiers du temps.)
 *  `etapes` : le détour derrière les autres, quand la ligne droite les traverserait ; son rang suit ses pieds tout du
 *  long, plus bas à l'écran plus devant, au lieu de passer devant ou derrière au hasard comme un fantôme. */
export function Marcheur({ x, y, l, duree, allure, etapes, style, ...reste }: ComponentPropsWithoutRef<'button'> & { x: number; y: number; l: number; /** ms */ duree: number; allure: string; etapes?: Etape[] }) {
  const ref = useRef<HTMLButtonElement>(null)
  const avant = useRef<{ x: number; y: number; l: number; z: number } | null>(null)
  useLayoutEffect(() => {
    const el = ref.current
    const a = avant.current
    const z = typeof style?.zIndex === 'number' ? style.zIndex : 7
    avant.current = { x, y, l, z }
    if (!el || !a || (a.x === x && a.y === y && a.l === l) || !animable()) return
    const scene = el.offsetParent
    if (!scene) return
    // déjà en chemin : il repart de là où il en est
    let dx = 0, dy = 0, k = 1
    const chemin = el.getAnimations().find((n) => n.id === 'chemin')
    if (chemin) {
      const m = new DOMMatrix(getComputedStyle(el).transform)
      dx = m.e
      dy = m.f
      k = m.a
      chemin.cancel()
    }
    const W = scene.clientWidth, H = scene.clientHeight
    const pose = (p: { x: number; y: number; l: number }) => `translate(${((p.x - x) / 100) * W}px, ${((y - p.y) / 100) * H}px) scale(${p.l / l})`
    const points = [a, ...(etapes ?? []), { x, y, l, z }]
    // chaque étape à son moment, à allure régulière : le temps de chaque bout selon sa longueur
    const bouts = points.slice(1).map((p, n) => Math.hypot(((p.x - points[n].x) / 100) * W, ((p.y - points[n].y) / 100) * H))
    const total = bouts.reduce((t, b) => t + b, 0) || 1
    let fait = 0
    const images = points.map((p, n) => {
      if (n) fait += bouts[n - 1]
      const debut = n === 0
      return {
        transform: debut ? `translate(${dx + ((a.x - x) / 100) * W}px, ${dy + ((y - a.y) / 100) * H}px) scale(${k * (a.l / l)})` : n === points.length - 1 ? 'none' : pose(p),
        zIndex: p.z,
        offset: n === points.length - 1 ? 1 : fait / total,
      }
    })
    el.animate(images, { duration: duree, easing: allure, fill: 'backwards', id: 'chemin' })
  }, [x, y, l]) // eslint-disable-line react-hooks/exhaustive-deps
  return <button ref={ref} {...reste} style={{ ...style, left: `${x}%`, bottom: `${y}%`, width: `${l}%`, transformOrigin: '50% 100%' }} />
}
