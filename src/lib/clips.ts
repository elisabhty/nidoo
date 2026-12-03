// Le compagnon qui bouge pour de vrai (Elisa, 3 décembre 2026 : « il court, il se relève, il monte, il saute »).
// Son dessin est une image fixe ; ses vrais mouvements sont de courtes vidéos animées à partir de ce dessin, qui
// partent de sa pose assise et y reviennent. scripts/clip_compagnon.py les détoure et note, pour chacune, où tombe
// son dessin fixe dans la vidéo et où sont ses pattes à chaque image (src/lib/clipsCompagnon.json). Ici, les calculs
// pour les poser sur lui et faire suivre son ombre ; la lecture est dans components/clipCompagnon.tsx.

import CLIPS from './clipsCompagnon.json'

export type Clip = {
  src: string
  /** taille d'une image de la vidéo (la moitié haute : ses couleurs ; la moitié basse : sa transparence) */
  w: number
  h: number
  /** lignes noires entre les deux moitiés */
  entre: number
  fps: number
  images: number
  /** son dessin fixe (carré) dans l'image : gauche, haut, côté (en largeur de la vidéo), côté (en hauteur) */
  fixe: [number, number, number, number]
  /** ses pattes à chaque image : milieu (en largeur de la vidéo), bas (en hauteur) */
  pattes: [number, number][]
}

const TOUS = CLIPS as unknown as Record<string, Record<string, Clip> | undefined>

/** Sa vidéo pour ce geste, s'il en a une. */
export function clipDe(espece: string, geste = 'joie'): Clip | undefined {
  return TOUS[espece]?.[geste]
}

/** La vidéo posée sur son dessin fixe, en % de la boîte de ce dessin : elle déborde autour de lui (là où il court). */
export function placement(c: Clip) {
  const [l, t, w, h] = c.fixe
  return { left: (-l / w) * 100, top: (-t / h) * 100, width: 100 / w, height: 100 / h }
}

/** Son ombre à cet instant : elle glisse sous ses pattes (dx, en largeur de son dessin), rapetisse et pâlit quand il
 *  saute (hauteur au-dessus de l'herbe, en hauteur de son dessin). */
export function ombreAu(c: Clip, temps: number) {
  const i = Math.max(0, Math.min(c.pattes.length - 1, Math.round(temps * c.fps)))
  const [x, bas] = c.pattes[i]
  const [x0, bas0] = c.pattes[0]
  const dx = (x - x0) / c.fixe[2]
  const haut = Math.max(0, (bas0 - bas) / c.fixe[3])
  return {
    dx: Math.round(dx * 1000) / 1000,
    echelle: Math.round(Math.max(0.45, 1 - haut * 0.9) * 1000) / 1000,
    opacite: Math.round(Math.max(0.35, 1 - haut * 1.1) * 1000) / 1000,
  }
}

/** Durée de la vidéo, en ms. */
export const dureeClip = (c: Clip) => Math.round((c.images / c.fps) * 1000)

/** Le temps avant qu'il recommence tout seul, une fois la vidéo finie : entre 7 et 13 s (hasard dans [0, 1[). */
export const repitApresClip = (hasard: number) => 7000 + Math.floor(hasard * 6000)
