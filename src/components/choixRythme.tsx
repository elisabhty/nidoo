// « Répétition » d'une tâche (Elisa, 22 déc. : les tâches qui reviennent) : les mêmes rythmes que l'agenda. Dans la carte
// d'ajout, une seule pastille « Répéter » après les jours, qui déplie les rythmes ; dans la fiche, sa propre ligne.
import type { PointerEvent } from 'react'
import { ChevronDown, Repeat } from 'lucide-react'
import { select, tap } from '../lib/haptic'
import { couleurPuce } from '../lib/puces'
import type { Repete } from '../lib/types'
import { REPETITIONS } from '../lib/util'

export function ChoixRythme({ value, onChange, onPointerDown, disabled = false, grand = false }: {
  value: Repete | null
  onChange: (r: Repete | null) => void
  onPointerDown?: (e: PointerEvent) => void
  disabled?: boolean
  grand?: boolean
}) {
  return (
    <div role="group" aria-label="Répétition" className="flex flex-wrap gap-1.5">
      {REPETITIONS.map((o) => (
        <button key={o.label} type="button" disabled={disabled} onPointerDown={onPointerDown} onClick={() => (select(), onChange(o.v))} aria-pressed={value === o.v}
          className={`presse flex ${grand ? 'min-h-11' : 'min-h-[38px]'} shrink-0 items-center whitespace-nowrap rounded-full px-3 text-sous font-semibold ${couleurPuce(value === o.v)}`}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

/** La pastille de la carte d'ajout : « Répéter », puis son rythme une fois choisi (« Tous les lundis »). */
export function PuceRepeter({ dit, ouvert, onToggle, onPointerDown }: { /** le rythme choisi, en mots */ dit: string | null; ouvert: boolean; onToggle: () => void; onPointerDown?: (e: PointerEvent) => void }) {
  return (
    <button type="button" onPointerDown={onPointerDown} onClick={() => (tap(), onToggle())} aria-expanded={ouvert} aria-controls="ajout-rythme" aria-label={dit ? `Répétition : ${dit}` : 'Répéter la tâche'}
      className={`presse flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-sous font-semibold ${couleurPuce(!!dit)}`}>
      <Repeat size={14} strokeWidth={2.5} className="shrink-0" aria-hidden="true" />
      <span key={dit ?? ''} className="anim-entre">{dit ?? 'Répéter'}</span>
      <ChevronDown size={14} strokeWidth={2.6} className={`-mr-0.5 shrink-0 opacity-60 transition-transform duration-200 motion-reduce:transition-none ${ouvert ? 'rotate-180' : ''}`} aria-hidden="true" />
    </button>
  )
}
