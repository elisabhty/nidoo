// « Tirer vers le bas pour fermer » (Elisa, 1er déc. : « quand on pousse vers le bas, ça se quitte ») : une photo ou une
// vidéo en grand suit le doigt vers le bas, le fond pâlit ; lâchée assez bas (ou d'un geste vif), elle se ferme, sinon
// elle revient. Un glissement de côté reste à la rangée de photos ; un toucher simple garde son rôle.
import { useRef, useState, type PointerEvent } from 'react'
import { cran } from './haptic'

const SEUIL = 110 // px
const VIF = 0.6 // px par ms

export function useGlisserPourFermer(onClose: () => void) {
  const [dy, setDy] = useState(0)
  const depart = useRef<{ x: number; y: number; t: number; id: number } | null>(null)
  const sens = useRef<'v' | 'h' | null>(null)
  // un glissement vient de finir : le toucher qui suit (le « click ») ne compte pas
  const aGlisse = useRef(false)
  const passe = useRef(false)

  const fin = (e: PointerEvent) => {
    const d = depart.current
    depart.current = null
    passe.current = false
    if (sens.current !== 'v' || !d) {
      sens.current = null
      return
    }
    sens.current = null
    aGlisse.current = true
    window.setTimeout(() => (aGlisse.current = false), 350)
    const distance = Math.max(0, e.clientY - d.y)
    const vitesse = distance / Math.max(1, performance.now() - d.t)
    if (distance > SEUIL || (distance > 40 && vitesse > VIF)) onClose()
    else setDy(0)
  }

  const gestes = {
    onPointerDown: (e: PointerEvent) => {
      // le trait de la vidéo, les boutons : pas un glissement
      if ((e.target as HTMLElement).closest('input, a, [data-pas-glisser]')) return
      depart.current = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId }
      sens.current = null
    },
    onPointerMove: (e: PointerEvent) => {
      const d = depart.current
      if (!d || d.id !== e.pointerId) return
      const vy = e.clientY - d.y
      const vx = e.clientX - d.x
      if (!sens.current) {
        if (Math.abs(vy) < 10 && Math.abs(vx) < 10) return
        sens.current = vy > 0 && Math.abs(vy) > Math.abs(vx) ? 'v' : 'h'
      }
      if (sens.current === 'v') {
        // le seuil passé : un cran sous le doigt (« si tu lâches, ça se ferme »)
        if (vy > SEUIL !== passe.current) {
          passe.current = vy > SEUIL
          cran()
        }
        setDy(Math.max(0, vy))
      }
    },
    onPointerUp: fin,
    onPointerCancel: () => {
      depart.current = null
      passe.current = false
      sens.current = null
      setDy(0)
    },
  }

  const suit = depart.current !== null && sens.current === 'v'
  return {
    gestes,
    /** pour le contenu : il descend avec le doigt, un peu plus petit */
    contenu: {
      transform: dy ? `translateY(${dy}px) scale(${Math.max(0.86, 1 - dy / 1600)})` : undefined,
      transition: suit ? 'none' : 'transform 0.3s var(--ressort)',
    },
    /** pour le fond : il pâlit */
    fond: { opacity: Math.max(0.25, 1 - dy / 420), transition: suit ? 'none' : 'opacity 0.3s ease-out' },
    /** vrai juste après un glissement : le toucher ne doit pas fermer ni mettre en pause */
    vientDeGlisser: () => aGlisse.current,
  }
}
