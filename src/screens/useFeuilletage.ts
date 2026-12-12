import { useRef, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react'

/** Les décors et les cartes se feuillettent dans le même sens. Un glissé ne doit
 *  pas valoir aussi un clic, ni empêcher le défilement vertical de l'écran. */
export function useFeuilletage(feuilleter: (pas: number) => void) {
  const depart = useRef<{ id: number; x: number; y: number } | null>(null)
  const glisse = useRef(false)
  const geste = {
    onPointerDown(e: PointerEvent<HTMLElement>) {
      if (!e.isPrimary || e.button !== 0) return
      const bouton = (e.target as Element).closest('button')
      if (bouton && bouton !== e.currentTarget) return
      e.currentTarget.setPointerCapture(e.pointerId)
      glisse.current = false
      depart.current = { id: e.pointerId, x: e.clientX, y: e.clientY }
    },
    onPointerCancel() { depart.current = null },
    onPointerUp(e: PointerEvent<HTMLElement>) {
      const d = depart.current
      if (!d || e.pointerId !== d.id) return
      depart.current = null
      const dx = e.clientX - d.x
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(e.clientY - d.y) * 1.4) {
        glisse.current = true
        feuilleter(dx < 0 ? 1 : -1)
      }
    },
  }
  const clavier = (e: KeyboardEvent) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      feuilleter(e.key === 'ArrowLeft' ? -1 : 1)
    }
  }
  const clic = (e: MouseEvent, pas = 1) => { if (!glisse.current || e.detail === 0) feuilleter(pas) }
  return { geste, clavier, clic }
}
