// L'accueil, plus pratique (Elisa, 2 déc.) : ce qui ne peut pas attendre remonte sous la maison, et une tâche se
// coche d'ici. La logique est ici, sans rien de React, pour être testée (tests/accueil.test.mjs).
import { tachesAFaire } from './tachesRepetees'
import type { ListItem, Member } from './types'

/** Les cartes du moment qui ne peuvent pas attendre : un proche pense à toi, un anniversaire aujourd'hui, et
 *  le mode simple proposé à un grand-parent (avant la liste des rendez-vous).
 *  Elles se montrent tout en haut, dans la carte de la maison ; les autres restent dans « Pour toi ». */
const MOMENTS_EN_HAUT = ['pense', 'anniv', 'simple']

/** Cette carte du moment se montre-t-elle à cette place ? (sans place : partout, comme avant) */
export const momentIci = (carte: string, place?: 'haut' | 'bas') => !place || (place === 'haut') === MOMENTS_EN_HAUT.includes(carte)

/** La carte du moment à montrer à cette place. Toujours la première de la liste, et elle seule (une chose à la
 *  fois, comme avant) : en haut si elle ne peut pas attendre, sinon dans « Pour toi » — et rien à l'autre place. */
export function momentALaPlace<T extends { k: string }>(cartes: readonly (T | null | undefined)[], place?: 'haut' | 'bas'): T | null {
  const premiere = cartes.find((c): c is T => !!c) ?? null
  return premiere && momentIci(premiere.k, place) ? premiere : null
}

/** La tâche qu'on peut cocher depuis l'accueil : la seule de la liste, sinon la première des miennes (les autres
 *  se comptent à côté) — la plus récente, celle qui est en tête dans Organiser. Rien quand il y en a plusieurs et
 *  qu'aucune n'est pour moi : l'accueil dit seulement combien il en reste. */
export function tacheALAccueil(items: readonly ListItem[], moi: string): { tache: ListItem; autres: number } | null {
  const aFaire = tachesAFaire(items)
  const miennes = aFaire.filter((t) => t.assigned_to === moi || (t.aussi_a ?? []).includes(moi)).sort((x, y) => y.created_at.localeCompare(x.created_at))
  const tache = aFaire.length === 1 ? aFaire[0] : miennes[0]
  return tache ? { tache, autres: aFaire.length - 1 } : null
}

/** La petite ligne sous son titre : pour qui, et combien d'autres attendent. */
export function detailTache(tache: ListItem, autres: number, moi: string, membres: readonly Pick<Member, 'id' | 'display_name'>[]): string {
  const ids = [tache.assigned_to, ...(tache.aussi_a ?? [])].filter((x): x is string => !!x)
  const qui = membres.find((m) => m.id === (ids.includes(moi) ? moi : ids[0]))
  const pour = qui ? (qui.id === moi ? (ids.length > 1 ? `Pour toi et ${ids.length - 1 === 1 ? 'un autre' : ids.length - 1 + ' autres'}` : 'Pour toi') : ids.length > 1 ? `Pour ${ids.length} personnes` : `Pour ${qui.display_name}`) : ''
  if (autres <= 0) return `À faire · ${pour || 'La liste de la maison'}`
  return [pour, `${autres} autre${autres > 1 ? 's' : ''} à faire`].filter(Boolean).join(' · ')
}
