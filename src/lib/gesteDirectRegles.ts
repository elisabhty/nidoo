// Quel geste montrer dans l'île dynamique (lib/gesteDirect.ts) : la règle seule, sans rien de natif (tests/widgetGestes.test.mjs).
import type { Thought } from './types'

/** Passé quatre heures, le widget « Câlins et bisous » prend le relais. */
export const DUREE = 4 * 3_600_000

/** Le dernier geste reçu qui attend une réponse : pas vu, récent, et je n'ai rien envoyé à cette personne depuis. */
export function gesteEnAttente(gestes: readonly Thought[], moi: string, maintenant = Date.now()): Thought | null {
  const envoye = (a: string, apres: string) => gestes.some((t) => t.from_member === moi && t.to_member === a && t.created_at > apres)
  return gestes
    .filter((t) => t.to_member === moi && !t.seen_at && maintenant - Date.parse(t.created_at) < DUREE && !envoye(t.from_member, t.created_at))
    .reduce<Thought | null>((dernier, t) => (!dernier || t.created_at > dernier.created_at ? t : dernier), null)
}
