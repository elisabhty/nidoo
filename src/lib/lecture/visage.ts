// À quoi ressemble la personne d'une photo, pour choisir sa figurine (Elisa, 26 déc. : « Photos et documents, ok », sans Google et « sans le
// faire à la main ») : la coupe, la couleur des cheveux, les lunettes, la barbe, le teint… Tout se calcule dans le téléphone, la photo ne va
// nulle part et rien n'est gardé. Un petit réseau libre trouve le visage (YuNet, MIT), un autre le regarde (TinyCLIP, MIT), et de simples
// règles apprises (scripts/lecteur) disent ce qu'il a vu. Il ne sait pas qui c'est, et ne le cherche pas.
import type { PhotoLue } from '../types'
import { decoupe, plans, reduire, type Vue } from './pixels'
import { grainDe } from './grain'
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

// ───── Des couleurs mesurées dans l'image ─────
/** La couleur du milieu d'un rond (médiane), en Lab. */
function couleur(v: Vue, cx: number, cy: number, r: number, creux = 0): [number, number, number] | null {
  const l: [number, number, number][] = []
  for (let y = Math.max(0, Math.ceil(cy - r)); y <= Math.min(v.h - 1, cy + r); y++) for (let x = Math.max(0, Math.ceil(cx - r)); x <= Math.min(v.w - 1, cx + r); x++) {
    const d = (x - cx) ** 2 + (y - cy) ** 2
    if (d > r * r || d < (r * creux) ** 2) continue
    const k = (y * v.w + x) * 4, c = lab(v.d[k], v.d[k + 1], v.d[k + 2])
    // (ni un reflet blanc, ni le noir de la pupille)
    if (!creux || (c[0] > 8 && c[0] < 80)) l.push(c)
  }
  const m = (i: number) => l.map((c) => c[i]).sort((a, b) => a - b)[l.length >> 1]
  return l.length > 5 ? [m(0), m(1), m(2)] : null
}
const lineaire = (c: number) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4), racine = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116)
export function lab(r: number, g: number, b: number): [number, number, number] {
  const R = lineaire(r), G = lineaire(g), B = lineaire(b), x = racine((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.9505), y = racine(0.2126 * R + 0.7152 * G + 0.0722 * B), z = racine((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.089)
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)]
}
/** Des yeux nettement bleus ou verts ; sinon on ne dit rien (la figurine garde ses yeux foncés, qui vont avec tout). */
function yeuxDe(v: Vue, b: Boite): string | undefined {
  const [d, g, nez] = b.p, ecart = Math.hypot(d[0] - g[0], d[1] - g[1]), peau = couleur(v, nez[0], nez[1], ecart * 0.05)
  if (ecart < 60 || !peau) return undefined
  const l = [d, g].map((o) => couleur(v, o[0], o[1], ecart * 0.075, 0.35))
  if (!l[0] || !l[1]) return undefined
  const [L, a, j] = [0, 1, 2].map((i) => (l[0]![i] + l[1]![i]) / 2)
  // les deux yeux d'accord, et une peau éclairée normalement
  if (L < 27 || Math.abs(l[0][2] - l[1][2]) > 9 || peau[2] < 8) return undefined
  return j < -3 && a < 4 && peau[2] - j > 6 ? 'bleu' : a < 0.5 && j < 9 && peau[2] - j > 3 ? 'vert' : undefined
}
// les voiles de personnalise.ts, dans l'ordre de VOILES_LUS
const TISSUS: [string, [number, number, number]][] = [['rose', [72, 17, 13]], ['marine', [23, 4, -12]], ['beige', [74, 6, 20]], ['lilas', [66, 15, -4]], ['sauge', [66, -13, 15]], ['bordeaux', [32, 32, 10]], ['noir', [16, 1, 1]], ['blanc', [91, 1, 6]], ['moutarde', [70, 8, 55]], ['ciel', [72, -6, -22]]]
function tissuDe(v: Vue, b: Boite): string {
  const cx = b.x + b.w / 2, l = [[cx, b.y - b.h * 0.12], [b.x - b.w * 0.12, b.y + b.h * 0.35], [b.x + b.w * 1.12, b.y + b.h * 0.35]].map(([x, y]) => couleur(v, x, y, b.h * 0.05)).filter((c) => c !== null)
  if (!l.length) return 'beige'
  const m = [0, 1, 2].map((i) => l.map((c) => c[i]).sort((p, q) => p - q)[l.length >> 1])
  return TISSUS.map(([n, c]) => ({ n, d: ((c[0] - m[0]) * 0.7) ** 2 + (c[1] - m[1]) ** 2 + (c[2] - m[2]) ** 2 })).sort((p, q) => p.d - q.d)[0].n
}

/** null : il n'y a pas un visage, et un seul, bien visible. */
export async function lireVisage(o: Outils, v: Vue): Promise<Visage | null> {
  // le museau d'un chien, un dessin au mur : le réseau en est bien moins sûr que d'un visage (0,64 contre 0,93 sur un papi et son golden)
  const trouves = await trouverVisages(o, v), certain = Math.max(...trouves.map((x) => x.sur)), l = trouves.filter((x) => x.sur > certain - 0.2), b = l[0]
  // une personne derrière, au loin, ne compte pas ; deux visages côte à côte, si
  if (!b || b.h < 40 || (l[1] && l[1].h > b.h * 0.62)) return null
  const x = await regarder(o, v, b), sur: Record<string, number> = {}
  const r = Object.fromEntries(Object.entries(o.tetes).map(([k, t]) => { const q = repondre(t, x); sur[k] = Math.round(q.sur * 100) / 100; return [k, q] })), part = (k: string, m: string) => r[k].parts[o.tetes[k].mots.indexOf(m)] ?? 0
  // l'âge : le réseau hésite entre neuf tranches (0-2, 3-9, 10-19, 20-29… 70 et plus) ; on additionne ses chances
  const t = r.age.parts, ages = { enfant: t[0] + t[1] + t[2] * 0.2, ado: t[2] * 0.8, jeune: t[3] + t[4] * 0.5, adulte: t[4] * 0.5 + t[5] + t[6], senior: t[7] + t[8] }
  const age = (Object.keys(ages) as (keyof typeof ages)[]).reduce((p, q) => (ages[q] > ages[p] ? q : p))
  // dans le doute, ni homme ni femme : les propositions montrent des deux
  const style = r.style.sur < 0.88 ? 'neutre' : (r.style.mot as 'femme' | 'homme'), grand = age !== 'enfant' && age !== 'ado'
  const voile = part('couvert', 'voile') > 0.5 && style !== 'homme', chauve = part('couvert', 'chauve') > 0.5 && part('longueur', 'ras') > 0.5 && grand && style !== 'femme', chapeau = !voile && part('couvert', 'chapeau') > 0.5
  const gris = part('cheveux', 'gris'), teinte = r.cheveux.mot === 'gris' && !grand ? o.tetes.cheveux.mots.filter((m) => m !== 'gris').reduce((p, q) => (part('cheveux', q) > part('cheveux', p) ? q : p)) : r.cheveux.mot
  const cheveux = voile ? 'voile' : chauve ? 'chauve' : (teinte as PhotoLue['cheveux'])
  // sous un chapeau, la coupe ne se voit pas : on ne l'invente pas
  const vus = !voile && !chauve && !chapeau, si = <T extends string>(k: string, seuil: number) => (vus && sur[k] >= seuil ? (r[k].mot as T) : undefined)
  // des locks, des tresses ou un chignon sur des cheveux courts : il s'est sans doute trompé
  const courts = part('longueur', 'ras') + part('longueur', 'court') > 0.6 && sur.coiffure < 0.85 && !['libre', 'frange'].includes(r.coiffure.mot)
  const coiffure = courts ? undefined : si<NonNullable<PhotoLue['coiffure']>>('coiffure', 0.45), barbe = r.barbe.mot as NonNullable<PhotoLue['barbe']>
  const lunettes = part('lunettes', 'oui') > 0.5
  sur.voile = part('couvert', 'voile')
  return {
    style, age, cheveux, teint: Number(r.teint.mot), lunettes,
    nuance: cheveux === 'brun' ? (part('cheveux', 'noir') > 0.22 ? 'fonce' : part('cheveux', 'blond') > 0.15 ? 'clair' : 'moyen') : cheveux === 'blond' ? (gris > 0.15 ? 'clair' : 'moyen') : undefined,
    // des cheveux attachés sont longs
    longueur: coiffure === 'attache' || coiffure === 'queue' ? 'long' : si('longueur', 0.4), texture: si('texture', 0.4), coiffure,
    barbe: style === 'femme' || !grand ? 'non' : barbe,
    // (des yeux clairs sur une peau foncée, ou derrière des verres teintés : c'est presque toujours la lumière)
    yeux: part('lunettes', 'soleil') > 0.25 || Number(r.teint.mot) > 2 ? undefined : yeuxDe(v, b), voile: voile ? tissuDe(v, b) : undefined,
    grain: grainDe(v, b.p, { barbe: barbe !== 'non' && style !== 'femme' && grand, lunettes, senior: age === 'senior' }) ?? undefined, sur,
  }
}
