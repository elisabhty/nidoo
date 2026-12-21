import { Sparkles } from 'lucide-react'
import type { PointerEvent } from 'react'
import { select } from '../lib/haptic'

/** Ce que l'appli a compris de la phrase (lib/phrase.ts), en une ligne sous le champ : « Demain à 14h30 · Léa », et
 *  « Annuler » pour garder son texte tel quel. */
export function Compris({ texte, onAnnuler, onPointerDown, className = '' }: { texte: string; onAnnuler: () => void; onPointerDown?: (e: PointerEvent) => void; className?: string }) {
  // les coupures de ligne : jamais un point au début, ni un guillemet tout seul au bout
  const beau = texte.replace(/ · /g, '\u00a0· ').replace(/« /g, '«\u00a0').replace(/ ([»:])/g, '\u00a0$1')
  return (
    <div className={`anim-entre flex items-start gap-2 text-note ${className}`} role="status">
      <Sparkles size={14} strokeWidth={2.5} className="mt-[3px] shrink-0 text-teinte" aria-hidden="true" />
      <span className="min-w-0 flex-1 wrap-break-word font-semibold text-teinte-fonce"><span className="sr-only">Compris : </span>{beau}</span>
      <button type="button" onPointerDown={onPointerDown} onClick={() => (select(), onAnnuler())} aria-label="Annuler, garder mon texte tel quel" className="presse cible shrink-0 font-semibold text-brume">Annuler</button>
    </div>
  )
}
