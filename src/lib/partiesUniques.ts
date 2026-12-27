import type { Partie } from './types'

// Une seule partie à la fois par jeu et par adversaire (Elisa, 27 déc. : « bug, car c'est la même partie »). Le Puissance 4 et le
// morpion reprenaient déjà la partie en cours (public.start_game) ; la tour, elle, en ouvrait une nouvelle à chaque « Jouer » :
// quitter une tour pour revenir en laissait une de plus dans « À toi de jouer ».

type Cle = Pick<Partie, 'kind' | 'players'>
const cleDe = (p: Cle) => `${p.kind}:${[...p.players].sort().join()}`

/** Sans les parties restées en plan : une plus récente a été lancée au même jeu, avec les mêmes joueurs. Les finies restent. */
export function sansDoublons<T extends Cle & Pick<Partie, 'id' | 'status' | 'created_at'>>(parties: readonly T[]): T[] {
  const derniere = new Map<string, T>()
  for (const p of parties) {
    const d = derniere.get(cleDe(p))
    if (!d || p.created_at > d.created_at || (p.created_at === d.created_at && p.id > d.id)) derniere.set(cleDe(p), p)
  }
  return parties.filter((p) => p.status !== 'en_cours' || derniere.get(cleDe(p)) === p)
}

/** La partie déjà commencée à ce jeu, avec ces joueurs : on la reprend au lieu d'en lancer une autre. */
export const partieCommencee = <T extends Cle & Pick<Partie, 'status'>>(parties: readonly T[], kind: Partie['kind'], players: readonly string[]): T | undefined => {
  const cle = cleDe({ kind, players: [...players] })
  return parties.find((p) => p.status === 'en_cours' && cleDe(p) === cle)
}
