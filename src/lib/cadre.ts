// Le cadrage d'une image (voir src/components/cadrage.tsx) : sans React, pour servir aussi au dessin du diaporama.
/** Où est l'image dans le cadre : `z` le zoom (1 = elle remplit juste le cadre), `x` et `y` son décalage, en part de la
 *  largeur et de la hauteur du cadre (0 = centrée). Le même réglage sert à l'écran et au moment de l'enregistrer. */
export type Cadre = { z: number; x: number; y: number }
export const CADRE_CENTRE: Cadre = { z: 1, x: 0, y: 0 }

/** Le rectangle de l'image (en pixels de l'image) que montre un cadre de rapport `ratio`. */
export function rectangleCadre(nw: number, nh: number, ratio: number, c: Cadre) {
  // le cadre fait 1 de large et 1/ratio de haut ; l'image le couvre au zoom 1
  const fw = 1
  const fh = 1 / ratio
  const s = Math.max(fw / nw, fh / nh) * c.z
  const dw = nw * s
  const dh = nh * s
  const x = borne(c.x * fw, (dw - fw) / 2)
  const y = borne(c.y * fh, (dh - fh) / 2)
  return { sx: (dw / 2 - x - fw / 2) / s, sy: (dh / 2 - y - fh / 2) / s, sw: fw / s, sh: fh / s }
}
/** La photo perdrait plus du tiers d'elle-même pour remplir le cadre : debout dans un diaporama couché, on ne voyait plus les
 *  yeux (Elisa, 26 déc.). Une photo d'iPhone couchée (4/3) sur une télé (16/9) en perd un quart : elle remplit, comme avant. */
export const coupeTrop = (nw: number, nh: number, ratio: number) => Math.min(nw / nh / ratio, ratio / (nw / nh)) < 0.66
const borne = (v: number, m: number) => Math.max(-m, Math.min(m, v))

