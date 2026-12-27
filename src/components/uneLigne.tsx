// Une petite phrase qui tiendrait presque sur une ligne (Elisa, 27 déc. : « la phrase du haut peut tenir en une phrase ») :
// elle se resserre un peu, jamais sous une taille lisible, au lieu de laisser trois mots sur une deuxième ligne. Si elle est
// vraiment trop longue (un grand prénom, une autre langue, de grands caractères), elle passe à la ligne, à sa taille.
import { useLayoutEffect, useRef, type ReactNode } from 'react'

export function UneLigne({ children, className = '', min = 13.5, titre }: { /** c'est un titre (h2) */ titre?: boolean; children: ReactNode; className?: string; /** la plus petite taille, en px */ min?: number }) {
  const p = useRef<HTMLParagraphElement>(null)
  useLayoutEffect(() => {
    const e = p.current
    if (!e) return
    let large = -1
    const poser = () => {
      const place = e.clientWidth
      if (!place) return
      large = place
      e.style.fontSize = ''
      e.style.whiteSpace = 'nowrap'
      const taille = parseFloat(getComputedStyle(e).fontSize), bords = parseFloat(getComputedStyle(e).paddingLeft) + parseFloat(getComputedStyle(e).paddingRight)
      const g = document.createRange()
      g.selectNodeContents(e)
      const mots = g.getBoundingClientRect().width / (e.offsetWidth ? e.getBoundingClientRect().width / e.offsetWidth : 1), t = (taille * (place - bords)) / mots
      if (mots <= place - bords) e.style.whiteSpace = ''
      else if (t * 0.995 >= min) e.style.fontSize = `${Math.floor(t * 9.95) / 10}px`
      else e.style.whiteSpace = ''
    }
    poser()
    const o = new ResizeObserver(() => { if (e.clientWidth !== large) poser() })
    o.observe(e)
    void document.fonts?.ready.then(poser)
    return () => o.disconnect()
  }, [children, min])
  const E = titre ? 'h2' : 'p'
  return <E ref={p as never} className={className}>{children}</E>
}
