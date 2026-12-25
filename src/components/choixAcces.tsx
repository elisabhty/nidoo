// « Qui la voit ? » pour une tâche (Elisa, 11 déc.) : toute la maison (comme avant), rien que moi, ou certaines
// personnes, choisies parmi celles qui ont NIDOO. Dans le champ d'ajout (puces compactes, le clavier reste ouvert) et
// dans la fiche « Modifier la tâche » (puces de 44 px).
import type { PointerEvent } from 'react'
import { House, Lock, Users } from 'lucide-react'
import { Avatar } from './ui'
import { Rangee } from './rangee'
import { select } from '../lib/haptic'
import { listeDeNoms } from '../lib/cours'
import { couleurPuce } from '../lib/puces'
import { indicationsAccesTache, type Acces, type AccesTache } from '../lib/accesTaches'
import type { Member } from '../lib/types'

const OPTIONS: { k: AccesTache; label: string; Icone: typeof Lock }[] = [
  { k: 'famille', label: 'Toute la maison', Icone: House },
  { k: 'prive', label: 'Moi uniquement', Icone: Lock },
  { k: 'selection', label: 'Certaines personnes', Icone: Users },
]

export function ChoixAcces({ acces, onChange, members, moi, pour, grand = false, surFond = false, disabled = false, album = false, evenement = false, allergies = false, onPointerDown }: {
  acces: Acces
  onChange: (a: Acces) => void
  members: Member[]
  moi: string
  /** Toutes les personnes à qui la tâche est confiée la voient toujours. */
  pour: string[] | null
  grand?: boolean
  /** posé sur le fond de la feuille, et non dans une carte blanche (lib/puces.ts) */
  surFond?: boolean
  /** pour un album (« qui le voit ») ; sinon une tâche */
  album?: boolean
  evenement?: boolean
  /** pour les allergies de quelqu'un (« qui les voit ») */
  allergies?: boolean
  disabled?: boolean
  onPointerDown?: (e: PointerEvent) => void
}) {
  // seulement ceux qui ont un téléphone : un enfant sans compte n'ouvre jamais l'appli
  const proches = members.filter((m) => m.id !== moi && m.user_id)
  const puce = (on: boolean) =>
    `presse cible flex ${grand ? 'min-h-11' : 'min-h-[38px]'} shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full text-sous font-semibold ${couleurPuce(on, surFond)}`
  const { prive, aussi } = indicationsAccesTache(acces, members, moi, pour ?? [])
  const bord = grand ? '-mx-4 px-4 py-1.5' : '-mx-3 my-[-3px] px-3 pb-[5px] pt-[3px]'
  const tetes = proches.map((m) => {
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
  })
  return (
    <>
      {/* les trois choix en entier, à la ligne s'il le faut : « Certaines personnes » était coupé au bord (Elisa, 14 déc.) */}
      <div role="radiogroup" aria-label={allergies ? 'Qui peut voir ces informations' : evenement ? 'Qui peut voir cet événement' : album ? 'Qui peut voir cet album' : 'Qui peut voir cette tâche'} className={`flex flex-wrap gap-1.5 ${bord}`}>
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
            // un peu plus serrées dans une carte : « Toute la maison » et « Moi uniquement » tiennent côte à côte
            className={`${puce(acces.visibilite === k)} max-w-full ${grand ? 'px-2.5' : 'px-3'}`}
          >
            <Icone size={15} className="shrink-0" strokeWidth={2.4} aria-hidden="true" />
            <span className="truncate">{k === 'prive' && pour ? prive : label}</span>
          </button>
        ))}
      </div>
      {acces.visibilite === 'selection' && (
        proches.length ? (
          grand
            ? <div role="group" aria-label="Avec qui" className={`anim-pop mt-1.5 flex flex-wrap gap-1.5 ${bord}`}>{tetes}</div>
            : <Rangee ecart={6} choisi={acces.visible_par.join()} role="group" aria-label="Avec qui" className={`anim-pop mt-1.5 ${bord}`}>{tetes}</Rangee>
        ) : (
          <p className="mt-1.5 px-1 text-note text-brume">Invite un proche à rejoindre ta maison pour activer le partage.</p>
        )
      )}
      {acces.visibilite === 'selection' && proches.length > 0 && !acces.visible_par.some((id) => proches.some((m) => m.id === id)) && (
        <p className="mt-1 px-1 text-note text-brume">{allergies ? 'Choisis les personnes qui pourront les voir. Sans sélection, elles restent privées.' : evenement ? 'Choisis les personnes qui pourront voir cet événement. Sans sélection, il reste privé.' : album ? 'Choisis les personnes qui pourront voir cet album. Sans sélection, il reste privé.' : 'Choisis les personnes qui pourront aussi voir cette tâche.'}</p>
      )}
      {aussi.length > 0 && (
        <p className="mt-1 wrap-anywhere px-1 text-note text-brume">
          En confiant cette tâche à {listeDeNoms(aussi)}, tu {aussi.length === 1 ? 'lui' : 'leur'} donnes aussi accès.
        </p>
      )}
    </>
  )
}
