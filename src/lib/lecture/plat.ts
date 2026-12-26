// La photo du plat sur la page d'un livre : le plus grand morceau de page sans écriture et plein de couleurs. photoDuPlat.ts la découpe.
import type { Vue } from './pixels'
import type { Morceau } from './texte'

/** Son cadre [haut, gauche, bas, droite], de 0 à 1000, et sa page ; null s'il n'y a pas de photo. */
export function photoDansPage(vues: readonly (Vue | null)[], mots: readonly Morceau[]): { page: number; boite: number[] } | null {
  let mieux: { page: number; boite: number[]; note: number } | null = null
  vues.forEach((v, page) => {
    if (!v) return
    // la page en carreaux ; un carreau de photo : pas d'écriture, et ses points ne sont pas tous de la même couleur
    const c = Math.max(8, Math.round(Math.max(v.w, v.h) / 48)), W = Math.floor(v.w / c), H = Math.floor(v.h / c), ok = new Uint8Array(W * H)
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      let s = 0, s2 = 0, vif = 0, n = 0
      for (let y = 1; y < c; y += Math.max(1, c >> 3)) for (let x = 1; x < c; x += Math.max(1, c >> 3)) {
        const k = ((j * c + y) * v.w + i * c + x) * 4, r = v.d[k], g = v.d[k + 1], b = v.d[k + 2], l = (r + g + b) / 3
        s += l; s2 += l * l; vif += Math.max(r, g, b) - Math.min(r, g, b); n++
      }
      const ecart = Math.sqrt(Math.max(0, s2 / n - (s / n) ** 2))
      ok[j * W + i] = ecart > 5 || vif / n > 46 ? 1 : 0
    }
    // la photo peut porter une petite écriture : seules les lignes de texte de la page l'arrêtent
    for (const m of mots) if ((m.page ?? 0) === page) for (let j = Math.max(0, Math.floor((m.y - m.h * 0.6) / c)); j <= Math.min(H - 1, (m.y + m.h * 0.6) / c); j++) for (let i = Math.max(0, Math.floor(m.x / c)); i <= Math.min(W - 1, (m.x + m.w) / c); i++) ok[j * W + i] = 0
    // le plus grand rectangle presque plein (une assiette blanche y fait quelques trous)
    const T = new Int32Array((W + 1) * (H + 1))
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) T[(j + 1) * (W + 1) + i + 1] = ok[j * W + i] + T[j * (W + 1) + i + 1] + T[(j + 1) * (W + 1) + i] - T[j * (W + 1) + i]
    const som = (x0: number, y0: number, x1: number, y1: number) => T[y1 * (W + 1) + x1] - T[y0 * (W + 1) + x1] - T[y1 * (W + 1) + x0] + T[y0 * (W + 1) + x0]
    for (let y0 = 0; y0 < H; y0++) for (let y1 = y0 + Math.max(5, Math.ceil(H * 0.12)); y1 <= H; y1++) for (let x0 = 0; x0 < W; x0++) {
      if (som(x0, y0, x0 + 1, y1) < (y1 - y0) * 0.6) continue
      for (let x1 = W; x1 >= x0 + Math.max(6, Math.ceil(W * 0.24)); x1--) {
        const a = (x1 - x0) * (y1 - y0)
        if (a < W * H * 0.06 || (mieux && a / (W * H) <= mieux.note)) break
        if (som(x0, y0, x1, y1) < a * 0.88 || som(x1 - 1, y0, x1, y1) < (y1 - y0) * 0.6 || som(x0, y0, x1, y0 + 1) < (x1 - x0) * 0.6 || som(x0, y1 - 1, x1, y1) < (x1 - x0) * 0.6) continue
        if (a > W * H * 0.92) continue
        mieux = { page, boite: [(y0 * c * 1000) / v.h, (x0 * c * 1000) / v.w, (y1 * c * 1000) / v.h, (x1 * c * 1000) / v.w].map((n) => Math.round(Math.min(1000, n))), note: a / (W * H) }
        break
      }
    }
  })
  // (la page se compte à partir de 1)
  return mieux && { page: (mieux as { page: number }).page + 1, boite: (mieux as { boite: number[] }).boite }
}
