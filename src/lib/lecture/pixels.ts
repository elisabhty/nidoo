// Les images en points de couleur (RGBA), sans navigateur : réduire, redresser et découper. (Dans un travailleur, un vieil iPhone n'a pas de
// toile où dessiner ; et les essais tournent aussi hors du navigateur.)
export type Vue = { w: number; h: number; d: Uint8ClampedArray | Uint8Array }

/** Un quadrilatère droit ou penché de l'image (haut-gauche, haut-droite, bas-gauche) → une image de W × H, chaque point moyenné sur ce
 *  qu'il couvre. Ce qui dépasse reprend le bord. */
export function decoupe(v: Vue, hg: [number, number], hd: [number, number], bg: [number, number], W: number, H: number): Vue {
  const d = new Uint8ClampedArray(W * H * 4), ux = (hd[0] - hg[0]) / W, uy = (hd[1] - hg[1]) / W, vx = (bg[0] - hg[0]) / H, vy = (bg[1] - hg[1]) / H
  const nx = Math.max(1, Math.min(12, Math.ceil(Math.hypot(ux, uy)))), ny = Math.max(1, Math.min(12, Math.ceil(Math.hypot(vx, vy)))), n = nx * ny
  const { w, h, d: s } = v, lisse = n === 1
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    let r = 0, g = 0, b = 0
    if (lisse) {
      // agrandi, ou à la même taille : entre les quatre points voisins
      const x = Math.min(w - 1, Math.max(0, hg[0] + (i + 0.5) * ux + (j + 0.5) * vx - 0.5)), y = Math.min(h - 1, Math.max(0, hg[1] + (i + 0.5) * uy + (j + 0.5) * vy - 0.5))
      const x0 = x | 0, y0 = y | 0, x1 = Math.min(w - 1, x0 + 1), y1 = Math.min(h - 1, y0 + 1), fx = x - x0, fy = y - y0
      const a = (y0 * w + x0) * 4, c = (y0 * w + x1) * 4, e = (y1 * w + x0) * 4, f = (y1 * w + x1) * 4, ka = (1 - fx) * (1 - fy), kc = fx * (1 - fy), ke = (1 - fx) * fy, kf = fx * fy
      r = s[a] * ka + s[c] * kc + s[e] * ke + s[f] * kf; g = s[a + 1] * ka + s[c + 1] * kc + s[e + 1] * ke + s[f + 1] * kf; b = s[a + 2] * ka + s[c + 2] * kc + s[e + 2] * ke + s[f + 2] * kf
    } else {
      for (let q = 0; q < ny; q++) for (let p = 0; p < nx; p++) {
        const a = i + (p + 0.5) / nx, c = j + (q + 0.5) / ny
        const x = Math.min(w - 1, Math.max(0, (hg[0] + a * ux + c * vx) | 0)), y = Math.min(h - 1, Math.max(0, (hg[1] + a * uy + c * vy) | 0)), k = (y * w + x) * 4
        r += s[k]; g += s[k + 1]; b += s[k + 2]
      }
      r /= n; g /= n; b /= n
    }
    const o = (j * W + i) * 4
    d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = 255
  }
  return { w: W, h: H, d }
}
export const reduire = (v: Vue, W: number, H: number): Vue => decoupe(v, [0, 0], [v.w, 0], [0, v.h], W, H)
/** Tourner d'un quart de tour vers la droite, `n` fois. */
export function tourner(v: Vue, n: number): Vue {
  const k = ((n % 4) + 4) % 4, { w, h } = v
  return k === 0 ? v : k === 1 ? decoupe(v, [0, h], [0, 0], [w, h], h, w) : k === 2 ? decoupe(v, [w, h], [0, h], [w, 0], w, h) : decoupe(v, [w, 0], [w, h], [0, 0], h, w)
}

/** Pour un petit réseau : trois plans de nombres (rouge, vert, bleu, ou l'inverse), centrés comme il les a appris. */
export function plans(v: Vue, moyenne: readonly number[], ecart: readonly number[], bgr: boolean, W = v.w, H = v.h): Float32Array {
  const n = W * H, x = new Float32Array(n * 3)
  for (let j = 0; j < Math.min(H, v.h); j++) for (let i = 0; i < Math.min(W, v.w); i++) {
    const a = (j * v.w + i) * 4, o = j * W + i
    for (let c = 0; c < 3; c++) x[c * n + o] = (v.d[a + (bgr ? 2 - c : c)] - moyenne[c]) / ecart[c]
  }
  return x
}
