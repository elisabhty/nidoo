// Les cartes de la Maison (Agenda, Tâches, Menu) se répondent à elles-mêmes : plus de notification en haut de l'écran
// (Elisa, 16 déc. : « supprime les notifications, à la place mets plus de micro-interactions »). Ce qu'on vient de faire
// se voit là où on l'a fait, et s'annule au même endroit : un petit anneau dit combien de temps il reste.
import { Undo2 } from 'lucide-react'
import { useCallback, useEffect, useState, type CSSProperties } from 'react'
import { tap } from '../lib/haptic'

export type Geste = { n: number; /** ce qui vient de se passer, pour qui écoute l'écran */ dit: string; annuler: () => void }
/** Le dernier geste, qu'on peut annuler pendant `duree` ms. */
export function useAnnuler(duree = 5000) {
  const [geste, setGeste] = useState<Geste | null>(null)
  const n = geste?.n
  useEffect(() => {
    if (!n) return
    const t = window.setTimeout(() => setGeste(null), duree)
    return () => window.clearTimeout(t)
  }, [n, duree])
  const proposer = useCallback((dit: string, annuler: () => void) => setGeste((g) => ({ n: (g?.n ?? 0) + Date.now(), dit, annuler })), [])
  const oublier = useCallback(() => setGeste(null), [])
  return { geste, proposer, oublier, duree }
}

/** « Annuler », et l'anneau qui se vide. */
export function BoutonAnnuler({ dit, duree, onClick, className = '' }: { dit: string; duree: number; onClick: () => void; className?: string }) {
  return (
    <>
      <span role="status" className="sr-only">{dit}</span>
      <button type="button" onClick={() => (tap(), onClick())} aria-label={`Annuler : ${dit}`} className={`geste-annuler presse flex min-h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-teinte-doux pl-2 pr-3 text-note font-bold text-teinte-fonce ${className}`} style={{ '--duree': `${duree}ms` } as CSSProperties}>
        <span className="relative grid h-6 w-6 place-items-center" aria-hidden="true">
          <svg viewBox="0 0 24 24" className="absolute inset-0 h-full w-full -rotate-90"><circle cx="12" cy="12" r="10.5" fill="none" stroke="currentColor" strokeOpacity="0.18" strokeWidth="2" /><circle cx="12" cy="12" r="10.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" pathLength={100} className="geste-anneau" /></svg>
          <Undo2 size={12} strokeWidth={3} />
        </span>
        Annuler
      </button>
    </>
  )
}
