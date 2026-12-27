// Les séries, dans tous les jeux où ça a un sens (Elisa, 27 déc. : « faire pareil pour d'autres jeux, cohérent ») : une flamme
// dès la deuxième fois, qui grandit. Ce qui compte dépend du jeu : gagner, livrer, trouver le mot, être tous d'accord, deviner la
// vedette. Pas de jours de suite (Elisa, 22 déc. : « supprime la série »), donc rien au mot mystère ; ni à Moitié-moitié, où l'on
// ne gagne ni ne perd.
import type { DessinState } from './parties'
import type { SalonDirect } from './soireesDirect'
import type { Partie } from './types'

/** Ce qui se répète : gagné (ou livré), trouvé (un mot, la réponse de la vedette), tous d'accord. */
export type GenreSerie = 'gagne' | 'trouve' | 'accord'
const MOTS: Record<GenreSerie, readonly [string, string, string, string]> = {
  gagne: ['2 fois de suite !', '3 fois de suite, incroyable !', '4 fois de suite, imbattable !', '5 fois de suite, légendaire !'],
  trouve: ['Trouvé 2 fois de suite !', 'Trouvé 3 fois de suite, incroyable !', 'Trouvé 4 fois de suite, imbattable !', 'Trouvé 5 fois de suite, légendaire !'],
  accord: ['D’accord 2 fois de suite !', 'D’accord 3 fois de suite, incroyable !', 'D’accord 4 fois de suite, inséparables !', 'D’accord 5 fois de suite, légendaire !'],
}
export function motDeSerie(n: number, genre: GenreSerie = 'gagne'): string {
  if (n <= 5) return MOTS[genre][Math.max(0, n - 2)]
  return genre === 'trouve' ? `Trouvé ${n} fois de suite, du jamais vu !` : genre === 'accord' ? `D’accord ${n} fois de suite, du jamais vu !` : `${n} fois de suite, du jamais vu !`
}

/** « Dessine et devine » : les mots trouvés d'affilée par ces deux-là, d'une partie à l'autre, jusqu'à la dernière manche jouée. */
export function motsDAffilee(parties: readonly Partie[], p: Pick<Partie, 'id' | 'kind' | 'players' | 'updated_at' | 'state'>): number {
  const cle = [...p.players].sort().join()
  const avant = parties
    .filter((x) => x.id !== p.id && x.kind === 'dessin' && x.status === 'fini' && [...x.players].sort().join() === cle && x.updated_at < p.updated_at)
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
  const rondes = [p, ...avant].flatMap((x) => [...((x.state as DessinState).rondes ?? [])].reverse())
  const fin = rondes.findIndex((r) => !r.trouve)
  return fin < 0 ? rondes.length : fin
}

/** Une manche d'un jeu de soirée, dévoilée : vrai, la série continue ; faux, elle s'arrête ; null, elle ne compte pas (seul, la
 *  vedette, quelqu'un n'a pas répondu). */
export function mancheReussie(s: SalonDirect, moi: string): boolean | null {
  const r = s.reponses as Record<string, unknown> | null
  if (!r) return null
  if (s.jeu === 'connait') {
    const vedette = s.contenu.vedette
    const justes = vedette ? (r.votes as Record<string, unknown> | undefined)?.[vedette] : null
    if (!vedette || vedette === moi || !Array.isArray(justes) || !(moi in (s.vue?.reponses ?? {}))) return null
    return justes.includes(moi)
  }
  if (s.joueurs.length < 2 || s.joueurs.some((j) => !(j in r))) return null
  const v = s.joueurs.map((j) => r[j])
  // une note sur dix : au même avis, à un point près
  if (s.jeu === 'grave') return Math.max(...(v as number[])) - Math.min(...(v as number[])) <= 1
  return v.every((x) => JSON.stringify(x) === JSON.stringify(v[0]))
}

// ── gardées sur le téléphone : les jeux de soirée et « À deux, on porte ! » n'ont pas de liste de parties où les relire ──
/** `cle` : la dernière manche comptée ; `avec` : ceux avec qui on est d'accord (d'autres joueurs, une autre série). */
export type Serie = { n: number; cle?: string; avec?: string }
const CLE = (moi: string) => `nidoo.series.${moi}`
const lire = (moi: string): Record<string, Serie> => {
  try {
    return (JSON.parse(localStorage.getItem(CLE(moi)) ?? '{}') as Record<string, Serie> | null) ?? {}
  } catch {
    return {}
  }
}
export const serieGardee = (moi: string, jeu: string): Serie => lire(moi)[jeu] ?? { n: 0 }
export function garderSerie(moi: string, jeu: string, s: Serie): Serie {
  try {
    localStorage.setItem(CLE(moi), JSON.stringify({ ...lire(moi), [jeu]: s }))
  } catch {
    /* plein ou interdit : la série repart de zéro la prochaine fois */
  }
  return s
}

/** La série après cette manche. La même manche, relue ou rouverte, ne compte qu'une fois. */
export function apresManche(avant: Serie, s: SalonDirect, moi: string): Serie {
  const cle = `${s.id}:${s.manche}`
  if (avant.cle === cle) return avant
  const r = mancheReussie(s, moi)
  const avec = s.jeu === 'connait' ? undefined : [...s.joueurs].sort().join()
  if (r === null) return { ...avant, cle }
  return { n: r ? (avant.avec === avec ? avant.n : 0) + 1 : 0, cle, avec }
}
