// Personnaliser une figurine : les couleurs proposées (peau, cheveux, voile, yeux, montures) et leurs noms.
// La peau : chaque figurine a plusieurs teints (liste dans peaux.ts). À l'écran, la peau, les cheveux et les yeux sont
// teints dans le navigateur sur la figurine en haute définition, avec les vêtements (voir habille.ts et teinture.ts). Le relief de la feutrine est gardé : on décale la
// couleur moyenne, pas la texture. Nez, bouche, taches de rousseur, blush et lunettes sont dessinés par-dessus (Character).

import { lookOf, type Look } from './look'
import { persoOf, type Perso } from './persos'
import { PEAUX, type Peau } from './peaux'
import { VISAGES } from './visages'
import { lab2rgb, rgb2lab } from './teinture'

export type Teinte = { label: string; lab: [number, number, number] }

/** La clarté habituelle de chaque série de peaux (pour retrouver la plus proche sur une autre figurine). */
const CLARTE: Record<number, number> = { 1: 82, 2: 77, 3: 63, 4: 55, 5: 24, 6: 44 }

/** Le nom d'une couleur de peau, d'après sa clarté. */
export function nomPeau(L: number) {
  if (L >= 80) return 'Très claire'
  if (L >= 73) return 'Claire'
  if (L >= 63) return 'Dorée'
  if (L >= 53) return 'Caramel'
  if (L >= 36) return 'Brune'
  return 'Foncée'
}

/** Les peaux d'une figurine : la sienne (t = 0) puis les autres, de la plus claire à la plus foncée. */
export function peauxDe(p: Perso): Peau[] {
  const sk = VISAGES[p.id]?.sk ?? [75, 12, 28]
  return [{ t: 0, lab: sk, b: p.t }, ...(PEAUX[p.id] ?? [])]
}

/** La peau affichée : celle demandée si la figurine l'a, sinon la plus proche (0 = la sienne). */
export function peauOf(p: Perso, look: Look): number {
  const q = look.q ?? 0
  if (!q) return 0
  const list = PEAUX[p.id] ?? []
  if (list.some((x) => x.t === q)) return q
  const L = CLARTE[q] ?? 70
  const best = peauxDe(p).reduce((a, b) => (Math.abs(b.lab[0] - L) < Math.abs(a.lab[0] - L) ? b : a))
  return best.t
}

/** Pour passer d'une figurine à une autre en gardant à peu près la même peau. */
export function peauProche(p: Perso, lab: [number, number, number]): number {
  return peauxDe(p).reduce((a, b) => (Math.abs(b.lab[0] - lab[0]) < Math.abs(a.lab[0] - lab[0]) ? b : a)).t
}

/** La petite image de la figurine (galeries). En grand, ou avec une autre peau : le composant Character. */
export const persoImg = (p: Perso) => `./art/persos/${p.id}.webp`

export const CHEVEUX: Teinte[] = [
  { label: 'Noirs', lab: [13, 2, 3] },
  { label: 'Bruns', lab: [22, 8, 13] },
  { label: 'Châtains', lab: [42, 15, 29] },
  { label: 'Blonds', lab: [71, 11, 33] },
  { label: 'Blond clair', lab: [81, 5, 27] },
  { label: 'Roux', lab: [47, 28, 40] },
  { label: 'Gris', lab: [68, 1, 5] },
  { label: 'Blancs', lab: [88, 1, 6] },
  { label: 'Roses', lab: [72, 32, 2] },
  { label: 'Bleus', lab: [44, 6, -36] },
  { label: 'Violets', lab: [48, 30, -30] },
]
export const VOILES: Teinte[] = [
  { label: 'Rose', lab: [72, 17, 13] },
  { label: 'Bleu marine', lab: [23, 4, -12] },
  { label: 'Beige', lab: [74, 6, 20] },
  { label: 'Lilas', lab: [66, 15, -4] },
  { label: 'Sauge', lab: [66, -13, 15] },
  { label: 'Bordeaux', lab: [32, 32, 10] },
  { label: 'Noir', lab: [16, 1, 1] },
  { label: 'Blanc', lab: [91, 1, 6] },
  { label: 'Moutarde', lab: [70, 8, 55] },
  { label: 'Ciel', lab: [72, -6, -22] },
]
export const YEUX: Teinte[] = [
  { label: 'Marron', lab: [26, 13, 22] },
  { label: 'Noisette', lab: [38, 11, 32] },
  { label: 'Verts', lab: [40, -24, 20] },
  { label: 'Bleus', lab: [42, -2, -34] },
  { label: 'Gris', lab: [48, -2, -7] },
  { label: 'Noirs', lab: [8, 2, 2] },
]
export const MONTURES: { label: string; hex: string }[] = [
  { label: 'Noire', hex: '#2B2540' },
  { label: 'Écaille', hex: '#7A4A2A' },
  { label: 'Dorée', hex: '#C9A23F' },
  { label: 'Rouge', hex: '#C8323F' },
  { label: 'Bleue', hex: '#3E6FC9' },
  { label: 'Rose', hex: '#E77BA0' },
]
export const LUNETTES = ['Sans', 'Rondes', 'Carrées', 'Papillon']
export const NEZ = ['D’origine', 'Bouton', 'Rond', 'Retroussé']
export const BOUCHES = ['D’origine', 'Grand sourire', 'Petit sourire', 'Rire', 'Bisou']
export const BLUSH = ['Sans', 'Léger', 'Bien rose']

// ───────── couleurs ─────────

export { rgb2lab, lab2rgb }
export const labHex = (lab: [number, number, number]) => `#${lab2rgb(...lab).map((v) => v.toString(16).padStart(2, '0')).join('')}`

// ───────── la peau affichée ─────────

/** La couleur de peau affichée (pour dessiner le nez et le blush par-dessus). */
export function skinLab(p: Perso, look: Look): [number, number, number] {
  const t = peauOf(p, look)
  return (t && PEAUX[p.id]?.find((x) => x.t === t)?.lab) || VISAGES[p.id]?.sk || [75, 12, 28]
}

/** La main (en feutrine) de la bonne couleur pour caresser : celle de la peau de son personnage (1 très claire … 5 foncée). */
export function teinteMain(avatar?: string | null): number {
  if (!avatar) return 2
  const look = lookOf(avatar)
  const L = skinLab(persoOf(look), look)[0]
  return L >= 78 ? 1 : L >= 68 ? 2 : L >= 55 ? 3 : L >= 38 ? 4 : 5
}
