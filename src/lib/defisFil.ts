// Les défis du jour partagés dans le fil (Elisa, 4 déc. : « pouvoir partager dans le fil, même pour les questions,
// et un filtre Défis »). Une publication de défi garde son défi dans moments.challenge :
//  - le défi photo : son texte (comme avant) ;
//  - la question du jour : le texte de la question ;
//  - le mot mystère : « Mot mystère », et la grille en carrés de couleur dans le texte (jamais les lettres).
// Rien de nouveau en base : une version plus ancienne de Nidoo montre ces publications comme du texte.

import { QUESTIONS } from './data'

export type SorteDefi = 'photo' | 'question' | 'mot'

export const MOT_DEFI = 'Mot mystère'

// Une photo, un dessin ou une carte envoyés à toute la famille (Elisa, 25 déc.) : la même place, moments.challenge, dit ce
// que c'est. Ce n'est pas un défi : elle passe dans les photos du jour et sur le widget, et dans le fil seulement si on veut.
export const POUR_TOUS = { photo: 'Photo pour toute la famille', dessin: 'Dessin pour toute la famille', carte: 'Carte pour toute la famille' } as const
export type SortePourTous = keyof typeof POUR_TOUS
export const sortePourTous = (challenge: string | null | undefined): SortePourTous | null =>
  (Object.keys(POUR_TOUS) as SortePourTous[]).find((k) => POUR_TOUS[k] === challenge) ?? null

/** Le défi d'une publication : null quand ce n'en est pas un. */
export function sorteDeDefi(challenge: string | null | undefined): SorteDefi | null {
  if (!challenge || sortePourTous(challenge)) return null
  if (challenge === MOT_DEFI) return 'mot'
  if (QUESTIONS.some((q) => q.text === challenge)) return 'question'
  return 'photo'
}

// les couleurs du mot mystère : bien placée (violet), ailleurs (corail), absente (gris)
export const COULEURS_MOT: Record<string, string> = { '2': '#7A5AE0', '1': '#FF8A7A', '0': '#CFCBDB' }
const CARRES: Record<string, string> = { '2': '🟪', '1': '🟧', '0': '⬜' }
const VALEURS: Record<string, string> = { '🟪': '2', '🟧': '1', '⬜': '0' }

/** Le texte de la grille partagée : le résultat, puis une ligne de carrés par essai. `ensemble` : à plusieurs. */
export function texteGrilleMot(motifs: string[], trouve: boolean, ensemble = false): string {
  const n = motifs.length
  const titre = trouve ? `Trouvé ${ensemble ? 'ensemble ' : ''}en ${n} essai${n > 1 ? 's' : ''} !` : 'Pas trouvé aujourd’hui'
  return [titre, ...motifs.map((m) => [...m].map((c) => CARRES[c] ?? CARRES['0']).join(''))].join('\n')
}

/** La grille relue depuis le texte d'une publication (null si ce n'est pas une grille). */
export function lireGrilleMot(body: string | null | undefined): { titre: string; lignes: string[] } | null {
  if (!body) return null
  const [titre, ...reste] = body.split('\n').map((l) => l.trim())
  const lignes = reste.filter(Boolean).map((l) => Array.from(l).map((c) => VALEURS[c]))
  if (!lignes.length || lignes.some((l) => l.length !== 5 || l.some((v) => v === undefined))) return null
  return { titre, lignes: lignes.map((l) => l.join('')) }
}

/** Ce que j'ai déjà partagé de ce défi aujourd'hui (pour ne pas le proposer deux fois). */
export function dejaPartage(
  moments: { member_id: string; challenge: string | null; reply_to?: string | null; created_at: string }[],
  moi: string,
  challenge: string,
  jour: string,
  jourDe: (iso: string) => string,
): boolean {
  return moments.some((m) => m.member_id === moi && !m.reply_to && m.challenge === challenge && jourDe(m.created_at) === jour)
}
