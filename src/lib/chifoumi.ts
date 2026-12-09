export const signes = { pierre: '✊', feuille: '✋', ciseaux: '✌️' } as const
export type Coup = keyof typeof signes
export const coups = Object.keys(signes) as Coup[]
export const reactions = ['😂', '🤝', '🔥', '🥳'] as const
export type Reaction = typeof reactions[number]
export type ActionChifoumi = 'lire' | 'jouer' | 'reaction' | 'rejouer'
export interface Manche {
  id: string
  a: string
  manche: number
  score_a: number
  score_b: number
  coup_a: Coup | null
  coup_b: Coup | null
  mon_coup: Coup | null
  proche_pret: boolean
  revision: number
  reactions: { auteur: string; emoji: Reaction }[]
}
const bat: Record<Coup, Coup> = { pierre: 'ciseaux', ciseaux: 'feuille', feuille: 'pierre' }
const explications = { pierre: 'La pierre casse les ciseaux.', feuille: 'La feuille enveloppe la pierre.', ciseaux: 'Les ciseaux coupent la feuille.' }
export function verdict(moi: Coup, autre: Coup) {
  const score = moi === autre ? 0 : bat[moi] === autre ? 1 : -1
  return { score, explication: score ? explications[score > 0 ? moi : autre] : 'Vous avez choisi le même signe.' }
}
