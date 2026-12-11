import { Pencil } from 'lucide-react'
import { tap } from '../lib/haptic'

/** Action unique, distincte de la consultation ; une cible de 44 pt, sans nouveau menu. */
export function IndiceModifier({ label = 'Modifier' }: { label?: string }) {
  // un lien violet avec son crayon, plus une pastille : une ligne n'en porte plus deux (Elisa, 11 déc. : « ça fait trop »)
  return <span aria-hidden="true" className="inline-flex shrink-0 items-center gap-1 px-1 py-1.5 text-note font-semibold text-teinte-fonce"><Pencil size={14} strokeWidth={2.3} className="crayon" />{label}</span>
}
export function ActionModifier({ nom, onClick, label = 'Modifier' }: { nom: string; onClick: () => void; label?: string }) {
  return <button type="button" onClick={() => (tap(), onClick())} aria-label={`${label} ${nom}`} className="presse ligne-glisse flex min-h-11 shrink-0 items-center justify-center motion-reduce:transform-none motion-reduce:transition-none"><IndiceModifier label={label} /></button>
}
