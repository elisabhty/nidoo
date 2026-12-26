import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type HTMLAttributes, type RefObject } from 'react'
import { colonnesEgales, ecartQuiDepasse } from '../lib/personnes'

/**
 * Une rangée de têtes (ou de prénoms) à choisir, qui défile de côté dans une grande famille. Trois choses qu'une simple
 * bande ne fait pas (Elisa, 23 déc. : « regarde ailleurs si ça pourrait faire pareil ») :
 *  - la dernière tête visible est toujours coupée vers son milieu, jamais juste au bord : on devine les autres ;
 *  - un fondu, du côté où il reste quelqu'un ;
 *  - la personne choisie est à l'écran, dès l'ouverture. `choisi` change avec le choix.
 */
export function Rangee({ ecart, choisi, boite, className = '', style, onScroll, children, ...reste }: HTMLAttributes<HTMLDivElement> & {
  /** l'écart prévu entre deux, en px */
  ecart: number
  choisi?: string
  boite?: RefObject<HTMLDivElement>
}) {
  const ici = useRef<HTMLDivElement>(null)
  const ref = boite ?? ici
  const [gap, setGap] = useState(ecart)
  const [bords, setBords] = useState({ g: false, d: false })
  // ce qui est déjà réglé : on ne redemande un rendu que si quelque chose change (en développement, quatre têtes qui tiennent
  // juste en se serrant, sur 360 points, tournaient sans fin)
  const regle = useRef({ gap: ecart, g: false, d: false })
  const suivre = useCallback(() => {
    const el = ref.current
    if (!el) return
    const g = el.scrollLeft > 2
    const d = el.scrollLeft + el.clientWidth < el.scrollWidth - 2
    if (regle.current.g === g && regle.current.d === d) return
    regle.current = { ...regle.current, g, d }
    setBords({ g, d })
  }, [ref])
  const regler = useCallback(() => {
    const el = ref.current
    if (!el?.clientWidth) return
    const s = getComputedStyle(el)
    const debut = parseFloat(s.paddingLeft) || 0
    const juste = ecartQuiDepasse([...el.children].map((x) => (x as HTMLElement).offsetWidth), el.clientWidth - debut, ecart, parseFloat(s.paddingRight) || 0)
    if (juste !== regle.current.gap) {
      regle.current = { ...regle.current, gap: juste }
      setGap(juste)
    }
    suivre()
  }, [ref, ecart, suivre])
  // à chaque rendu : quelqu'un arrive, un prénom change de largeur (rien ne bouge si rien n'a changé)
  useLayoutEffect(regler)
  useEffect(() => {
    const el = ref.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const o = new ResizeObserver(regler)
    o.observe(el)
    return () => o.disconnect()
  }, [ref, regler])
  const vu = useRef(false)
  useEffect(() => {
    const el = ref.current
    const premier = !vu.current
    vu.current = true
    if (!el?.clientWidth) return
    const a = el.getBoundingClientRect()
    const g = a.left + (el.scrollLeft > 2 ? 20 : 0)
    const d = a.right - (el.scrollLeft + el.clientWidth < el.scrollWidth - 2 ? 20 : 0)
    const places = [...el.querySelectorAll<HTMLElement>('[aria-pressed="true"], [aria-checked="true"]')].map((x) => x.getBoundingClientRect())
    // une déjà bien en vue (hors du fondu) : rien ne bouge sous le doigt, même quand on en coche plusieurs
    if (!places.length || places.some((b) => b.left >= g && b.right <= d)) return
    const milieu = (a.left + a.right) / 2
    const b = places.reduce((x, y) => (Math.abs(y.left + y.width / 2 - milieu) < Math.abs(x.left + x.width / 2 - milieu) ? y : x))
    const calme = premier || window.matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollTo({ left: el.scrollLeft + b.left - a.left - (el.clientWidth - b.width) / 2, behavior: calme ? 'auto' : 'smooth' })
  }, [ref, choisi])
  return (
    <div
      {...reste}
      ref={ref}
      onScroll={(e) => {
        suivre()
        onScroll?.(e)
      }}
      className={`no-bar flex overflow-x-auto ${bords.d ? 'mask-r-from-[calc(100%-22px)]' : ''} ${bords.g ? 'mask-l-from-[calc(100%-22px)]' : ''} ${className}`}
      style={{ ...style, columnGap: gap }}
    >
      {children}
    </div>
  )
}

/** Toutes les têtes à l'écran, sur des rangées égales (dix : cinq et cinq) : personne n'est caché sur le côté. Pour ce
 *  qu'on vient regarder (qui a répondu) et pour cocher plusieurs personnes. `large` : la place qu'il faut à chacune. */
export function ToutesLesTetes({ n, large, className = '', style, children, ...reste }: HTMLAttributes<HTMLDivElement> & { n: number; large: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const [cols, setCols] = useState(() => colonnesEgales(n, 5))
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const regler = () => {
      const s = getComputedStyle(el)
      const w = el.clientWidth - (parseFloat(s.paddingLeft) || 0) - (parseFloat(s.paddingRight) || 0)
      if (w > 0) setCols(colonnesEgales(n, w / large))
    }
    regler()
    if (typeof ResizeObserver === 'undefined') return
    const o = new ResizeObserver(regler)
    o.observe(el)
    return () => o.disconnect()
  }, [n, large])
  return (
    <div {...reste} ref={ref} className={`toutes-tetes ${className}`} style={{ ...style, '--par-rangee': cols } as CSSProperties}>
      {children}
    </div>
  )
}
