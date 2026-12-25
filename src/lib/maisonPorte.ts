// Écrit par scripts/porte_maison.py : où est la porte de chaque maison, en pour cent de son dessin (carré), et de quel côté
// elle tourne. Le battant : public/art/nuit/porte-<maison>.webp ; l'entrée derrière lui : entree-<maison>.webp.
import type { HouseType } from './types'

export type Porte = { x: number; y: number; l: number; h: number; charniere: 'gauche' | 'droite'; /** la poignée */ poignee: readonly [number, number]; /** la marche devant elle */ marche: number }
export const PORTES: Record<HouseType, Porte> = {
  maison: { x: 41.11, y: 65.44, l: 15.56, h: 23.44, charniere: 'gauche', poignee: [53.4, 77.8], marche: 91 },
  appartement: { x: 47.22, y: 73.11, l: 12.00, h: 18.33, charniere: 'gauche', poignee: [57, 83], marche: 94.5 },
  chalet: { x: 36.44, y: 63.22, l: 14.89, h: 22.33, charniere: 'droite', poignee: [39.2, 75.4], marche: 88 },
}
