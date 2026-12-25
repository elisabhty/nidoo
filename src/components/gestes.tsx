// Les cartes de la Maison (Agenda, Tâches, Menu) se répondent à elles-mêmes : plus de notification en haut de l'écran
// (Elisa, 16 déc. : « supprime les notifications, à la place mets plus de micro-interactions »). Ce qu'on vient de faire
// se voit là où on l'a fait, et s'annule au même endroit : un petit anneau dit combien de temps il reste. Partout dans
// l'appli depuis le 17 déc. (Elisa : « il est top, généralise-le ») : un « Annuler » qui a un temps limité, c'est celui-ci.
import { Undo2 } from 'lucide-react'
import { useCallback, useEffect, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react'
import { tap } from '../lib/haptic'
import { type Retrait } from '../lib/repentirs'
import { reprendreSurPlace } from '../lib/retirer'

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
export function BoutonAnnuler({ dit, duree, onClick, className = '', disabled, onPointerDown }: { dit: string; duree: number; onClick: () => void; className?: string; /** trop tard : ce qu'il annulait se replie */ disabled?: boolean; /** (garder le clavier ouvert, dans une liste où l'on écrit) */ onPointerDown?: (e: PointerEvent) => void }) {
  return (
    <>
      <span role="status" className="sr-only">{dit}</span>
      <button type="button" disabled={disabled} onPointerDown={onPointerDown} onClick={() => (tap(), onClick())} aria-label={`Annuler : ${dit}`} className={`geste-annuler presse flex min-h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-teinte-doux pl-2 pr-3 text-note font-bold text-teinte-fonce ${className}`} style={{ '--duree': `${duree}ms` } as CSSProperties}>
        <span className="relative grid h-6 w-6 place-items-center" aria-hidden="true">
          <svg viewBox="0 0 24 24" className="absolute inset-0 h-full w-full -rotate-90"><circle cx="12" cy="12" r="10.5" fill="none" stroke="currentColor" strokeOpacity="0.18" strokeWidth="2" /><circle cx="12" cy="12" r="10.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="geste-anneau" /></svg>
          <Undo2 size={12} strokeWidth={3} />
        </span>
        Annuler
      </button>
    </>
  )
}

/** Se replie en douceur : ce qui est dessous remonte, rien ne saute. */
export function Repli({ ferme, glisse, retire, depart = false, className = '', children }: { ferme: boolean; /** elle part avec ce qu'on retire (la carte d'un jour vide) : au même rythme que lui */ depart?: boolean; /** (data-glisse, pour les listes d'enGlissant) */ glisse?: string; /** (data-retire, la clé de ce qu'on retire : voir surPlace) */ retire?: string; className?: string; children: ReactNode }) {
  return <div data-glisse={glisse} data-retire={retire} aria-hidden={ferme || undefined} className={`repli ${ferme ? 'repli-ferme' : ''} ${depart ? 'repli-depart' : ''} ${className}`}><div>{children}</div></div>
}

/** Ce qu'on vient de retirer, à sa place dans la liste : son nom se barre, « Annuler » au bout. */
export function LigneRetiree({ nom, retrait, icone, className = '', onPointerDown }: { nom: string; retrait: Retrait; icone?: ReactNode; className?: string; onPointerDown?: (e: PointerEvent) => void }) {
  return (
    <div className={`flex min-w-0 items-center gap-3 ${className}`}>
      {icone}
      <span data-nom="" className="line-clamp-2 min-w-0 flex-1 wrap-break-word text-sous font-semibold leading-snug text-brume"><span className="trait-tire">{nom}</span></span>
      <BoutonAnnuler key={retrait.n} dit={`Retiré : ${nom}`} duree={retrait.duree} disabled={retrait.phase === 'part'} onPointerDown={onPointerDown} onClick={() => reprendreSurPlace(retrait.cle)} />
    </div>
  )
}
