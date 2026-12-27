// « Traduire » : une recette étrangère dont l'iPhone peut dire le reste (src/lib/traduction.ts). Une ligne, qui s'en va quand c'est fait.
import { Languages } from 'lucide-react'
import { tap } from '../lib/haptic'
import type { EtatTraduction } from '../lib/traduction'
import { Etage } from './ui'

const EN: Record<string, string> = { en: 'En anglais', es: 'En espagnol', pt: 'En portugais', it: 'En italien', de: 'En allemand', fr: 'En français' }
export function LigneTraduction({ etat, de, lancer }: { etat: EtatTraduction; de?: string; lancer: () => void }) {
  return (
    <Etage ouvert={!!de && etat !== 'rien' && etat !== 'fait'}>
      <div className="mt-3 flex min-h-[52px] items-center gap-3 rounded-[16px] bg-teinte-doux py-1.5 pl-3.5 pr-2" role="status">
        <Languages size={19} strokeWidth={2.2} className="shrink-0 text-teinte-fonce" aria-hidden="true" />
        <span className="min-w-0 flex-1 text-sous font-semibold text-encre">{etat === 'cours' ? 'Traduction…' : etat === 'rate' ? 'La traduction n’a pas marché.' : EN[de ?? ''] ?? ''}</span>
        {etat === 'cours' ? <span className="mr-2 h-4 w-4 shrink-0 rounded-full border-2 border-teinte border-t-transparent motion-safe:animate-spin" aria-hidden="true" /> : (
          <button type="button" onClick={() => (tap(), lancer())} className="presse min-h-10 shrink-0 rounded-full bg-carte px-4 text-note font-bold text-teinte-fonce">{etat === 'rate' ? 'Réessayer' : 'Traduire'}</button>
        )}
      </div>
    </Etage>
  )
}
