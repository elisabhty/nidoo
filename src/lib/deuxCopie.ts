// La copie, sur ce téléphone, des enfants reliés à leur autre maison : rangée quand on quitte une maison.
const PREFIXE = 'nidoo.deux.'
export const cleDeux = (maison: string, moi: string) => `${PREFIXE}${maison}|${moi}`
/** Ne garder que les copies des maisons où j'habite. */
export function rangerDeux(maisons: readonly { family: { id: string }; me: { id: string } }[]) {
  try {
    const ici = new Set(maisons.map((c) => cleDeux(c.family.id, c.me.id)))
    for (const k of Object.keys(localStorage)) if (k.startsWith(PREFIXE) && !ici.has(k)) localStorage.removeItem(k)
  } catch { /* pas de stockage */ }
}
