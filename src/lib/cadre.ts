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
/** Ce qu'une photo garde d'elle-même en remplissant le cadre (1 : tout). C'est aussi le zoom où elle se voit entière. */
export const partVisible = (nw: number, nh: number, ratio: number) => Math.min(nw / nh / ratio, ratio / (nw / nh))
/** Elle y perdrait plus d'un cinquième : on la montre entière (Elisa, 26 déc., puis l'expert design : « visages coupés »).
 *  Une photo d'iPhone (4/3) en perd un quart sur une télé comme sur un téléphone, et c'était souvent un front ou un œil. */
export const coupeTrop = (nw: number, nh: number, ratio: number) => partVisible(nw, nh, ratio) < 0.8

/** Où se pose une image dans un cadre de `W` sur `H` ; sous le zoom 1, elle n'en remplit plus tout. */
export function placeCadre(nw: number, nh: number, W: number, H: number, c: Cadre) {
  const s = Math.max(W / nw, H / nh) * c.z
  const w = nw * s
  const h = nh * s
  return { x: (W - w) / 2 + borne(c.x * W, Math.max(0, (w - W) / 2)), y: (H - h) / 2 + borne(c.y * H, Math.max(0, (h - H) / 2)), w, h }
}
const borne = (v: number, m: number) => Math.max(-m, Math.min(m, v))

