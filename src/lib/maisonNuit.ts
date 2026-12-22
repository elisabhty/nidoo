// Écrit par scripts/maison_nuit.py : où sont les fenêtres de chaque maison, en pour cent de son dessin (celles d'en bas
// d'abord). `x y l` : le morceau d'image « allumée » (public/art/nuit/<maison>-<n>.webp) ; `cx cy` : le milieu de la vitre ;
// `vitre` : ses marges dans le morceau (gauche, haut, droite, bas).
import type { HouseType } from './types'

export type Fenetre = { x: number; y: number; l: number; cx: number; cy: number; vitre: readonly [number, number, number, number] }
export const FENETRES: Record<HouseType, readonly Fenetre[]> = {
  maison: [
    { x: 7.5, y: 50.97, l: 39.44, cx: 27.22, cy: 71.18, vitre: [33.5, 32.6, 33.5, 32.6] },
    { x: 51.39, y: 50.83, l: 40.14, cx: 71.46, cy: 71.25, vitre: [33.2, 32.7, 33.2, 32.7] },
    { x: 23.33, y: 31.67, l: 27.36, cx: 37.01, cy: 45.9, vitre: [34.0, 32.7, 34.0, 32.7] },
    { x: 44.44, y: 31.53, l: 27.78, cx: 58.33, cy: 45.97, vitre: [34.0, 32.7, 34.0, 32.7] },
  ],
  appartement: [
    { x: 21.67, y: 61.94, l: 28.61, cx: 35.97, cy: 76.81, vitre: [34.0, 32.7, 34.0, 32.7] },
    { x: 56.39, y: 62.08, l: 28.19, cx: 70.49, cy: 76.74, vitre: [34.0, 32.7, 34.0, 32.7] },
    { x: 23.61, y: 35.69, l: 32.5, cx: 39.86, cy: 52.29, vitre: [33.3, 32.6, 33.3, 32.6] },
    { x: 49.17, y: 35.56, l: 32.08, cx: 65.21, cy: 52.15, vitre: [33.8, 32.6, 33.8, 32.6] },
    { x: 20.97, y: 8.19, l: 37.92, cx: 39.93, cy: 29.03, vitre: [35.9, 32.7, 35.9, 32.7] },
    { x: 49.44, y: 11.39, l: 31.53, cx: 65.21, cy: 27.5, vitre: [33.5, 32.8, 33.5, 32.8] },
  ],
  chalet: [
    { x: 50.28, y: 51.94, l: 32.22, cx: 66.39, cy: 68.54, vitre: [33.6, 32.6, 33.6, 32.6] },
    { x: 26.94, y: 30.56, l: 26.25, cx: 40.07, cy: 44.38, vitre: [34.4, 32.7, 34.4, 32.7] },
    { x: 45.28, y: 30.56, l: 26.25, cx: 58.4, cy: 44.38, vitre: [34.4, 32.7, 34.4, 32.7] },
  ],
}
