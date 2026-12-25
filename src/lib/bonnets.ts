// Généré par scripts/banc/compagnons_habilles.py : où se pose le bonnet de chaque compagnon
// (public/art/habit-bonnet-<espèce>.webp), en fractions de son dessin carré. t est négatif : le pompon dépasse.

export const BONNETS: Record<string, { l: number; t: number; w: number; h: number }> = {
  chat: { l: 0.2375, t: -0.1025, w: 0.6538, h: 0.5713 },
  chien: { l: 0.195, t: -0.15, w: 0.6075, h: 0.4863 },
  lapin: { l: 0.2512, t: 0.1562, w: 0.5012, h: 0.4138 },
  renard: { l: 0.235, t: -0.0925, w: 0.6338, h: 0.5625 },
  panda: { l: 0.15, t: -0.145, w: 0.7087, h: 0.56 },
  koala: { l: 0.1713, t: -0.13, w: 0.65, h: 0.5587 },
  pingouin: { l: 0.1562, t: -0.15, w: 0.6687, h: 0.5075 },
  hibou: { l: 0.1325, t: -0.15, w: 0.7375, h: 0.5487 },
}
