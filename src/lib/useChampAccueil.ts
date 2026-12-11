import { useLayoutEffect, useRef } from 'react'

/** Le clavier peut déjà être ouvert quand on passe au champ suivant. Vérifier la
 * zone après sa mise en page, sans déplacer le document ni suivre les défilements manuels. */
export function useChampAccueil<T extends HTMLElement>(actif = true) {
  const ref = useRef<T>(null)
  useLayoutEffect(() => {
    const zone = ref.current
    if (!actif || !zone) return
    let frame = 0
    const montrer = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const champ = document.activeElement
        if (!(champ instanceof HTMLInputElement) || !zone.contains(champ) || !zone.closest('[data-keyboard]')) return
        const rect = champ.getBoundingClientRect()
        const limite = zone.getBoundingClientRect()
        const bas = rect.bottom - limite.bottom + 16
        const haut = rect.top - limite.top - 16
        if (bas > 0) zone.scrollTop += Math.ceil(bas)
        else if (haut < 0) zone.scrollTop += Math.floor(haut)
      })
    }
    const observer = new ResizeObserver(montrer)
    observer.observe(zone)
    zone.addEventListener('focusin', montrer)
    return () => {
      observer.disconnect()
      zone.removeEventListener('focusin', montrer)
      cancelAnimationFrame(frame)
    }
  }, [actif])
  return ref
}
