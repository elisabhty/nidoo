// Généré par scripts/banc/animaux_membres.py : les morceaux de chaque compagnon (public/art/vie/<espèce>.webp) : leur
// rectangle dans la planche (pixels), leur place dans son image carrée et le point autour duquel ils tournent (fractions).
// `dort`, `rit` : ses yeux fermés, à poser sur sa tête. `pull` : son corps en pull (public/art/vie/<espèce>-pull.webp).
import type { Piece } from './marionnettes'

export type MembreAnimal = 'queue' | 'corps' | 'aileG' | 'aileD' | 'tete' | 'dort' | 'rit' | 'oreilleG' | 'oreilleD'
export const MEMBRES_ANIMAUX: Record<string, Partial<Record<MembreAnimal | 'pull', Piece>>> = {
  chat: {
    queue: {sx: 4, sy: 218, sw: 102, sh: 76, l: 0.1075, t: 0.745, w: 0.255, h: 0.19, px: 0.32, py: 0.88},
    corps: {sx: 266, sy: 4, sw: 241, sh: 182, l: 0.2725, t: 0.52, w: 0.6025, h: 0.455, px: 0.5, py: 0.95},
    tete: {sx: 4, sy: 4, sw: 258, sh: 210, l: 0.2425, t: 0.0975, w: 0.645, h: 0.525, px: 0.575, py: 0.5875},
    dort: {sx: 110, sy: 218, sw: 156, sh: 71, l: 0.38, t: 0.305, w: 0.39, h: 0.1775, px: 0.575, py: 0.5875},
    rit: {sx: 270, sy: 218, sw: 156, sh: 71, l: 0.38, t: 0.305, w: 0.39, h: 0.1775, px: 0.575, py: 0.5875},
    oreilleG: {sx: 607, sy: 4, sw: 92, sh: 96, l: 0.2175, t: 0.0925, w: 0.23, h: 0.24, px: 0.3525, py: 0.24},
    oreilleD: {sx: 511, sy: 4, sw: 92, sh: 114, l: 0.635, t: 0.0275, w: 0.23, h: 0.285, px: 0.745, py: 0.225},
    pull: {sx: 4, sy: 4, sw: 257, sh: 179, l: 0.275, t: 0.52, w: 0.6425, h: 0.4475, px: 0.5, py: 0.95},
  },
  chien: {
    queue: {sx: 344, sy: 236, sw: 66, sh: 64, l: 0.1025, t: 0.6725, w: 0.165, h: 0.16, px: 0.195, py: 0.795},
    corps: {sx: 263, sy: 4, sw: 293, sh: 192, l: 0.1375, t: 0.4925, w: 0.7325, h: 0.48, px: 0.5, py: 0.95},
    tete: {sx: 4, sy: 4, sw: 255, sh: 228, l: 0.1875, t: 0.025, w: 0.6375, h: 0.57, px: 0.5, py: 0.5613},
    dort: {sx: 4, sy: 236, sw: 166, sh: 67, l: 0.2925, t: 0.25, w: 0.415, h: 0.1675, px: 0.5, py: 0.5613},
    rit: {sx: 174, sy: 236, sw: 166, sh: 67, l: 0.2925, t: 0.25, w: 0.415, h: 0.1675, px: 0.5, py: 0.5613},
    oreilleG: {sx: 560, sy: 4, sw: 95, sh: 171, l: 0.0525, t: 0.11, w: 0.2375, h: 0.4275, px: 0.26, py: 0.155},
    oreilleD: {sx: 659, sy: 4, sw: 108, sh: 167, l: 0.675, t: 0.0775, w: 0.27, h: 0.4175, px: 0.72, py: 0.12},
    pull: {sx: 4, sy: 4, sw: 297, sh: 188, l: 0.135, t: 0.4925, w: 0.7425, h: 0.47, px: 0.5, py: 0.95},
  },
  lapin: {
    corps: {sx: 208, sy: 4, sw: 215, sh: 140, l: 0.23, t: 0.6225, w: 0.5375, h: 0.35, px: 0.5, py: 0.95},
    tete: {sx: 4, sy: 4, sw: 200, sh: 192, l: 0.255, t: 0.2325, w: 0.5, h: 0.48, px: 0.505, py: 0.6787},
    dort: {sx: 613, sy: 4, sw: 135, sh: 57, l: 0.335, t: 0.445, w: 0.3375, h: 0.1425, px: 0.505, py: 0.6787},
    rit: {sx: 4, sy: 200, sw: 135, sh: 57, l: 0.335, t: 0.445, w: 0.3375, h: 0.1425, px: 0.505, py: 0.6787},
    oreilleG: {sx: 517, sy: 4, sw: 92, sh: 121, l: 0.2275, t: 0.0225, w: 0.23, h: 0.3025, px: 0.3925, py: 0.295},
    oreilleD: {sx: 427, sy: 4, sw: 86, sh: 122, l: 0.5025, t: 0.01, w: 0.215, h: 0.305, px: 0.5925, py: 0.2875},
    pull: {sx: 4, sy: 4, sw: 208, sh: 137, l: 0.2475, t: 0.6225, w: 0.52, h: 0.3425, px: 0.5, py: 0.95},
  },
  renard: {
    queue: {sx: 515, sy: 4, sw: 130, sh: 132, l: 0.1025, t: 0.6, w: 0.325, h: 0.33, px: 0.335, py: 0.845},
    corps: {sx: 274, sy: 4, sw: 237, sh: 173, l: 0.2725, t: 0.5425, w: 0.5925, h: 0.4325, px: 0.5, py: 0.95},
    tete: {sx: 4, sy: 4, sw: 266, sh: 223, l: 0.225, t: 0.0825, w: 0.665, h: 0.5575, px: 0.5725, py: 0.6062},
    dort: {sx: 100, sy: 231, sw: 158, sh: 67, l: 0.3575, t: 0.335, w: 0.395, h: 0.1675, px: 0.5725, py: 0.6062},
    rit: {sx: 262, sy: 231, sw: 158, sh: 67, l: 0.3575, t: 0.335, w: 0.395, h: 0.1675, px: 0.5725, py: 0.6062},
    oreilleG: {sx: 649, sy: 4, sw: 99, sh: 121, l: 0.2, t: 0.065, w: 0.2475, h: 0.3025, px: 0.355, py: 0.255},
    oreilleD: {sx: 4, sy: 231, sw: 92, sh: 115, l: 0.6225, t: 0.02, w: 0.23, h: 0.2875, px: 0.74, py: 0.225},
    pull: {sx: 4, sy: 4, sw: 247, sh: 173, l: 0.2725, t: 0.5425, w: 0.6175, h: 0.4325, px: 0.5, py: 0.95},
  },
  panda: {
    corps: {sx: 271, sy: 4, sw: 299, sh: 180, l: 0.13, t: 0.5175, w: 0.7475, h: 0.45, px: 0.5, py: 0.95},
    tete: {sx: 4, sy: 4, sw: 263, sh: 233, l: 0.1775, t: 0.0475, w: 0.6575, h: 0.5825, px: 0.5112, py: 0.5962},
    dort: {sx: 4, sy: 241, sw: 153, sh: 52, l: 0.3175, t: 0.3175, w: 0.3825, h: 0.13, px: 0.5112, py: 0.5962},
    rit: {sx: 161, sy: 241, sw: 153, sh: 52, l: 0.3175, t: 0.3175, w: 0.3825, h: 0.13, px: 0.5112, py: 0.5962},
    oreilleG: {sx: 675, sy: 4, sw: 100, sh: 100, l: 0.13, t: 0.025, w: 0.25, h: 0.25, px: 0.28, py: 0.165},
    oreilleD: {sx: 574, sy: 4, sw: 97, sh: 101, l: 0.63, t: 0.025, w: 0.2425, h: 0.2525, px: 0.745, py: 0.165},
    pull: {sx: 4, sy: 4, sw: 310, sh: 182, l: 0.115, t: 0.5175, w: 0.775, h: 0.455, px: 0.5, py: 0.95},
  },
  koala: {
    corps: {sx: 279, sy: 4, sw: 280, sh: 182, l: 0.15, t: 0.52, w: 0.7, h: 0.455, px: 0.5, py: 0.95},
    tete: {sx: 4, sy: 4, sw: 271, sh: 224, l: 0.1575, t: 0.0725, w: 0.6775, h: 0.56, px: 0.5012, py: 0.5988},
    dort: {sx: 139, sy: 232, sw: 166, sh: 57, l: 0.29, t: 0.3275, w: 0.415, h: 0.1425, px: 0.5012, py: 0.5988},
    rit: {sx: 309, sy: 232, sw: 166, sh: 57, l: 0.29, t: 0.3275, w: 0.415, h: 0.1425, px: 0.5012, py: 0.5988},
    oreilleG: {sx: 563, sy: 4, sw: 128, sh: 164, l: 0.0225, t: 0.035, w: 0.32, h: 0.41, px: 0.265, py: 0.27},
    oreilleD: {sx: 4, sy: 232, sw: 131, sh: 162, l: 0.6475, t: 0.0375, w: 0.3275, h: 0.405, px: 0.73, py: 0.27},
    pull: {sx: 4, sy: 4, sw: 285, sh: 175, l: 0.1375, t: 0.52, w: 0.7125, h: 0.4375, px: 0.5, py: 0.95},
  },
  pingouin: {
    corps: {sx: 254, sy: 4, sw: 248, sh: 212, l: 0.1875, t: 0.4425, w: 0.62, h: 0.53, px: 0.5, py: 0.95},
    aileG: {sx: 506, sy: 4, sw: 86, sh: 119, l: 0.105, t: 0.5075, w: 0.215, h: 0.2975, px: 0.29, py: 0.545},
    aileD: {sx: 596, sy: 4, sw: 86, sh: 119, l: 0.675, t: 0.5025, w: 0.215, h: 0.2975, px: 0.7075, py: 0.545},
    tete: {sx: 4, sy: 4, sw: 246, sh: 213, l: 0.1875, t: 0.0225, w: 0.615, h: 0.5325, px: 0.4975, py: 0.5212},
    dort: {sx: 4, sy: 221, sw: 161, sh: 54, l: 0.295, t: 0.2625, w: 0.4025, h: 0.135, px: 0.4975, py: 0.5212},
    rit: {sx: 169, sy: 221, sw: 161, sh: 54, l: 0.295, t: 0.2625, w: 0.4025, h: 0.135, px: 0.4975, py: 0.5212},
    pull: {sx: 4, sy: 4, sw: 345, sh: 208, l: 0.045, t: 0.4425, w: 0.8625, h: 0.52, px: 0.5, py: 0.95},
  },
  hibou: {
    corps: {sx: 300, sy: 4, sw: 265, sh: 202, l: 0.17, t: 0.465, w: 0.6625, h: 0.505, px: 0.5, py: 0.95},
    aileG: {sx: 569, sy: 4, sw: 68, sh: 153, l: 0.09, t: 0.505, w: 0.17, h: 0.3825, px: 0.215, py: 0.55},
    aileD: {sx: 641, sy: 4, sw: 66, sh: 149, l: 0.74, t: 0.51, w: 0.165, h: 0.3725, px: 0.79, py: 0.55},
    tete: {sx: 4, sy: 4, sw: 292, sh: 229, l: 0.135, t: 0.0225, w: 0.73, h: 0.5725, px: 0.5088, py: 0.5613},
    dort: {sx: 4, sy: 237, sw: 192, sh: 78, l: 0.265, t: 0.25, w: 0.48, h: 0.195, px: 0.5088, py: 0.5613},
    rit: {sx: 200, sy: 237, sw: 192, sh: 78, l: 0.265, t: 0.25, w: 0.48, h: 0.195, px: 0.5088, py: 0.5613},
    pull: {sx: 4, sy: 4, sw: 343, sh: 205, l: 0.07, t: 0.465, w: 0.8575, h: 0.5125, px: 0.5, py: 0.95},
  },
}
