// La copie, sur ce téléphone, des enfants reliés à leur autre maison : rangée quand on quitte une maison.
const PREFIXE = 'nidoo.deux.', ATTENTE = 'nidoo.attente-deux.'
export const cleDeux = (maison: string, moi: string) => `${PREFIXE}${maison}|${moi}`
/** Une demande d'accès envoyée depuis mon Nidoo, tant que l'autre parent n'a pas confirmé. */
export const cleAttenteDeux = (maison: string, moi: string) => `${ATTENTE}${maison}|${moi}`
/** Ne garder que les copies des maisons où j'habite. */
export function rangerDeux(maisons: readonly { family: { id: string }; me: { id: string } }[]) {
  try {
    const ici = new Set(maisons.flatMap((c) => [cleDeux(c.family.id, c.me.id), cleAttenteDeux(c.family.id, c.me.id)]))
    for (const k of Object.keys(localStorage)) if ((k.startsWith(PREFIXE) || k.startsWith(ATTENTE)) && !ici.has(k)) localStorage.removeItem(k)
  } catch { /* pas de stockage */ }
}
