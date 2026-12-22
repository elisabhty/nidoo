// « Garde le doigt appuyé » : la clé tourne dans la porte tant qu'on tient le bouton, et la maison s'allume au bout (Elisa,
// 22 déc.). Un geste qu'on fait vraiment vaut mieux qu'un « Créer » de formulaire. Personne n'y reste coincé : au lecteur
// d'écran, au clavier, ou après deux essais trop courts, un simple toucher suffit.
import { KeyRound } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { choc, cran } from '../lib/haptic'
import { note } from '../lib/sons'

const DUREE = 1500
const RETOUR = 420

export function TourneCle({ fini, off }: { fini: () => void; off?: boolean }) {
  const bouton = useRef<HTMLButtonElement>(null)
  const etat = useRef({ p: 0, sens: 0, t: 0, cran: 0, rates: 0, fait: false })
  const [dit, dire] = useState<'repos' | 'tient' | 'encore'>('repos')
  const boucle = useRef(0)
  const suite = useRef(fini)
  suite.current = fini
  /** où en est la clé : lu par la scène (scene.css) */
  const poser = (p: number) => bouton.current?.closest<HTMLElement>('.pc')?.style.setProperty('--tour', p.toFixed(3))
  const avancer = (maintenant: number) => {
    const e = etat.current
    const dt = Math.min(60, maintenant - e.t)
    e.t = maintenant
    e.p = Math.max(0, Math.min(1, e.p + (e.sens > 0 ? dt / DUREE : -dt / RETOUR)))
    poser(e.p)
    // un cran tous les dixièmes, une note qui monte
    const c = Math.floor(e.p * 10)
    if (e.sens > 0 && c > e.cran) { cran(); note(c - 1, 0, 0.05 + c * 0.006) }
    e.cran = c
    if (e.p >= 1 && !e.fait) {
      e.fait = true
      choc()
      suite.current()
      return
    }
    if (e.sens > 0 || e.p > 0) boucle.current = requestAnimationFrame(avancer)
    else boucle.current = 0
  }
  const partir = (sens: number) => {
    const e = etat.current
    if (e.fait || off) return
    e.sens = sens
    e.t = performance.now()
    cancelAnimationFrame(boucle.current)
    boucle.current = requestAnimationFrame(avancer)
  }
  const appuyer = () => { dire('tient'); partir(1) }
  const lacher = () => {
    const e = etat.current
    if (e.fait || e.sens <= 0) return
    e.rates++
    // deux essais trop courts : elle finit de tourner toute seule
    if (e.rates > 2) return
    dire('encore')
    partir(-1)
  }
  useEffect(() => {
    poser(0)
    return () => { cancelAnimationFrame(boucle.current) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <button ref={bouton} type="button" className="pc-suite tc" disabled={off} data-tient={dit === 'tient' || undefined}
      onPointerDown={(e) => { if (e.button) return; e.currentTarget.setPointerCapture?.(e.pointerId); appuyer() }}
      onPointerUp={lacher} onPointerCancel={lacher} onContextMenu={(e) => e.preventDefault()}
      // le lecteur d'écran et le clavier « cliquent » : la clé tourne toute seule
      onClick={(e) => { if (e.detail === 0 && etat.current.sens <= 0) { etat.current.rates = 9; appuyer() } }}>
      <i className="tc-plein" aria-hidden="true" />
      <span className="tc-dit"><KeyRound aria-hidden="true" /><span>{dit === 'tient' ? 'Continue…' : dit === 'encore' ? 'Encore un peu, garde le doigt' : 'Garde le doigt appuyé'}</span></span>
    </button>
  )
}
