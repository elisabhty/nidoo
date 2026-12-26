// Les mots d'une image, lus dans le téléphone par deux petits réseaux libres (PaddleOCR PP-OCRv6 « tiny », Apache 2.0) : le premier trouve
// les lignes d'écriture, le second lit leurs lettres. Tous les iPhone, le site aussi ; l'image ne va nulle part.
import { decoupe, plans, reduire, tourner, type Vue } from './pixels'
import type { Morceau } from './texte'

/** Faire passer des nombres dans un réseau. */
export type Reseau = (x: Float32Array, forme: number[]) => Promise<{ d: Float32Array; forme: number[] }>
export type Lettres = { lignes: Reseau; lettres: Reseau; alphabet: string }

type P = [number, number]
/** Le plus petit rectangle, droit ou penché, autour de points : son centre, ses deux axes et ses côtés. */
export function cadre(points: P[]): { c: P; u: P; l: number; h: number } | null {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  if (p.length < 3) return null
  const demi = (q: P[]) => { const r: P[] = []; for (const x of q) { while (r.length > 1 && (r[r.length - 1][0] - r[r.length - 2][0]) * (x[1] - r[r.length - 2][1]) - (r[r.length - 1][1] - r[r.length - 2][1]) * (x[0] - r[r.length - 2][0]) <= 0) r.pop(); r.push(x) } r.pop(); return r }
  const e = [...demi(p), ...demi([...p].reverse())]
  let mieux: { c: P; u: P; l: number; h: number } | null = null
  for (let i = 0; i < e.length; i++) {
    const [ax, ay] = e[i], [bx, by] = e[(i + 1) % e.length], n = Math.hypot(bx - ax, by - ay)
    if (!n) continue
    const u: P = [(bx - ax) / n, (by - ay) / n]
    let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity
    for (const [x, y] of e) { const a = x * u[0] + y * u[1], b = -x * u[1] + y * u[0]; if (a < a0) a0 = a; if (a > a1) a1 = a; if (b < b0) b0 = b; if (b > b1) b1 = b }
    const l = a1 - a0, h = b1 - b0
    if (!mieux || l * h < mieux.l * mieux.h) { const a = (a0 + a1) / 2, b = (b0 + b1) / 2; mieux = { c: [a * u[0] - b * u[1], a * u[1] + b * u[0]], u, l, h } }
  }
  if (!mieux) return null
  // la longueur suit la lecture : vers la droite, à moins de 45° de l'horizontale
  let { u, l, h } = mieux
  if (Math.abs(u[0]) < Math.abs(u[1])) { u = [-u[1], u[0]]; [l, h] = [h, l] }
  if (u[0] < 0) u = [-u[0], -u[1]]
  return { c: mieux.c, u, l, h }
}

type Boite = { hg: P; hd: P; bg: P; bd: P; l: number; h: number }
/** Les lignes d'écriture, sur la carte rendue par le premier réseau (la chance que chaque point soit de l'écriture). */
export function boites(carte: Float32Array, W: number, H: number, ex: number, ey: number): Boite[] {
  const plein = new Uint8Array(W * H)
  // (épaissi d'un point : les lettres d'une ligne se touchent)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (carte[y * W + x] > 0.3) { plein[y * W + x] = 1; if (x + 1 < W) plein[y * W + x + 1] = 1; if (y + 1 < H) { plein[(y + 1) * W + x] = 1; if (x + 1 < W) plein[(y + 1) * W + x + 1] = 1 } }
  const r: Boite[] = [], pile = new Int32Array(W * H)
  for (let d = 0; d < W * H; d++) {
    if (plein[d] !== 1) continue
    let n = 0
    const bords = new Map<number, [number, number]>()
    pile[n++] = d; plein[d] = 2
    while (n) {
      const k = pile[--n], y = (k / W) | 0, x = k - y * W, b = bords.get(y)
      if (!b) bords.set(y, [x, x]); else { if (x < b[0]) b[0] = x; if (x > b[1]) b[1] = x }
      for (let j = Math.max(0, y - 1); j <= Math.min(H - 1, y + 1); j++) for (let i = Math.max(0, x - 1); i <= Math.min(W - 1, x + 1); i++) if (plein[j * W + i] === 1) { plein[j * W + i] = 2; pile[n++] = j * W + i }
    }
    const c = cadre([...bords].flatMap(([y, [a, b]]) => (a === b ? [[a, y] as P] : [[a, y] as P, [b, y] as P])))
    if (!c || Math.min(c.l, c.h) < 3) continue
    // assez sûr de lui, en moyenne, dans ce rectangle
    const [ux, uy] = c.u, coin = (a: number, b: number): P => [c.c[0] + a * ux - b * uy, c.c[1] + a * uy + b * ux]
    let s = 0, m = 0
    for (let b = -c.h / 2; b <= c.h / 2; b++) for (let a = -c.l / 2; a <= c.l / 2; a++) { const [x, y] = coin(a, b), i = Math.round(x), j = Math.round(y); if (i >= 0 && j >= 0 && i < W && j < H) { s += carte[j * W + i]; m++ } }
    if (!m || s / m < 0.5) continue
    // le réseau dessine le cœur des lignes : on rend aux lettres leurs jambes et leurs accents
    const e = (c.l * c.h * 1.6) / (2 * (c.l + c.h)), l = c.l / 2 + e, h = c.h / 2 + e
    const pt = (a: number, b: number): P => { const [x, y] = coin(a, b); return [Math.min(W, Math.max(0, x)) * ex, Math.min(H, Math.max(0, y)) * ey] }
    const q = { hg: pt(-l, -h), hd: pt(l, -h), bg: pt(-l, h), bd: pt(l, h) }
    r.push({ ...q, l: Math.hypot(q.hd[0] - q.hg[0], q.hd[1] - q.hg[1]), h: Math.hypot(q.bg[0] - q.hg[0], q.bg[1] - q.hg[1]) })
  }
  return r.filter((b) => b.l > 3 && b.h > 3)
}

/** Une ligne découpée → ses lettres, et combien le réseau en est sûr (0 à 1). */
async function lireLigne(o: Lettres, v: Vue, b: Boite): Promise<{ t: string; sur: number }> {
  const debout = b.h > b.l * 1.5, [l, h] = debout ? [b.h, b.l] : [b.l, b.h]
  const w = Math.max(16, Math.min(2400, Math.ceil((48 * l) / h)))
  const morceau = debout ? decoupe(v, b.hd, b.bd, b.hg, w, 48) : decoupe(v, b.hg, b.hd, b.bg, w, 48), W = Math.max(320, w)
  const x = new Float32Array(W * 48 * 3), y = plans(morceau, [127.5, 127.5, 127.5], [127.5, 127.5, 127.5], true)
  for (let c = 0; c < 3; c++) for (let j = 0; j < 48; j++) x.set(y.subarray((c * 48 + j) * w, (c * 48 + j + 1) * w), (c * 48 + j) * W)
  const { d, forme } = await o.lettres(x, [1, 3, 48, W]), [, n, k] = forme
  let t = '', s = 0, m = 0, avant = 0
  for (let i = 0; i < n; i++) {
    let q = 0
    for (let c = 1; c < k; c++) if (d[i * k + c] > d[i * k + q]) q = c
    if (q && q !== avant) (t += q === k - 1 ? ' ' : o.alphabet[q - 1]), (s += d[i * k + q]), m++
    avant = q
  }
  return { t: t.replace(/\s+/g, ' ').trim(), sur: m ? s / m : 0 }
}

async function lignesDImage(o: Lettres, v: Vue): Promise<Boite[]> {
  const e = Math.min(1, 1280 / Math.max(v.w, v.h)), W = Math.max(32, Math.round((v.w * e) / 32) * 32), H = Math.max(32, Math.round((v.h * e) / 32) * 32)
  const { d } = await o.lignes(plans(reduire(v, W, H), [127.5, 127.5, 127.5], [127.5, 127.5, 127.5], true), [1, 3, H, W])
  return boites(d, W, H, v.w / W, v.h / H)
}

/** Les mots d'une image et leur place. Une feuille photographiée couchée ou à l'envers est remise droite (`vue` : celle qu'on a lue). */
export async function lireMots(o: Lettres, image: Vue, page = 0): Promise<{ mots: Morceau[]; vue: Vue }> {
  let vue = image, l = await lignesDImage(o, vue)
  const longues = l.filter((b) => Math.max(b.l, b.h) > 2.5 * Math.min(b.l, b.h)), couchee = longues.length > 2 && longues.filter((b) => b.h > b.l).length > longues.length * 0.6
  if (couchee) (vue = tourner(image, 1)), (l = await lignesDImage(o, vue))
  // dans quel sens ? les plus longues lignes le disent
  const essai = async (v: Vue, q: Boite[]) => { const r = [...q].sort((a, b) => b.l - a.l).slice(1, 5); let s = 0; for (const b of r) s += (await lireLigne(o, v, b)).sur; return s / (r.length || 1) }
  if (l.length > 2 && (couchee || (await essai(vue, l)) < 0.72)) {
    const autre = tourner(vue, 2), q = await lignesDImage(o, autre)
    if ((await essai(autre, q)) > (await essai(vue, l)) + 0.05) (vue = autre), (l = q)
  }
  const mots: Morceau[] = []
  for (const b of l.slice(0, 260)) {
    const { t, sur } = await lireLigne(o, vue, b)
    if (!t || sur < 0.45) continue
    const x = Math.min(b.hg[0], b.bg[0])
    mots.push({ t, x, y: (b.hg[1] + b.hd[1] + b.bg[1] + b.bd[1]) / 4, w: Math.max(b.hd[0], b.bd[0]) - x, h: b.h * 0.8, a: (b.hd[1] - b.hg[1]) / Math.max(1, b.hd[0] - b.hg[0]), page })
  }
  return { mots, vue }
}
