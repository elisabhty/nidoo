// Les petites pièces partagées par les écrans du budget : l'image d'une catégorie, un total qui défile jusqu'à sa valeur.
import { useEffect, useRef, useState } from 'react'
import { euro, euroSigne, posteDe, type Poste } from '../lib/budget'
import { animationsCalmes } from '../lib/fete'

export const ImagePoste = ({ poste, taille, className = '' }: { poste: Poste; taille: number; className?: string }) => (
  <img src={`./art/${posteDe(poste).art}.webp`} alt="" width={taille} height={taille} draggable={false} className={`shrink-0 select-none object-contain ${className}`} style={{ width: taille, height: taille }} />
)

/** Le total, qui défile jusqu'à sa nouvelle valeur : c'est lui qui dit que le ticket est noté. `exact` : avec les centimes ; `signe` :
 *  un remboursement se lit « +25 € », comme dans la liste. */
export function Montant({ c, className = '', exact = false, signe = false }: { c: number; className?: string; exact?: boolean; signe?: boolean }) {
  const [vu, setVu] = useState(c)
  const de = useRef(c)
  useEffect(() => {
    const debut = de.current, t0 = performance.now()
    if (debut === c || animationsCalmes()) return void (de.current = c, setVu(c))
    let r = 0
    const pas = (t: number) => {
      const p = Math.min(1, (t - t0) / 700), v = debut + (c - debut) * (1 - (1 - p) ** 3)
      de.current = p === 1 ? c : v
      setVu(de.current)
      if (p < 1) r = requestAnimationFrame(pas)
    }
    r = requestAnimationFrame(pas)
    return () => cancelAnimationFrame(r)
  }, [c])
  const dit = signe ? euroSigne : euro
  return <span className={className}><span aria-hidden="true">{dit(Math.round(vu), !exact)}</span><span className="sr-only">{dit(c)}</span></span>
}
