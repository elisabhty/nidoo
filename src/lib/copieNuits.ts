// La copie des nuits du bébé, sur ce téléphone : la feuille s'ouvre tout de suite, même sans réseau à 3 h du matin. Elle est
// à moi, dans cette maison : partie de la maison, ou un autre compte sur ce téléphone, elle s'efface (la relecture de Muse,
// 24 déc. : le journal survivait à un départ).
const PREFIXE = 'nidoo.nuits.'
export const cleNuits = (maison: string, moi: string) => `${PREFIXE}${maison}|${moi}`

/** Ne garder que les copies des maisons où j'habite. */
export function rangerNuits(maisons: readonly { family: { id: string }; me: { id: string } }[]) {
  try {
    const ici = new Set(maisons.map((c) => cleNuits(c.family.id, c.me.id)))
    for (const k of Object.keys(localStorage)) if (k.startsWith(PREFIXE) && !ici.has(k)) localStorage.removeItem(k)
  } catch {
    /* pas de stockage : rien à ranger */
  }
}
