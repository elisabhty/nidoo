// Généré par scripts/banc/compagnons_habilles.py : où se pose le bonnet de chaque compagnon
// (public/art/habit-bonnet-<espèce>.webp), en fractions de son dessin carré. t est négatif : le pompon dépasse.

export const BONNETS: Record<string, { l: number; t: number; w: number; h: number }> = {
  chat: { l: 0.24, t: -0.1, w: 0.65, h: 0.57 },
  chien: { l: 0.2, t: -0.15, w: 0.5975, h: 0.4875 },
  lapin: { l: 0.25, t: 0.1525, w: 0.5, h: 0.4175 },
  renard: { l: 0.235, t: -0.0875, w: 0.63, h: 0.5575 },
  panda: { l: 0.15, t: -0.1475, w: 0.71, h: 0.555 },
  koala: { l: 0.175, t: -0.1325, w: 0.6475, h: 0.5525 },
  pingouin: { l: 0.15, t: -0.15, w: 0.6775, h: 0.505 },
  hibou: { l: 0.13, t: -0.15, w: 0.745, h: 0.5475 },
}
