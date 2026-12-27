import { ChevronRight, Plus } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { cle, villeDe } from '../lib/endroits'
import { tap } from '../lib/haptic'
import { useHome } from '../lib/store'
import type { Endroit } from '../lib/types'
import { IndiceModifier } from './ActionModifier'
import { RondAppel } from './appeler'
import { EndroitSheet } from './endroits'
import { PastilleEndroit } from './iconeEndroit'
import { UneLigne } from './uneLigne'

// « Nos lieux » (Maison, École, Travail…) : dans Notre famille › Mes maisons, depuis que « Où sont mes proches ? » est
// parti (Elisa, 25 déc.). L'agenda s'en sert : on y écrit « École », et l'itinéraire connaît l'adresse.

function Titre({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className={`mx-5 mt-5 flex items-center justify-between gap-3 ${action ? 'mb-3' : 'mb-2'}`}>
      <h2 className="min-w-0 font-rond text-titre3">{children}</h2>
      {action && <span className="-my-2 flex shrink-0">{action}</span>}
    </div>
  )
}

export function NosLieux() {
  const { state } = useHome()
  const [fiche, setFiche] = useState<Endroit | 'nouvelle' | null>(null)
  // un lieu enregistré : sa ligne s'éclaire (pas de bandeau : ça se voit)
  const [arrivee, setArrivee] = useState<string | null>(null)
  useEffect(() => {
    if (!arrivee) return
    const t = window.setTimeout(() => setArrivee(null), 1800)
    return () => window.clearTimeout(t)
  }, [arrivee, state.endroits])
  return (
    <>
      <Titre
        action={
          // (pas encore de lieu : la ligne « Ajouter un lieu », dessous, suffit — pas deux boutons pour la même chose)
          state.endroits.length > 0 && (
            <button type="button" onClick={() => (tap(), setFiche('nouvelle'))} aria-label="Ajouter un lieu" className="presse ajout-plus cible flex h-9 w-9 items-center justify-center rounded-full bg-teinte text-white shadow-[0_4px_12px_-6px_rgba(87,55,182,0.45)]">
              <Plus size={21} strokeWidth={2.7} />
            </button>
          )
        }
      >
        Nos lieux
      </Titre>
      <div className="groupe mx-4 shadow-carte">
        {state.endroits.map((e, i, tous) => {
          const trait = i < tous.length - 1 ? 'border-b border-trait' : ''
          return (
            <div key={e.id} data-retire={`lieu-maison:${e.id}`} className={`flex items-center ${arrivee === cle(e.nom) ? 'ligne-arrive' : ''}`}>
              <button
                onClick={() => (tap(), setFiche(e))}
                className="presse-ligne ligne-glisse flex min-w-0 flex-1 items-center gap-3 self-stretch pl-3.5 text-left"
                aria-label={`${e.nom} : modifier`}
              >
                <span className="vignette flex shrink-0"><PastilleEndroit nom={e.nom} size={44} /></span>
                <span className={`flex min-h-[68px] min-w-0 flex-1 items-center gap-2 self-stretch py-3 pr-3 ${trait}`}>
                  <span className="min-w-0 flex-1">
                    <span className="block wrap-break-word text-corps font-semibold">{e.nom}</span>
                    <span className="block wrap-break-word text-note text-brume">{villeDe(e.adresse) ?? 'Adresse enregistrée'}</span>
                  </span>
                  <IndiceModifier />
                </span>
              </button>
              {/* son numéro (la crèche, l'école) : l'appeler d'un toucher (Elisa, 1ᵉʳ déc.) */}
              {e.telephone && (
                <span className={`flex items-center self-stretch pr-3.5 ${trait}`}>
                  <RondAppel numero={e.telephone} nom={e.nom} />
                </span>
              )}
            </div>
          )
        })}
        {/* pas encore de lieu : la ligne qui invite (ensuite, « + » suffit) */}
        {!state.endroits.length && (
          <button onClick={() => (tap(), setFiche('nouvelle'))} className="presse-ligne ligne-glisse flex w-full items-center gap-3 pl-3.5 text-left">
            <span className="vignette grid h-11 w-11 shrink-0 place-items-center rounded-[14px] bg-teinte-doux text-teinte-fonce">
              <Plus size={21} strokeWidth={2.6} />
            </span>
            <span className="flex min-w-0 flex-1 items-center gap-2 py-3 pr-3">
              <span className="min-w-0 flex-1">
                <span className="block text-corps font-semibold text-teinte-fonce">Ajouter un lieu</span>
                <span className="block wrap-break-word text-note text-brume">Maison, école, travail…</span>
              </span>
              <ChevronRight size={18} className="fleche shrink-0 text-pale" aria-hidden="true" />
            </span>
          </button>
        )}
      </div>
      {/* tant que c'est vrai : nos lieux ne quittent pas ce téléphone (Elisa, 3 déc. : une ligne courte, pour ne pas
          laisser croire qu'ils sont partagés ; à quoi ils servent, la ligne « Ajouter un lieu » le dit déjà) */}
      <UneLigne className="mt-2 px-5 text-note text-brume" min={13}>{state.endroitsPartages ? 'Pour écrire « École » au lieu de l’adresse entière, dans l’agenda.' : 'Lieux enregistrés sur cet appareil'}</UneLigne>
      {fiche && <EndroitSheet endroit={fiche === 'nouvelle' ? undefined : fiche} onClose={() => setFiche(null)} onFait={(nom) => nom && setArrivee(cle(nom))} />}
    </>
  )
}
