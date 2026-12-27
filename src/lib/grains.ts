// Le grain de beauté d'une figurine (Elisa, 27 déc. 2026) : lu sur la photo, ou posé soi-même dans « Détails › Visage ». Sa place est
// gardée dans le look (M, N : 1 à 99, 0 pour aucun), en écarts entre les yeux et en hauteur des yeux à la bouche : elle suit donc le
// visage quand on change de figurine. Il ne se pose que sur la peau nue (grainsZones.ts) : jamais sur un œil, la bouche, une barbe ou
// une frange ; là où il tomberait mal, il glisse à l'endroit le plus proche.
import type { Look } from './look'
import type { Perso } from './persos'
import { ZONES } from './grainsZones'
import { VISAGES } from './visages'

const NX = 26, NY = 21, U0 = 1.2, W0 = -1.6, HAUT = 4
const CW = 300, CH = 440
const borne = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
export type Pose = { M: number; N: number }
export const SANS_GRAIN: Pose = { M: 0, N: 0 }
const coder = (u: number, w: number): Pose => ({ M: 1 + Math.round((borne(u, -U0, U0) + U0) / (2 * U0) * 98), N: 1 + Math.round((borne(w, W0, W0 + HAUT) - W0) / HAUT * 98) })
const lire = (p: Pose): [number, number] => [((p.M - 1) / 98) * 2 * U0 - U0, ((p.N - 1) / 98) * HAUT + W0]

const zones = new Map<string, Uint8Array>()
function zone(id: string): Uint8Array | null {
  if (!ZONES[id]) return null
  let z = zones.get(id)
  if (!z) {
    const s = atob(ZONES[id])
    z = Uint8Array.from({ length: NX * NY }, (_, k) => (s.charCodeAt(k >> 3) >> (7 - (k & 7))) & 1)
    zones.set(id, z)
  }
  return z
}
/** Le repère du visage, sur la toile 300 × 440 : le milieu des yeux, leur axe, leur écart, et la hauteur des yeux à la bouche. */
function repere(id: string) {
  const v = VISAGES[id]
  if (!v) return null
  const lx = v.e[0] * CW, ly = v.e[1] * CH, rx = v.e[2] * CW, ry = v.e[3] * CH, d = Math.hypot(rx - lx, ry - ly), ux = (rx - lx) / d, uy = (ry - ly) / d
  const x = (lx + rx) / 2, y = (ly + ry) / 2
  return { x, y, d, ux, uy, h: -(v.mo[0] * CW - x) * uy + (v.mo[1] * CH - y) * ux }
}
/** Là, si c'est de la peau nue ; sinon l'endroit de peau nue le plus proche. */
function surLaPeau(id: string, u: number, w: number): [number, number] {
  const z = zone(id), r = repere(id)
  if (!z || !r) return [u, w]
  const i = Math.floor(((u + U0) / (2 * U0)) * NX), j = Math.floor(((w - W0) / HAUT) * NY)
  if (i >= 0 && i < NX && j >= 0 && j < NY && z[j * NX + i]) return [u, w]
  let mieux = Infinity, ici: [number, number] = [u, w]
  for (let k = 0; k < z.length; k++) {
    if (!z[k]) continue
    const a = -U0 + ((k % NX) + 0.5) * (2 * U0 / NX), b = W0 + (Math.floor(k / NX) + 0.5) * (HAUT / NY)
    // d'un côté du visage, il y reste
    const e = ((a - u) * r.d) ** 2 + ((b - w) * r.h) ** 2 + (Math.sign(a) !== Math.sign(u) && Math.abs(u) > 0.12 ? 400 : 0)
    if (e < mieux) { mieux = e; ici = [a, b] }
  }
  return ici
}

/** Ce qu'on garde quand on le pose là (u, w dans le repère du visage). */
export const poserGrain = (p: Pick<Perso, 'id'>, u: number, w: number): Pose => coder(...surLaPeau(p.id, u, w))
/** Lu sur une photo : le visage d'une figurine n'a pas nos proportions (de grands yeux, la bouche tout près) ; une joue reste une joue. */
export function grainDePhoto(p: Pick<Perso, 'id'>, g: { u: number; w: number }): Pose {
  const w = g.w < 0 ? g.w * 2 : g.w < 0.3 ? (g.w / 0.3) * 0.7 : g.w < 1 ? 0.7 + ((g.w - 0.3) / 0.7) * 0.3 : 1 + (g.w - 1) * 1.5
  return poserGrain(p, g.u, w)
}
/** Où il est sur la figurine (toile 300 × 440) et son rayon ; null : elle n'en a pas. */
export function placeGrain(p: Pick<Perso, 'id'>, look: Pick<Look, 'M' | 'N'>): { x: number; y: number; r: number } | null {
  const r = repere(p.id)
  if (!look.M || !look.N || !r) return null
  const [u, w] = surLaPeau(p.id, ...lire({ M: look.M, N: look.N }))
  return { x: r.x + r.d * u * r.ux - r.h * w * r.uy, y: r.y + r.d * u * r.uy + r.h * w * r.ux, r: r.d * 0.037 }
}
/** D'un point de la toile au repère du visage. */
export function grainEn(p: Pick<Perso, 'id'>, x: number, y: number): Pose {
  const r = repere(p.id)
  if (!r) return SANS_GRAIN
  const a = x - r.x, b = y - r.y
  return poserGrain(p, (a * r.ux + b * r.uy) / r.d, (b * r.ux - a * r.uy) / r.h)
}

export type Place = { label: string; u: number; w: number }
/** Les places toutes prêtes. À gauche et à droite : comme on le voit, face à soi. */
const PLACES: Place[] = [
  { label: 'Joue gauche', u: -0.62, w: 1.02 },
  { label: 'Joue droite', u: 0.62, w: 1.02 },
  { label: 'Près des lèvres', u: 0.27, w: 0.72 },
  { label: 'Menton', u: 0.16, w: 1.6 },
  { label: 'Front', u: 0.3, w: -1.1 },
]
/** Celles de cette figurine : pas le menton d'un barbu, ni le front sous une frange. */
export function placesDe(p: Pick<Perso, 'id'>): Place[] {
  const r = repere(p.id)
  return PLACES.filter((q, i) => {
    if (i < 2 || !r) return true
    const [u, w] = surLaPeau(p.id, q.u, q.w)
    return Math.hypot((u - q.u) * r.d, (w - q.w) * r.h) < 9
  })
}
/** La place choisie : 0 pour aucun, 1… pour une place toute prête, -1 pour ailleurs (la photo, ou glissé au doigt). */
export function placeChoisie(p: Pick<Perso, 'id'>, look: Pick<Look, 'M' | 'N'>): number {
  const ici = placeGrain(p, look)
  if (!ici) return 0
  const i = placesDe(p).findIndex((q) => {
    const la = placeGrain(p, poserGrain(p, q.u, q.w))
    return !!la && Math.hypot(la.x - ici.x, la.y - ici.y) < 1.6
  })
  return i < 0 ? -1 : i + 1
}
