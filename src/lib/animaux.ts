// Généré par scripts/banc/animaux.py : les repères de chaque compagnon (public/art/pet-<espèce>.webp), en fractions
// de son image carrée — le milieu de ses yeux (ex, ey) et leur écart (d), le haut de son crâne sans les oreilles
// (crane), la largeur de sa tête à hauteur du front (tw), le milieu de son corps sous la tête (xc) et sa largeur (cw),
// où commencent ses pattes arrière (pieds), et s'il a des ailes où tombent les manches d'un pull (manches).
// Le bas du menton, le rayon horizontal de la joue et la pente de la mâchoire sont relevés sur chaque portrait.
// Tout ce qu'il porte se pose d'après eux (lib/habitsAnimaux.ts, components/pet.tsx).

export type Animal = { ex: number; ey: number; d: number; crane: number; tw: number; xc: number; cw: number; pieds: number; menton: number; joue: number; pente: number; manches: boolean }

export const ANIMAUX: Record<string, Animal> = {
  chat: { ex: 0.573, ey: 0.394, d: 0.226, crane: 0.146, tw: 0.564, xc: 0.565, cw: 0.477, pieds: 0.815, menton: 0.606, joue: 0.26, pente: -0.033, manches: false },
  chien: { ex: 0.497, ey: 0.334, d: 0.258, crane: 0.050, tw: 0.646, xc: 0.470, cw: 0.463, pieds: 0.815, menton: 0.58, joue: 0.28, pente: -0.04, manches: false },
  lapin: { ex: 0.501, ey: 0.515, d: 0.206, crane: 0.289, tw: 0.425, xc: 0.499, cw: 0.378, pieds: 0.815, menton: 0.698, joue: 0.241, pente: -0.037, manches: false },
  renard: { ex: 0.552, ey: 0.418, d: 0.235, crane: 0.159, tw: 0.585, xc: 0.548, cw: 0.470, pieds: 0.815, menton: 0.625, joue: 0.295, pente: -0.033, manches: false },
  panda: { ex: 0.502, ey: 0.365, d: 0.263, crane: 0.075, tw: 0.657, xc: 0.503, cw: 0.530, pieds: 0.815, menton: 0.616, joue: 0.32, pente: 0, manches: false },
  koala: { ex: 0.496, ey: 0.400, d: 0.261, crane: 0.113, tw: 0.652, xc: 0.495, cw: 0.514, pieds: 0.815, menton: 0.618, joue: 0.3, pente: 0, manches: false },
  pingouin: { ex: 0.494, ey: 0.331, d: 0.266, crane: 0.039, tw: 0.540, xc: 0.496, cw: 0.614, pieds: 0.875, menton: 0.54, joue: 0.3, pente: 0, manches: true },
  hibou: { ex: 0.501, ey: 0.348, d: 0.265, crane: 0.056, tw: 0.635, xc: 0.498, cw: 0.770, pieds: 0.885, menton: 0.58, joue: 0.346, pente: 0, manches: true },
}
