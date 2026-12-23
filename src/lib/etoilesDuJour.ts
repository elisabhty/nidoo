// Les étoiles qu'on peut encore gagner aujourd'hui (23 déc.) : l'appli n'annonce un « +3 » que si la maison le recevra.
// La base plafonne presque chaque geste (private.award : tant de fois par personne et par jour) ; au-delà, elle ne donne
// plus rien, et l'appli continuait à les promettre.
import type { StarEntry } from './types'

type Ligne = Pick<StarEntry, 'member_id' | 'reason' | 'created_at'>

/** Ce que rapporte chaque geste, et combien de fois par jour et par personne. Le même tableau que la base : à changer
 *  ensemble (private.award et private.on_*). */
export const GAINS = {
  moment: { n: 3, max: 5 },
  question: { n: 2, max: 1 },
  humeur: { n: 1, max: 1 },
  attention: { n: 1, max: 5 },
  dessin: { n: 1, max: 5 },
  mission: { n: 1, max: 8 },
  caresse: { n: 1, max: 1 },
  jeu: { n: 1, max: 1 },
  brossage: { n: 1, max: 1 },
  jour: { n: 1, max: 1 },
  partie: { n: 2, max: 5 },
  tour: { n: 1, max: 5 },
  moitie: { n: 1, max: 5 },
  trouve: { n: 1, max: 10 },
} as const
export type Geste = keyof typeof GAINS

const jour = (d: string | number) => new Date(d).toISOString().slice(0, 10)

/** Combien de fois j'ai déjà été récompensé aujourd'hui pour ce geste (le jour de la base : temps universel). */
export const dejaRecu = (journal: readonly Ligne[], moi: string, geste: Geste, maintenant = Date.now()) =>
  Math.min(GAINS[geste].max, journal.filter((s) => s.member_id === moi && s.reason === geste && jour(s.created_at) === jour(maintenant)).length)

/** Ce que ce geste rapportera maintenant : 0 quand j'ai atteint le plafond du jour. */
export const gainPrevu = (journal: readonly Ligne[], moi: string, geste: Geste, maintenant = Date.now()): number =>
  dejaRecu(journal, moi, geste, maintenant) < GAINS[geste].max ? GAINS[geste].n : 0
