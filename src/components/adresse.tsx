// L'adresse d'un resto ou d'une sortie, partout où elle s'affiche : en violet, elle se touche et on y va, comme le lieu
// d'un événement dans l'agenda (Elisa, 17 déc. : « ici aussi, il faudrait pouvoir cliquer… en violet »).
import { ChevronRight, MapPin } from 'lucide-react'
import { tap } from '../lib/haptic'
import { ficheDe } from '../lib/liensNotes'
import { ouvrirLieu } from '../lib/plans'

/** `lieu` : ce qu'on donne à l'appli de cartes (le nom et l'adresse). `lien` : celui de l'envie ; un lien Google Maps ou
 *  Plans est proposé aussi. `surPhoto` : en blanc, sur le voile d'une photo. */
export function AdresseTouche({ adresse, lieu, lien, surPhoto = false, className = 'text-legende' }: { adresse: string; lieu: string; lien?: string; surPhoto?: boolean; className?: string }) {
  return (
    <button type="button" onClick={() => (tap(), void ouvrirLieu(lieu, undefined, ficheDe(lien)))} aria-label={`Itinéraire vers ${lieu}`}
      className={`presse doigt pointer-events-auto mt-0.5 flex max-w-full items-start gap-1 text-left font-semibold ${surPhoto ? 'text-white' : 'text-teinte-fonce'} ${className}`}>
      <MapPin size={13} strokeWidth={2.4} className="mt-[3px] shrink-0" aria-hidden="true" />
      <span className="line-clamp-3 min-w-0 wrap-break-word">
        {adresse}
        <ChevronRight size={13} strokeWidth={2.8} className="-mt-px ml-0.5 inline align-middle" aria-hidden="true" />
      </span>
    </button>
  )
}
