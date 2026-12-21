import { useEffect, useRef } from 'react'

/** Une rangée qui défile sur le côté : quand le choix vient de la phrase tapée (« Papa doit… »), il peut être hors de
 *  l'écran. La rangée glisse jusqu'à lui ; un choix déjà visible ne bouge rien. `cle` change avec le choix. */
export function useVoirChoisi<T extends HTMLElement>(cle: string) {
  const ref = useRef<T>(null)
  useEffect(() => {
    const el = ref.current
    const choisi = el?.querySelector<HTMLElement>('[aria-pressed="true"], [aria-checked="true"]')
    if (!el || !choisi) return
    const a = el.getBoundingClientRect()
    const b = choisi.getBoundingClientRect()
    if (!a.width || (b.left >= a.left && b.right <= a.right)) return
    const calme = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollTo({ left: el.scrollLeft + b.left - a.left - 16, behavior: calme ? 'auto' : 'smooth' })
  }, [cle])
  return ref
}
