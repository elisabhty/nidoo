import { Check } from 'lucide-react'
import type { Member } from '../lib/types'
import { Avatar } from './ui'
import { ToutesLesTetes } from './rangee'

// Les jeux en direct à six joueurs et plus (Elisa, 23 déc., après le Mot mystère à dix : « regarde ailleurs si ça
// pourrait faire pareil »). À dix, les pastilles des joueurs prenaient trois lignes, « Donne les rôles » trente cases,
// et le bouton pour jouer passait sous l'écran.

type Gens = Map<string, Member>
/** À partir de combien on passe aux dispositions serrées (jusqu'à cinq, rien ne change). */
export const NOMBREUX = 6
const nomDe = (m: Member | undefined, moi: string) => (!m ? 'Quelqu’un' : m.id === moi ? 'Toi' : m.display_name)

/** Des têtes l'une sur l'autre ; au-delà de `max`, les premières et « +4 ». */
export function Visages({ ids, gens, max = 6, taille = 22 }: { ids: string[]; gens: Gens; max?: number; taille?: number }) {
  const la = ids.flatMap((id) => gens.get(id) ?? [])
  const vus = la.length > max ? la.slice(0, max - 1) : la
  return (
    <span className="flex shrink-0 -space-x-1.5">
      {vus.map((m) => <span key={m.id} className="rounded-full ring-2 ring-white"><Avatar m={m} size={taille} /></span>)}
      {la.length > vus.length && <span className="grid place-items-center rounded-full bg-[#111] font-rond text-[10px] font-extrabold text-white ring-2 ring-white" style={{ width: taille, height: taille }}>+{la.length - vus.length}</span>}
    </span>
  )
}

/** Une personne à désigner parmi beaucoup : sa tête et son prénom, cinq par rangée. */
export function GrilleJoueurs({ joueurs, gens, moi, choisi, ailleurs, onChoisir, dit }: {
  joueurs: string[]
  gens: Gens
  moi: string
  choisi: string | null
  /** déjà désignée pour autre chose : le numéro à montrer sur sa tête */
  ailleurs?: (id: string) => number | null
  onChoisir: (id: string) => void
  dit: string
}) {
  return (
    <ToutesLesTetes n={joueurs.length} large={60} className="gap-y-1" role="group" aria-label={dit}>
      {joueurs.map((j) => {
        const m = gens.get(j)
        const on = choisi === j
        const pris = on ? null : ailleurs?.(j) ?? null
        return (
          <button key={j} type="button" aria-pressed={on} aria-label={`${nomDe(m, moi)}${pris ? ` (rôle ${pris})` : ''}`} onClick={() => onChoisir(j)} className="presse flex min-w-0 flex-col items-center rounded-xl px-0.5 py-1">
            <span className="relative">
              <span className={`block rounded-full border-[2.5px] border-[#111] bg-white transition-[box-shadow,opacity] duration-150 ${on ? 'shadow-[0_0_0_3px_var(--accent)]' : 'shadow-[1px_2px_0_#111]'} ${pris ? 'opacity-50' : ''}`}>
                {m ? <Avatar m={m} size={42} /> : <span className="block h-[42px] w-[42px] rounded-full bg-neutral-300" />}
              </span>
              {on && <span aria-hidden="true" className="anim-pop absolute -bottom-1 -right-1.5 grid h-[22px] w-[22px] place-items-center rounded-full border-2 border-[#111] bg-(--accent) text-white"><Check size={12} strokeWidth={4} /></span>}
              {pris && <span aria-hidden="true" className="absolute -bottom-1 -right-1.5 grid h-[22px] w-[22px] place-items-center rounded-full border-2 border-[#111] bg-white font-rond text-[11px] font-extrabold text-[#111]">{pris}</span>}
            </span>
            <span className={`prenom-2 mt-1.5 font-rond text-[11.5px] font-extrabold ${on ? 'text-(--accent)' : 'text-[#111]'}`}>{nomDe(m, moi)}</span>
          </button>
        )
      })}
    </ToutesLesTetes>
  )
}

/** Un joueur dans la barre du haut, sans son prénom : à dix, toute la famille tient sur une ligne. */
export function TeteDeBarre({ m, etat, signe, fait, bulle, moi }: { m: Member | undefined; etat: string; signe: string; fait: boolean; bulle?: { e: string; k: number }; moi: boolean }) {
  return (
    <span className="relative flex min-w-0 flex-[0_1_38px] justify-center" role="img" aria-label={`${moi ? 'Toi' : m?.display_name ?? 'Quelqu’un'} : ${etat}`}>
      {bulle && <span key={bulle.k} aria-hidden="true" className="reac-pop pointer-events-none absolute -top-7 left-1/2 z-30 text-[26px] leading-none drop-shadow-[0_2px_0_rgba(17,17,17,0.35)]">{bulle.e}</span>}
      <span className={`block shrink-0 rounded-full border-2 border-[#111] ${moi ? 'bg-[#FDE047]' : 'bg-[#FEF9EE]'} p-px`}>
        {m ? <Avatar m={m} size={28} /> : <span className="block h-7 w-7 rounded-full bg-neutral-300" />}
      </span>
      <span aria-hidden="true" className={`absolute -bottom-1.5 left-1/2 flex h-4 min-w-4 -translate-x-1/2 items-center justify-center rounded-full border-[1.5px] border-[#111] text-[9px] font-black ${fait ? 'bg-[#34D399] text-[#111]' : 'bg-white text-neutral-500'}`}>
        {fait ? <Check size={10} strokeWidth={4} /> : signe}
      </span>
    </span>
  )
}
