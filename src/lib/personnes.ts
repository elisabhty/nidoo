// Une grande famille à l'écran (Elisa, 23 déc., après le Mot mystère à dix : « regarde ailleurs si ça pourrait faire
// pareil »). Les mêmes règles partout : qui compte passe devant, les autres se regroupent, et rien n'est caché sans
// qu'on le devine.

import { lookOf } from './look'

/** Un bébé de la maison : un proche sans téléphone, avec un personnage de bébé. */
export const estBebe = (m: { user_id: string | null; avatar?: string | null }) => m.user_id === null && !!m.avatar?.startsWith('perso:') && lookOf(m.avatar).a === 3

/** Ceux qui comptent d'abord (moi, l'auteur…), puis les autres, dans leur ordre. */
export function devant<T extends { id: string }>(gens: readonly T[], ...premiers: (string | null | undefined)[]): T[] {
  const tete = premiers.flatMap((id) => gens.find((m) => m.id === id) ?? [])
  return [...new Set([...tete, ...gens])]
}

/** « Toi, Papa et Léa » ; au-delà de trois : « Toi, Papa et 2 autres ». */
export function nomsEnsemble(noms: readonly string[], max = 3): string {
  if (noms.length <= 1) return noms[0] ?? ''
  if (noms.length <= max) return `${noms.slice(0, -1).join(', ')} et ${noms[noms.length - 1]}`
  return `${noms.slice(0, 2).join(', ')} et ${noms.length - 2} autres`
}

/** L'étiquette d'un groupe sur la carte, toujours courte : « Moi, Alexandre +1 », et « Jean-Philippe +2 » quand deux
 *  prénoms ne tiendraient pas. */
export function nomsGroupe(noms: readonly string[]): string {
  if (noms.length <= 2) return noms.join(' et ')
  const deux = `${noms[0]}, ${noms[1]}`
  return deux.length <= 15 ? `${deux} +${noms.length - 2}` : `${noms[0]} +${noms.length - 1}`
}

/** Qui vient, en une phrase. Presque toute une grande maison : on dit plutôt qui n'y est pas. */
export function quiParticipe(maison: readonly { id: string; display_name: string }[], ids: readonly string[] | null | undefined, moi: string): string {
  const la = maison.filter((m) => ids?.includes(m.id))
  if (!la.length || la.length === maison.length) return 'Tous les membres de la maison'
  const nom = (m: { id: string; display_name: string }) => (m.id === moi ? 'toi' : m.display_name)
  const sans = maison.filter((m) => !la.includes(m))
  // « sauf Papi et toi » : soi-même à la fin, comme on le dit
  if (la.length >= 5 && sans.length <= 3 && la.length >= sans.length * 2)
    return `Tout le monde sauf ${nomsEnsemble([...sans.filter((m) => m.id !== moi), ...sans.filter((m) => m.id === moi)].map(nom))}`
  return nomsEnsemble(devant(la, moi).map(nom), 4).replace(/^toi/, 'Toi')
}

/** Combien par rangée pour que tout le monde soit à l'écran, sur des rangées égales : 10 → 5 et 5, 7 → 4 et 3. */
export function colonnesEgales(n: number, max: number): number {
  const m = Math.max(1, Math.floor(max))
  return Math.max(1, Math.ceil(n / Math.max(1, Math.ceil(n / m))))
}

/**
 * L'écart entre les têtes d'une rangée qui défile. Quand la dernière visible tombe juste au bord, rien ne dit qu'il y a
 * du monde après (la Wishlist, cinq têtes sur onze) : on serre ou on écarte à peine, pour que la suivante soit coupée
 * vers son milieu (sa tête se voit à moitié, sous le fondu). Tout tient : l'écart prévu.
 */
export function ecartQuiDepasse(largeurs: readonly number[], visible: number, ecart: number, fin = 0): number {
  const n = largeurs.length
  const somme = largeurs.reduce((t, w) => t + w, 0)
  const tient = (g: number) => somme + g * (n - 1) <= visible - fin + 0.5
  if (n < 2 || tient(ecart)) return ecart
  /** la part visible de celle qui est au bord ; 0 : le bord tombe entre deux */
  const part = (g: number) => {
    let x = 0
    for (const w of largeurs) {
      if (x + w > visible) return Math.max(0, (visible - x) / w)
      x += w + g
    }
    return 0
  }
  let mieux = ecart
  let note = Infinity
  for (let d = 0; d <= 14; d += 0.5) {
    for (const g of d ? [ecart - d, ecart + d] : [ecart]) {
      if (g < 2 || g < ecart - 8) continue
      if (tient(g)) return g
      const loin = Math.abs(part(g) - 0.62)
      if (loin <= 0.12) return g
      if (loin < note) (note = loin), (mieux = g)
    }
  }
  return mieux
}
