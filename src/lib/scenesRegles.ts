// Chaque attention a plusieurs scènes, qui passent chacune à leur tour (Elisa, 26 déc. : « toutes, pour changer, que les mêmes
// ne reviennent pas à chaque fois »). La règle seule, sans rien dessiner (tests/scenesAttentions.test.mjs) : la base numérote la
// scène quand l'attention part (thoughts.scene, supabase/migrations/20261226160000_scenes_attentions.sql), et l'appli, le widget
// et l'île dynamique montrent celle-là. Les mêmes nombres : private.scenes_du_geste (SQL) et Scenes (ios/App/Partage/GesteDirect.swift).
import { longueurDuMot } from './petitMot'
import type { Thought, ThoughtKind } from './types'

/** Câlin : bras dessus bras dessous, serré, les cœurs qui tournent. Bisou : soufflé, couverte de bisous. Je pense à toi : dans
 *  ses pensées, un cœur pour toi, même de loin. Courage : la pancarte, tope là, ton supporter. Petit mot : la lettre, la bulle,
 *  l'enveloppe. */
export const SCENES_PAR_GESTE: Readonly<Record<ThoughtKind, number>> = { calin: 3, bisou: 2, coeur: 3, courage: 3, mot: 3 }

/** Un petit mot plus long ne se lirait pas dans la bulle ni dans l'enveloppe : il reste sur la lettre. */
export const MOT_COURT = 30

export const nombreDeScenes = (k: ThoughtKind, mot?: string | null) => (k === 'mot' && longueurDuMot(mot ?? '') > MOT_COURT ? 1 : SCENES_PAR_GESTE[k])

/** La scène d'une attention. Une attention d'avant (sans numéro) garde la première. */
export const sceneDe = (t: Pick<Thought, 'kind' | 'message' | 'scene'>) => Math.max(0, t.scene ?? 0) % nombreDeScenes(t.kind, t.message)

/** Celle d'après, de `de` à `a` : la suivante de la dernière du même genre. On n'a que les attentions récentes : s'il n'y en a
 *  pas, elle dépend du jour, pour ne pas recommencer toujours par la même. */
export function prochaineScene(gestes: readonly Pick<Thought, 'from_member' | 'to_member' | 'kind' | 'scene' | 'created_at'>[], de: string, a: string, k: ThoughtKind, mot?: string | null, maintenant = Date.now()): number {
  const n = nombreDeScenes(k, mot)
  const derniere = gestes.filter((t) => t.from_member === de && t.to_member === a && t.kind === k).reduce<(typeof gestes)[number] | null>((x, t) => (!x || t.created_at > x.created_at ? t : x), null)
  return derniere ? ((derniere.scene ?? 0) + 1) % n : Math.floor(maintenant / 86_400_000) % n
}
