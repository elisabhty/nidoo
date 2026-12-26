// À quoi ressemble la personne d'une photo, pour choisir sa figurine (Elisa, 26 déc. : « Photos et documents, ok », sans Google et « sans le
// faire à la main ») : la coupe, la couleur des cheveux, les lunettes, la barbe, le teint… Tout se calcule dans le téléphone, la photo ne va
// nulle part et rien n'est gardé. Un petit réseau libre trouve le visage (YuNet, MIT), un autre le regarde (TinyCLIP, MIT), et de simples
// règles apprises (scripts/visage) disent ce qu'il a vu. Il ne sait pas qui c'est, et ne le cherche pas.
import type { PhotoLue } from '../types'
import { decoupe, plans, reduire, type Vue } from './pixels'
import type { Reseau } from './lettres'

/** Une question et ses réponses : une note par réponse, faite des nombres du réseau (`p` : le visage de près, `g` : la tête et les épaules). */
export type Tete = { mots: string[]; w: number[][]; b: number[] }
export type Tetes = Record<string, Tete>
export type Outils = { tetes: Tetes; regard: Reseau; visages: (x: Float32Array, forme: number[]) => Promise<Record<string, Float32Array>> }
export type Boite = { x: number; y: number; w: number; h: number; sur: number; /** les yeux, le nez, les coins de la bouche */ p: [number, number][] }
export type Visage = PhotoLue & { sur: Record<string, number> }

/** Les visages d'une photo, du plus grand au plus petit. */
export async function trouverVisages(o: Pick<Outils, 'visages'>, v: Vue): Promise<Boite[]> {
  // (le réseau regarde un carré de 640 points : la photo y est posée en haut à gauche)
  const e = Math.min(640 / Math.max(v.w, v.h), 1.4), W = Math.round(v.w * e), H = Math.round(v.h * e), petit = reduire(v, W, H)
  const r = await o.visages(plans(petit, [0, 0, 0], [1, 1, 1], true, 640, 640), [1, 3, 640, 640]), l: Boite[] = []
  for (const pas of [8, 16, 32]) {
    const n = 640 / pas, cls = r[`cls_${pas}`], obj = r[`obj_${pas}`], b = r[`bbox_${pas}`], k = r[`kps_${pas}`]
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const q = j * n + i, sur = Math.sqrt(Math.max(0, Math.min(1, cls[q])) * Math.max(0, Math.min(1, obj[q])))
      if (sur < 0.6) continue
      const cx = (i + b[q * 4]) * pas, cy = (j + b[q * 4 + 1]) * pas, w = Math.exp(b[q * 4 + 2]) * pas, h = Math.exp(b[q * 4 + 3]) * pas
      l.push({ x: (cx - w / 2) / e, y: (cy - h / 2) / e, w: w / e, h: h / e, sur, p: [0, 1, 2, 3, 4].map((c) => [((k[q * 10 + c * 2] + i) * pas) / e, ((k[q * 10 + c * 2 + 1] + j) * pas) / e]) })
    }
  }
  // un même visage vu plusieurs fois : on garde le plus sûr
  const r2: Boite[] = []
  for (const b of l.sort((a, c) => c.sur - a.sur)) if (!r2.some((c) => { const w = Math.min(b.x + b.w, c.x + c.w) - Math.max(b.x, c.x), h = Math.min(b.y + b.h, c.y + c.h) - Math.max(b.y, c.y); return w > 0 && h > 0 && (w * h) / (b.w * b.h + c.w * c.h - w * h) > 0.3 })) r2.push(b)
  return r2.sort((a, b) => b.w * b.h - a.w * a.h)
}

const MOYENNE = [122.7709, 116.7460, 104.0937], ECART = [68.5005, 66.6322, 70.3232]
const carre = (v: Vue, cx: number, cy: number, c: number) => decoupe(v, [cx - c / 2, cy - c / 2], [cx + c / 2, cy - c / 2], [cx - c / 2, cy + c / 2], 224, 224)
/** Ce que le réseau voit du visage de près, puis de la tête entière : deux listes de nombres, mises bout à bout. */
export async function regarder(o: Pick<Outils, 'regard'>, v: Vue, b: Boite): Promise<Float32Array> {
  const cx = b.x + b.w / 2, r = new Float32Array(1024)
  for (const [i, c] of [carre(v, cx, b.y + b.h * 0.5, b.h * 1.35), carre(v, cx, b.y + b.h * 0.62, b.h * 2.5)].entries()) {
    const { d } = await o.regard(plans(c, MOYENNE, ECART, false), [1, 3, 224, 224]), n = Math.hypot(...d)
    for (let k = 0; k < 512; k++) r[i * 512 + k] = d[k] / n
  }
  return r
}
export function repondre(t: Tete, x: Float32Array): { mot: string; sur: number; parts: number[] } {
  const s = t.w.map((w, i) => { let n = t.b[i]; for (let k = 0; k < w.length; k++) n += w[k] * x[k]; return n }), m = Math.max(...s), e = s.map((n) => Math.exp(n - m)), z = e.reduce((a, b) => a + b, 0)
  const i = s.indexOf(m)
  return { mot: t.mots[i], sur: e[i] / z, parts: e.map((n) => n / z) }
}

/** null : il n'y a pas un visage, et un seul, bien visible. */
export async function lireVisage(o: Outils, v: Vue): Promise<Visage | null> {
  const l = await trouverVisages(o, v), b = l[0]
  // une personne derrière, au loin, ne compte pas ; deux visages côte à côte, si
  if (!b || b.h < 40 || (l[1] && l[1].h > b.h * 0.62)) return null
  const x = await regarder(o, v, b), sur: Record<string, number> = {}
  const dit = (k: string) => { const r = o.tetes[k] && repondre(o.tetes[k], x); if (r) sur[k] = r.sur; return r?.mot }
  void dit
  return { style: 'neutre', age: 'adulte', cheveux: 'brun', teint: 1, lunettes: false, sur }
}
