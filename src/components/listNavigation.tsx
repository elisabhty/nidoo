import { useRef, useState, type ReactNode } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { select, tap } from '../lib/haptic'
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

/** Une liste en pages, avec ses deux flèches : les parties de « Jouer ensemble » (Elisa, 27 déc. : « faire de la pagination »).
 *  `cle` : la liste change (un autre onglet), on revient à la première page. La dernière page, plus courte, garde la hauteur des
 *  autres : les flèches ne bougent pas sous le doigt. */
export function ListeEnPages<T>({ items, parPage, cle, nom, children }: { items: T[]; parPage: number; cle: string; /** « Parties terminées » (pour VoiceOver) */ nom: string; children: (visible: T[]) => ReactNode }) {
  const [etat, setEtat] = useState({ cle, page: 0 })
  const boite = useRef<HTMLDivElement>(null)
  const [haut, setHaut] = useState(0)
  if (etat.cle !== cle) {
    setEtat({ cle, page: 0 })
    setHaut(0)
  }
  const pages = Math.max(1, Math.ceil(items.length / parPage))
  // (une partie fermée ou finie : la dernière page a pu disparaître)
  const page = Math.min(etat.cle === cle ? etat.page : 0, pages - 1)
  const aller = (n: number) => {
    select()
    setHaut((h) => Math.max(h, boite.current?.offsetHeight ?? 0))
    setEtat({ cle, page: n })
  }
  const fleche = 'presse grid h-11 w-11 place-items-center rounded-full bg-teinte-doux text-teinte-fonce disabled:bg-transparent disabled:text-brume/40'
  return (
    <>
      <div ref={boite} style={haut && pages > 1 ? { minHeight: haut } : undefined}>{children(items.slice(page * parPage, (page + 1) * parPage))}</div>
      {pages > 1 && (
        <nav aria-label={nom} className="flex items-center justify-center gap-4 border-t border-trait px-3 py-2">
          <button type="button" aria-label="Page précédente" disabled={page === 0} onClick={() => aller(page - 1)} className={fleche}><ChevronLeft size={20} strokeWidth={2.4} aria-hidden="true" /></button>
          <span className="min-w-[68px] text-center text-note font-semibold tabular-nums text-encre" aria-live="polite">{page + 1} sur {pages}</span>
          <button type="button" aria-label="Page suivante" disabled={page === pages - 1} onClick={() => aller(page + 1)} className={fleche}><ChevronRight size={20} strokeWidth={2.4} aria-hidden="true" /></button>
        </nav>
      )}
    </>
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
