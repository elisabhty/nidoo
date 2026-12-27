// Le grain de beauté d'une photo (Elisa, 27 déc. 2026 : « le grain de beauté à détecter sur les photos mises par les users pour le
// mettre sur les perso »). Le visage est redressé d'après ses yeux ; on y cherche une petite tache ronde, brune, seule sur la peau. Un
// bouton est rouge, une ride est un trait, un poil aussi, des taches de rousseur sont nombreuses : rien de tout ça ne compte. Dans le
// doute, rien : mieux vaut l'ajouter soi-même que d'en porter un qu'on n'a pas. Tout se calcule dans le téléphone.
import { decoupe, type Vue } from './pixels'
import { lab } from './visage'

type Point = [number, number]
/** Où il est : `u` en écarts entre les yeux, depuis leur milieu (négatif : à gauche de l'image) ; `w` de 0 (les yeux) à 1 (la bouche). */
export type Grain = { u: number; w: number }
export type Tache = Grain & { c: number; note: number; r: number }

/** un écart entre les yeux = 72 points ; le visage redressé va de -1,15 à 1,15 en largeur, de -0,8 à 2 en hauteur */
const K = 72, X0 = 1.15, Y0 = 0.8, W = Math.round(2 * X0 * K), H = Math.round((Y0 + 2) * K)

function flou(s: Float32Array, e: number): Float32Array {
  const r = Math.ceil(e * 2.6), n = new Float32Array(2 * r + 1)
  let z = 0
  for (let i = -r; i <= r; i++) z += n[i + r] = Math.exp((-i * i) / (2 * e * e))
  const t = new Float32Array(W * H), o = new Float32Array(W * H)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let a = 0
    for (let i = -r; i <= r; i++) a += n[i + r] * s[y * W + Math.max(0, Math.min(W - 1, x + i))]
    t[y * W + x] = a / z
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let a = 0
    for (let i = -r; i <= r; i++) a += n[i + r] * t[Math.max(0, Math.min(H - 1, y + i)) * W + x]
    o[y * W + x] = a / z
  }
  return o
}
const mediane = (l: number[]) => l.sort((a, b) => a - b)[l.length >> 1]

/** Les petites taches rondes et brunes du visage, de la plus nette à la moins nette. `p` : les yeux, le nez, les coins de la bouche. */
export function tachesDe(v: Vue, p: Point[], o: { barbe?: boolean; lunettes?: boolean } = {}): Tache[] {
  const [g, d, nez, bg, bd] = p, ecart = Math.hypot(d[0] - g[0], d[1] - g[1])
  // trop petit, on ne verrait que du grain de photo
  if (ecart < 58) return []
  const m: Point = [(g[0] + d[0]) / 2, (g[1] + d[1]) / 2], ex = (d[0] - g[0]) / ecart, ey = (d[1] - g[1]) / ecart
  const dans = (q: Point): Point => [((q[0] - m[0]) * ex + (q[1] - m[1]) * ey) / ecart, ((q[1] - m[1]) * ex - (q[0] - m[0]) * ey) / ecart]
  const N = dans(nez), B = dans([(bg[0] + bd[0]) / 2, (bg[1] + bd[1]) / 2]), large = Math.hypot(bd[0] - bg[0], bd[1] - bg[1]) / ecart
  // de face : de profil, on ne saurait pas où le poser
  if (Math.abs(N[0]) > 0.3 || Math.abs(B[0]) > 0.32 || B[1] < 0.7 || B[1] > 1.6) return []
  const coin = (u: number, h: number): Point => [m[0] + ecart * (u * ex - h * ey), m[1] + ecart * (u * ey + h * ex)]
  const f = decoupe(v, coin(-X0, -Y0), coin(X0, -Y0), coin(-X0, 2), W, H)
  const L = new Float32Array(W * H), A = new Float32Array(W * H), J = new Float32Array(W * H)
  for (let k = 0; k < W * H; k++) [L[k], A[k], J[k]] = lab(f.d[k * 4], f.d[k * 4 + 1], f.d[k * 4 + 2])
  const X = (u: number) => (u + X0) * K, Y = (h: number) => (h + Y0) * K
  // la couleur de sa peau : ses deux joues
  const joues: number[] = []
  for (const s of [-1, 1]) for (let y = -9; y <= 9; y += 3) for (let x = -9; x <= 9; x += 3) joues.push(Math.round(Y((N[1] + B[1]) / 2 - 0.12) + y) * W + Math.round(X(N[0] * 0.5 + s * 0.52) + x))
  const S = [mediane(joues.map((k) => L[k])), mediane(joues.map((k) => A[k])), mediane(joues.map((k) => J[k]))]
  /** hors de la peau nue du visage : les yeux et leurs cils, les sourcils, les narines, la bouche, la barbe, le bord du visage */
  const dehors = (u: number, h: number) => {
    const el = (cu: number, ch: number, ru: number, rh: number) => ((u - cu) / ru) ** 2 + ((h - ch) / rh) ** 2 < 1
    const bas = B[1] + 0.72, haut = -0.72, mil = (bas + haut) / 2, cote = 0.98 - Math.abs(N[0]) * 0.8
    if (((u - N[0] * 0.3) / cote) ** 2 + ((h - mil) / ((bas - haut) / 2)) ** 2 > 1) return true
    for (const s of [-0.5, 0.5]) if (el(s, 0.01, o.lunettes ? 0.52 : 0.38, o.lunettes ? 0.46 : 0.25) || el(s + s * 0.1, -0.33, 0.45, 0.17)) return true
    if (el(N[0], N[1] + 0.13, 0.47, 0.27) || el(N[0] * 0.6, N[1] - 0.2, 0.17, 0.3) || el(B[0], B[1], large / 2 + 0.12, 0.2)) return true
    return !!o.barbe && h > B[1] - 0.42 && !(Math.abs(u) > 0.4 && h < B[1] - 0.22)
  }
  const trouves: Tache[] = []
  for (const e of [1.1, 1.5, 2, 2.6]) {
    const a = flou(L, e), b = flou(L, e * 2.2), r = e * 1.5
    for (let y = 16; y < H - 16; y++) for (let x = 16; x < W - 16; x++) {
      const k = y * W + x, R = b[k] - a[k]
      if (R < 2.2) continue
      if (R < b[k - 1] - a[k - 1] || R < b[k + 1] - a[k + 1] || R < b[k - W] - a[k - W] || R < b[k + W] - a[k + W]) continue
      // rond, pas un trait : il se creuse autant dans tous les sens
      const q = (z: number) => b[z] - a[z], xx = 2 * R - q(k - 2) - q(k + 2), yy = 2 * R - q(k - 2 * W) - q(k + 2 * W), xy = (q(k - 2 * W - 2) + q(k + 2 * W + 2) - q(k - 2 * W + 2) - q(k + 2 * W - 2)) / 4
      const de = Math.sqrt(((xx - yy) / 2) ** 2 + xy * xy), mi = (xx + yy) / 2
      if (mi - de < (mi + de) * 0.5) continue
      const u = x / K - X0, h = y / K - Y0
      if (dehors(u, h)) continue
      // le cœur, puis la peau tout autour, en douze directions : partout nettement plus claire, et de la même couleur que ses joues
      const moy = (cx: number, cy: number, q: number) => {
        let n = 0, l = 0, aa = 0, jj = 0
        for (let j = Math.ceil(cy - q); j <= cy + q; j++) for (let i = Math.ceil(cx - q); i <= cx + q; i++) {
          if ((i - cx) ** 2 + (j - cy) ** 2 > q * q || i < 0 || j < 0 || i >= W || j >= H) continue
          const z = j * W + i
          n++; l += L[z]; aa += A[z]; jj += J[z]
        }
        return [l / n, aa / n, jj / n]
      }
      const c = moy(x, y, Math.max(1, r * 0.55)), tour = Array.from({ length: 12 }, (_, i) => moy(x + Math.cos((i * Math.PI) / 6) * r * 2.35, y + Math.sin((i * Math.PI) / 6) * r * 2.35, Math.max(1.1, r * 0.5)))
      const t = [0, 1, 2].map((i) => tour.reduce((n, q) => n + q[i], 0) / 12), C = t[0] - c[0], pire = Math.min(...tour.map((q) => q[0])) - c[0]
      const ecartL = Math.sqrt(tour.reduce((n, q) => n + (q[0] - t[0]) ** 2, 0) / 12)
      if (C < Math.max(6.5, t[0] * 0.13) || pire < C * 0.66 || ecartL > Math.max(1.8, C * 0.18)) continue
      if (Math.hypot(t[1] - S[1], t[2] - S[2]) > 9 || t[0] < S[0] - 20) continue
      // rouge plutôt que brun : un bouton, une petite veine
      if (c[1] - t[1] > 1 + C * 0.32) continue
      // le grain de la peau, un peu plus loin : la tache doit le dépasser largement
      let n = 0, s2 = 0
      for (let i = 0; i < 24; i++) for (const q of [3.4, 4.6]) {
        const z = Math.round(y + Math.sin((i * Math.PI) / 12) * r * q) * W + Math.round(x + Math.cos((i * Math.PI) / 12) * r * q)
        if (z >= 0 && z < W * H) { n++; s2 += (a[z] - t[0]) ** 2 }
      }
      trouves.push({ u, w: h / B[1], c: C, r: r / K, note: C / (2.5 + Math.sqrt(s2 / Math.max(1, n))) })
    }
  }
  const l: Tache[] = []
  for (const q of trouves.sort((a, b) => b.note - a.note)) if (!l.some((z) => Math.hypot(z.u - q.u, (z.w - q.w) * B[1]) < 0.1)) l.push(q)
  return l
}

/** Son grain de beauté : la tache la plus nette, si elle l'est vraiment. Beaucoup de taches qui se valent : des taches de rousseur, rien. */
export function grainDe(v: Vue, p: Point[], o: { barbe?: boolean; lunettes?: boolean; senior?: boolean } = {}): Grain | null {
  const l = tachesDe(v, p, o), t = l[0]
  // (sur une peau très ridée, un creux ressemble vite à une tache : il en faut une bien nette)
  if (!t || t.note < (o.senior ? 3.4 : 2.2)) return null
  if (l.filter((q) => q.note > t.note * 0.62).length > 3) return null
  return { u: Math.round(t.u * 100) / 100, w: Math.round(t.w * 100) / 100 }
}
