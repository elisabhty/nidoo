// Qui mange là, à chaque repas (Elisa, 27 déc. : « quand les enfants sont chez l'autre parent, il compte toujours le même nombre
// de personnes »). Le planning de garde dit où est chaque enfant à l'heure du repas ; les parts et les courses suivent.
//
// Un planning privé le reste : il ne sert que sur le téléphone du parent qui le voit déjà. Rien n'est écrit dans le menu pour les
// autres, et Siri ne dit jamais où est un enfant, seulement un nombre.
import { nuit, passages, type Cote, type Garde } from './garde'
import { estPrive, gardeDe, type Deux } from './deuxMaisons'
import type { Creneau } from './menus'

/** L'heure où l'on passe à table : avant ou après le changement de maison ? */
const A_TABLE = { midi: '12:30', soir: '19:30' }
export function coteAuRepas(g: Garde, { jour, repas }: Creneau): Cote {
  const p = passages(g, jour, jour)[0]
  return p ? (A_TABLE[repas] < p.heure ? p.de : p.vers) : nuit(g, jour)
}

export type Absent = { id: string; prenom: string; /** « Papa » */ chez: string; age: number; prive: boolean }
/** Les enfants de la maison qui sont chez l'autre parent à ce repas. `ages` : 0 adulte, 1 ado, 2 enfant, 3 tout-petit. */
export function absentsAu(liste: Deux[], c: Creneau, membres: { id: string; age: number }[]): Absent[] {
  return liste.flatMap((x) => {
    const g = gardeDe(x), m = membres.find((y) => y.id === x.enfant)
    return g && m && coteAuRepas(g, c) !== x.cote ? [{ id: m.id, prenom: x.fiche.prenom, chez: x.autre, age: m.age, prive: estPrive(x) }] : []
  })
}

/** Ceux qui restent à table. Les préférences de cuisine ne disent que des nombres (« 2 adultes, 1 enfant ») : on enlève la place d'un
 *  enfant du même âge, ou du plus proche ; un ado y est compté avec les adultes, s'ils y sont tous. Personne ne lui correspond :
 *  il n'était pas compté, on n'enlève rien. */
export function agesSans(ages: number[], absents: Pick<Absent, 'age'>[], grands: number): number[] {
  const l = [...ages]
  for (const { age } of absents) {
    const places = age >= 3 ? [3, 2] : age === 2 ? [2, 3] : l.includes(1) ? [1] : l.filter((a) => a === 0).length >= grands ? [0] : []
    const i = places.map((a) => l.indexOf(a)).find((x) => x >= 0) ?? -1
    if (i >= 0 && l.length > 1) l.splice(i, 1)
  }
  return l
}
