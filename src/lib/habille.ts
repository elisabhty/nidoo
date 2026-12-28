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

import { placeDe, porteA, type Look } from './look'
import { CORPS } from './corps'
import { COUTURE, PEAU_POUPEE, MAIN_GAUCHE } from './couture'
import { MAINS } from './mains'
import { MANCHES, PLIS } from './manches'
import { PEAUX } from './peaux'
import { accPlace, accTop, CH, CW, menton, persoOf, PERSOS, type Perso } from './persos'
import { TENUES } from './tenues'
import { bordsDePeau, lab2rgb, lueurDeLaPeau, nouvellePeau, reliefDe, remelanger, rgb2lab, teindreCheveux, type Lab, type Relief } from './teinture'
import { ouvrirImage } from './ouvrirImage'
import { garderTenue, lireTenue } from './tenuesGardees'
import { VISAGES } from './visages'
import { FERMES } from './visagesFermes'
import { CHEVEUX, peauOf, VOILES, YEUX, type Teinte } from './personnalise'

export const LW = 600, LH = 880
const N = LW * LH

// ───────── les zones du masque HD ─────────
// Rouge : la part de peau de chaque pixel, vert : sa part de cheveux (0 à 255 ; le reste est autre chose). Bleu : la zone, ou,
// sous des cheveux, combien ils passent DEVANT les habits (0 : derrière les épaules, 9 : une tresse posée sur le pull).
const Z_HAUT = 10
/** Une monture, une boucle, une perle, un nœud : ni cheveux, ni peau, ni habit. */
const Z_BIJOU = 50

export type Porte = { haut: string; robe: string; veste: string; bas: string; pieds: string; cou: string }
export const porteDe = (look: Look): Porte => ({ haut: porteA(look, 'H'), robe: porteA(look, 'R'), veste: porteA(look, 'V'), bas: porteA(look, 'B'), pieds: porteA(look, 'S'), cou: porteA(look, 'C') })

/** Les bas (et robes) à jambes : ils tombent sur les chaussures. Les autres laissent voir les jambes. */
const PANTALONS = ['jean', 'tonneau', 'cotele', 'tailleur', 'salopette']
/** Leurs jambes nues, leurs chaussettes ou leur collant entrent dans leurs chaussures : la chaussure passe devant. Les autres ont un
 *  pantalon qui tombe dessus. (Leurs calques sont faits ainsi : scripts/banc/decoupes/ourlets.py, TIGES.) */
export const JAMBES_NUES = ['gi1', 'gi4', 'fi1', 'fi2', 'fi4', 'fi5', 'fi6', 'fi7', 'fi8', 'fa1', 'gf1', 'gf4']
/** Parmi eux, ceux dont tout le bas est un collant (pas de jupe ni de short au-dessus). */
const COLLANTS = ['fi4', 'fa1', 'gf4']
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
/** Ces calculs se font dans l'atelier, à côté de l'écran (atelier.ts, atelier.worker.ts) ; ici, dans la page, sur un vieil iPhone. */
const DANS_LA_PAGE = typeof document !== 'undefined'
/** Dans l'atelier : comment avoir une image (il la demande à la page, qui sait toujours lire les fichiers de l'appli). */
export const reserve: { chercher?: (src: string) => Promise<Blob> } = {}
const images = new Map<string, Promise<HTMLImageElement>>()
/** L'atelier ne garde que les dernières : ouvertes, elles pèsent chacune quelques mégaoctets. */
const OUVERTES = 12
const ouvrir = async (src: string) => {
  // (l'atelier dessine avec comme avec une image de la page)
  return (await ouvrirImage(await reserve.chercher!(src))) as unknown as HTMLImageElement
}
export const charger = (src: string) => {
  let j = images.get(src)
  if (!DANS_LA_PAGE && j) {
    images.delete(src)
    images.set(src, j)
  }
  if (!j) {
    j = DANS_LA_PAGE ? new Promise((ok, ko) => {
      const im = new Image()
      im.onload = () => ok(im)
      im.onerror = ko
      im.src = src
    }) : ouvrir(src)
    if (!DANS_LA_PAGE) for (const vieille of [...images.keys()].slice(0, Math.max(0, images.size + 1 - OUVERTES))) images.delete(vieille)
    images.set(src, j)
    j.catch(() => images.delete(src))
  }
  return j
}

export function toile(w: number, h: number): { cv: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  if (!DANS_LA_PAGE) {
    const cv = new OffscreenCanvas(w, h)
    return { cv: cv as unknown as HTMLCanvasElement, ctx: cv.getContext('2d', { willReadFrequently: true }) as unknown as CanvasRenderingContext2D }
  }
  const cv = document.createElement('canvas')
  cv.width = w
  cv.height = h
  return { cv, ctx: cv.getContext('2d', { willReadFrequently: true })! }
}
/** La toile en image, prête à garder. */
export const enImage = (cv: HTMLCanvasElement): Promise<Blob | null> =>
  DANS_LA_PAGE ? new Promise((ok) => cv.toBlob(ok, 'image/webp', 0.92)) : (cv as unknown as OffscreenCanvas).convertToBlob({ type: 'image/webp', quality: 0.92 }).catch(() => null)
function pixels(im: CanvasImageSource, sx: number, sy: number, w: number, h: number, W = w, H = h, x = 0, y = 0) {
  const { ctx } = toile(W, H)
  ctx.drawImage(im, sx, sy, w, h, x, y, w, h)
  return ctx.getImageData(0, 0, W, H).data
}

/** Laisser respirer la page entre deux gros calculs. */
const souffler = () => new Promise<void>((ok) => setTimeout(ok, 0))

/** Ce que l'atelier garde d'un essayage à l'autre (Elisa, 27 déc. : « très lent sur cette partie de personnalisation ») : en changeant
 *  de cheveux ou de teint, ses habits, son relief et ses contours sont les mêmes, et l'image fixe vient d'assembler les calques que
 *  la marionnette va découper. Il ferme quand il n'a plus rien à faire, et rend tout. Dans la page (un vieil iPhone), rien. */
const souvenirs: { habits: Map<string, Habit>; relief: [string, Relief | null] | null; haut: [string, Uint8ClampedArray] | null; calques: [string, Calques] | null } = { habits: new Map(), relief: null, haut: null, calques: null }

// ───────── la peau ─────────

/** La couleur de peau de chaque figurine telle qu'elle est dessinée, et celle qu'on lui a choisie. */
export function peauDe(p: Perso, look: Look): { de: Lab; vers: Lab } {
  const de = (VISAGES[p.id]?.sk ?? [75, 12, 28]) as Lab
  const t = peauOf(p, look)
  return { de, vers: ((t && PEAUX[p.id]?.find((x) => x.t === t)?.lab) || de) as Lab }
}

/** Passer la peau d'une couleur à une autre en gardant son relief et ses joues. `w` : combien c'est de la peau (0 à 255).
 *  `d0` : l'image d'avant, quand autre chose a déjà été teint dans `d` (les cheveux) ; la peau n'ajoute que son écart. */
export function teindrePeau(d: Uint8ClampedArray, w: (k: number) => number, n: number, de: Lab, vers: Lab, d0 = d) {
  const peau = nouvellePeau(de, vers)
  for (let j = 0; j < n; j++) {
    const i = j * 4
    const f = d[i + 3] ? w(j) / 255 : 0
    if (f <= 0.01) continue
    const p0 = d0[i], p1 = d0[i + 1], p2 = d0[i + 2], [r, g, b] = peau(p0, p1, p2)
    d[i] += (r - p0) * f
    d[i + 1] += (g - p1) * f
    d[i + 2] += (b - p2) * f
  }
}

// ───────── les calques ─────────

/** Un habit porté, amené sur le corps de la figurine : [image, où est la peau]. `dos` : le fond du col d'une veste (<nom>-d.webp). */
type Habit = { d: Uint8ClampedArray; peau: Uint8ClampedArray | null }
async function habit(nom: string, q: Pose, peau: Lab, dos = false): Promise<Habit> {
  const cle = `${nom}|${dos}|${peau}|${Object.values(q)}`
  const vu = souvenirs.habits.get(cle)
  // (une copie : l'assemblage coupe et raccourcit dedans)
  if (vu) return { d: vu.d.slice(), peau: vu.peau }
  const r = await couper(nom, q, peau, dos)
  if (!DANS_LA_PAGE) {
    souvenirs.habits.set(cle, { d: r.d.slice(), peau: r.peau })
    if (souvenirs.habits.size > 6) souvenirs.habits.delete(souvenirs.habits.keys().next().value!)
  }
  return r
}
async function couper(nom: string, q: Pose, peau: Lab, dos: boolean): Promise<Habit> {
  const [x0, y0, x1, y1, montree] = COUTURE[nom], avecPeau = montree && !dos
  const w = x1 - x0, h = y1 - y0
  const [im, ip] = await Promise.all([charger(`./art/tenue/${nom}${dos ? '-d' : ''}.webp`), avecPeau ? charger(`./art/tenue/${nom}-p.webp`) : null])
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
  // (les deux « rétro » se touchent presque, un peu à droite du milieu : coupées au milieu, l'une gardait un bout de l'autre)
  const mil = Math.round(REP.px * LW) + (nom === 'retro' ? 3 : 0)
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

/** Poser `sous` derrière `d` (là où `d` est transparent, ou à moitié). */
function glisserDessous(d: Uint8ClampedArray, sous: Uint8ClampedArray) {
  for (let i = 0; i < d.length; i += 4) {
    const b = sous[i + 3], a = d[i + 3]
    if (!b || a === 255) continue
    const fa = a / 255, fb = (b / 255) * (1 - fa), t = fa + fb
    for (let c = 0; c < 3; c++) d[i + c] = (d[i + c] * fa + sous[i + c] * fb) / t
    d[i + 3] = t * 255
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

/** Les jambes de la poupée s'arrêtent à la cheville : `n` lignes de plus, pour une chaussure basse (coupées net, leur coin restait en l'air). */
function plusBas(jambes: Uint8ClampedArray, n: number) {
  let y1 = LH - 1
  for (; y1 > 0; y1--) { let k = 0; for (let x = 0; x < LW; x++) if (jambes[(y1 * LW + x) * 4 + 3] > 200) k++; if (k > 40) break }
  const de = (y1 - 2) * LW * 4
  for (let y = y1 - 1; y < Math.min(LH, y1 + n); y++) jambes.copyWithin(y * LW * 4, de, de + LW * 4)
}

/** Une jambe entre dans sa chaussure : elle se penche un peu pour arriver au milieu de l'ouverture, s'affine s'il le faut, et n'en dépasse
 *  pas plus bas. (Coupée tout droit, elle laissait un coin de peau d'un côté ou de l'autre.) `bloc` : courte (sous une jupe, un
 *  short), elle se décale toute droite. Renvoie la ligne de l'ouverture. */
function dansLesChaussures(jambes: Uint8ClampedArray, pieds: Uint8ClampedArray, mil: number, bloc = false): number {
  let bas = 0
  const ligne = new Float32Array(LW * 4)
  // entre ses deux pieds, là où il y en a le moins (pas toujours au milieu juste)
  let m2 = mil, moins = Infinity
  for (let x = mil - 30; x <= mil + 30; x++) {
    let n = Math.abs(x - mil) * 0.01
    for (let y = LIGNE; y < LH; y++) if (pieds[(y * LW + x) * 4 + 3] > 60) n++
    if (n < moins) { moins = n; m2 = x }
  }
  // et entre ses deux jambes, ligne par ligne, de bas en haut : le jour n'est pas toujours au-dessus de celui des pieds
  const coupe = new Int16Array(LH).fill(m2)
  for (let y = LH - 2; y >= 0; y--) {
    let x0 = coupe[y + 1], a0 = Infinity
    for (let x = Math.max(m2 - 26, coupe[y + 1] - 3); x <= Math.min(m2 + 26, coupe[y + 1] + 3); x++) {
      const v = jambes[(y * LW + x) * 4 + 3] + Math.abs(x - coupe[y + 1]) * 0.5
      if (v < a0) { a0 = v; x0 = x }
    }
    coupe[y] = x0
  }
  for (const cote of [0, 1]) {
    const [a, b] = cote ? [m2, LW] : [0, m2]
    const g = new Float32Array(LH).fill(-1), d = new Float32Array(LH).fill(-1), jg = new Int16Array(LH).fill(-1), jd = new Int16Array(LH).fill(-1)
    let haut = -1
    for (let y = 0; y < LH; y++) {
      let n = 0
      for (let x = a; x < b; x++) {
        if (pieds[(y * LW + x) * 4 + 3] > 128) { if (!n++) g[y] = x; d[y] = x }
      }
      for (let x = cote ? coupe[y] : 0; x < (cote ? LW : coupe[y]); x++) if (jambes[(y * LW + x) * 4 + 3] > 128) { if (jg[y] < 0) jg[y] = x; jd[y] = x }
      if (haut < 0 && n > 26) haut = y
    }
    if (haut < 4 || haut > LH - 34) continue
    // de chaque côté, le coin de l'ouverture : après la dernière marche de son bord (la languette, elle, monte plus haut)
    const coin = (o: Float32Array) => {
      let c = haut
      for (let y = haut; y < haut + 26; y++) if (o[y] < 0 || o[y + 3] < 0 || Math.abs(o[y + 3] - o[y]) > 3.5) c = y + 3
      return c
    }
    const yg = coin(g), yd = coin(d), yc = Math.max(yg, yd)
    bas = Math.max(bas, yc)
    // (rien au-dessus de la jambe : l'ourlet d'une jupe, juste au ras de la chaussure, est bien plus large qu'elle)
    let y0 = haut - 3, l = LW
    for (let y = haut - 3; y < haut + 24; y++) if (jg[y] >= 0 && jd[y] - jg[y] < l) { l = jd[y] - jg[y]; y0 = y }
    if (l < 12 || l === LW) continue
    const yj = y0
    if (bloc) y0 = Math.max(0, haut - 160)
    else while (y0 > haut - 110 && y0 > 0 && jg[y0 - 1] >= 0 && jd[y0 - 1] - jg[y0 - 1] <= l * 1.25 + 4) y0--
    const vers = borne((g[yg] + d[yd] - jg[yj] - jd[yj]) / 2, -12, 12)
    for (let y = y0; y < LH; y++) {
      const a = cote ? coupe[y] : 0, b = cote ? LW : coupe[y]
      const dx = bloc ? vers : vers * doux(borne((y - y0) / Math.max(24, haut - 3 - y0), 0, 1))
      if (Math.abs(dx) > 0.05) {
        const e = Math.floor(dx), f = dx - e
        for (let x = a; x < b; x++) {
          const u = x - e, i = (y * LW + u) * 4, j = i - 4
          const p = u >= a && u < b ? jambes[i + 3] * (1 - f) : 0, q = u - 1 >= a && u - 1 < b ? jambes[j + 3] * f : 0, t = p + q
          for (let c = 0; c < 3; c++) ligne[x * 4 + c] = t ? (jambes[i + c] * p + jambes[j + c] * q) / t : 0
          ligne[x * 4 + 3] = t
        }
        for (let x = a; x < b; x++) for (let c = 0; c < 4; c++) jambes[(y * LW + x) * 4 + c] = ligne[x * 4 + c]
      }
      const bord = (o: Float32Array, k: number, sens: number) =>
        y >= k ? (o[y] < 0 ? o[k] : o[y]) + sens * 1.5 : o[k] + sens * (1.5 - 16 * (1 - doux(borne((y - k + 40) / 40, 0, 1))))
      if (y < haut - 40) continue
      const xg = bord(g, yg, 1), xd = bord(d, yd, -1)
      for (let x = a; x < b; x++) {
        const i = (y * LW + x) * 4 + 3
        if (jambes[i]) jambes[i] *= borne(Math.min(x - xg, xd - x) + 0.5, 0, 1)
      }
    }
  }
  return bas
}

/** Sa jupe (ou son short) et ses jambes nues sont sur le même calque : les jambes seules entrent dans de nouvelles chaussures. Elles
 *  continuent un peu sous l'ourlet, qui n'est pas droit : une fois décalées, on aurait vu le jour. */
function sousLOurlet(bas: Uint8ClampedArray, m: Uint8ClampedArray, pieds: Uint8ClampedArray, mil: number, fin: number) {
  const etoffe = bas.slice(), jambes = bas.slice()
  for (let k = 0; k < N; k++) {
    const i = k * 4, z = m[i + 2]
    // (au bord de l'ourlet, un pixel qui n'est pas sûrement de la jambe reste à l'étoffe)
    const jambe = k >= (fin + 3) * LW || (k >= (fin - 40) * LW && !(z >= 16 && z < 28) && m[i] > 128)
    if (jambe) etoffe[i + 3] = 0
    else jambes[i + 3] = 0
  }
  for (let x = 0; x < LW; x++) {
    let y0 = fin - 40
    while (y0 < fin + 8 && jambes[(y0 * LW + x) * 4 + 3] < 250) y0++
    if (y0 >= fin + 8) continue
    for (let v = y0 - 1; v > y0 - 30; v--) {
      const i = (v * LW + x) * 4, j = ((2 * y0 - v) * LW + x) * 4
      for (let c = 0; c < 4; c++) jambes[i + c] = jambes[j + c]
    }
  }
  dansLesChaussures(jambes, pieds, mil, true)
  bas.set(jambes)
  // (l'étoffe par-dessus ; hors d'elle, au-dessus de l'ourlet, une jambe décalée ne dépasse pas)
  const haut = new Int16Array(LW).fill(-1)
  for (let x = 0; x < LW; x++) for (let y = fin + 2; y > fin - 60 && haut[x] < 0; y--) if (etoffe[(y * LW + x) * 4 + 3] > 200) haut[x] = y
  for (let x = 0; x < LW; x++) for (let y = 0; y <= (haut[x] < 0 ? fin - 12 : haut[x]); y++) bas[(y * LW + x) * 4 + 3] = 0
  for (let i = 0; i < bas.length; i += 4) {
    const a = etoffe[i + 3]
    if (!a) continue
    const fa = a / 255, fb = (bas[i + 3] / 255) * (1 - fa), t = fa + fb
    for (let c = 0; c < 3; c++) bas[i + c] = (etoffe[i + c] * fa + bas[i + c] * fb) / t
    bas[i + 3] = t * 255
  }
}

/** Ses chevilles, restées avec ses chaussures, se fondent dans la jambe d'une autre teinte qui arrive derrière elles ; et plus larges
 *  qu'elle (les pieds nus d'un bébé), leur dessus s'arrondit : l'ancien ourlet l'avait coupé tout droit. */
function fondreLesChevilles(pieds: Uint8ClampedArray, m: Uint8ClampedArray, jambes: Uint8ClampedArray) {
  for (let x = 0; x < LW; x++) {
    let y0 = LIGNE
    while (y0 < LH && pieds[(y0 * LW + x) * 4 + 3] < 128) y0++
    let y1 = y0
    while (y1 < LH && y1 < y0 + 14 && m[(y1 * LW + x) * 4] > 128) y1++
    const h = Math.min(12, y1 - y0)
    if (h < 3) continue
    // la jambe la plus proche, sur cette ligne
    let loin = 0
    while (loin < 26 && !(jambes[(y0 * LW + Math.max(0, x - loin)) * 4 + 3] > 200) && !(jambes[(y0 * LW + Math.min(LW - 1, x + loin)) * 4 + 3] > 200)) loin++
    if (loin && loin < 26) {
      const u = Math.min(1, loin / 18), y2 = y0 + 13 * (1 - Math.sqrt(1 - u * u))
      for (let y = y0 - 2; y < y2 + 1; y++) pieds[(y * LW + x) * 4 + 3] *= borne(y - y2 + 0.5, 0, 1)
      continue
    }
    for (let y = y0 - 2; y < y0 + h; y++) {
      const i = (y * LW + x) * 4 + 3
      if (jambes[i] > 200) pieds[i] *= doux(borne((y - y0 + 1) / h, 0, 1))
    }
  }
}

/** Là où un calque continue derrière ce qui le cachait (une cheville sous l'ourlet, une jambe dans sa chaussure), le masque voit encore ce
 *  qui était devant (`devant`, sa zone) : chaque pixel y vaut le plus proche de ceux qu'on voyait. Une peau changée l'est jusqu'au bout. */
function masqueDessous(m: Uint8ClampedArray, d: Uint8ClampedArray, devant: (z: number) => boolean): Uint8ClampedArray {
  const cache = (k: number) => k >= LIGNE * LW && d[k * 4 + 3] > 0 && devant(m[k * 4 + 2])
  let n = 0
  for (let k = LIGNE * LW; k < N; k++) if (cache(k)) n++
  if (!n) return m
  const pres = plusProches((k) => k >= LIGNE * LW && d[k * 4 + 3] > 120 && !devant(m[k * 4 + 2]))
  const o = m.slice()
  for (let k = LIGNE * LW; k < N; k++) if (cache(k) && pres[k] >= 0) for (let c = 0; c < 3; c++) o[k * 4 + c] = m[pres[k] * 4 + c]
  return o
}

/** Dans une chaussure ouverte, le pied remplit l'ouverture : la jambe s'élargit peu à peu jusqu'à ses bords, et descend
 *  jusqu'au bout. */
function piedDedans(jambes: Uint8ClampedArray, pieds: Uint8ClampedArray, mil: number) {
  for (const [a, b] of [[0, mil], [mil, LW]]) {
    let y0 = -1, bas = -1
    for (let y = 0; y < LH; y++) {
      let g = -1, d = -1, jg = -1, jd = -1
      for (let x = a; x < b; x++) {
        if (pieds[(y * LW + x) * 4 + 3] > 200) { if (g < 0) g = x; d = x }
        if (jambes[(y * LW + x) * 4 + 3] > 235) { if (jg < 0) jg = x; jd = x }
      }
      if (g < 0) continue
      if (y0 < 0) y0 = y
      if (jg >= 0) bas = y
      else if (bas < 0 || y > bas + 40) continue
      const src = jg >= 0 ? y : bas, large = (y - y0) * 1.3
      if (jg < 0) for (let x = a; x < b; x++) if (jambes[(bas * LW + x) * 4 + 3] > 235) { if (jg < 0) jg = x; jd = x }
      for (let x = Math.max(g, Math.ceil(jg - large)); x <= Math.min(d, jd + large); x++) {
        if (src === y && x >= jg && x <= jd) continue
        const o = (src * LW + (x < jg + 2 ? Math.min(jd, jg + 2) : x > jd - 2 ? Math.max(jg, jd - 2) : x)) * 4, i = (y * LW + x) * 4
        for (let c = 0; c < 4; c++) jambes[i + c] = jambes[o + c]
      }
    }
  }
}

/** La dernière ligne de l'étoffe de sa jupe ou de son short, au-dessus de ses jambes nues (-1 : aucune). */
function finDeLetoffe(bas: Uint8ClampedArray, m: Uint8ClampedArray): number {
  for (let y = LH - 1; y > LIGNE - 90; y--) {
    let n = 0
    for (let k = y * LW; k < (y + 1) * LW; k++) if (bas[k * 4 + 3] > 128 && m[k * 4 + 2] >= 16 && m[k * 4 + 2] < 28) n++
    if (n > 20) return y
  }
  return -1
}

/** Des bottes qui montent sous sa jupe : ses jambes sont dedans, il ne reste que l'étoffe. */
function sansLesJambes(bas: Uint8ClampedArray, m: Uint8ClampedArray, fin: number) {
  for (let k = (LIGNE - 90) * LW; k < N; k++) {
    const z = m[k * 4 + 2]
    if (k >= (fin + 2) * LW) bas[k * 4 + 3] = 0
    else if (!(z >= 16 && z < 28)) bas[k * 4 + 3] *= 1 - borne(m[k * 4] / 128, 0, 1)
  }
}

/** Des chaussures sous un pantalon qui tombe dessus. Des bottes (`montantes`) : leur tige ne dépasse pas de la jambe, au-dessus de l'ourlet.
 *  Des basses : seulement entre les deux jambes, où leur bord faisait une pointe ; de l'autre côté, c'est leur vrai contour. */
function tigesCachees(pieds: Uint8ClampedArray, bas: Uint8ClampedArray, mil: number, montantes = true) {
  // le jour entre les deux jambes du pantalon n'est pas toujours au milieu des pieds
  let yb = LH - 1
  for (; yb > 0; yb--) { let n = 0; for (let x = 0; x < LW; x++) if (bas[(yb * LW + x) * 4 + 3] > 160) n++; if (n > 60) break }
  let m2 = mil, moins = Infinity
  for (let x = mil - 26; x <= mil + 26; x++) {
    let n = Math.abs(x - mil) * 0.01
    for (let y = yb - 70; y < yb - 3; y++) if (bas[(y * LW + x) * 4 + 3] > 100) n++
    if (n < moins) { moins = n; m2 = x }
  }
  for (const cote of [0, 1]) {
    const [a, b] = cote ? [m2, LW] : [0, m2]
    const P = (x: number, y: number) => (y * LW + x) * 4 + 3
    let fin = -1
    for (let y = LH - 1; y > 0 && fin < 0; y--) {
      let n = 0
      for (let x = a; x < b; x++) if (bas[P(x, y)] > 160) n++
      if (n > 40) fin = y
    }
    if (fin < 0) continue
    let bord = -1
    for (let y = 0; y < fin; y++) {
      let g = b, d = a
      for (let x = a; x < b; x++)
        if (bas[P(x, y)] > 160) {
          if (x < g) g = x
          d = x
        }
      // (entre ses deux bords, l'ourlet remonte sur le pied : la chaussure s'y voit)
      for (let x = a; x < b; x++) if ((x < g + 1 && (montantes || cote)) || (x > d - 1 && (montantes || !cote))) pieds[P(x, y)] = 0
      if (y === fin - 5) bord = cote ? g : d
    }
    if (montantes || bord < 0) continue
    // juste sous l'ourlet, son coin s'arrondit au lieu d'être coupé droit ; et pas un fil n'y reste debout
    for (let y = fin; y < Math.min(LH, fin + 14); y++) {
      for (let x = Math.max(a, bord - 40); x < Math.min(b, bord + 40); x++) {
        const dx = cote ? bord - x : x - bord
        if (dx > 0) pieds[P(x, y)] *= borne(y - (fin - 1 + Math.min(dx, 8) * 1.2) + 0.5, 0, 1)
      }
      for (let x = a, n = 0; x <= b; x++) {
        if (x < b && pieds[P(x, y)] > 20) { n++; continue }
        if (n && n < 6) for (let k = x - n; k < x; k++) pieds[P(k, y)] = 0
        n = 0
      }
    }
  }
}

/** Son haut trop long (tunique, robe, grenouillère) au-dessus d'un bas de la boutique : raccourci, avec un vrai ourlet. Plus bas,
 *  tout s'en va, sauf ce que `garde` retient (ses mains) : une dernière rangée oubliée faisait un fil en travers du jean. */
function raccourcir(haut: Uint8ClampedArray, garde: (k: number) => boolean, y0: number) {
  const y1 = Math.floor(y0) - 12
  const mains = new Uint8Array(LW * LH)
  for (let k = y1 * LW; k < LW * LH; k++)
    if (haut[k * 4 + 3] && garde(k)) for (const n of [-1, 0, 1]) mains[k + n] = mains[k + n * LW] = 1
  let g = LW, d = -1
  for (let x = 0; x < LW; x++) {
    const k = Math.round(y0) * LW + x
    if (haut[k * 4 + 3] > 128 && !mains[k]) {
      g = Math.min(g, x)
      d = Math.max(d, x)
    }
  }
  const c = (g + d) / 2, r = Math.max(1, (d - g) / 2)
  for (let y = y1; y < LH; y++)
    for (let x = 0; x < LW; x++) {
      const k = y * LW + x, i = k * 4
      if (!haut[i + 3] || mains[k]) continue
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

/** Entre son haut à elle (un gilet ouvert sur un tee-shirt court, un haut court) et la taille d'un bas de la boutique, on voyait
 *  le fond à travers elle : son tee-shirt, ou son ventre, continue jusque dessous. */
function jusquALaTaille(bas: Uint8ClampedArray, haut: Uint8ClampedArray) {
  const taille = new Int16Array(LW).fill(LH)
  let mini = LH
  for (let x = 0; x < LW; x++) {
    for (let y = 0; y < LH; y++)
      if (bas[(y * LW + x) * 4 + 3] > 128) {
        taille[x] = y
        break
      }
    mini = Math.min(mini, taille[x])
  }
  // (la ceinture seulement : plus bas, sur les côtés, c'est l'étoffe qui s'évase sous une main)
  const jours: [x: number, y1: number, y2: number][] = []
  const som = new Float32Array((LW + 1) * 4)
  for (let x = 0; x < LW; x++) {
    for (let q = 0; q < 4; q++) som[(x + 1) * 4 + q] = som[x * 4 + q]
    const y2 = taille[x]
    if (y2 > mini + 14) continue
    let y1 = y2
    while (y1 > y2 - 80 && haut[(y1 * LW + x) * 4 + 3] <= 200) y1--
    if (y1 === y2 || y1 === y2 - 80) continue
    jours.push([x, y1, y2])
    // (un peu au-dessus de son bord, plus sombre)
    for (let y = y1 - 11; y < y1 - 4; y++) {
      const i = (y * LW + x) * 4
      if (haut[i + 3] < 200) continue
      for (let q = 0; q < 3; q++) som[(x + 1) * 4 + q] += haut[i + q]
      som[(x + 1) * 4 + 3]++
    }
  }
  for (const [x, y1, y2] of jours) {
    const a = Math.max(0, x - 9) * 4, b = Math.min(LW, x + 10) * 4, n = som[b + 3] - som[a + 3]
    if (!n) continue
    for (let y = y1 - 3; y < y2 + 5; y++) {
      const i = (y * LW + x) * 4, al = bas[i + 3] / 255
      // à l'ombre de ce qui est par-dessus, de plus en plus vers la ceinture
      const o = 0.97 - 0.09 * borne((y - y1) / Math.max(6, y2 - y1), 0, 1)
      for (let q = 0; q < 3; q++) bas[i + q] = bas[i + q] * al + ((som[b + q] - som[a + q]) / n) * o * (1 - al)
      bas[i + 3] = 255
    }
  }
}

// ───────── le rendu ─────────

/** À changer quand on refait les figurines, les habits ou le rendu : les images gardées sur l'appareil sont refaites. */
const VERSION = '6'
/** Une seule figurine reprise : la sienne se refait, sans refaire celles de tout le monde. */
const REFAITES: Record<string, string> = { fi7: '-2' }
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
  const chapeau = porteA(look, 'T'), couvre = DEPASSENT[chapeau]?.includes(p.id) ? `|${chapeau}` : ''
  if (!t && !x && !y && !nez && !bouche && !couvre && !porte.some(Boolean)) return ''
  return `${p.id}${REFAITES[p.id] ?? ''}.${t}.${x}.${y}.${nez}${bouche}|${porte.join(',')}${couvre}`
}

// ───────── les cheveux sous un chapeau ─────────

/** Les figurines dont les cheveux dépassent vraiment d'un chapeau (mesuré sur les 105) : elles seules se redessinent avec lui ; sur les
 *  autres, il se pose par-dessus, tout de suite. */
const DEPASSENT: Record<string, string[]> = {
  bonnet: 'b3 b4 f06 f13 f14 fi9 ga1 ga2 ga3 ga4 gf1 gf5 gf6 gi1 gi2 gi3 gi4 h01 h03 h04 h10'.split(' '),
  casquette: 'b2 b3 b4 b8 f01 f02 f03 f07 f08 fa6 ga1 ga2 ga3 ga4 ga5 ga6 ga7 gf1 gf5 gf6 gi1 gi2 gi3 gi4 gi6 gi8 gi9 h01 h03 h04 h07 h10 h13 h14 h15'.split(' '),
}
/** Des mèches dépassaient au-dessus du bonnet, à côté de la casquette (la planche de contrôle du 28 déc. : cheveux en épis, coupe au
 *  carré, foulard) : tout ce qui est plus haut que le chapeau, colonne par colonne, s'efface ; à côté de lui, ce qui est plus haut que
 *  son bord. Une vraie masse de cheveux (une coupe afro, deux chignons, une queue-de-cheval) reste : coupée net, elle ferait faux. */
async function sousLeChapeau(calques: Uint8ClampedArray[], p: Perso, look: Look): Promise<void> {
  const acc = porteA(look, 'T'), pl = DEPASSENT[acc]?.includes(p.id) ? accPlace(p, acc) : null
  if (!pl) return
  const im = await charger(`./art/persos/acc-${acc}.webp`).catch(() => null)
  if (!im) return
  const w = Math.round(pl.w * LW), h = Math.round(((pl.w * pl.ar) / (CH / CW)) * LH), x0 = Math.round((pl.x - pl.w / 2) * LW), y0 = Math.round(accTop(pl) * LH)
  const { ctx } = toile(w, h)
  ctx.drawImage(im, 0, 0, w, h)
  const c = ctx.getImageData(0, 0, w, h).data
  const haut = new Int32Array(LW).fill(-1)
  for (let x = Math.max(0, x0); x < Math.min(LW, x0 + w); x++) for (let y = 0; y < h; y++) if (c[(y * w + x - x0) * 4 + 3] > 128) { haut[x] = y0 + y; break }
  const g = haut.findIndex((y) => y >= 0)
  if (g < 0) return
  let dr = LW - 1
  while (haut[dr] < 0) dr--
  haut.fill(haut[g], 0, g)
  haut.fill(haut[dr], dr + 1)
  // la plus large mèche qui dépasse à côté du chapeau, à la hauteur de son bord
  const large = (de: number, pas: number) => { const y = haut[de]; let n = 0; for (let x = de; x >= 0 && x < LW; x += pas) if (y >= 0 && y < LH && calques.some((d) => d[(y * LW + x) * 4 + 3] > 128)) n = Math.abs(x - de); return n }
  if (large(g, -1) > MECHE || large(dr, 1) > MECHE) return
  for (const d of calques) for (let x = 0; x < LW; x++) for (let y = 0; y < Math.min(LH, haut[x] + 3); y++) {
    const k = (y * LW + x) * 4 + 3
    // (les deux dernières lignes s'effacent doucement, sous le bord du chapeau)
    if (d[k]) d[k] = y < haut[x] ? 0 : Math.round((d[k] * (y - haut[x] + 1)) / 4)
  }
}
/** Au-delà (en points, sur 600), ce n'est plus une mèche. */
const MECHE = 14
export const habillePret = (look: Look) => fait.get(cleHabille(look))

const sansVisage = new Map<string, string>()
export const sansVisagePret = (look: Look) => sansVisage.get(`${persoOf(look).id}|${cleHabille(look)}`)
/** La même figurine, sans ses yeux ni sa bouche : sa peau en vraie feutrine à leur place (scripts/visages_fermes.py), de la couleur
 *  qu'on lui a choisie. Les attentions y dessinent des yeux fermés, un bisou (lib/posesGestes.tsx). */
export async function habillerSansVisage(look: Look): Promise<string> {
  const p = persoOf(look), src = await habiller(look), ou = FERMES[p.id]
  if (!ou) return src
  const [im, pe] = await Promise.all([charger(src), charger(`./art/persos/hd/${p.id}-f.webp`)])
  const { cv, ctx } = toile(LW, LH), m = toile(pe.width, pe.height)
  ctx.drawImage(im, 0, 0, LW, LH)
  m.ctx.drawImage(pe, 0, 0)
  const { de, vers } = peauDe(p, look)
  if (de !== vers) {
    const z = m.ctx.getImageData(0, 0, pe.width, pe.height)
    // (la monture de Mamie passe devant : elle garde sa couleur)
    const o = z.data.slice()
    teindrePeau(z.data, (k) => { const [La, A, B] = rgb2lab(o[k * 4], o[k * 4 + 1], o[k * 4 + 2]); return 255 * borne(p.id === 'gf2' ? (La - de[0] + 15) / 4 : (36 - Math.hypot(La - de[0], A - de[1], B - de[2])) / 10, 0, 1) }, pe.width * pe.height, de, vers, o)
    m.ctx.putImageData(z, 0, 0)
  }
  ctx.drawImage(m.cv, ou[0], ou[1])
  const u = cv.toDataURL('image/png')
  // (on n'en garde que quelques-unes : une photo suffit, les poses sont ensuite rangées)
  if (sansVisage.size > 3) sansVisage.delete([...sansVisage.keys()][0])
  sansVisage.set(`${p.id}|${cleHabille(look)}`, u)
  return u
}

/** Sous son menton : là où le corps commence à faire de l'ombre sur les cheveux (le visage, lui, n'en fait pas). */
function sousLeMenton(masque: Uint8ClampedArray) {
  let bas = 0
  for (let i = 0; i < masque.length; i += 4) if (masque[i + 2] >= 110 && masque[i + 2] < 230) bas = Math.max(bas, (i >> 2) / LW | 0)
  return Math.round((bas || LH * 0.35) + 26)
}

/** Des cheveux noirs passés au blond : leurs creux, presque noirs, n'ont plus de relief à donner, et le derrière du cou
 *  devenait un aplat clair. On remet l'ombre que le corps fait sur eux (tout près du cou et des épaules), d'autant plus que la
 *  nouvelle couleur est claire. `corps` : où l'on voit son cou et ce qu'elle porte (l'habit de la boutique, s'il y en a un :
 *  l'ombre de l'ancien dessinait des épaules fantômes). Une tresse posée sur le pull, elle, est au soleil. */
function ombrer(d: Uint8ClampedArray, clarte: number, teints: Uint8Array, masque: Uint8ClampedArray, corps: (k: number) => boolean) {
  const force = borne((clarte - 18) / 45, 0, 1) * 0.56
  const ombre = new Uint8ClampedArray(N * 4), devant = new Uint8ClampedArray(N * 4), cheveux = new Uint8ClampedArray(N * 4)
  for (let k = sousLeMenton(masque) * LW; k < N; k++) if (corps(k)) ombre[k * 4 + 3] = 255
  // (de derrière à devant les épaules, une tresse passe en douceur)
  let tresse = false
  for (let i = 0; i < ombre.length; i += 4) {
    if (masque[i + 1] <= 90) continue
    cheveux[i + 3] = 255
    if (masque[i + 2] && masque[i + 2] < Z_HAUT) { devant[i + 3] = (masque[i + 2] * 255) / 9; tresse = true }
  }
  const pres = flou(ombre, 30), dv = tresse ? flou(devant, 14) : null, ch = tresse ? flou(cheveux, 14) : null
  for (let k = 0; k < N; k++) {
    const i = k * 4
    if (!teints[k] || !d[i + 3]) continue
    const x = k % LW, y = (k / LW) | 0
    const f = 1 - force * (teints[k] / 255) * (dv ? 1 - borne(dv(x, y) / Math.max(0.05, ch!(x, y)), 0, 1) : 1) * doux(borne(pres(x, y) * 1.7, 0, 1))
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

/** La couleur choisie pour ses cheveux (ou son voile), et ce qu'il faut pour les teindre ; rien : ce sont les siens. */
function teintureDe(p: Perso, look: Look) {
  const v = VISAGES[p.id]
  const x = v.ha ? look.x ?? 0 : 0
  const t = x ? (p.c === 'voile' ? VOILES : CHEVEUX)[x - 1] : undefined
  if (!t || !v.ha) return null
  return { t, o: { vers: t.lab, ombre: t.ombre, reflet: t.reflet, racine: p.c === 'voile' ? 0.2 : t.racine, cheveux: v.ha, ySep: Math.round(((v.e[1] + v.e[3]) / 2) * LH + (v.e[2] - v.e[0]) * LW * 0.25), ech: 2 } }
}

/** Ses cheveux ont-ils besoin de l'ombre du corps ? (Un voile, lui, est posé sur les épaules : rien ne lui en fait.) */
const aOmbrer = (p: Perso, t: NonNullable<ReturnType<typeof teintureDe>>) => p.c !== 'voile' && t.t.lab[0] > t.o.cheveux[0] + 6

/** Teindre un calque de la figurine : sa peau, ses cheveux (ou son voile), ses yeux, ses sourcils. `lu` : le relief de toute sa
 *  chevelure, quand elle est en deux calques. Renvoie ce qui a été teint, pour l'ombre que le corps y fait (`ombrer`). */
function coloris(d: Uint8ClampedArray, m: Uint8ClampedArray, p: Perso, look: Look, tete: boolean, lu?: Relief | null): Uint8Array | null {
  const { de, vers } = peauDe(p, look)
  const y = look.y ?? 0
  const teinte = tete ? teintureDe(p, look) : null
  const hT = teinte?.t.lab ?? null
  const eT = y && tete ? YEUX[y - 1]?.lab : null
  // chacun se lit dans l'image d'origine : des cheveux teints sur une peau déjà changée prenaient l'ombre d'une joue pour des
  // mèches, et la marquaient d'une ligne
  const peau = de !== vers
  const avant = peau || teinte ? d.slice() : null
  const teints = teinte ? teindreCheveux(d, m, LW, LH, teinte.o, lu ?? undefined) : null
  if (avant && peau) {
    if (tete) lueurDeLaPeau(d, avant, m, LW, LH, de, vers)
    // (seulement là où il n'y a qu'elle : ses bords se refont après, avec les nouvelles couleurs de ce qui la touche)
    teindrePeau(d, (k) => (m[k * 4] > 246 ? 255 : 0), N, de, vers, avant)
  }
  if (hT || eT) regard(d, m, p, hT, eT, teinte?.t)
  if (avant) {
    if (peau && vers[0] < 45) sourcilsFonces(d, m, vers)
    remelanger(d, avant, m, LW, LH, de, peau ? nouvellePeau(de, vers) : null, peau ? (Math.abs(vers[0] - de[0]) + Math.hypot(vers[1] - de[1], vers[2] - de[2])) / 30 : 1)
    bordsDePeau(d, avant, m, LW, LH)
  }
  return teints
}

/** Sur une peau foncée, des sourcils plus clairs qu'elle ressortaient comme deux traits de craie : ils restent plus sombres. */
function sourcilsFonces(d: Uint8ClampedArray, m: Uint8ClampedArray, peau: Lab) {
  const haut = peau[0] * 0.66
  // ceux d'un papi, gris ou blancs, vont avec ses cheveux : ils restent comme ils sont
  let n0 = 0, l0 = 0, a0 = 0, b0 = 0
  for (let i = 0; i < d.length; i += 4) {
    // (leur cœur : sur leur bord, la peau se mêle à leur couleur)
    if (m[i + 2] < 60 || m[i + 2] >= 110 || m[i] > 5 || !d[i + 3]) continue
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
      // (des cheveux roses, ou un voile, ne changent rien aux sourcils)
      if (teinte!.vive || p.c === 'voile') continue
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

/** Sous son menton, ses cheveux tombent DERRIÈRE ses épaules : dans la figurine, c'est son habit qui passe devant eux. Sur un haut
 *  de la boutique, le calque de la tête les remettait devant, découpés à la forme de l'ancien : l'ourlet d'un tee-shirt dessinait
 *  une marche sur la manche d'un polo. Ils rejoignent donc ceux du fond (`fond` ; scripts/banc/decoupes/cheveux_fonds.py). Pas une tresse
 *  posée sur l'épaule (`B` du masque), ni une barbe, ni un voile : eux sont bien devant. Renvoie le masque du fond ; `deux` retient
 *  les pixels qui sont dans les deux calques (voir derriereLeCol). */
function derriere(fond: Uint8ClampedArray, tete: Uint8ClampedArray, m: Uint8ClampedArray, p: Perso, cx: number, chin: number, deux: Uint8Array) {
  const o = cheveuxPartout(fond)
  if (p.c === 'voile') return o
  // une tresse, ou une barbe au milieu de cheveux longs : le masque dit ce qui est devant
  let tresse = false
  for (let i = 0; i < m.length && !tresse; i += 4) tresse = m[i + 1] > 90 && m[i + 2] > 0 && m[i + 2] < Z_HAUT
  if (p.b && !tresse) return o // (cheveux courts : ce qui descend si bas est sa barbe)
  const y0 = Math.round(chin) - 10
  for (let y = y0 - 60; y < LIGNE; y++)
    for (let x = 0; x < LW; x++) {
      const i = (y * LW + x) * 4, a = tete[i + 3]
      if (!a) continue
      // des cheveux (sans tresse), ou une perle à leur bout ; contre la joue, un pixel surtout de peau reste devant
      const cote = Math.abs(x - cx) > 58, perle = m[i + 2] === Z_BIJOU && !tresse
      const meche = m[i + 1] > 5 && (!m[i + 2] || m[i + 2] >= Z_HAUT)
      if (!perle && !meche) continue
      const cache = y >= y0 + (cote ? 12 : 0)
      if (!cache) deux[i / 4] = 1
      if (!perle && m[i] >= 100 && !(cote && y > y0 + 12)) continue
      // (contre le cou, dès le menton ; sur les côtés, un peu plus bas : les deux calques se recouvrent, et bougent ensemble)
      const fa = a / 255, fb = (fond[i + 3] / 255) * (1 - fa), t = fa + fb
      for (let c = 0; c < 3; c++) fond[i + c] = (tete[i + c] * fa + fond[i + c] * fb) / t
      fond[i + 3] = t * 255
      for (let c = 0; c < 4; c++) o[i + c] = perle ? m[i + c] : c === 1 ? 255 : 0
      if (cache) tete[i + 3] = 0
    }
  return o
}

/** Un col qui monte plus haut que le menton (une capuche, une fourrure, un col roulé) passe devant ses cheveux longs, et c'est son
 *  bord à lui qu'on voit : coupés à hauteur du menton, ils lui faisaient un sommet tout plat. Ceux qu'il cache restent dans le fond,
 *  qui bouge avec la tête ; au bord de la joue, un pixel garde sa part de peau. `sauf` : la peau du cou, qui ne cache rien. */
function derriereLeCol(tete: Uint8ClampedArray, m: Uint8ClampedArray, deux: Uint8Array, col: Uint8ClampedArray, sauf?: (k: number) => boolean) {
  for (let k = 0; k < N; k++) {
    const i = k * 4, a = col[i + 3]
    if (!deux[k] || !a || sauf?.(k)) continue
    const s = m[i] + m[i + 1], peau = s ? m[i] / s : 0
    tete[i + 3] *= 1 - (a / 255) * (1 - peau)
  }
}

/** Pour chaque pixel, le plus proche de ceux que `est` retient (son indice ; -1 : aucun). Deux passes, à un pixel près. */
function plusProches(est: (k: number) => boolean): Int32Array {
  const o = new Int32Array(N).fill(-1)
  for (let k = 0; k < N; k++) if (est(k)) o[k] = k
  const d2 = (k: number, x: number, y: number) => { const u = (k % LW) - x, v = ((k / LW) | 0) - y; return u * u + v * v }
  const passe = (sens: 1 | -1) => {
    const V = [[-sens, 0], [0, -sens], [-1, -sens], [1, -sens]] as const
    for (let q = 0; q < N; q++) {
      const k = sens > 0 ? q : N - 1 - q, x = k % LW, y = (k / LW) | 0
      let m = o[k], d = m < 0 ? Infinity : d2(m, x, y)
      if (!d) continue
      for (const [i, j] of V) {
        const u = x + i, v = y + j
        if (u < 0 || v < 0 || u >= LW || v >= LH) continue
        const c = o[v * LW + u]
        if (c < 0) continue
        const e = d2(c, x, y)
        if (e < d) { d = e; m = c }
      }
      o[k] = m
    }
  }
  passe(1)
  passe(-1)
  return o
}
/** Sous la coiffure, son haut (et la peau de ses bras) continue de quelques pixels ; le masque, lui,
 *  y voit des cheveux. Là, chaque pixel vaut le plus proche de ceux qu'on voit : une peau changée de teinte l'est jusqu'au bout. */
function masqueDuHaut(m: Uint8ClampedArray, haut: Uint8ClampedArray): Uint8ClampedArray {
  const cache = (k: number) => m[k * 4 + 1] > 5 && haut[k * 4 + 3] > 0
  let n = 0
  for (let k = 0; k < N; k++) if (cache(k)) n++
  if (!n) return m
  const pres = plusProches((k) => haut[k * 4 + 3] > 120 && m[k * 4 + 1] <= 5)
  const o = m.slice()
  for (let k = 0; k < N; k++) {
    if (!cache(k) || pres[k] < 0) continue
    o[k * 4] = m[pres[k] * 4]
    o[k * 4 + 1] = 0
    o[k * 4 + 2] = m[pres[k] * 4 + 2]
  }
  return o
}

/** Le masque d'un calque qui n'a que des cheveux (pour les teindre comme les autres). */
function cheveuxPartout(d: Uint8ClampedArray) {
  const o = new Uint8ClampedArray(d.length)
  for (let i = 0; i < o.length; i += 4) if (d[i + 3]) o[i + 1] = 255
  return o
}

/** Le masque du calque de la tête : contre un habit, un pixel est à moitié des cheveux dans la figurine entière ; ici, où ils sont
 *  découpés, il n'y a plus qu'eux. (Contre une monture ou une perle, qui reste, il garde sa part.) */
function masqueDeLaTete(m: Uint8ClampedArray, tete: Uint8ClampedArray) {
  const o = m.slice()
  for (let i = 0; i < o.length; i += 4) {
    const c = m[i + 1], s = c + m[i]
    if (c < 6 || s > 250 || !tete[i + 3] || m[i + 2] >= Z_BIJOU) continue
    o[i] = (m[i] * 255) / s
    o[i + 1] = (c * 255) / s
  }
  return o
}

/** Le relief de toute sa chevelure, lue d'un coup : celle de devant posée sur celle qui passe derrière ses épaules. Teintes
 *  chacune de son côté, on voyait un carré plus sombre derrière le cou. */
function reliefEntier(tete: Uint8ClampedArray, m: Uint8ClampedArray, fond: Uint8ClampedArray, mf: Uint8ClampedArray, p: Perso, look: Look): Relief | null {
  const t = teintureDe(p, look)
  if (!t) return null
  const d = fond.slice(), q = mf.slice()
  for (let i = 0; i < d.length; i += 4) {
    if (tete[i + 3] < 128) continue
    for (let c = 0; c < 4; c++) { d[i + c] = tete[i + c]; q[i + c] = m[i + c] }
  }
  return reliefDe(d, q, LW, LH, t.o)
}

/** Effacer son nez ou sa bouche (pour en dessiner d'autres : voir FaceExtras). */
async function sansTraits(d: Uint8ClampedArray, m: Uint8ClampedArray, p: Perso, look: Look) {
  const v = VISAGES[p.id]
  const nez = v.bouche && (look.n ?? 0) > 0, bouche = v.bouche && (look.u ?? 0) > 0
  if (!nez && !bouche) return
  const im = await charger(base(p, '-v')).catch(() => null)
  if (!im) return
  const [px, py] = [v.p[0] * 2, v.p[1] * 2]
  const w = im.naturalWidth || im.width, h = im.naturalHeight || im.height // (dans l’atelier, une image n’a que `width` : un nez ou une bouche changés y échouaient, et la page les refaisait elle-même)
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

/** L'atelier, quand il est ouvert (la page l'installe : atelier.ts) : l'écran reste libre pendant qu'il coud. */
export const atelier: {
  /** `avance` : on ne l'a pas encore demandée (voir `prevoir`) */
  tenue?: (look: Look, avance: boolean) => Promise<Blob>
  /** la tenue qu'on attend devant la glace (sa clé) : elle passe devant toutes les autres */
  voulue?: string
} = {}
/** Dans l'atelier : la figurine habillée, en image, et déjà gardée sur l'appareil (sauf une qui n'est que prévue). */
export const coudre = (look: Look, garder = true) => rendre(persoOf(look), look, cleHabille(look), garder)

/** Pendant qu'on choisit, les tenues d'à côté (les autres teints, les autres couleurs de cheveux) se cousent d'avance, une à la fois,
 *  quand l'atelier n'a rien d'autre à faire : au toucher, elles sont déjà là (Elisa, 27 déc. : « très lent sur cette partie de
 *  personnalisation »). Rend de quoi s'arrêter. Sans atelier (un vieil iPhone), rien. */
export function prevoir(looks: Look[]): () => void {
  let fini = false
  void (async () => {
    for (const look of looks) {
      if (fini || !atelier.tenue) return
      if (cleHabille(look) && !habillePret(look)) await habiller(look, true).catch(() => '')
    }
  })()
  return () => { fini = true }
}

export function habiller(look: Look, avance = false): Promise<string> {
  const p = persoOf(look)
  const cle = cleHabille(look)
  if (!cle) return Promise.resolve(figurineHD(p))
  const hit = encours.get(cle)
  if (hit) return hit
  const job = lireTenue(`${VERSION}/${cle}`).then(async (u) => {
    if (u) return u
    const image = await atelier.tenue?.(look, avance).catch(() => null)
    const faite = image ?? (avance ? null : await tour(() => rendre(p, look, cle)))
    if (!faite) throw new Error('image')
    return URL.createObjectURL(faite)
  }).then((u) => {
    fait.set(cle, u)
    return u
  })
  encours.set(cle, job)
  job.catch(() => encours.delete(cle))
  return job
}

async function rendre(p: Perso, look: Look, cle: string, garder = true): Promise<Blob | null> {
  const h = porteDe(look)
  const { cv, ctx } = toile(LW, LH)
  const sortie = async (o: Uint8ClampedArray) => {
    const id = ctx.createImageData(LW, LH)
    id.data.set(o)
    ctx.putImageData(id, 0, 0)
    const bl = await enImage(cv)
    if (bl && garder) void garderTenue(`${VERSION}/${cle}`, bl)
    return bl
  }
  // rien de la boutique sur le corps : la figurine entière, à ses couleurs
  if (![h.haut, h.robe, h.veste, h.bas, h.pieds, h.cou].some(Boolean)) {
    const masque = pixels(await charger(base(p, '-m')), 0, 0, LW, LH)
    const d = pixels(await charger(base(p)), 0, 0, LW, LH)
    await sansTraits(d, masque, p, look)
    const teints = coloris(d, masque, p, look, true), t = teintureDe(p, look)
    if (t && teints && aOmbrer(p, t)) ombrer(d, t.t.lab[0], teints, masque, (k) => {
      const i = k * 4
      return masque[i + 1] < 90 && (masque[i] > 128 || (masque[i + 2] >= Z_HAUT && masque[i + 2] < Z_BIJOU))
    })
    await sousLeChapeau([d], p, look)
    return sortie(d)
  }
  const c = await calquesDe(p, look)
  // (la marionnette de cette tenue suit souvent : elle les reprend. Seul `fond` change ici.)
  if (!DANS_LA_PAGE) souvenirs.calques = [cle, { ...c, fond: c.fond.slice() }]

  // l'assemblage
  const o = new Uint8ClampedArray(N * 4)
  if (c.jambes) composer(o, c.jambes)
  if (!c.bottesDevant) composer(o, c.pieds, c.jambes ? { dy: 2, r: 6, force: 0.25 } : undefined)
  if (c.bas) composer(o, c.bas, { dy: 5, r: 8, force: c.mien.bas ? 0 : 0.3 })
  if (c.bottesDevant) composer(o, c.pieds, c.mien.pieds ? undefined : { dy: -2, r: 6, force: 0.3 })
  composer(o, c.haut, { dy: 6, r: 10, force: c.mien.haut && c.mien.bas ? 0 : 0.34 })
  await souffler()
  if (c.veste) composer(o, c.veste, { dy: 5, r: 10, force: 0.36 })
  if (c.cou) composer(o, c.cou, { dy: 6, r: 10, force: 0.36 })
  composer(o, c.tete, { dy: 7, r: 12, force: c.ombreTete })
  // ses cheveux derrière les épaules, tout au fond : ce qu'elle porte n'y fait pas d'ombre de plus (ils ont déjà la leur, et on
  // voyait leur bord ; la marionnette non plus n'en fait pas)
  composer(c.fond, o)
  return sortie(c.fond)
}

/** Une figurine et sa tenue, calque par calque (600x880 chacun), de l'arrière vers l'avant. `rendre` les assemble en une
 *  seule image ; la marionnette (marionnettes.ts) les découpe pour les faire bouger. */
export type Calques = {
  /** ses cheveux qui passent derrière ses épaules, sous un haut de la boutique */
  fond: Uint8ClampedArray
  jambes: Uint8ClampedArray | null
  pieds: Uint8ClampedArray
  bas: Uint8ClampedArray | null
  haut: Uint8ClampedArray
  veste: Uint8ClampedArray | null
  cou: Uint8ClampedArray | null
  tete: Uint8ClampedArray
  /** les chaussures par-dessus : des bottes sur un pantalon étroit, ou des jambes nues */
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

export async function calquesDe(p: Perso, look: Look): Promise<Calques> {
  const deja = souvenirs.calques
  souvenirs.calques = null
  if (deja && deja[0] === cleHabille(look)) return deja[1]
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
  // ses cheveux derrière les épaules, sous son propre haut aussi (il n'en garde pas une mèche) ; ils continuent derrière les
  // nouvelles épaules
  const fond = calque(3)
  fond.fill(0, LIGNE * LW * 4)
  const deux = new Uint8Array(N)
  const mf = h.robe || h.haut || h.veste ? derriere(fond, tete, masque, p, q.cx * LW, q.menton * LH, deux) : cheveuxPartout(fond)
  await sansTraits(tete, masque, p, look)
  const mt = masqueDeLaTete(masque, tete)
  const teinte = teintureDe(p, look)
  const traits = `${p.id}|${+((look.n ?? 0) > 0)}${+((look.u ?? 0) > 0)}`
  const cleRelief = `${traits}|${+!!(h.robe || h.haut || h.veste)}`
  const relief = !teinte ? null : souvenirs.relief?.[0] === cleRelief ? souvenirs.relief[1] : reliefEntier(tete, mt, fond, mf, p, look)
  if (teinte && !DANS_LA_PAGE) souvenirs.relief = [cleRelief, relief]
  const teints = coloris(tete, mt, p, look, true, relief)
  await souffler()
  const zone = (k: number) => masque[k * 4 + 2]
  const dessus = h.robe || h.haut
  const mien = { haut: !dessus, bas: !h.bas && !h.robe, pieds: !h.pieds }

  // le bas
  let bas: Uint8ClampedArray | null = null
  const bottomLarge = PANTALONS.includes(h.robe || h.bas)
  if (mien.bas) {
    // sous son propre haut (une veste seule), il n'est pas caché : le vrai, sans rien prolonger
    bas = calque(2)
    coloris(bas, JAMBES_NUES.includes(p.id) ? masqueDessous(masque, bas, (z) => z >= 34 && z < 46) : masque, p, look, false)
  } else if (h.bas) bas = (await habit(h.bas, q, vers)).d
  // le haut
  let haut: Uint8ClampedArray, peauHaut: (k: number) => boolean
  if (mien.haut) {
    haut = calque(1)
    const m1 = souvenirs.haut?.[0] === traits ? souvenirs.haut[1] : masqueDuHaut(masque, haut)
    if (!DANS_LA_PAGE) souvenirs.haut = [traits, m1]
    coloris(haut, m1, p, look, false)
    peauHaut = (k) => m1[k * 4] > 128
    if (h.bas && q.long) {
      // sa main (sous sa robe, son masque voit déjà la peau de ses jambes), et le bord de sa manche au-dessus d'elle
      const [lx, ly, rx, ry, l] = MAINS[p.id]
      const garde = (k: number) => {
        const x = k % LW, y = (k / LW) | 0
        return [[lx, ly], [rx, ry]].some(([hx, hy]) => {
          const dx = x - hx * LW, dy = y - hy * LH
          return peauHaut(k) ? Math.hypot(dx, dy) < l * 1.2 * LW : dy < 0 && Math.abs(dx) < l * 0.6 * LW
        })
      }
      raccourcir(haut, garde, (q.ourlet + 0.012) * LH)
    }
    if (h.bas && bas) jusquALaTaille(bas, haut)
  } else {
    const r = await habit(dessus, q, vers)
    haut = r.d
    peauHaut = (k) => (r.peau?.[k] ?? 0) > 100
    derriereLeCol(tete, masque, deux, haut, peauHaut)
  }
  await souffler()
  // la veste
  const veste = h.veste ? await habit(h.veste, q, vers) : null
  if (veste) {
    const cou = (q.menton + 0.12) * LH
    sousVeste(haut, peauHaut, bords(veste.d, veste.peau), q.cx * LW, cou)
    // son cou et son col : ceux de ce qu'on porte dessous
    if (veste.peau) for (let k = 0; k < cou * LW; k++) if (veste.peau[k] > 60) veste.d[k * 4 + 3] = 0
    // le fond de son col passe derrière le cou, d'un bord à l'autre : à côté d'un cou fin, on voyait le jour
    const dos = (await habit(h.veste, q, vers, true).catch(() => null))?.d
    if (dos) glisserDessous(haut, dos)
    for (const c of [dos, veste.d]) if (c) derriereLeCol(tete, masque, deux, c)
  }
  await souffler()
  // les chaussures et les jambes
  const pieds = mien.pieds ? calque(3) : await chaussures(h.pieds, p, q)
  if (mien.pieds) pieds.fill(0, 0, LIGNE * LW * 4)
  const masqueP = mien.pieds ? masqueDessous(masque, pieds, (z) => z >= 16 && z < 28) : masque
  if (mien.pieds) coloris(pieds, masqueP, p, look, false)
  const nues = !!h.robe || !!h.bas ? !bottomLarge : false
  let jambes: Uint8ClampedArray | null = null
  if (nues || !mien.pieds || bottomLarge) {
    jambes = (await habit('jambes', q, (jl ?? vers) as Lab)).d
    plusBas(jambes, 20)
    // seulement ce qui doit se voir : rien derrière son propre bas au-dessus des nouvelles chaussures, rien sous les siennes
    const ct = (TENUES[p.id]?.ct ?? 0.9) * LH
    if (bottomLarge) {
      // un pantalon court (le « tonneau ») s'arrête au-dessus de la chaussure : la cheville, juste derrière son ourlet ; sinon elle flotte
      const pantalon = h.robe ? haut : bas
      let fin = LH - 1
      for (; fin > 0; fin--) { let n = 0; for (let x = 0; x < LW; x++) if (pantalon![(fin * LW + x) * 4 + 3] > 160) n++; if (n > 60) break }
      jambes.fill(0, 0, Math.max(0, fin - 26) * LW * 4)
    } else if (!nues) {
      let y0 = 0
      while (y0 < LH && !pieds.subarray(y0 * LW * 4, (y0 + 1) * LW * 4).some((v, i) => i % 4 === 3 && v > 128)) y0++
      jambes.fill(0, 0, Math.min(LH, y0 + 8) * LW * 4)
    }
    const coin = dansLesChaussures(jambes, pieds, mil)
    if (mien.pieds) {
      jambes.fill(0, Math.min(LH, Math.max(coin + 14, Math.round(ct + 10))) * LW * 4)
      fondreLesChevilles(pieds, masqueP, jambes)
    }
  }
  // des babies : leur ouverture laisse voir le pied, plus large que la jambe (on voyait le jour de chaque côté)
  if (jambes && h.pieds === 'babies') piedDedans(jambes, pieds, mil)
  let bottesDevant = false
  const porteBas = h.robe && bottomLarge ? haut : bas
  // ses jambes nues à elle (ou son collant) : la chaussure, la sienne ou une autre, passe devant
  const nu = mien.bas && bas && JAMBES_NUES.includes(p.id) ? bas : null
  if (nu) {
    const jupe = COLLANTS.includes(p.id) ? -1 : finDeLetoffe(nu, masque)
    let y0 = LIGNE - 60
    while (y0 < LH && !(pieds[(y0 * LW + Math.round(CORPS[p.id][0] * LW)) * 4 + 3] > 128)) y0++
    if (!mien.pieds && jupe > y0 + 2) {
      sansLesJambes(nu, masque, jupe)
      // (rien des bottes à côté de l'étoffe, ni entre les deux jambes d'un short)
      for (let k = 0; k < (jupe - 2) * LW; k++) if (nu[k * 4 + 3] < 220) pieds[k * 4 + 3] = 0
      tigesCachees(pieds, nu, mil)
    } else {
      if (!mien.pieds && jupe < 0) dansLesChaussures(nu, pieds, mil)
      else if (!mien.pieds) sousLOurlet(nu, masque, pieds, mil, jupe)
      bottesDevant = true
    }
  } else if (MONTANTES.includes(h.pieds) && porteBas) {
    if (!bottomLarge && bas) bottesDevant = dansLesBottes(bas, pieds, mil)
    if (!bottesDevant) tigesCachees(pieds, porteBas, mil)
  } else if (bottomLarge && porteBas) tigesCachees(pieds, porteBas, mil, false)
  await souffler()

  // ses cheveux derrière ses épaules : la même teinture que ceux de devant, et l'ombre de ce qu'elle porte vraiment sur les deux
  if (teinte && relief) {
    const derriereEux = teindreCheveux(fond, mf, LW, LH, teinte.o, relief)
    if (aOmbrer(p, teinte)) {
      const v = veste?.d
      const corps = (k: number) => (haut[k * 4 + 3] > 128 || (v ? v[k * 4 + 3] > 128 : false)) && !(mt[k * 4 + 1] > 90 && tete[k * 4 + 3] > 128)
      ombrer(fond, teinte.t.lab[0], derriereEux, masque, corps)
      if (teints) ombrer(tete, teinte.t.lab[0], teints, masque, corps)
    }
  }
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
  await sousLeChapeau([tete, fond], p, look)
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
  return [`./art/tenue/${acc}.webp`, ...(c[4] ? [`./art/tenue/${acc}-p.webp`] : []), ...(placeDe(acc) === 'V' ? [`./art/tenue/${acc}-d.webp`] : []), base(p, '-m'), base(p, '-c')]
}

/** Où est son poignet gauche (x, y, largeur d'une main) quand un haut de la boutique a remplacé ses bras ; sinon null. */
export function poignetHabille(p: Perso, look: Look): [number, number, number] | null {
  const h = porteDe(look)
  if (!h.haut && !h.robe && !h.veste) return null
  const q = poseDe(p)
  // sa main dans l'habit du dessus (sous un pull, dans une robe ou un manteau, elle n'est pas au même endroit)
  const [g, d, t] = MAIN_GAUCHE[h.veste || h.robe || h.haut] ?? MAIN_GAUCHE.polo
  const py = ply + (t - MAIN_GAUCHE.polo[2]) / LH
  const y = q.menton + ((py - REP.menton) * (q.ourlet - q.menton)) / (REP.ourlet - REP.menton)
  return [
    q.cx + ((g + d) / 2 / LW - REP.cx) * q.sx,
    Math.min(y, py > REP.ourlet ? q.ourlet + ((py - REP.ourlet) * (q.pied - q.ourlet)) / (REP.pied - REP.ourlet) : y),
    ((d - g) / LW) * q.sx,
  ]
}
