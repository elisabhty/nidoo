// « Pour qui ? » d'une tâche : toute la maison, ou une ou plusieurs personnes (Elisa, 11 déc. : « pouvoir choisir
// plusieurs personnes à assigner sur une tâche »), et leurs têtes sur la ligne. Dans Organiser et dans « À préparer ».
import type { PointerEvent } from 'react'
import { Check, House, Lock, UsersRound } from 'lucide-react'
import { Avatar } from './ui'
import { select } from '../lib/haptic'
import { basculerDans } from '../lib/ajoutTache'
import { useVoirChoisi } from '../lib/voirChoisi'
import type { Member } from '../lib/types'

/** Les têtes de celles à qui une tâche est confiée, l'une sur l'autre (trois au plus, sinon deux et « +n »). */
export function Tetes({ membres, taille }: { membres: Member[]; taille: number }) {
  if (!membres.length) return null
  const vus = membres.slice(0, membres.length > 3 ? 2 : 3)
  const reste = membres.length - vus.length
  return (
    <span className="flex shrink-0 items-center" role="img" aria-label={`Pour ${membres.map((m) => m.display_name).join(', ')}`}>
      {vus.map((m, k) => (
        <span key={m.id} className="relative rounded-full ring-2 ring-carte" style={{ marginLeft: k ? -taille * 0.32 : 0, zIndex: vus.length - k }}>
          <Avatar m={m} size={taille} />
        </span>
      ))}
      {reste > 0 && (
        <span className="relative grid place-items-center rounded-full bg-teinte-doux text-[11px] font-bold text-teinte-fonce ring-2 ring-carte" style={{ width: taille, height: taille, marginLeft: -taille * 0.22, zIndex: vus.length + 1 }}>+{reste}</span>
      )}
    </span>
  )
}

/**
 * Le signe au bout d'une tâche (Elisa, 14, 20 et 21 déc.) : la maison quand elle est à toute la maison, sinon les têtes
 * des personnes concernées (« +2 » au-delà de trois) ; et le cadenas, toujours, quand elle est privée (moi seul la
 * vois). Partagée avec certaines personnes : rien de plus que leurs têtes. Les têtes sont celles à qui elle est
 * confiée ; à défaut, celles qui la voient. Confiée à quelqu'un mais vue par toute la maison : ses têtes, et la petite
 * maison sur leur coin, comme sous l'image d'un événement (Elisa, 21 déc. : « souvent quand c'est toute la maison les
 * tâches n'ont pas l'icône de la maison »).
 */
export function SigneTache({ pour, voient, acces, taille = 28 }: { pour: Member[]; voient: Member[]; acces: 'famille' | 'prive' | 'selection'; taille?: number }) {
  const tetes = pour.length ? pour : acces === 'selection' ? voient : []
  if (tetes.length)
    return (
      <span className="flex shrink-0 items-center gap-1">
        {acces === 'prive' && <Lock size={13} strokeWidth={2.5} className="shrink-0 text-pale" aria-hidden="true" />}
        <span className="relative flex shrink-0">
          <Tetes membres={tetes} taille={taille} />
          {acces === 'famille' && (
            <span className="absolute -bottom-1 -right-1 z-10 grid place-items-center rounded-full bg-teinte-doux text-teinte-fonce ring-2 ring-carte" style={{ width: Math.round(taille * 0.58), height: Math.round(taille * 0.58) }} role="img" aria-label="Toute la maison la voit">
              <House size={Math.round(taille * 0.36)} strokeWidth={2.6} aria-hidden="true" />
            </span>
          )}
        </span>
      </span>
    )
  return acces === 'famille' ? (
    <span className="grid shrink-0 place-items-center rounded-full bg-teinte-doux text-teinte-fonce" style={{ width: taille, height: taille }}>
      <House size={taille * 0.54} strokeWidth={2.4} aria-hidden="true" />
    </span>
  ) : (
    <span className="grid shrink-0 place-items-center rounded-full bg-doux text-pale" style={{ width: taille, height: taille }}>
      <Lock size={taille * 0.5} strokeWidth={2.4} aria-hidden="true" />
    </span>
  )
}

/** « Pour qui ? » : toute la maison, ou une ou plusieurs personnes (Elisa, 11 déc.) ; toucher une tête la coche ou la
 *  décoche, une petite coche le dit sur l'avatar. */
export function ChoixQui({ qui, onChange, members, moi, grand = false, disabled = false, onPointerDown, restreinte = false }: {
  qui: string[]
  onChange: (ids: string[]) => void
  members: Member[]
  moi: string
  grand?: boolean
  disabled?: boolean
  onPointerDown?: (e: PointerEvent) => void
  /** elle n'est pas vue par toute la maison (privée, ou partagée avec certains) : « Toute la maison » n'aurait pas de
   *  sens, le choix vide dit « Personne en particulier » (Elisa, 21 déc. : « il prend pas la confidentialité ») */
  restreinte?: boolean
}) {
  const rangee = useVoirChoisi<HTMLDivElement>(qui.join())
  const puce = (on: boolean) =>
    `presse cible flex ${grand ? 'min-h-11' : 'min-h-[38px]'} shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full text-sous font-semibold transition-colors duration-150 motion-reduce:transition-none ${on ? 'bg-teinte text-white' : grand ? 'bg-carte text-encre' : 'bg-fond text-encre'}`
  return (
    <div className={`no-bar flex gap-1.5 overflow-x-auto ${grand ? '-mx-4 px-4 py-1.5' : '-mx-3 my-[-3px] px-3 pb-[5px] pt-[3px]'}`} role="group" aria-label="Pour qui" ref={rangee}>
      <button type="button" disabled={disabled} onPointerDown={onPointerDown} onClick={() => (select(), onChange([]))} aria-pressed={!qui.length} className={`${puce(!qui.length)} px-3`}>
        {restreinte
          ? <><UsersRound size={15} strokeWidth={2.4} aria-hidden="true" /> Personne en particulier</>
          : <><House size={15} strokeWidth={2.4} aria-hidden="true" /> Toute la maison</>}
      </button>
      {members.map((m) => {
        const on = qui.includes(m.id)
        return (
          <button key={m.id} type="button" disabled={disabled} onPointerDown={onPointerDown} onClick={() => (select(), onChange(basculerDans(qui, m.id)))} aria-pressed={on} className={`${puce(on)} pl-1 pr-3`}>
            <span className="relative shrink-0">
              <Avatar m={m} size={28} />
              {on && (
                <span className="anim-pop absolute -bottom-0.5 -right-0.5 grid h-3.5 w-3.5 place-items-center rounded-full bg-white text-teinte" aria-hidden="true">
                  <Check size={10} strokeWidth={3.6} />
                </span>
              )}
            </span>
            {m.id === moi ? 'Moi' : m.display_name}
          </button>
        )
      })}
    </div>
  )
}
