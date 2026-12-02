import { useState, type ReactNode } from 'react'
import { tap } from '../lib/haptic'
import { combienMontrer } from '../lib/suite'

/** Une longue liste se montre par morceaux : les `debut` premiers, puis « Voir plus » pour la suite (Elisa, 2 déc. :
 *  « mettre voir plus quand il y en a trop ») — à la place des pages « 1 sur 4 », qu'il fallait tourner une à une
 *  pour tout lire, et où l'on perdait de vue ce qu'on venait de lire. S'il n'en reste qu'une ou deux, elles se
 *  montrent aussi (lib/suite.ts). resetKey : la liste change (un autre filtre), on revient au début. */
export function useListSuite<T>(items: T[], debut: number, pas: number, resetKey: string, /** qu'au moins les n premiers se voient (une tâche ouverte depuis l'accueil, plus bas dans la liste) */ auMoins = 0) {
  const [etat, setEtat] = useState({ cle: resetKey, voulu: debut })
  // Une autre liste : on repart du début. Un élément visé plus bas : on montre jusqu'à lui, et on y reste (une
  // fois la tâche cochée, la liste ne se raccourcit pas sous le doigt). Les deux se règlent pendant le rendu, pas
  // dans un effet : l'ancienne longueur ne s'affiche pas, même le temps d'une image.
  const voulu = Math.max(etat.cle === resetKey ? etat.voulu : debut, auMoins)
  if (etat.cle !== resetKey || etat.voulu !== voulu) setEtat({ cle: resetKey, voulu })
  const n = combienMontrer(items.length, voulu)
  return { visible: items.slice(0, n), reste: items.length - n, plus: () => setEtat({ cle: resetKey, voulu: n + pas }) }
}

/** « Voir plus · 10 restantes » : le même bouton partout où une liste continue. */
export function ListSuite({ reste, plus, mot, className = 'mx-auto mt-3' }: { reste: number; plus: () => void; /** « 10 restantes », « 1 restante » */ mot: (n: number) => string; className?: string }) {
  if (reste <= 0) return null
  return (
    <button type="button" onClick={() => (tap(), plus())} className={`presse block min-h-11 rounded-full bg-teinte-doux px-5 text-note font-semibold text-teinte-fonce ${className}`}>
      Voir plus · {mot(reste)}
    </button>
  )
}

export function ProgressiveList<T>({ items, size = 6, children }: {
  items: T[]; size?: number; children: (visible: T[]) => ReactNode
}) {
  const [limit, setLimit] = useState(size)
  return (
    <>
      {children(items.slice(0, limit))}
      {items.length > limit && <button type="button" onClick={() => setLimit((value) => value + size)} className="presse mx-auto mt-3 block min-h-11 rounded-full bg-teinte-doux px-5 text-note font-semibold text-teinte-fonce">Voir plus · {items.length - limit} restants</button>}
    </>
  )
}
