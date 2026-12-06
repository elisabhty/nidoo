// Une note dessinée est une feuille blanche de 900 × 1200 où l'on a souvent dessiné dans un coin : montrée telle
// quelle, la carte du fil était un grand rectangle blanc avec un trait en bas (Elisa, 6 déc.). On ne garde que la
// partie dessinée, avec un peu de marge, et le blanc de la feuille devient transparent : le dessin se pose sur le
// papier de la carte (crème, lilas…) au lieu d'y coller un rectangle blanc.

export type Zone = { x: number; y: number; w: number; h: number }

/** Un point du dessin : pas du papier (presque blanc ou transparent). Le JPEG laisse un léger grain sur le blanc. */
const ENCRE = 226

/** Le cadre de ce qui est dessiné, en pixels de l'image analysée, avec une marge ; null si la feuille est vide. */
export function zoneEncre(px: Uint8ClampedArray, w: number, h: number): Zone | null {
  let x0 = w, y0 = h, x1 = -1, y1 = -1
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4
      if (px[i + 3] < 40 || Math.min(px[i], px[i + 1], px[i + 2]) >= ENCRE) continue
      if (x < x0) x0 = x
      if (x > x1) x1 = x
      if (y < y0) y0 = y
      if (y > y1) y1 = y
    }
  }
  if (x1 < 0) return null
  // de l'air autour du trait, comme sur une feuille qu'on aurait découpée aux ciseaux
  const marge = Math.round(Math.max(x1 - x0, y1 - y0) * 0.08) + 3
  const x = Math.max(0, x0 - marge)
  const y = Math.max(0, y0 - marge)
  return { x, y, w: Math.min(w, x1 + 1 + marge) - x, h: Math.min(h, y1 + 1 + marge) - y }
}

/** Le blanc devient transparent, les couleurs restent les mêmes posées sur du blanc (« couleur vers alpha »). */
export function blancTransparent(px: Uint8ClampedArray) {
  for (let i = 0; i < px.length; i += 4) {
    const a0 = px[i + 3] / 255
    if (!a0) continue
    const a = Math.max(255 - px[i], 255 - px[i + 1], 255 - px[i + 2]) / 255
    if (a <= 0.02) {
      px[i + 3] = 0
      continue
    }
    for (let k = 0; k < 3; k++) px[i + k] = Math.round(255 - (255 - px[i + k]) / a)
    px[i + 3] = Math.round(a * a0 * 255)
  }
}

export type DessinRogne = { url: string; ratio: number }

const memo = new Map<string, Promise<DessinRogne | null>>()
const prets = new Map<string, DessinRogne | null>()

function charger(src: string): Promise<HTMLImageElement> {
  return new Promise((ok, ko) => {
    const im = new Image()
    // l'image vient du stockage : lue avec CORS, sinon la toile ne se laisse pas lire
    if (!/^(blob|data):/.test(src)) im.crossOrigin = 'anonymous'
    im.decoding = 'async'
    im.onload = () => ok(im)
    im.onerror = () => ko(new Error('image'))
    im.src = src
  })
}

async function rogner(src: string): Promise<DessinRogne | null> {
  const im = await charger(src)
  const W = im.naturalWidth, H = im.naturalHeight
  if (!W || !H) return null
  // l'analyse sur une petite copie (rapide), la découpe sur l'image entière
  const k = Math.min(1, 260 / Math.max(W, H))
  const aw = Math.max(1, Math.round(W * k)), ah = Math.max(1, Math.round(H * k))
  const petite = document.createElement('canvas')
  petite.width = aw
  petite.height = ah
  const pc = petite.getContext('2d', { willReadFrequently: true })
  if (!pc) return null
  pc.drawImage(im, 0, 0, aw, ah)
  const z = zoneEncre(pc.getImageData(0, 0, aw, ah).data, aw, ah)
  if (!z) return null
  const sx = (z.x / aw) * W, sy = (z.y / ah) * H, sw = (z.w / aw) * W, sh = (z.h / ah) * H
  const r = Math.min(1, 720 / Math.max(sw, sh))
  const cw = Math.max(1, Math.round(sw * r)), ch = Math.max(1, Math.round(sh * r))
  const toile = document.createElement('canvas')
  toile.width = cw
  toile.height = ch
  const c = toile.getContext('2d', { willReadFrequently: true })
  if (!c) return null
  c.drawImage(im, sx, sy, sw, sh, 0, 0, cw, ch)
  const data = c.getImageData(0, 0, cw, ch)
  blancTransparent(data.data)
  c.putImageData(data, 0, 0)
  const blob = await new Promise<Blob | null>((ok) => toile.toBlob(ok, 'image/png'))
  if (!blob) return null
  return { url: URL.createObjectURL(blob), ratio: cw / ch }
}

/** Le dessin rogné (gardé pour la séance) ; null s'il ne se lit pas (on montre alors la feuille entière). */
export function dessinRogne(src: string): Promise<DessinRogne | null> {
  let p = memo.get(src)
  if (!p) {
    p = rogner(src)
      .catch(() => null)
      .then((d) => (prets.set(src, d), d))
    memo.set(src, p)
  }
  return p
}

/** Déjà prêt (revu plus haut dans le fil, rouvert) : tout de suite, sans repasser par le papier vide. */
export function dessinDejaRogne(src: string): DessinRogne | null | undefined {
  return prets.get(src)
}
