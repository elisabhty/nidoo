// « Colle un lien » (Elisa, 11 déc. : « le mécanisme de coller le lien, c'est incroyable, mets-le autre part ») : la même
// barre partout où un lien peut devenir quelque chose — une envie, un événement de l'agenda, une recette, des courses.
// Elle se lit comme un champ ; la toucher ouvre la feuille qui lit le lien.
// (Dans l'agenda : importerEvenement.tsx.)
import { Link, Sparkles, type LucideIcon } from 'lucide-react'
import { tap } from '../lib/haptic'

/** La barre « Colle un lien… » : un champ à toucher, et ce qu'elle fera (« Ranger », « Planifier », « Importer »). */
export function BarreLien({ texte, action, onClick, className = '', icone: Icone = Link }: { texte: string; action: string; onClick: () => void; className?: string; icone?: LucideIcon }) {
  return (
    <button type="button" onClick={() => (tap(), onClick())} className={`presse flex min-h-12 w-full items-center gap-2.5 rounded-full bg-carte pl-4 pr-1.5 text-left shadow-carte ${className}`}>
      <Icone size={18} strokeWidth={2.2} className="shrink-0 text-brume" aria-hidden="true" />
      <span className="min-w-0 flex-1 truncate text-sous text-brume">{texte}</span>
      <span className="flex min-h-9 shrink-0 items-center gap-1 rounded-full bg-teinte-doux px-3 text-note font-bold text-teinte-fonce">
        <Sparkles size={14} strokeWidth={2.4} aria-hidden="true" /> {action}
      </span>
    </button>
  )
}
