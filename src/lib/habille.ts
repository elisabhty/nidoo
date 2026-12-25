// Habiller une figurine (22 déc. 2026, Elisa : « ça ne fait pas encore très naturel »).
//
// Avant, un habit de la boutique était une image posée sur la figurine, dont on gommait l'ancien habit tout autour :
// il avait l'air collé. Maintenant chaque habit a été dessiné PORTÉ, sur une même poupée (scripts/banc/habits_portes.py :
// public/art/tenue), avec ses bras, ses mains, ses plis et ses ombres ; et chaque figurine est rangée en quatre calques
// (scripts/banc/hd_personnages.py : public/art/persos/hd/<id>-c.webp) — sa tête, son haut avec ses bras, son bas, ses
// chaussures. On remonte un corps vraiment habillé, on pose sa tête dessus, et tout tient dans une seule image de 600x880 :
//
//   jambes nues → chaussures → bas → haut (ou robe) → veste → écharpe → tête
//
// La peau visible (mains, cou, jambes) prend la couleur de celle du personnage. L'habit suit son corps : le col sous son
// menton, l'ourlet à la hauteur du sien, la largeur de ses épaules, l'écart de ses pieds.

import { porteA, type Look } from './look'
import { CORPS } from './corps'
import { COUTURE, PEAU_POUPEE } from './couture'
import { MAINS } from './mains'
import { MANCHES, PLIS } from './manches'
import { PEAUX } from './peaux'
import { accPlace, accTop, CH, CW, menton, persoOf, PERSOS, type Perso } from './persos'
import { TENUES } from './tenues'
import { bordsDePeau, lab2rgb, rgb2lab, teindreCheveux, type Lab } from './teinture'
import { garderTenue, lireTenue } from './tenuesGardees'
import { VISAGES } from './visages'
import { CHEVEUX, peauOf, VOILES, YEUX, type Teinte } from './personnalise'

export const LW = 600, LH = 880
const N = LW * LH

// ───────── les zones du masque HD (rouge : combien c'est de la peau, 0 à 255 ; vert : cheveux ; bleu : la zone) ─────────
const Z_HAUT = 10

export type Porte = { haut: string; robe: string; veste: string; bas: string; pieds: string; cou: string }
export const porteDe = (look: Look): Porte => ({ haut: porteA(look, 'H'), robe: porteA(look, 'R'), veste: porteA(look, 'V'), bas: porteA(look, 'B'), pieds: porteA(look, 'S'), cou: porteA(look, 'C') })

/** Les bas (et robes) à jambes : ils tombent sur les chaussures. Les autres laissent voir les jambes. */
const PANTALONS = ['jean', 'tonneau', 'cotele', 'tailleur', 'salopette']
/** Les chaussures montantes : un pantalon étroit rentre dedans. */
const MONTANTES = ['bottes', 'cavalieres', 'bottines']

// ───────── où l'habit se pose ─────────

const POUPEE = PERSOS.find((p) => p.id === 'f07')!
const [plx, ply, prx, pry] = MAINS.f07
const REP = {
  menton: menton(POUPEE),
  poignet: (ply + pry) / 2,
  /** l'ourlet de ses hauts */
  ourlet: 0.622,
  cheville: 0.89,
  pied: CORPS.f07[4],
  cx: (plx + prx) / 2,
  bras: prx - plx,
  px: (CORPS.f07[0] + CORPS.f07[2]) / 2,
  pieds: CORPS.f07[2] - CORPS.f07[0] + (CORPS.f07[1] + CORPS.f07[3]) / 2,
}
const borne = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
const doux = (t: number) => t * t * (3 - 2 * t)

export type Pose = {
  menton: number
  /** l'ourlet d'un haut de la boutique */
  ourlet: number
  pied: number
  cx: number
  sx: number
  px: number
  sp: number
  /** son haut d'origine descend bien plus bas (une tunique, une robe, une grenouillère) : il reste, dessous */
  long: boolean
}

/** Comment le corps de la poupée devient celui de cette figurine (fractions de la toile). */
export function poseDe(p: Perso): Pose {
  const [lx, ly, rx, ry] = MAINS[p.id]
  const c = CORPS[p.id]
  const t = TENUES[p.id]
  const m = menton(p)
  const naturel = m + ((ly + ry) / 2 - m) * ((REP.ourlet - REP.menton) / (REP.poignet - REP.menton))
  const long = (t?.g ?? 0) >= 1 || (t?.oh ?? 0) + 0.004 - naturel > 0.09
  // l'ourlet descend au moins jusqu'à celui de son haut d'origine : sinon celui-ci dépasserait dessous
  const ourlet = long ? naturel : Math.max(naturel, (t?.oh ?? 0) + 0.006)
  const pieds = c[2] - c[0] + (c[1] + c[3]) / 2
  return {
    menton: m,
    ourlet,
    pied: c[4],
    cx: (lx + rx) / 2,
    sx: borne(1 + ((rx - lx) / REP.bras - 1) * 0.8, 0.95, 1.32),
    px: (c[0] + c[2]) / 2,
    sp: borne(pieds / REP.pieds, 0.8, 1.45),
    long,
  }
}

/** La hauteur chez la poupée qui arrive à la hauteur `y` chez la figurine. */
function hauteur(q: Pose, y: number) {
  if (y <= q.ourlet) return REP.menton + ((y - q.menton) * (REP.ourlet - REP.menton)) / (q.ourlet - q.menton)
  if (y <= q.pied) return REP.ourlet + ((y - q.ourlet) * (REP.pied - REP.ourlet)) / (q.pied - q.ourlet)
  return REP.pied + (y - q.pied)
}

/** Le pli entre la manche et le corps d'un haut de la boutique, amené sur cette figurine : x (pixels) à la hauteur y. */
export function pliDe(q: Pose, nom: string, cote: 0 | 1): ((y: number) => number) | null {
  const t = MANCHES[nom]?.[cote]
  if (!t) return null
  return (y) => {
    const v = hauteur(q, (y + 0.5) / LH)
    const i = borne((v * LH - PLIS.y0) / PLIS.pas, 0, t.length - 1.001), a = Math.floor(i)
    const x = t[a] + (t[a + 1] - t[a]) * (i - a)
    const u = doux(borne((v - REP.ourlet) / (REP.cheville - REP.ourlet), 0, 1))
    return (q.cx + (q.px - q.cx) * u) * LW + (x - (REP.cx + (REP.px - REP.cx) * u) * LW) * (q.sx + (q.sp - q.sx) * u)
  }
}

// ───────── les images ─────────

type Calque = { rgb: Uint8ClampedArray; a: Uint8ClampedArray }
const images = new Map<string, Promise<HTMLImageElement>>()
export const charger = (src: string) => {
  let j = images.get(src)
  if (!j) {
    j = new Promise((ok, ko) => {
      const im = new Image()
      im.onload = () => ok(im)
      im.onerror = ko
      im.src = src
    })
    images.set(src, j)
    j.catch(() => images.delete(src))
  }
  return j
}

function toile(w: number, h: number) {
  const cv = document.createElement('canvas')
  cv.width = w
  cv.height = h
  return { cv, ctx: cv.getContext('2d', { willReadFrequently: true })! }
}
function pixels(im: CanvasImageSource, sx: number, sy: number, w: number, h: number, W = w, H = h, x = 0, y = 0) {
  const { ctx } = toile(W, H)
  ctx.drawImage(im, sx, sy, w, h, x, y, w, h)
  return ctx.getImageData(0, 0, W, H).data
}

/** Laisser respirer la page entre deux gros calculs. */
const souffler = () => new Promise<void>((ok) => setTimeout(ok, 0))

// ───────── la peau ─────────

/** La couleur de peau de chaque figurine telle qu'elle est dessinée, et celle qu'on lui a choisie. */
export function peauDe(p: Perso, look: Look): { de: Lab; vers: Lab } {
  const de = (VISAGES[p.id]?.sk ?? [75, 12, 28]) as Lab
  const t = peauOf(p, look)
  return { de, vers: ((t && PEAUX[p.id]?.find((x) => x.t === t)?.lab) || de) as Lab }
}

/** Passer la peau d'une couleur à une autre en gardant son relief et ses joues. `w` : combien c'est de la peau (0 à 255). */
/** `d0` : l'image d'avant, quand autre chose a déjà été teint dans `d` (les cheveux) ; la peau n'ajoute que son écart. */
export function teindrePeau(d: Uint8ClampedArray, w: (k: number) => number, n: number, de: Lab, vers: Lab, d0 = d) {
  const k = borne((vers[0] / de[0]) ** 0.75, 0.45, 1.35)
  // sur une peau foncée, un relief clair ne devient pas gris : ses écarts de couleur suivent la vivacité de la nouvelle peau
  const c = 0.85 * (vers[0] < de[0] ? borne(Math.hypot(vers[1], vers[2]) / Math.max(1, Math.hypot(de[1], de[2])), 0.45, 1) : 1)
  const plus = borne((vers[0] - de[0]) / 18, 0, 1)
  for (let j = 0; j < n; j++) {
    const i = j * 4
    const f = d[i + 3] ? w(j) / 255 : 0
    if (f <= 0.01) continue
    const p0 = d0[i], p1 = d0[i + 1], p2 = d0[i + 2]
    const [L, a, b] = rgb2lab(p0, p1, p2)
    let nL = vers[0] + (L - de[0]) * k
    let nA = vers[1] + (a - de[1]) * c, nB = vers[2] + (b - de[2]) * c
    // une peau claire tirée d'une peau foncée : ses reflets de laine devenaient des points blancs, et ses ombres (l'oreille, le
    // cou) grises et presque noires. Une peau claire a des reflets discrets, et des ombres plus douces et chaudes
    if (plus) {
      const e = nL - vers[0], doux = e > 0 ? 7 * (1 - Math.exp(-e / 7)) : -58 * (1 - Math.exp(e / 58))
      nL = vers[0] + e + (doux - e) * plus
      if (nL < vers[0]) {
        const s = borne(nL / vers[0], 0, 1) ** 0.2
        nA += Math.max(0, vers[1] * s - nA) * plus
        nB += Math.max(0, vers[2] * s - nB) * plus
      }
    }
    const [r, g, bl] = lab2rgb(nL, nA, nB)
    d[i] += (r - p0) * f
    d[i + 1] += (g - p1) * f
    d[i + 2] += (bl - p2) * f
  }
}

// ───────── les calques ─────────

/** Un habit porté, amené sur le corps de la figurine : [image, où est la peau]. */
async function habit(nom: string, q: Pose, peau: Lab): Promise<{ d: Uint8ClampedArray; peau: Uint8ClampedArray | null }> {
  const [x0, y0, x1, y1, avecPeau] = COUTURE[nom]
  const w = x1 - x0, h = y1 - y0
  const [im, ip] = await Promise.all([charger(`./art/tenue/${nom}.webp`), avecPeau ? charger(`./art/tenue/${nom}-p.webp`) : null])
  const s = pixels(im, 0, 0, w, h)
  const m = ip ? pixels(ip, 0, 0, w, h) : null
  if (nom === 'jambes') teindrePeau(s, () => 255, w * h, PEAU_POUPEE, peau)
  else if (m) teindrePeau(s, (k) => m[k * 4], w * h, PEAU_POUPEE, peau)
  const o = new Uint8ClampedArray(N * 4)
  const om = m ? new Uint8ClampedArray(N) : null
  for (let y = 0; y < LH; y++) {
    const v = hauteur(q, (y + 0.5) / LH)
    const sy = v * LH - 0.5 - y0
    if (sy < -1 || sy > h) continue
    // des épaules aux pieds : la largeur et le milieu glissent de ceux des bras à ceux des pieds
    const u = doux(borne((v - REP.ourlet) / (REP.cheville - REP.ourlet), 0, 1))
    const e = q.sx + (q.sp - q.sx) * u
    const c0 = (REP.cx + (REP.px - REP.cx) * u) * LW, c1 = (q.cx + (q.px - q.cx) * u) * LW
    const ya = Math.floor(sy), fy = sy - ya
    for (let x = Math.max(0, Math.floor(c1 + (x0 - c0) * e) - 1), fin = Math.min(LW - 1, Math.ceil(c1 + (x1 - c0) * e) + 1); x <= fin; x++) {
      const sx = c0 + (x + 0.5 - c1) / e - 0.5 - x0
      const xa = Math.floor(sx), fx = sx - xa
      let r = 0, g = 0, b = 0, a = 0, pm = 0
      for (let j = 0; j < 2; j++) {
        const yy = ya + j
        if (yy < 0 || yy >= h) continue
        for (let i = 0; i < 2; i++) {
          const xx = xa + i
          if (xx < 0 || xx >= w) continue
          const k = (yy * w + xx) * 4
          const p = (j ? fy : 1 - fy) * (i ? fx : 1 - fx) * s[k + 3]
          if (!p) continue
          r += s[k] * p
          g += s[k + 1] * p
          b += s[k + 2] * p
          a += p
          if (m) pm += m[k] * p
        }
      }
      if (a < 1) continue
      const k = y * LW + x
      o[k * 4] = r / a
      o[k * 4 + 1] = g / a
      o[k * 4 + 2] = b / a
      o[k * 4 + 3] = a
      if (om) om[k] = pm / a
    }
  }
  return { d: o, peau: om }
}

/** Des chaussures : chaque pied à la taille du sien, posé au même endroit que lui. */
async function chaussures(nom: string, p: Perso, q: Pose): Promise<Uint8ClampedArray> {
  const [x0, y0, x1, y1] = COUTURE[nom]
  const im = await charger(`./art/tenue/${nom}.webp`)
  const c = CORPS[p.id], f = CORPS.f07
  const { ctx } = toile(LW, LH)
  ctx.imageSmoothingQuality = 'high'
  const mil = Math.round(REP.px * LW)
  for (const [cx, w, cx0, w0, a, b] of [[c[0], c[1], f[0], f[1], x0, mil], [c[2], c[3], f[2], f[3], mil, x1]]) {
    // aussi larges que son pied, mais jamais plus hautes que sur la poupée : des bottes arriveraient dans la jupe
    const e = borne(w / w0, 0.8, 1.42)
    const jambe = (q.pied - q.ourlet) / (REP.pied - REP.ourlet)
    const ey = Math.min(e, y1 - y0 > 130 ? jambe * 1.04 : 1.2)
    ctx.drawImage(im, a - x0, 0, b - a, y1 - y0, cx * LW + (a - cx0 * LW) * e, c[4] * LH + (y0 - f[4] * LH) * ey, (b - a) * e, (y1 - y0) * ey)
  }
  return ctx.getImageData(0, 0, LW, LH).data
}

/** L'opacité d'un calque, floutée (pour les ombres) : au quart de la taille, deux passages. */
function flou(d: Uint8ClampedArray, r: number) {
  const w = LW >> 2, h = LH >> 2
  let a = new Float32Array(w * h), b = new Float32Array(w * h)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) a[y * w + x] = (d[((y * 4 + 1) * LW + x * 4 + 1) * 4 + 3] + d[((y * 4 + 3) * LW + x * 4 + 3) * 4 + 3]) / 510
  const q = Math.max(1, Math.round(r / 4))
  for (let t = 0; t < 2; t++) {
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        let s = 0
        for (let i = -q; i <= q; i++) s += a[y * w + borne(x + i, 0, w - 1)]
        b[y * w + x] = s / (2 * q + 1)
      }
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        let s = 0
        for (let i = -q; i <= q; i++) s += b[borne(y + i, 0, h - 1) * w + x]
        a[y * w + x] = s / (2 * q + 1)
      }
  }
  return (x: number, y: number) => {
    const fx = borne((x - 1.5) / 4, 0, w - 1.001), fy = borne((y - 1.5) / 4, 0, h - 1.001)
    const i = fx | 0, j = fy | 0, u = fx - i, v = fy - j, k = j * w + i
    return (a[k] * (1 - u) + a[k + 1] * u) * (1 - v) + (a[k + w] * (1 - u) + a[k + w + 1] * u) * v
  }
}

/** Poser un calque sur ce qui est déjà là, avec son ombre douce sur ce qu'il recouvre. `ombreSeule` : l'ombre, sans lui. */
export function composer(o: Uint8ClampedArray, d: Uint8ClampedArray, ombre?: { dy: number; r: number; force: number }, ombreSeule = false) {
  const f = ombre ? flou(d, ombre.r) : null
  for (let y = 0; y < LH; y++)
    for (let x = 0; x < LW; x++) {
      const i = (y * LW + x) * 4
      const a = d[i + 3]
      if (f && a < 250 && o[i + 3]) {
        const s = 1 - f(x, y - ombre!.dy) * ombre!.force
        o[i] *= s
        o[i + 1] *= s
        o[i + 2] *= s
      }
      if (!a || ombreSeule) continue
      if (a === 255 || !o[i + 3]) {
        o[i] = d[i]
        o[i + 1] = d[i + 1]
        o[i + 2] = d[i + 2]
        o[i + 3] = a
        continue
      }
      const fa = a / 255, fb = (o[i + 3] / 255) * (1 - fa), t = fa + fb
      o[i] = (d[i] * fa + o[i] * fb) / t
      o[i + 1] = (d[i + 1] * fa + o[i + 1] * fb) / t
      o[i + 2] = (d[i + 2] * fa + o[i + 2] * fb) / t
      o[i + 3] = t * 255
    }
}

/** D'un bord à l'autre d'une veste, ligne par ligne (sans les mains) : [gauche, droite] ; rien : [LW, -1]. */
function bords(d: Uint8ClampedArray, peau: Uint8ClampedArray | null) {
  const g = new Int16Array(LH).fill(LW), r = new Int16Array(LH).fill(-1)
  for (let y = 0; y < LH; y++)
    for (let x = 0; x < LW; x++) {
      const k = y * LW + x
      if (d[k * 4 + 3] < 160 || (peau && peau[k] > 100)) continue
      if (x < g[y]) g[y] = x
      r[y] = x
    }
  return { g, d: r }
}

/** Sous une veste, on ne voit du haut que ce qu'elle laisse voir : ses manches et ses épaules sont dedans. */
function sousVeste(d: Uint8ClampedArray, peau: (k: number) => boolean, v: { g: Int16Array; d: Int16Array }, cx: number, cou: number) {
  let y0 = 0
  while (y0 < LH && v.d[y0] < 0) y0++
  let y1 = LH - 1
  // l'ourlet : la dernière ligne encore large. Un bout de fermeture éclair ou de ceinture qui pend dessous ne compte pas :
  // on coupait la salopette à sa largeur, et il restait un trou entre la veste et les jambes (Elisa, 22 déc.)
  let plein = 0
  for (let y = 0; y < LH; y++) plein = Math.max(plein, v.d[y] - v.g[y])
  while (y1 > y0 && v.d[y1] - v.g[y1] < plein * 0.55) y1--
  // la largeur du bas de la veste, sur ses dernières lignes (une ligne seule peut être rognée par un arrondi)
  let bg = LW, bd = -1
  for (let y = Math.max(y0, y1 - 24); y <= y1; y++) {
    bg = Math.min(bg, v.g[y])
    bd = Math.max(bd, v.d[y])
  }
  const large = 0.075 * LW
  for (let y = 0; y < LH; y++) {
    // au-dessus du col : le cou seulement ; sous l'ourlet de la veste : pas plus large qu'elle, pendant quelques lignes
    // (dès les dernières lignes de la veste : ses deux pans ne s'arrêtent pas à la même hauteur)
    const fin = y > y1 - 24
    const a = y < y0 + 10 ? cx - large : (fin ? Math.min(bg, v.g[y]) : v.g[y]) + 3, b = y < y0 + 10 ? cx + large : (fin ? Math.max(bd, v.d[y]) : v.d[y]) - 3
    for (let x = 0; x < LW; x++) {
      const k = y * LW + x
      if (!d[k * 4 + 3]) continue
      if (peau(k) && y > cou) d[k * 4 + 3] = 0
      else if ((x < a || x > b) && y < y1 + 0.06 * LH) d[k * 4 + 3] = 0
    }
  }
}

/** Un pantalon étroit rentre dans des bottes : il s'arrête à leur ouverture, un peu plus fin qu'elles. */
function dansLesBottes(bas: Uint8ClampedArray, bottes: Uint8ClampedArray, mil: number): boolean {
  const cotes = [[0, mil], [mil, LW]].map(([a, b]) => {
    let haut = -1, g = LW, d = -1
    for (let y = 0; y < LH && haut < 0; y++) {
      let n = 0
      for (let x = a; x < b; x++) if (bottes[(y * LW + x) * 4 + 3] > 160) n++
      if (n > 26) haut = y + 6
    }
    for (let x = a; x < b; x++)
      if (haut >= 0 && bottes[(haut * LW + x) * 4 + 3] > 160) {
        g = Math.min(g, x)
        d = Math.max(d, x)
      }
    let l = 0
    for (let x = a; x < b; x++) if (haut > 14 && bas[((haut - 14) * LW + x) * 4 + 3] > 160) l++
    return { a, b, haut, g, d, l }
  })
  if (cotes.some((c) => c.haut < 0 || !c.l || c.l > (c.d - c.g + 1) * 1.3)) return false
  for (const c of cotes) {
    for (let y = c.haut - 34; y < LH; y++) {
      const t = doux(borne((y - (c.haut - 34)) / 34, 0, 1))
      const g = c.a + (c.g + 5 - c.a) * t - (1 - t) * 4, d = c.b + (c.d - 5 - c.b) * t + (1 - t) * 4
      for (let x = c.a; x < c.b; x++) {
        const i = (y * LW + x) * 4 + 3
        if (!bas[i]) continue
        const f = y > c.haut + 8 ? 0 : borne(Math.min(x - g, d - x) + 0.5, 0, 1)
        if (f < 1) bas[i] *= f
      }
    }
  }
  return true
}

/** Des chaussures montantes sous un pantalon large : leur tige ne dépasse pas de la jambe. */
function tigesCachees(pieds: Uint8ClampedArray, bas: Uint8ClampedArray, mil: number) {
  for (const [a, b] of [[0, mil], [mil, LW]]) {
    let fin = -1
    for (let y = LH - 1; y > 0 && fin < 0; y--) {
      let n = 0
      for (let x = a; x < b; x++) if (bas[(y * LW + x) * 4 + 3] > 160) n++
      if (n > 40) fin = y
    }
    for (let y = 0; y < fin; y++) {
      let g = b, d = a
      for (let x = a; x < b; x++)
        if (bas[(y * LW + x) * 4 + 3] > 160) {
          if (x < g) g = x
          d = x
        }
      // (entre ses deux bords, l'ourlet remonte sur le pied : la chaussure s'y voit)
      for (let x = a; x < b; x++) if (x < g + 1 || x > d - 1) pieds[(y * LW + x) * 4 + 3] = 0
    }
  }
}

/** Son haut trop long (tunique, robe, grenouillère) au-dessus d'un bas de la boutique : raccourci, avec un vrai ourlet. */
function raccourcir(haut: Uint8ClampedArray, zone: (k: number) => number, y0: number) {
  let g = LW, d = -1
  for (let x = 0; x < LW; x++) {
    const k = Math.round(y0) * LW + x
    if (haut[k * 4 + 3] > 128 && zone(k) === Z_HAUT) {
      g = Math.min(g, x)
      d = Math.max(d, x)
    }
  }
  const c = (g + d) / 2, r = Math.max(1, (d - g) / 2)
  for (let y = Math.floor(y0) - 12; y < LH; y++)
    for (let x = 0; x < LW; x++) {
      const k = y * LW + x, i = k * 4
      if (!haut[i + 3] || zone(k) !== Z_HAUT) continue
      const u = borne((x - c) / r, -1, 1)
      const e = y + 0.5 - (y0 + 0.006 * LH * (1 - u * u))
      if (e >= 0.5) haut[i + 3] = 0
      else if (e > -9) {
        if (e > -0.5) haut[i + 3] *= 0.5 - e
        const f = 1 - 0.2 * (1 + e / 9) ** 2
        haut[i] *= f
        haut[i + 1] *= f
        haut[i + 2] *= f
      }
    }
}

// ───────── le rendu ─────────

/** À changer quand on refait les figurines, les habits ou le rendu : les images gardées sur l'appareil sont refaites. */
const VERSION = '5'
const base = (p: Perso, s = '') => `./art/persos/hd/${p.id}${s}.webp`
export const figurineHD = (p: Perso) => base(p)

const fait = new Map<string, string>()
const encours = new Map<string, Promise<string>>()

/** Ce qui change l'image ('' : la figurine comme elle est). */
export function cleHabille(look: Look): string {
  const p = persoOf(look)
  const v = VISAGES[p.id]
  if (!v) return ''
  const h = porteDe(look)
  const t = peauOf(p, look)
  const x = v.ha ? look.x ?? 0 : 0, y = look.y ?? 0
  const nez = v.bouche ? +((look.n ?? 0) > 0) : 0, bouche = v.bouche ? +((look.u ?? 0) > 0) : 0
  const porte = [h.haut, h.robe, h.veste, h.bas, h.pieds, h.cou]
  if (!t && !x && !y && !nez && !bouche && !porte.some(Boolean)) return ''
  return `${p.id}.${t}.${x}.${y}.${nez}${bouche}|${porte.join(',')}`
}
export const habillePret = (look: Look) => fait.get(cleHabille(look))

/** Des cheveux noirs passés au blond : leurs creux, presque noirs, n'ont plus de relief à donner, et le derrière du cou
 *  devenait un aplat clair. On remet l'ombre que le corps fait sur eux (tout près du cou et des épaules), d'autant plus
 *  que la nouvelle couleur est claire. `fond` : ce sont ceux qui passent derrière les épaules. */
function ombrer(d: Uint8ClampedArray, m: Uint8ClampedArray, clarte: number, fond: boolean, teints: Uint8Array) {
  const force = borne((clarte - 18) / 45, 0, 1) * (fond ? 0.48 : 0.56)
  const corps = new Uint8ClampedArray(N * 4)
  // le corps : l'habit et la peau sous le menton (le visage, lui, ne fait pas d'ombre)
  let bas = 0
  for (let i = 0; i < corps.length; i += 4) if (m[i + 2] >= 110 && m[i + 2] < 230) bas = Math.max(bas, (i >> 2) / LW | 0)
  const sous = (bas || LH * 0.35) + 26
  for (let k = Math.round(sous) * LW; k < N; k++) if (m[k * 4 + 1] < 90 && (m[k * 4] > 128 || (m[k * 4 + 2] >= Z_HAUT && m[k * 4 + 2] < 60))) corps[k * 4 + 3] = 255
  const pres = fond ? null : flou(corps, 30)
  for (let k = 0; k < N; k++) {
    // (tout ce qui a été teint, même les brins que le masque avait oubliés : sinon ils ressortaient en clair)
    const i = k * 4, vert = Math.max(m[i + 1], teints[k])
    if (!vert || !d[i + 3]) continue
    const f = 1 - force * (vert / 255) * (pres ? doux(borne(pres(k % LW, (k / LW) | 0) * 1.7, 0, 1)) : 1)
    d[i] *= f
    d[i + 1] *= f * f ** 0.12
    d[i + 2] *= f * f ** 0.3
  }
}

/** Ses deux iris : centre et rayon, d'après le masque. */
function irisDe(m: Uint8ClampedArray): { x: number; y: number; r: number }[] {
  let g = LW, dr = 0
  for (let k = 0; k < N; k++) if (m[k * 4 + 2] > 230) { const x = k % LW; if (x < g) g = x; if (x > dr) dr = x }
  const mil = (g + dr) / 2
  const s = [[0, 0, 0], [0, 0, 0]]
  for (let k = 0; k < N; k++) if (m[k * 4 + 2] > 230) { const x = k % LW, o = s[x < mil ? 0 : 1]; o[0] += x; o[1] += (k / LW) | 0; o[2]++ }
  return s.filter((o) => o[2] > 20).map((o) => ({ x: o[0] / o[2], y: o[1] / o[2], r: Math.sqrt(o[2] / Math.PI) }))
}

/** Teindre un calque de la figurine : sa peau, ses cheveux (ou son voile), ses yeux, ses sourcils. */
function coloris(d: Uint8ClampedArray, m: Uint8ClampedArray, p: Perso, look: Look, tete: boolean, fond = false) {
  const { de, vers } = peauDe(p, look)
  const v = VISAGES[p.id]
  const x = v.ha ? look.x ?? 0 : 0, y = look.y ?? 0
  const teinte = x && tete ? (p.c === 'voile' ? VOILES : CHEVEUX)[x - 1] : undefined
  const hT = teinte?.lab ?? null
  const eT = y && tete ? YEUX[y - 1]?.lab : null
  // chacun se lit dans l'image d'origine : des cheveux teints sur une peau déjà changée prenaient l'ombre d'une joue pour des
  // mèches, et la marquaient d'une ligne
  const peau = de !== vers
  const avant = peau || (hT && v.ha) ? d.slice() : null
  const part = peau && hT ? new Float32Array(N) : undefined
  const teints = hT && v.ha ? teindreCheveux(d, m, LW, LH, { vers: hT, ombre: teinte!.ombre, reflet: teinte!.reflet, racine: p.c === 'voile' ? 0.2 : teinte!.racine, yeux: [[v.e[0] * LW, v.e[1] * LH, v.e[4] * LW], [v.e[2] * LW, v.e[3] * LH, v.e[4] * LW]], lunettes: !!p.l, cheveux: v.ha, peau: de, part, ySep: Math.round(((v.e[1] + v.e[3]) / 2) * LH + (v.e[2] - v.e[0]) * LW * 0.25), barbe: !!p.b, ech: 2 }) : null
  if (avant && peau) teindrePeau(d, part ? (k) => m[k * 4] * (1 - part[k]) : (k) => m[k * 4], N, de, vers, avant)
  if (hT && v.ha && teints && hT[0] > v.ha[0] + 6) ombrer(d, m, hT[0], fond, teints)
  if (hT || eT) regard(d, m, p, hT, eT, teinte)
  if (avant) {
    if (peau && vers[0] < 45) sourcilsFonces(d, m, vers)
    bordsDePeau(d, avant, m, LW, LH)
  }
}

/** Sur une peau foncée, des sourcils plus clairs qu'elle ressortaient comme deux traits de craie : ils restent plus sombres. */
function sourcilsFonces(d: Uint8ClampedArray, m: Uint8ClampedArray, peau: Lab) {
  const haut = peau[0] * 0.66
  // ceux d'un papi, gris ou blancs, vont avec ses cheveux : ils restent comme ils sont
  let n0 = 0, l0 = 0, a0 = 0, b0 = 0
  for (let i = 0; i < d.length; i += 4) {
    if (m[i + 2] < 60 || m[i + 2] >= 110 || !d[i + 3]) continue
    const [L, a, b] = rgb2lab(d[i], d[i + 1], d[i + 2])
    n0++; l0 += L; a0 += a; b0 += b
  }
  if (n0 && l0 / n0 > 50 && Math.hypot(a0, b0) / n0 < 19) return
  for (let i = 0; i < d.length; i += 4) {
    const z = m[i + 2]
    if (z < 60 || z >= 110 || !d[i + 3]) continue
    const [L, a, b] = rgb2lab(d[i], d[i + 1], d[i + 2])
    if (L <= haut) continue
    const n = haut + Math.min(4, (L - haut) * 0.12)
    const [r, g, bl] = lab2rgb(n, a * 0.8, b * 0.8)
    d[i] = r
    d[i + 1] = g
    d[i + 2] = bl
  }
}

/** Ses sourcils et ses iris. */
function regard(d: Uint8ClampedArray, m: Uint8ClampedArray, p: Perso, hT: Lab | null, eT: Lab | null | undefined, teinte?: Teinte) {
  const v = VISAGES[p.id]
  const oeil = eT ? irisDe(m) : null
  for (let k = 0; k < N; k++) {
    const i = k * 4, z = m[i + 2]
    if (z < 60 || !d[i + 3]) continue
    if (hT && z < 110) {
      if (teinte!.vive) continue
      // les sourcils : la couleur des cheveux, un peu plus foncés
      // (bien plus clairs que les siens : à moitié seulement, comme de vrais sourcils sous des cheveux décolorés)
      const f = (v.ha && hT[0] > v.ha[0] + 25 ? 0.45 : 0.9) * (1 - m[i] / 255)
      const [L] = rgb2lab(d[i], d[i + 1], d[i + 2])
      const [r, g, b] = lab2rgb(hT[0] * 0.72 + (L - 50) * 0.3, hT[1] * 0.75, hT[2] * 0.75)
      d[i] += (r - d[i]) * f
      d[i + 1] += (g - d[i + 1]) * f
      d[i + 2] += (b - d[i + 2]) * f
    } else if (eT && z > 230) {
      // l'iris prend la couleur ; la pupille reste noire, le bord un peu plus sombre, le bas plus lumineux, et les
      // reflets blancs ne bougent pas (avant : un disque tout plein, le regard fixe)
      const l = rgb2lab(d[i], d[i + 1], d[i + 2])[0]
      const x = k % LW, y = (k / LW) | 0
      const o = oeil!.length > 1 && Math.abs(x - oeil![1].x) < Math.abs(x - oeil![0].x) ? oeil![1] : oeil![0]
      const r = Math.hypot(x - o.x, y - o.y) / o.r
      const iris = doux(borne((r - 0.4) / 0.2, 0, 1)) * (1 - 0.6 * doux(borne((r - 0.78) / 0.24, 0, 1)))
      const reflet = borne((l - 38) / 22, 0, 1)
      const clair = borne((y - o.y) / o.r, -1, 1)
      const cible = lab2rgb(borne(eT[0] + 6 + clair * 11, 4, 90), eT[1], eT[2])
      const f = iris * (1 - reflet)
      d[i] += (cible[0] - d[i]) * f
      d[i + 1] += (cible[1] - d[i + 1]) * f
      d[i + 2] += (cible[2] - d[i + 2]) * f
    }
  }
}

/** Ses cheveux derrière ses épaules (`d`) s'arrêtaient en fondu à la hauteur de son ancien haut : avec une veste aux épaules
 *  plus étroites, on voyait le jour entre les cheveux et elle. Ils descendent jusqu'où descendent ceux de devant ; et ce qui
 *  restait de l'ancien col, contre le cou, s'en va. */
function derriere(d: Uint8ClampedArray, tete: Uint8ClampedArray, m: Uint8ClampedArray, cx: number, chin: number, barbe: boolean) {
  const c = Math.round(cx)
  // (une barbe, elle, est bien à lui)
  if (!barbe) for (let y = Math.round(chin) - 10; y < LIGNE; y++)
    for (let x = c - 58; x <= c + 58; x++) {
      const i = (y * LW + x) * 4
      if (m[i + 1] > 90 && d[i + 3] > 200) tete[i + 3] = 0
    }
  let yb = -1
  for (let y = LIGNE - 1; y > 0 && yb < 0; y--) for (let x = 0; x < LW; x++) if (d[(y * LW + x) * 4 + 3] > 235) { yb = y; break }
  if (yb < 0) return
  yb -= 2
  for (const s of [-1, 1]) {
    // les colonnes pleines de ce côté, sur la dernière ligne pleine
    let pres = -1, loin = -1
    for (let x = c; x >= 0 && x < LW; x += s) if (d[(yb * LW + x) * 4 + 3] > 235) { if (pres < 0) pres = x; loin = x }
    if (pres < 0) continue
    const bords: number[] = []
    for (let y = yb + 1; y < Math.min(LIGNE, yb + 60); y++) {
      let bord = -1
      for (let x = c; x >= 0 && x < LW && bord < 0; x += s) { const i = (y * LW + x) * 4; if (m[i + 1] > 128 && tete[i + 3] > 128) bord = x }
      if (bord < 0 || Math.abs(bord - c) > 0.32 * LW) break
      bords.push(bord)
    }
    bords.forEach((bord, n) => {
      const y = yb + 1 + n
      const a = 255 * Math.min(1, (bords.length - n) / 7) // le bas se perd en douceur
      for (let x = pres; s < 0 ? x >= bord - 3 : x <= bord + 3; x += s) {
        const i = (y * LW + x) * 4, o = (yb * LW + (s < 0 ? Math.max(loin, x) : Math.min(loin, x))) * 4
        d[i] = d[o]
        d[i + 1] = d[o + 1]
        d[i + 2] = d[o + 2]
        d[i + 3] = a
      }
    })
  }
}

/** Le masque d'un calque qui n'a que des cheveux (pour les teindre comme les autres). */
function cheveuxPartout(m: Uint8ClampedArray, d: Uint8ClampedArray) {
  const o = new Uint8ClampedArray(m.length)
  for (let i = 0; i < o.length; i += 4) if (d[i + 3]) o[i + 1] = 255
  return o
}

/** Effacer son nez ou sa bouche (pour en dessiner d'autres : voir FaceExtras). */
async function sansTraits(d: Uint8ClampedArray, m: Uint8ClampedArray, p: Perso, look: Look) {
  const v = VISAGES[p.id]
  const nez = v.bouche && (look.n ?? 0) > 0, bouche = v.bouche && (look.u ?? 0) > 0
  if (!nez && !bouche) return
  const im = await charger(base(p, '-v')).catch(() => null)
  if (!im) return
  const [px, py] = [v.p[0] * 2, v.p[1] * 2]
  const w = im.naturalWidth, h = im.naturalHeight
  const s = pixels(im, 0, 0, w, h)
  const milieu = ((v.no[1] + v.mo[1]) / 2) * LH
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4
      if (!s[i + 3] || (nez !== bouche && (nez ? py + y > milieu : py + y <= milieu))) continue
      const k = ((py + y) * LW + px + x) * 4, f = s[i + 3] / 255
      d[k] += (s[i] - d[k]) * f
      d[k + 1] += (s[i + 1] - d[k + 1]) * f
      d[k + 2] += (s[i + 2] - d[k + 2]) * f
      m[k] = 255
      m[k + 2] = 0
    }
}

/** Deux tenues à la fois, pas plus : toute la famille (ou la boutique) d'un coup ferait chauffer le téléphone. */
let libres = 2
const attendent: (() => void)[] = []
export async function tour<T>(f: () => Promise<T>): Promise<T> {
  if (libres > 0) libres--
  else await new Promise<void>((ok) => attendent.push(ok))
  try {
    return await f()
  } finally {
    const suivant = attendent.shift()
    if (suivant) suivant()
    else libres++
  }
}

export function habiller(look: Look): Promise<string> {
  const p = persoOf(look)
  const cle = cleHabille(look)
  if (!cle) return Promise.resolve(figurineHD(p))
  const hit = encours.get(cle)
  if (hit) return hit
  const job = lireTenue(`${VERSION}/${cle}`).then((u) => u ?? tour(() => rendre(p, look, cle))).then((u) => {
    fait.set(cle, u)
    return u
  })
  encours.set(cle, job)
  job.catch(() => encours.delete(cle))
  return job
}

async function rendre(p: Perso, look: Look, cle: string): Promise<string> {
  const h = porteDe(look)
  const { cv, ctx } = toile(LW, LH)
  const sortie = async (o: Uint8ClampedArray) => {
    const id = ctx.createImageData(LW, LH)
    id.data.set(o)
    ctx.putImageData(id, 0, 0)
    return new Promise<string>((ok) => cv.toBlob((bl) => {
      if (bl) void garderTenue(`${VERSION}/${cle}`, bl)
      ok(bl ? URL.createObjectURL(bl) : cv.toDataURL())
    }, 'image/webp', 0.92))
  }
  // rien de la boutique sur le corps : la figurine entière, à ses couleurs
  if (![h.haut, h.robe, h.veste, h.bas, h.pieds, h.cou].some(Boolean)) {
    const masque = pixels(await charger(base(p, '-m')), 0, 0, LW, LH)
    const d = pixels(await charger(base(p)), 0, 0, LW, LH)
    await sansTraits(d, masque, p, look)
    coloris(d, masque, p, look, true)
    return sortie(d)
  }
  const c = await calquesDe(p, look)

  // l'assemblage
  const o = new Uint8ClampedArray(N * 4)
  if (c.fond) composer(o, c.fond)
  if (c.jambes) composer(o, c.jambes)
  if (!c.bottesDevant) composer(o, c.pieds, c.jambes ? { dy: 2, r: 6, force: 0.25 } : undefined)
  if (c.bas) composer(o, c.bas, { dy: 5, r: 8, force: c.mien.bas ? 0 : 0.3 })
  if (c.bottesDevant) composer(o, c.pieds, { dy: -2, r: 6, force: 0.3 })
  composer(o, c.haut, { dy: 6, r: 10, force: c.mien.haut && c.mien.bas ? 0 : 0.34 })
  await souffler()
  if (c.veste) composer(o, c.veste, { dy: 5, r: 10, force: 0.36 })
  if (c.cou) composer(o, c.cou, { dy: 6, r: 10, force: 0.36 })
  composer(o, c.tete, { dy: 7, r: 12, force: c.ombreTete })
  return sortie(o)
}

/** Une figurine et sa tenue, calque par calque (600x880 chacun), de l'arrière vers l'avant. `rendre` les assemble en une
 *  seule image ; la marionnette (marionnettes.ts) les découpe pour les faire bouger. */
export type Calques = {
  /** ses cheveux qui passent derrière ses épaules, sous un haut de la boutique */
  fond: Uint8ClampedArray | null
  jambes: Uint8ClampedArray | null
  pieds: Uint8ClampedArray
  bas: Uint8ClampedArray | null
  haut: Uint8ClampedArray
  veste: Uint8ClampedArray | null
  cou: Uint8ClampedArray | null
  tete: Uint8ClampedArray
  /** les bottes par-dessus un pantalon étroit */
  bottesDevant: boolean
  /** ce qui est à elle (pas de la boutique) */
  mien: { haut: boolean; bas: boolean; pieds: boolean }
  ombreTete: number
  /** les zones de la figurine d'origine (rouge : la peau, vert : les cheveux, bleu : la zone) */
  masque: Uint8ClampedArray
  /** où est la peau (les mains) dans ce qui couvre ses bras : son haut, celui de la boutique, ou la veste */
  peauHaut: (k: number) => boolean
  peauVeste: ((k: number) => boolean) | null
}

/** `derriereAussi` : ses cheveux derrière les épaules, même sous son propre haut (sa tête va bouger : marionnettes.ts). */
export async function calquesDe(p: Perso, look: Look, derriereAussi = false): Promise<Calques> {
  const h = porteDe(look)
  const masque = pixels(await charger(base(p, '-m')), 0, 0, LW, LH)
  const q = poseDe(p)
  const { vers } = peauDe(p, look)
  const jl = TENUES[p.id]?.jl
  const mil = Math.round(q.px * LW)
  const atlas = await charger(base(p, '-c'))
  // les quatre calques, rangés deux par deux (voir hd_personnages.py)
  const calque = (n: number) => pixels(atlas, (n % 2) * LW, n < 2 ? 0 : ATLAS_Y, LW, ATLAS_Y, LW, LH, 0, n ? LH - ATLAS_Y : 0)
  const tete = calque(0)
  // ses cheveux continuent derrière les nouvelles épaules
  let fond: Uint8ClampedArray | null = null
  if (h.robe || h.haut || h.veste) {
    fond = calque(3)
    fond.fill(0, LIGNE * LW * 4)
    derriere(fond, tete, masque, q.cx * LW, q.menton * LH, !!p.b)
  } else if (derriereAussi) {
    fond = calque(3)
    fond.fill(0, LIGNE * LW * 4)
  }
  await sansTraits(tete, masque, p, look)
  coloris(tete, masque, p, look, true)
  await souffler()
  const zone = (k: number) => masque[k * 4 + 2]
  const estPeau = (k: number) => masque[k * 4] > 128
  const dessus = h.robe || h.haut
  const mien = { haut: !dessus, bas: !h.bas && !h.robe, pieds: !h.pieds }

  // le bas
  let bas: Uint8ClampedArray | null = null
  const bottomLarge = PANTALONS.includes(h.robe || h.bas)
  if (mien.bas) {
    // sous son propre haut (une veste seule), il n'est pas caché : le vrai, sans rien prolonger
    bas = calque(2)
    coloris(bas, masque, p, look, false)
  } else if (h.bas) bas = (await habit(h.bas, q, vers)).d
  // le haut
  let haut: Uint8ClampedArray, peauHaut: (k: number) => boolean
  if (mien.haut) {
    haut = calque(1)
    coloris(haut, masque, p, look, false)
    if (h.bas && q.long) raccourcir(haut, zone, (q.ourlet + 0.012) * LH)
    peauHaut = estPeau
  } else {
    const r = await habit(dessus, q, vers)
    haut = r.d
    peauHaut = (k) => (r.peau?.[k] ?? 0) > 100
  }
  await souffler()
  // la veste
  const veste = h.veste ? await habit(h.veste, q, vers) : null
  if (veste) {
    const cou = (q.menton + 0.12) * LH
    sousVeste(haut, peauHaut, bords(veste.d, veste.peau), q.cx * LW, cou)
    // son cou et son col : ceux de ce qu'on porte dessous
    if (veste.peau) for (let k = 0; k < cou * LW; k++) if (veste.peau[k] > 60) veste.d[k * 4 + 3] = 0
  }
  await souffler()
  // les chaussures et les jambes
  const pieds = mien.pieds ? calque(3) : await chaussures(h.pieds, p, q)
  if (mien.pieds) pieds.fill(0, 0, LIGNE * LW * 4)
  if (mien.pieds) coloris(pieds, masque, p, look, false)
  const nues = !!h.robe || !!h.bas ? !bottomLarge : false
  let jambes: Uint8ClampedArray | null = null
  if ((nues || !mien.pieds) && !(bottomLarge && mien.pieds)) {
    jambes = (await habit('jambes', q, (jl ?? vers) as Lab)).d
    // seulement ce qui doit se voir : rien derrière son propre bas au-dessus des nouvelles chaussures, rien sous les siennes
    const ct = (TENUES[p.id]?.ct ?? 0.9) * LH
    if (!nues) {
      let y0 = 0
      while (y0 < LH && !pieds.subarray(y0 * LW * 4, (y0 + 1) * LW * 4).some((v, i) => i % 4 === 3 && v > 128)) y0++
      jambes.fill(0, 0, Math.min(LH, y0 + 8) * LW * 4)
    }
    if (mien.pieds) jambes.fill(0, Math.min(LH, Math.round(ct + 10)) * LW * 4)
  }
  let bottesDevant = false
  const porteBas = h.robe && bottomLarge ? haut : bas
  if (!mien.pieds && porteBas) {
    if (!bottomLarge && MONTANTES.includes(h.pieds) && bas) bottesDevant = dansLesBottes(bas, pieds, mil)
    if (!bottesDevant && MONTANTES.includes(h.pieds)) tigesCachees(pieds, porteBas, mil)
  }
  await souffler()

  if (fond) coloris(fond, cheveuxPartout(masque, fond), p, look, true, true)
  let cou: Uint8ClampedArray | null = null
  if (h.cou) {
    const pl = accPlace(p, h.cou)
    if (pl) {
      const { ctx: c2 } = toile(LW, LH)
      c2.imageSmoothingQuality = 'high'
      c2.drawImage(await charger(`./art/persos/acc-${h.cou}.webp`), (pl.x - pl.w / 2) * LW, accTop(pl) * LH, pl.w * LW, ((pl.w * pl.ar * CW) / CH) * LH)
      cou = c2.getImageData(0, 0, LW, LH).data
    }
  }
  const pv = veste?.peau
  return { fond, jambes, pieds, bas, haut, veste: veste?.d ?? null, cou, tete, bottesDevant, mien, ombreTete: dessus || veste || h.cou ? 0.3 : 0, masque, peauHaut, peauVeste: pv ? (k) => pv[k] > 100 : null }
}

/** La hauteur de chaque moitié de l'atlas des calques (px). */
export const ATLAS_Y = 640
/** Dans la case des chaussures : au-dessus de cette ligne, ses cheveux qui passent derrière les épaules. */
const LIGNE = 690

/** Les images d'un habit (pour les charger d'avance). */
export function imagesDe(p: Perso, acc: string): string[] {
  const c = COUTURE[acc]
  if (!c) return [`./art/persos/acc-${acc === 'boucles' ? 'boucle' : acc}.webp`].filter(() => acc !== 'lunettes')
  return [`./art/tenue/${acc}.webp`, ...(c[4] ? [`./art/tenue/${acc}-p.webp`] : []), base(p, '-m'), base(p, '-c')]
}

/** Où est son poignet gauche (x, y, largeur d'une main) quand un haut de la boutique a remplacé ses bras ; sinon null. */
export function poignetHabille(p: Perso, look: Look): [number, number, number] | null {
  const h = porteDe(look)
  if (!h.haut && !h.robe && !h.veste) return null
  const q = poseDe(p)
  const y = q.menton + ((ply - REP.menton) * (q.ourlet - q.menton)) / (REP.ourlet - REP.menton)
  return [q.cx + (plx - REP.cx) * q.sx, Math.min(y, ply > REP.ourlet ? q.ourlet + ((ply - REP.ourlet) * (q.pied - q.ourlet)) / (REP.pied - REP.ourlet) : y), MAINS.f07[4] * q.sx]
}
