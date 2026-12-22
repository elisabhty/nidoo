// Où va ce que porte un compagnon (components/pet.tsx l'affiche). Ce fichier ne fait que des calculs, pour pouvoir
// être vérifié par les tests : chaque habit est posé d'après les repères mesurés de l'animal (lib/animaux.ts).

import { ANIMAUX, type Animal } from './animaux'
import { BONNETS } from './bonnets'

/** Les habits posés sur lui : l'objet dans son image carrée de 320 (public/art/habit-*.webp, sans son ombre) : gauche,
 *  haut, droite, bas. Le bonnet et le pull, eux, sont dessinés pour chaque animal (scripts/banc/compagnons_habilles.py). */
export const OBJET: Record<string, [number, number, number, number]> = {
  'habit:noeud': [13, 144, 294, 304],   // redétouré le 18 déc. (scripts/banc/habits_icones.py) : sans le bout d'ombre rosée dessous
  'habit:bandana': [13, 112, 306, 310],
}

/** Tout ce qu'il peut porter (un habit inconnu, ou retiré de la boutique : il ne porte rien). */
export const HABITS = [...Object.keys(OBJET), 'habit:bonnet', 'habit:pull']

/** L'image du compagnon, en pull ou non. */
export const dessinDe = (species: string, outfit?: string | null) => `./art/pet-${species}${outfit === 'habit:pull' ? '-pull' : ''}.webp`

/** Une boîte, en fractions de l'image carrée du compagnon. */
export type Boite = { l: number; t: number; w: number; h: number }

export const animal = (species: string): Animal => ANIMAUX[species] ?? ANIMAUX.chat

/** Le bas de son visage : son menton, sous lequel passe ce qu'il porte au cou. */
export const menton = (a: Animal) => a.menton

/** Où va l'objet lui-même (pas son image, qui a de la marge autour). */
export function boiteHabit(outfit: string, species: string): Boite | null {
  const a = animal(species)
  const cou = menton(a)
  if (outfit === 'habit:bonnet') return BONNETS[species] ?? BONNETS.chat
  if (!OBJET[outfit]) return null
  const [x0, y0, x1, y1] = OBJET[outfit]
  const forme = (y1 - y0) / (x1 - x0)
  switch (outfit) {
    case 'habit:noeud': {
      // un petit nœud, juste sous le menton
      const w = Math.min(a.d * 0.92, (a.pieds - cou) / forme), h = w * forme
      return { l: a.ex - w / 2, t: cou - h * 0.2, w, h }
    }
    case 'habit:bandana': {
      // noué autour du cou : son nœud glissé sous le menton, sa pointe sur la poitrine
      const w = Math.min(a.d * 1.43, (a.pieds - cou) * 1.32 / forme), h = w * forme
      return { l: a.ex - w / 2, t: cou - h * 0.3, w, h }
    }
    default:
      return null
  }
}

/** L'image carrée de l'habit, placée pour que l'objet qu'elle contient occupe cette boîte. */
export function boiteImage(outfit: string, b: Boite): Boite {
  const [x0, y0, x1, y1] = OBJET[outfit]
  const w = (b.w * 320) / (x1 - x0), h = (b.h * 320) / (y1 - y0)
  return { l: b.l - (w * x0) / 320, t: b.t - (h * y0) / 320, w, h }
}

/** Ce qui dépasse en haut de l'image (un bonnet sur un animal à la tête haute) : l'animal et son bonnet rapetissent
 *  ensemble d'autant, posés en bas, pour que rien ne sorte du cadre. */
export function depasse(outfit: string | null | undefined, species: string): number {
  if (outfit !== 'habit:bonnet') return 0
  const b = boiteHabit(outfit, species)
  return b ? Math.max(0, -b.t) : 0
}

/** Le contour de sa tête (tout ce qui est au-dessus de la mâchoire), pour la redessiner devant ce qu'il porte au cou :
 *  les points d'un polygone, en fractions de l'image. */
export function contourTete(a: Animal): [number, number][] {
  const cy = a.ey + a.d * 0.05, ry = menton(a) - cy, rx = a.joue
  const pts: [number, number][] = [[0, 0], [1, 0], [1, cy]]
  for (let k = 0; k <= 20; k++) {
    const t = (Math.PI * k) / 20
    const x = rx * Math.cos(t)
    pts.push([a.ex + x, Math.min(menton(a), cy + ry * Math.sin(t) + x * a.pente)])
  }
  pts.push([0, cy])
  return pts
}
