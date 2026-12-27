import { useLayoutEffect, useRef, type ComponentPropsWithoutRef } from 'react'
import { animable } from '../lib/animer'

/** Quelqu'un dans le jardin, posé à `x` et `y` (% de la scène, le milieu de ses pieds), large de `l` %. Quand il change de
 *  place, il l'a tout de suite dans la page, et il y va à pied par une transformation, jouée par le téléphone.
 *  (Elisa, 27 déc. : « moins fluide », « au ralenti ». Avant, c'étaient `left`, `bottom` et `width` qui avançaient : la mise en
 *  page de la scène, et chaque membre du personnage, refaits à chaque image, les deux tiers du temps.) */
export function Marcheur({ x, y, l, duree, allure, style, ...reste }: ComponentPropsWithoutRef<'button'> & { x: number; y: number; l: number; /** ms */ duree: number; allure: string }) {
  const ref = useRef<HTMLButtonElement>(null)
  const avant = useRef<{ x: number; y: number; l: number } | null>(null)
  useLayoutEffect(() => {
    const el = ref.current
    const a = avant.current
    avant.current = { x, y, l }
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
    dx += ((a.x - x) / 100) * scene.clientWidth
    dy += ((y - a.y) / 100) * scene.clientHeight
    k *= a.l / l
    el.animate([{ transform: `translate(${dx}px, ${dy}px) scale(${k})` }, { transform: 'none' }], { duration: duree, easing: allure, fill: 'backwards', id: 'chemin' })
  }, [x, y, l]) // eslint-disable-line react-hooks/exhaustive-deps
  return <button ref={ref} {...reste} style={{ ...style, left: `${x}%`, bottom: `${y}%`, width: `${l}%`, transformOrigin: '50% 100%' }} />
}
