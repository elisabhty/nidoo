// Le potager, jeu coopératif de la maison (Elisa, 3 déc.) : les variétés s'ouvrent au fil des récoltes, la collection
// garde ce qu'on a déjà cultivé, et quand toute la famille a arrosé, ça pousse deux fois plus.

import { PLANTS, type PlantInfo } from './data'

/** Les récoltes par légume, d'après les lignes du carnet d'étoiles (« recolte:carotte »). */
export function compterRecoltes(raisons: string[]): Record<string, number> {
  const n: Record<string, number> = {}
  for (const r of raisons) {
    if (!r.startsWith('recolte:')) continue
    const k = r.slice('recolte:'.length)
    n[k] = (n[k] ?? 0) + 1
  }
  return n
}

export const totalRecoltes = (r: Record<string, number> = {}) => Object.values(r).reduce((a, b) => a + b, 0)

/** Combien de récoltes il manque encore pour pouvoir semer ce légume (0 : il est ouvert). */
export const encorePour = (p: PlantInfo, total: number) => Math.max(0, p.apres - total)

/** La prochaine variété qui s'ouvrira, et dans combien de récoltes. */
export function prochaineVariete(total: number): { plante: PlantInfo; encore: number } | null {
  const p = PLANTS.filter((x) => x.apres > total).sort((a, b) => a.apres - b.apres)[0]
  return p ? { plante: p, encore: p.apres - total } : null
}

/** Ceux de la maison qui peuvent arroser (qui ont l'appli), et ceux qui l'ont fait aujourd'hui. Toute la famille a
 *  arrosé (au moins deux) : le potager pousse d'un cran de plus. */
export function arrosageDuJour(peuvent: string[], ont: string[]) {
  const fait = new Set(ont)
  const n = peuvent.filter((id) => fait.has(id)).length
  return { n, total: peuvent.length, tous: peuvent.length >= 2 && n >= peuvent.length }
}

/** Les trois carrés, d'après la maquette d'Elisa (15 déc.) : leur nom, et ce qu'on y imagine avant d'avoir semé. */
export const CARRES = [
  { nom: 'Carré des Carottes', plante: 'carotte' },
  { nom: 'Carré du Potager', plante: 'salade' },
  { nom: 'Carré Fleuri', plante: 'tournesol' },
]
/** Les légumes du panier (« panier:carotte » dans le placard de la maison), dans l'ordre du catalogue. */
export const lePanier = (stock: Record<string, number>) =>
  PLANTS.map((plante) => ({ plante, n: stock[`panier:${plante.key}`] ?? 0 })).filter((x) => x.n > 0)
