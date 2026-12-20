import { Check, Ticket, Utensils, X } from 'lucide-react'
import type { EnvieLieu } from '../lib/envies'

/** Dans le formulaire d'un événement, sous « Lieu » : le resto ou la sortie de la wishlist où l'on va (Elisa, 20 déc. :
 *  « c'est là qu'on doit faire le lien »). Celui qui est choisi en tête, coché ; « Aucun » pour le retirer. */
export function ChampLieuEnvie({ lieux, choisi, onChoisir }: { lieux: EnvieLieu[]; choisi: EnvieLieu | null; onChoisir: (x: EnvieLieu | null) => void }) {
  return (
    <div className="overflow-hidden rounded-2xl bg-doux" role="radiogroup" aria-label="Resto ou sortie de la wishlist">
      {lieux.map((x, i) => {
        const on = choisi?.id === x.id
        const I = x.genre === 'resto' ? Utensils : Ticket
        return (
          <button key={x.id} type="button" role="radio" aria-checked={on} onClick={() => onChoisir(on ? null : x)}
            className={`presse-ligne flex min-h-[52px] w-full items-center gap-3 px-3 py-2 text-left ${i ? 'border-t border-trait' : ''}`}>
            {x.photo
              ? <img src={x.photo} alt="" className="size-9 shrink-0 rounded-xl object-cover" />
              : <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-carte text-teinte-fonce"><I size={17} strokeWidth={2.2} aria-hidden="true" /></span>}
            <span className="min-w-0 flex-1">
              <span className={`block truncate text-corps ${on ? 'font-semibold text-teinte-fonce' : ''}`}>{x.titre}</span>
              {(x.adresse || x.fait_at) && <span className="block truncate text-note text-brume">{[x.adresse, x.fait_at ? (x.genre === 'resto' ? 'déjà testé' : 'déjà faite') : ''].filter(Boolean).join(' · ')}</span>}
            </span>
            {on && <Check size={18} strokeWidth={2.6} className="anim-pop shrink-0 text-teinte" aria-hidden="true" />}
          </button>
        )
      })}
      {choisi && (
        <button type="button" onClick={() => onChoisir(null)} className="presse-ligne flex min-h-[44px] w-full items-center gap-3 border-t border-trait px-3 text-left text-note font-semibold text-brume">
          <X size={16} strokeWidth={2.4} className="ml-2.5 shrink-0" aria-hidden="true" /> Ne pas relier
        </button>
      )}
    </div>
  )
}
