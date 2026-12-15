// La photo du plat, sur la page d'un livre ou d'un magazine photographiée pour en garder la recette : le serveur dit où
// elle est (un cadre de 0 à 1000), l'appli la découpe elle-même et en fait la photo de la recette.

export type Cadre = { x: number; y: number; l: number; h: number }

/** Le cadre [haut, gauche, bas, droite] (0 à 1000) en pixels, un peu resserré (un bord de page, un liseré blanc) ; null
 *  s'il est à l'envers, trop petit pour faire une photo, ou trop étiré pour être un plat. */
export function cadreDuPlat(boite: readonly number[], largeur: number, hauteur: number): Cadre | null {
  if (boite.length !== 4 || boite.some((n) => !Number.isFinite(n) || n < 0 || n > 1000)) return null
  const [haut, gauche, bas, droite] = boite
  const l0 = ((droite - gauche) / 1000) * largeur
  const h0 = ((bas - haut) / 1000) * hauteur
  if (l0 < 200 || h0 < 150 || l0 / h0 > 4 || h0 / l0 > 3) return null
  const marge = Math.min(l0, h0) * 0.015
  return { x: Math.round((gauche / 1000) * largeur + marge), y: Math.round((haut / 1000) * hauteur + marge), l: Math.round(l0 - 2 * marge), h: Math.round(h0 - 2 * marge) }
}

/** Découpe ce cadre dans l'image (data: en JPEG, 960 px au plus) ; null si ce n'est pas possible. */
export async function decouperPlat(image: string, boite: readonly number[]): Promise<string | null> {
  try {
    const img = new Image()
    img.src = image
    await img.decode()
    const c = cadreDuPlat(boite, img.naturalWidth, img.naturalHeight)
    if (!c) return null
    const e = Math.min(1, 960 / Math.max(c.l, c.h))
    const toile = document.createElement('canvas')
    toile.width = Math.round(c.l * e)
    toile.height = Math.round(c.h * e)
    const g = toile.getContext('2d')
    if (!g) return null
    g.drawImage(img, c.x, c.y, c.l, c.h, 0, 0, toile.width, toile.height)
    return toile.toDataURL('image/jpeg', 0.82)
  } catch {
    return null
  }
}
