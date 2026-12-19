// « Qui la voit ? » pour une tâche (Elisa, 11 déc.) : toute la maison (comme avant), rien que moi, ou certaines
// personnes, choisies parmi celles qui ont NIDOO. Dans le champ d'ajout (puces compactes, le clavier reste ouvert) et
// dans la fiche « Modifier la tâche » (puces de 44 px).
import type { PointerEvent } from 'react'
import { House, Lock, Users } from 'lucide-react'
import { Avatar } from './ui'
import { select } from '../lib/haptic'
import { aussiPour, type Acces, type AccesTache } from '../lib/accesTaches'
import type { Member } from '../lib/types'

const OPTIONS: { k: AccesTache; label: string; Icone: typeof Lock }[] = [
  { k: 'famille', label: 'Toute la maison', Icone: House },
  { k: 'prive', label: 'Rien que moi', Icone: Lock },
  { k: 'selection', label: 'Certaines personnes', Icone: Users },
]

export function ChoixAcces({ acces, onChange, members, moi, pour, grand = false, disabled = false, album = false, evenement = false, onPointerDown }: {
  acces: Acces
  onChange: (a: Acces) => void
  members: Member[]
  moi: string
  /** à qui elle est confiée : cette personne la voit toujours */
  pour: string | null
  grand?: boolean
  /** pour un album (« qui le voit ») ; sinon une tâche */
  album?: boolean
  evenement?: boolean
  disabled?: boolean
  onPointerDown?: (e: PointerEvent) => void
}) {
  // seulement ceux qui ont un téléphone : un enfant sans compte n'ouvre jamais l'appli
  const proches = members.filter((m) => m.id !== moi && m.user_id)
  const puce = (on: boolean) =>
    `presse cible flex ${grand ? 'min-h-11' : 'min-h-[38px]'} shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full text-sous font-semibold ${on ? 'bg-teinte text-white' : grand ? 'bg-carte text-encre' : 'bg-fond text-encre'}`
  const aussi = aussiPour(acces, pour, moi)
  const nomAussi = members.find((m) => m.id === aussi)?.display_name
  const bord = grand ? '-mx-4 px-4 py-1.5' : '-mx-3 my-[-3px] px-3 pb-[5px] pt-[3px]'
  return (
    <>
      {/* les trois choix en entier, à la ligne s'il le faut : « Certaines personnes » était coupé au bord (Elisa, 14 déc.) */}
      <div role="radiogroup" aria-label={evenement ? 'Qui peut voir cet événement' : album ? 'Qui le voit' : 'Qui la voit'} className={`flex flex-wrap gap-1.5 ${bord}`}>
        {OPTIONS.map(({ k, label, Icone }) => (
          <button
            key={k}
            type="button"
            role="radio"
            aria-checked={acces.visibilite === k}
            disabled={disabled}
            onPointerDown={onPointerDown}
            onClick={() => {
              if (acces.visibilite === k) return
              select()
              onChange({ ...acces, visibilite: k })
            }}
            className={`${puce(acces.visibilite === k)} px-3`}
          >
            <Icone size={15} strokeWidth={2.4} aria-hidden="true" /> {evenement && k === 'prive' ? 'Moi uniquement' : label}
          </button>
        ))}
      </div>
      {acces.visibilite === 'selection' && (
        proches.length ? (
          <div role="group" aria-label="Avec qui" className={`no-bar anim-pop mt-1.5 flex gap-1.5 ${evenement ? 'flex-wrap' : 'overflow-x-auto'} ${bord}`}>
            {proches.map((m) => {
              const on = acces.visible_par.includes(m.id)
              return (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={on}
                  disabled={disabled}
                  onPointerDown={onPointerDown}
                  onClick={() => (select(), onChange({ ...acces, visible_par: on ? acces.visible_par.filter((x) => x !== m.id) : [...acces.visible_par, m.id] }))}
                  className={`${puce(on)} max-w-full pl-1 pr-3`}
                >
                  <Avatar m={m} size={28} /> <span className="truncate">{m.display_name}</span>
                </button>
              )
            })}
          </div>
        ) : (
          <p className="mt-1.5 px-1 text-note text-brume">Personne d’autre n’a encore NIDOO dans la maison.</p>
        )
      )}
      {acces.visibilite === 'selection' && proches.length > 0 && !acces.visible_par.some((id) => proches.some((m) => m.id === id)) && (
        <p className="mt-1 px-1 text-note text-brume">{album || evenement ? 'Choisis qui le voit (sinon, il reste privé).' : 'Choisis qui la voit (sinon, elle reste privée).'}</p>
      )}
      {nomAussi && <p className="mt-1 px-1 text-note text-brume">{nomAussi} la verra aussi : elle lui est confiée.</p>}
    </>
  )
}
