// Personnaliser une figurine.
// La peau : chaque figurine existe en plusieurs couleurs de peau, de vraies images refaites par l'IA à partir
// de la figurine (public/art/persos/<id>-t<k>.webp, liste dans peaux.ts). On ne recolore jamais la peau
// pixel par pixel : ça laissait des taches autour des lunettes, des joues et des mains.
// Les cheveux (ou le voile) et les yeux, eux, sont recolorés dans le navigateur grâce aux
// masques de la figurine (public/art/persos/<id>-m.webp : vert = cheveux, bleu 255 = iris, 170 = bouche,
// 85 = sourcils), qui servent aussi pour ses autres peaux (elles sont recalées dessus). Le relief de la
// feutrine est gardé : on décale la couleur moyenne, pas la texture. Nez, bouche, taches de rousseur, blush
// et lunettes sont dessinés par-dessus (voir Character).

import { lookOf, type Look } from './look'
import { DEBUT_MANCHE, persoOf, type Perso } from './persos'
import { CORPS } from './corps'
import { PEAUX, type Peau } from './peaux'
import { VISAGES } from './visages'
import { TENUES } from './tenues'
import { lab2rgb, rgb2lab, teindreCheveux } from './teinture'

// ───────── les zones du masque ─────────
// Le masque d'une figurine (public/art/persos/<id>-m.webp, écrit par scripts/banc/masques_ecrire.py) dit, pixel par
// pixel, ce qu'on regarde : rouge = sa peau, vert = ses cheveux (barbe, voile) ; bleu = 255 l'iris, 170 la bouche,
// 85 les sourcils, et ses habits d'origine — 10 son haut, 20 son bas, 30 ses jambes couvertes (collants, chaussettes),
// 38 ses chaussures. Jusqu'au 25 novembre 2026 les habits n'y étaient pas : on les devinait à la couleur (« ni peau ni
// cheveux »), et un pull de la couleur des cheveux, une jupe sous un gilet suffisaient à tout fausser.
export const Z_HAUT = 1, Z_BAS = 2, Z_JAMBES = 3, Z_CHAUSSURES = 4
/** L'habit d'origine auquel appartient un pixel, d'après le bleu du masque (0 : aucun). */
export const zoneHabit = (bleu: number) => (bleu > 40 || bleu < 5 ? 0 : bleu < 15 ? Z_HAUT : bleu < 25 ? Z_BAS : bleu < 35 ? Z_JAMBES : Z_CHAUSSURES)

/** Le masque de fi7 attribue la partie claire de sa main droite à sa robe.
 * Garder toute la main dans la zone peau, y compris si on remplace le bas. */
function masqueTenue(ctx: CanvasRenderingContext2D, mask: HTMLImageElement, id: string, w: number, h: number) {
  ctx.drawImage(mask, 0, 0, w, h)
  if (id === 'fi7') {
    ctx.save()
    ctx.scale(w / 300, h / 440)
    ctx.fillStyle = '#ff0000'
    ctx.beginPath()
    ctx.moveTo(216, 266)
    ctx.lineTo(236, 266)
    ctx.lineTo(236, 299)
    ctx.quadraticCurveTo(232, 308, 221, 310)
    ctx.quadraticCurveTo(212, 310, 212, 290)
    ctx.closePath()
    ctx.fill()
    // À gauche, la pointe rose sous les doigts appartient à la jupe.
    ctx.fillStyle = 'rgb(0, 0, 20)'
    ctx.fillRect(74, 310, 10, 5)
    ctx.restore()
  }
  return ctx.getImageData(0, 0, w, h).data
}

/** Autour de ce qu'on vient de retirer (`retire`), le fin liseré à demi transparent du contour — qui n'est dans aucune
 *  zone du masque — s'en va aussi : sinon l'ancien habit laisserait son fantôme autour du nouveau.
 *  (Jusqu'à une opacité de 230, sur trois pixels : à 160 et deux pixels, il en restait un trait d'un pixel le long
 *  d'une main ou d'un jean.) */
function sansLisere(d: Uint8ClampedArray, m: Uint8ClampedArray, retire: Uint8Array, W: number, H: number) {
  for (let tour = 0; tour < 3; tour++) {
    const plus: number[] = []
    for (let y = 1; y < H - 1; y++)
      for (let x = 1; x < W - 1; x++) {
        const k = y * W + x, i = k * 4
        if (!d[i + 3] || d[i + 3] >= 230 || retire[k] || m[i] > 128 || m[i + 1] > 128 || m[i + 2] > 4) continue
        if (retire[k - 1] || retire[k + 1] || retire[k - W] || retire[k + W]) plus.push(k)
      }
    for (const k of plus) {
      d[k * 4 + 3] = 0
      retire[k] = 1
    }
  }
}

/** Les miettes : après un retrait, les îlots de quelques pixels (moins de `petit`, comptés là où l'image est franchement
 *  visible) qui ne tiennent plus à rien s'en vont, avec leur voile — un tiret à côté d'une main, un point sous une manche. */
function sansMiettes(d: Uint8ClampedArray, W: number, H: number, petit = 40) {
  const vu = new Uint8Array(W * H)
  const file = new Int32Array(W * H)
  for (let k0 = 0; k0 < W * H; k0++) {
    if (vu[k0] || d[k0 * 4 + 3] <= 40) continue
    let tete = 0, fin = 0
    file[fin++] = k0
    vu[k0] = 1
    while (tete < fin) {
      const k = file[tete++], x = k % W, y = (k / W) | 0
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx, yy = y + dy
          if (xx < 0 || xx >= W || yy < 0 || yy >= H) continue
          const j = yy * W + xx
          if (vu[j] || d[j * 4 + 3] <= 40) continue
          vu[j] = 1
          file[fin++] = j
        }
    }
    if (fin > petit) continue
    for (let n = 0; n < fin; n++) {
      const k = file[n], x = k % W, y = (k / W) | 0
      d[k * 4 + 3] = 0
      for (let dy = -2; dy <= 2; dy++)
        for (let dx = -2; dx <= 2; dx++) {
          const xx = x + dx, yy = y + dy
          if (xx < 0 || xx >= W || yy < 0 || yy >= H) continue
          const j = (yy * W + xx) * 4
          if (d[j + 3] <= 40) d[j + 3] = 0
        }
    }
  }
}

/** La couleur des jambes à dessiner sous une jupe ou au-dessus d'une chaussure basse : celle de son collant si elle
 *  en porte un, sinon celle de sa peau, prise sur ses mains (à hauteur des hanches). */
function couleurJambes(p: Perso, d: Uint8ClampedArray, m: Uint8ClampedArray, W: number, H: number, hy: number, bras = false): [number, number, number] {
  const jl = TENUES[p.id]?.jl
  if (jl && !bras) return jl
  let sL = 0, sA = 0, sB = 0, n = 0
  for (let y = Math.round((hy - 0.14) * H); y < Math.min(H, Math.round((hy + 0.12) * H)); y++)
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4
      if (m[i] < 160 || d[i + 3] < 220) continue
      const [L, A, B] = rgb2lab(d[i], d[i + 1], d[i + 2])
      sL += L
      sA += A
      sB += B
      n++
    }
  return n > 20 ? [sL / n, sA / n, sB / n] : VISAGES[p.id]?.sk ?? [75, 12, 28]
}

/** Une jambe nue (public/art/persos/jambe.webp) teintée à cette couleur. */
function jambeTeintee(jambe: HTMLImageElement, peau: [number, number, number]): HTMLCanvasElement {
  const tc = document.createElement('canvas')
  tc.width = jambe.naturalWidth
  tc.height = jambe.naturalHeight
  const tctx = tc.getContext('2d', { willReadFrequently: true })!
  tctx.drawImage(jambe, 0, 0)
  const jd = tctx.getImageData(0, 0, tc.width, tc.height)
  for (let i = 0; i < jd.data.length; i += 4) {
    if (!jd.data[i + 3]) continue
    const [L, A, B] = rgb2lab(jd.data[i], jd.data[i + 1], jd.data[i + 2])
    const [r, g, b] = lab2rgb(peau[0] + (L - JAMBE_LAB[0]) * 0.9, peau[1] + (A - JAMBE_LAB[1]) * 0.6, peau[2] + (B - JAMBE_LAB[2]) * 0.6)
    jd.data[i] = r
    jd.data[i + 1] = g
    jd.data[i + 2] = b
  }
  tctx.putImageData(jd, 0, 0)
  return tc
}
const JAMBE_LAB: [number, number, number] = [79.1, 10, 26.1]

export type Teinte = { label: string; lab: [number, number, number] }

/** La clarté habituelle de chaque série de peaux (pour retrouver la plus proche sur une autre figurine). */
const CLARTE: Record<number, number> = { 1: 82, 2: 77, 3: 63, 4: 55, 5: 24, 6: 44 }

/** Le nom d'une couleur de peau, d'après sa clarté. */
export function nomPeau(L: number) {
  if (L >= 80) return 'Très claire'
  if (L >= 73) return 'Claire'
  if (L >= 63) return 'Dorée'
  if (L >= 53) return 'Caramel'
  if (L >= 36) return 'Brune'
  return 'Foncée'
}

/** Les peaux d'une figurine : la sienne (t = 0) puis les autres, de la plus claire à la plus foncée. */
export function peauxDe(p: Perso): Peau[] {
  const sk = VISAGES[p.id]?.sk ?? [75, 12, 28]
  return [{ t: 0, lab: sk, b: p.t }, ...(PEAUX[p.id] ?? [])]
}

/** La peau affichée : celle demandée si la figurine l'a, sinon la plus proche (0 = la sienne). */
export function peauOf(p: Perso, look: Look): number {
  const q = look.q ?? 0
  if (!q) return 0
  const list = PEAUX[p.id] ?? []
  if (list.some((x) => x.t === q)) return q
  const L = CLARTE[q] ?? 70
  const best = peauxDe(p).reduce((a, b) => (Math.abs(b.lab[0] - L) < Math.abs(a.lab[0] - L) ? b : a))
  return best.t
}

/** Pour passer d'une figurine à une autre en gardant à peu près la même peau. */
export function peauProche(p: Perso, lab: [number, number, number]): number {
  return peauxDe(p).reduce((a, b) => (Math.abs(b.lab[0] - lab[0]) < Math.abs(a.lab[0] - lab[0]) ? b : a)).t
}

/** L'image de la figurine avec cette peau. */
export const persoImg = (p: Perso, t: number) => `./art/persos/${p.id}${t ? `-t${t}` : ''}.webp`
export const CHEVEUX: Teinte[] = [
  { label: 'Noirs', lab: [13, 2, 3] },
  { label: 'Bruns', lab: [22, 8, 13] },
  { label: 'Châtains', lab: [42, 15, 29] },
  { label: 'Blonds', lab: [71, 11, 33] },
  { label: 'Blond clair', lab: [81, 5, 27] },
  { label: 'Roux', lab: [47, 28, 40] },
  { label: 'Gris', lab: [68, 1, 5] },
  { label: 'Blancs', lab: [88, 1, 6] },
  { label: 'Roses', lab: [72, 32, 2] },
  { label: 'Bleus', lab: [44, 6, -36] },
  { label: 'Violets', lab: [48, 30, -30] },
]
export const VOILES: Teinte[] = [
  { label: 'Rose', lab: [72, 17, 13] },
  { label: 'Bleu marine', lab: [23, 4, -12] },
  { label: 'Beige', lab: [74, 6, 20] },
  { label: 'Lilas', lab: [66, 15, -4] },
  { label: 'Sauge', lab: [66, -13, 15] },
  { label: 'Bordeaux', lab: [32, 32, 10] },
  { label: 'Noir', lab: [16, 1, 1] },
  { label: 'Blanc', lab: [91, 1, 6] },
  { label: 'Moutarde', lab: [70, 8, 55] },
  { label: 'Ciel', lab: [72, -6, -22] },
]
export const YEUX: Teinte[] = [
  { label: 'Marron', lab: [26, 13, 22] },
  { label: 'Noisette', lab: [38, 11, 32] },
  { label: 'Verts', lab: [40, -24, 20] },
  { label: 'Bleus', lab: [42, -2, -34] },
  { label: 'Gris', lab: [48, -2, -7] },
  { label: 'Noirs', lab: [8, 2, 2] },
]
export const MONTURES: { label: string; hex: string }[] = [
  { label: 'Noire', hex: '#2B2540' },
  { label: 'Écaille', hex: '#7A4A2A' },
  { label: 'Dorée', hex: '#C9A23F' },
  { label: 'Rouge', hex: '#C8323F' },
  { label: 'Bleue', hex: '#3E6FC9' },
  { label: 'Rose', hex: '#E77BA0' },
]
export const LUNETTES = ['Sans', 'Rondes', 'Carrées', 'Papillon']
export const NEZ = ['D’origine', 'Bouton', 'Rond', 'Retroussé']
export const BOUCHES = ['D’origine', 'Grand sourire', 'Petit sourire', 'Rire', 'Bisou']
export const BLUSH = ['Sans', 'Léger', 'Bien rose']

// ───────── couleurs ─────────

export { rgb2lab, lab2rgb }
export const labHex = (lab: [number, number, number]) => `#${lab2rgb(...lab).map((v) => v.toString(16).padStart(2, '0')).join('')}`

// ───────── le rendu ─────────

/** Ce qui change les pixels de la figurine (le reste se dessine par-dessus). */
export function pixelKey(p: Perso, look: Look) {
  const v = VISAGES[p.id]
  if (!v) return ''
  const x = v.ha ? look.x ?? 0 : 0, y = look.y ?? 0
  const feat = v.bouche && ((look.n ?? 0) > 0 || (look.u ?? 0) > 0)
  if (!x && !y && !feat) return ''
  return `${p.id}.${peauOf(p, look)}.${x}.${y}.${feat ? 1 : 0}.${(look.u ?? 0) > 0 ? 1 : 0}`
}

/** La couleur de peau affichée (pour dessiner le nez et le blush par-dessus). */
export function skinLab(p: Perso, look: Look): [number, number, number] {
  const t = peauOf(p, look)
  return (t && PEAUX[p.id]?.find((x) => x.t === t)?.lab) || VISAGES[p.id]?.sk || [75, 12, 28]
}

const cache = new Map<string, Promise<string>>()
const done = new Map<string, string>()
const load = (src: string) =>
  new Promise<HTMLImageElement>((ok, ko) => {
    const im = new Image()
    im.onload = () => ok(im)
    im.onerror = ko
    im.src = src
  })

export function cachedSrc(key: string) {
  return done.get(key)
}

/** Les environs des sourcils du masque (7 px autour), pour les retrouver sur une autre peau de la figurine. */
function autourDesSourcils(m: Uint8ClampedArray, W: number, H: number): Uint8Array {
  const r = 7
  const a = new Uint8Array(W * H), b = new Uint8Array(W * H)
  for (let i = 0; i < W * H; i++) {
    const c = m[i * 4 + 2]
    a[i] = c > 60 && c < 110 ? 1 : 0
  }
  for (let y = 0; y < H; y++) {
    let n = 0
    for (let x = -r; x < W; x++) {
      if (x + r < W) n += a[y * W + x + r]
      if (x - r - 1 >= 0) n -= a[y * W + x - r - 1]
      if (x >= 0) b[y * W + x] = n > 0 ? 1 : 0
    }
  }
  for (let x = 0; x < W; x++) {
    let n = 0
    for (let y = -r; y < H; y++) {
      if (y + r < H) n += b[(y + r) * W + x]
      if (y - r - 1 >= 0) n -= b[(y - r - 1) * W + x]
      if (y >= 0) a[y * W + x] = n > 0 ? 1 : 0
    }
  }
  return a
}

export function renderPerso(p: Perso, look: Look): Promise<string> {
  const key = pixelKey(p, look)
  const t = peauOf(p, look)
  if (!key) return Promise.resolve(persoImg(p, t))
  const hit = cache.get(key)
  if (hit) return hit
  const job = (async () => {
    const v = VISAGES[p.id]
    const feat = v.bouche && ((look.n ?? 0) > 0 || (look.u ?? 0) > 0)
    const [base, mask, patch] = await Promise.all([
      load(persoImg(p, t)),
      load(`./art/persos/${p.id}-m.webp`),
      feat ? load(`./art/persos/${p.id}${t ? `-t${t}` : ''}-v.webp`) : Promise.resolve(null),
    ])
    const W = base.naturalWidth, H = base.naturalHeight
    const cv = document.createElement('canvas')
    cv.width = W
    cv.height = H
    const ctx = cv.getContext('2d', { willReadFrequently: true })!
    ctx.drawImage(base, 0, 0)
    // un autre nez ou une autre bouche : on efface d'abord ceux de la figurine — seulement ce qui change
    // (la pièce efface le nez et la bouche ; changer le nez seul ne doit pas enlever la bouche, et inversement)
    if (patch) {
      const nez = (look.n ?? 0) > 0, bouche = (look.u ?? 0) > 0
      const milieu = ((v.no[1] + v.mo[1]) / 2) * H
      ctx.save()
      if (nez !== bouche) {
        ctx.beginPath()
        if (nez) ctx.rect(0, 0, W, milieu)
        else ctx.rect(0, milieu, W, H - milieu)
        ctx.clip()
      }
      ctx.drawImage(patch, v.p[0], v.p[1])
      ctx.restore()
    }
    const img = ctx.getImageData(0, 0, W, H)
    const mc = document.createElement('canvas')
    mc.width = W
    mc.height = H
    const mctx = mc.getContext('2d', { willReadFrequently: true })!
    mctx.drawImage(mask, 0, 0)
    const m = mctx.getImageData(0, 0, W, H).data
    const d = img.data
    const x = v.ha ? look.x ?? 0 : 0, y = look.y ?? 0
    const hT = x ? (p.c === 'voile' ? VOILES : CHEVEUX)[x - 1]?.lab : null
    const eT = y ? YEUX[y - 1]?.lab : null
    const ha = v.ha, ir = v.ir
    // sur une autre peau, les sourcils ne sont pas tout à fait là où le masque (fait sur la figurine de départ) les place :
    // on les cherche autour, à leur couleur (celle des cheveux, pas celle de la peau) — sinon un sourcil restait blond
    const autour = t && hT && ha ? autourDesSourcils(m, W, H) : null
    const sk = autour ? skinLab(p, look) : null
    // les cheveux (ou le voile), la barbe : leur relief, leur bord et leur rencontre avec la peau (voir teinture.ts)
    if (hT && ha) teindreCheveux(d, m, W, H, { vers: hT, cheveux: ha, peau: skinLab(p, look), ySep: Math.round(((v.e[1] + v.e[3]) / 2 + ((v.e[2] - v.e[0]) * W * 0.25) / H) * H), barbe: !!p.b })
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 8) continue
      const wh = m[i + 1] / 255, cls = m[i + 2]
      const iris = cls > 230
      const brow = cls > 60 && cls < 110
      let wBrow = hT && brow ? 0.85 : 0
      if (autour && sk && ha && autour[i >> 2] && wh < 0.5) {
        const [L, A, B] = rgb2lab(d[i], d[i + 1], d[i + 2])
        const dH = Math.hypot((L - ha[0]) * 0.6, A - ha[1], B - ha[2])
        const dS = Math.hypot((L - sk[0]) * 0.6, A - sk[1], B - sk[2])
        const garde = Math.max(0, Math.min(1, (26 - Math.hypot(A - ha[1], B - ha[2])) / 9))
        wBrow = 0.85 * garde * Math.max(0, Math.min(1, (dS - dH) / 6 + 0.5)) * (1 - wh)
      }
      const wEye = eT && iris ? 1 : 0
      if (!wEye && !wBrow) continue
      const [L, A, B] = rgb2lab(d[i], d[i + 1], d[i + 2])
      let nL = L, nA = A, nB = B
      // les sourcils prennent la couleur des cheveux
      // (un peu plus foncés que les cheveux, comme de vrais sourcils)
      if (wBrow) {
        nL += wBrow * (hT![0] * 0.72 + (L - 50) * 0.3 - nL)
        nA += wBrow * (hT![1] * 0.75 - nA)
        nB += wBrow * (hT![2] * 0.75 - nB)
      }
      if (wEye) {
        nL = eT![0] + (L - ir[0]) * 1.1
        nA = eT![1] + (A - ir[1]) * 0.5
        nB = eT![2] + (B - ir[2]) * 0.5
      }
      const [r, g, b] = lab2rgb(nL, nA, nB)
      d[i] = r
      d[i + 1] = g
      d[i + 2] = b
    }
    ctx.putImageData(img, 0, 0)
    const url = await new Promise<string>((ok) => cv.toBlob((bl) => ok(bl ? URL.createObjectURL(bl) : cv.toDataURL()), 'image/webp', 0.9))
    done.set(key, url)
    return url
  })()
  cache.set(key, job)
  job.catch(() => cache.delete(key))
  return job
}

/** La main (en feutrine) de la bonne couleur pour caresser : celle de la peau de son personnage (1 très claire … 5 foncée). */
export function teinteMain(avatar?: string | null): number {
  if (!avatar) return 2
  const look = lookOf(avatar)
  const L = skinLab(persoOf(look), look)[0]
  return L >= 78 ? 1 : L >= 68 ? 2 : L >= 55 ? 3 : L >= 38 ? 4 : 5
}

/** Ce qui repasse devant un vêtement de la boutique (écharpe, manteau) : les cheveux et la barbe, partout
 *  (ils tombent sur les épaules), et la peau de la tête jusqu'à la hauteur `cut` (fraction de la toile),
 *  effacée en douceur juste dessous (avec les yeux, la bouche et les sourcils). Le vêtement passe ainsi sous le menton et sous les cheveux : il a l'air
 *  porté, pas collé par-dessus. Les masques de la figurine : vert = cheveux, rouge = peau. */
const dessus = new Map<string, Promise<string>>()
const dessusFait = new Map<string, string>()
/** `mains` : la peau repasse aussi devant sur les côtés (bras et mains), plus loin que `demi` du centre `cx`
 *  (fractions de la largeur) — pour une robe, une jupe ou un short, que les bras longent. */
export type Mains = { cx: number; demi: number; depuis?: number }
/** `cou` : le cou reste devant ce qui se porte (un col ouvert), jusqu'à `bas` (fraction de la toile), puis s'efface
 *  sur `fondu` (0,02 par défaut). */
export type Cou = { cx: number; demi: number; bas: number; fondu?: number }
const cleDessus = (src: string, cut: number, mains?: Mains | null, cou?: Cou | null) =>
  `${src}|${cut.toFixed(3)}|${mains ? `${mains.cx.toFixed(3)},${mains.demi.toFixed(3)},${mains.depuis ?? 0}` : ''}|${cou ? `${cou.cx.toFixed(3)},${cou.demi.toFixed(3)},${cou.bas.toFixed(4)},${(cou.fondu ?? 0.02).toFixed(4)}` : ''}`
export const dessusPret = (src: string, cut: number, mains?: Mains | null, cou?: Cou | null) => dessusFait.get(cleDessus(src, cut, mains, cou))
export function renderDessus(p: Perso, src: string, cut: number, mains?: Mains | null, cou?: Cou | null): Promise<string> {
  const key = cleDessus(src, cut, mains, cou)
  const hit = dessus.get(key)
  if (hit) return hit
  const job = (async () => {
    const [im, mask] = await Promise.all([load(src), load(`./art/persos/${p.id}-m.webp`)])
    const W = im.naturalWidth, H = im.naturalHeight
    const cv = document.createElement('canvas')
    cv.width = W
    cv.height = H
    const ctx = cv.getContext('2d', { willReadFrequently: true })!
    const m = masqueTenue(ctx, mask, p.id, W, H)
    // l'opacité de ce qui repasse devant, adoucie d'un pixel (les masques ont des bords nets)
    const a = new Float32Array(W * H)
    const y0 = cut * H, fondu = 0.018 * H
    const mx = mains ? mains.cx * W : 0, md = mains ? mains.demi * W : 0
    const fonduCou = cou?.fondu ?? 0.02
    for (let y = 0; y < H; y++) {
      const haut = y < y0 ? 1 : Math.max(0, 1 - (y - y0) / fondu)
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4
        // sur les côtés, les bras et les mains (fondu sur quelques pixels)
        const cote = mains && y >= (mains.depuis ?? 0) * H ? Math.max(0, Math.min(1, (Math.abs(x - mx) - md) / (0.02 * W))) : 0
        // le cou, devant un col ouvert (chemise, veste) : sinon le dos du col passerait dessus
        const devant = cou && y < (cou.bas + fonduCou) * H ? Math.max(0, Math.min(1, (cou.demi * W - Math.abs(x - cou.cx * W)) / (0.015 * W))) * Math.max(0, Math.min(1, (cou.bas * H - y) / (fonduCou * H) + 1)) : 0
        const peau = Math.max(haut, cote, devant)
        // la peau, et les yeux, la bouche et les sourcils (bleu), qui sont dans le visage
        a[y * W + x] = Math.max(m[i + 1] / 255, (Math.max(m[i], haut && m[i + 2] > 40 ? 255 : 0) / 255) * peau)
      }
    }
    const b = new Float32Array(W * H)
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        let s = 0, n = 0
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++) {
            const yy = y + dy, xx = x + dx
            if (yy < 0 || yy >= H || xx < 0 || xx >= W) continue
            s += a[yy * W + xx]
            n++
          }
        b[y * W + x] = s / n
      }
    ctx.clearRect(0, 0, W, H)
    ctx.drawImage(im, 0, 0)
    const img = ctx.getImageData(0, 0, W, H)
    const d = img.data
    // le bord adouci déborde d'un pixel sur ce qui est à côté (l'ancien habit, caché sous le nouveau) : ce pixel prend
    // la couleur de ses voisins qui repassent devant, sinon un liseré de l'ancien habit suivrait les cheveux
    const o = new Uint8ClampedArray(d)
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const k = y * W + x
        if (a[k] >= 0.5 || b[k] <= 0) continue
        let r = 0, g = 0, bl = 0, n = 0
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++) {
            const yy = y + dy, xx = x + dx
            if (yy < 0 || yy >= H || xx < 0 || xx >= W) continue
            const w = a[yy * W + xx] * (o[(yy * W + xx) * 4 + 3] / 255)
            if (w < 0.5) continue
            r += o[(yy * W + xx) * 4] * w
            g += o[(yy * W + xx) * 4 + 1] * w
            bl += o[(yy * W + xx) * 4 + 2] * w
            n += w
          }
        if (!n) {
          // rien devant à prolonger : ce pixel d'à côté (l'ancien habit, souvent) ne repasse pas devant le nouveau —
          // sauf là où la peau s'efface en douceur (le cou sur les épaules), qui garde sa propre couleur
          if (a[k] <= 0) d[k * 4 + 3] = 0
          continue
        }
        d[k * 4] = r / n
        d[k * 4 + 1] = g / n
        d[k * 4 + 2] = bl / n
      }
    for (let k = 0; k < W * H; k++) d[k * 4 + 3] = Math.round(d[k * 4 + 3] * b[k])
    ctx.putImageData(img, 0, 0)
    const url = await new Promise<string>((ok) => cv.toBlob((bl) => ok(bl ? URL.createObjectURL(bl) : cv.toDataURL()), 'image/png'))
    dessusFait.set(key, url)
    return url
  })()
  dessus.set(key, job)
  job.catch(() => dessus.delete(key))
  return job
}

/** Le haut des chaussures, une fois le pantalon retiré : leur bord suivait le masque, en marches d'escalier avec une
 *  pointe de chaque côté (un pantalon blanc sur des baskets blanches). Il est arrondi : chaque pixel du bord prend
 *  l'opacité moyenne de ses voisins, et ce qui est isolé s'efface. */
function chaussuresNettes(d: Uint8ClampedArray, m: Uint8ClampedArray, retire: Uint8Array, W: number, H: number, haut: number) {
  const ya = Math.max(3, haut - 14), yz = Math.min(H - 4, haut + 14)
  // seulement si le pantalon touchait les chaussures (des jambes déjà nues ou un collant : rien n'a bougé)
  let touche = 0
  for (let y = ya; y < yz; y++) for (let x = 0; x < W; x++) if (retire[y * W + x] && !d[(y * W + x) * 4 + 3] && d[((y + 1) * W + x) * 4 + 3] > 0) touche++
  if (touche < 12) return
  for (let tour = 0; tour < 2; tour++) {
    const a = new Float32Array(W * H)
    for (let k = (ya - 3) * W; k < (yz + 4) * W; k++) a[k] = m[k * 4] >= 128 ? 1 : d[k * 4 + 3] / 255
    for (let y = ya; y < yz; y++)
      for (let x = 3; x < W - 3; x++) {
        const k = y * W + x
        if (!d[k * 4 + 3] || zoneHabit(m[k * 4 + 2]) !== Z_CHAUSSURES || m[k * 4] >= 128) continue
        let s = 0, n = 0
        for (let dy = -3; dy <= 3; dy++)
          for (let dx = -3; dx <= 3; dx++) {
            if (dx * dx + dy * dy > 10) continue
            s += a[k + dy * W + dx]
            n++
          }
        const f = Math.max(0, Math.min(1, (s / n - 0.42) / 0.2))
        if (f < 1) d[k * 4 + 3] = Math.round(d[k * 4 + 3] * f)
      }
  }
}

/** Le bord des mains, là où elles touchaient le pantalon qu'on vient de retirer : en marches d'escalier, il est arrondi
 *  (l'opacité moyenne des voisins), et les miettes s'effacent. */
function mainsNettes(d: Uint8ClampedArray, m: Uint8ClampedArray, retire: Uint8Array, W: number, H: number) {
  const ya = Math.round(0.55 * H), yz = Math.round(0.82 * H)
  const a = new Float32Array(W * H)
  for (let tour = 0; tour < 2; tour++) {
    for (let k = (ya - 3) * W; k < (yz + 4) * W; k++) a[k] = d[k * 4 + 3] / 255
    for (let y = ya; y < yz; y++)
      for (let x = 3; x < W - 3; x++) {
        const k = y * W + x
        if (!d[k * 4 + 3] || zoneHabit(m[k * 4 + 2]) || m[k * 4 + 1] >= 128) continue
        let s = 0, n = 0, pres = false
        for (let dy = -3; dy <= 3; dy++)
          for (let dx = -3; dx <= 3; dx++) {
            if (dx * dx + dy * dy > 10) continue
            s += a[k + dy * W + dx]
            n++
            pres ||= !!retire[k + dy * W + dx]
          }
        if (!pres) continue
        const f = Math.max(0, Math.min(1, (s / n - 0.4) / 0.2))
        if (f < 1) d[k * 4 + 3] = Math.round(d[k * 4 + 3] * f)
      }
  }
}

/** Dans des chaussures de la boutique : la figurine sans les siennes. Ses jambes (son pantalon, son collant) descendent
 *  de quelques pixels à leur place, pour entrer dans les nouvelles sans laisser de jour. */
const sansChaussures = new Map<string, Promise<string>>()
const sansChaussuresFait = new Map<string, string>()
/** L'ouverture des nouvelles chaussures (fractions de la toile) : sa hauteur, et leurs bords gauche et droit. */
export type Ouverture = { y: number; g: number; d: number; m: number }
const cleSansChaussures = (src: string, o: Ouverture) => `${src}|${o.y.toFixed(3)},${o.g.toFixed(3)},${o.d.toFixed(3)}`
export const sansChaussuresPret = (src: string, o: Ouverture) => sansChaussuresFait.get(cleSansChaussures(src, o))
export function renderSansChaussures(p: Perso, src: string, o: Ouverture): Promise<string> {
  const key = cleSansChaussures(src, o)
  const hit = sansChaussures.get(key)
  if (hit) return hit
  const job = (async () => {
    const [im, mask] = await Promise.all([load(src), load(`./art/persos/${p.id}-m.webp`)])
    const W = im.naturalWidth, H = im.naturalHeight
    const cv = document.createElement('canvas')
    cv.width = W
    cv.height = H
    const ctx = cv.getContext('2d', { willReadFrequently: true })!
    const m = masqueTenue(ctx, mask, p.id, W, H)
    ctx.clearRect(0, 0, W, H)
    ctx.drawImage(im, 0, 0)
    const img = ctx.getImageData(0, 0, W, H)
    const d = img.data
    const haut = Math.round((TENUES[p.id]?.ct ?? 0.9) * H)
    const retire = new Uint8Array(W * H)
    for (let y = haut - 24; y < H; y++)
      for (let x = 0; x < W; x++) {
        const k = y * W + x
        if (d[k * 4 + 3] && zoneHabit(m[k * 4 + 2]) === Z_CHAUSSURES && m[k * 4] < 128) {
          d[k * 4 + 3] = 0
          retire[k] = 1
        }
      }
    sansLisere(d, m, retire, W, H)
    // un reste de chaussure rangé avec la peau, à côté de la jambe : la jambe ne s'élargit pas en arrivant au pied
    {
      const r = haut - 15
      for (let y = r + 1; y < H; y++)
        for (let x = 1; x < W - 1; x++) {
          const k = r * W + x
          if (d[(y * W + x) * 4 + 3] && d[(k - 1) * 4 + 3] < 128 && d[k * 4 + 3] < 128 && d[(k + 1) * 4 + 3] < 128) d[(y * W + x) * 4 + 3] = 0
        }
    }
    // la jambe continue vers le bas, colonne par colonne (là où elle arrivait bien jusqu'à la chaussure)
    for (let x = 0; x < W; x++) {
      let y = haut + 6
      while (y > haut - 10 && d[(y * W + x) * 4 + 3] < 200) y--
      if (y <= haut - 10) continue
      const ok = (v: number) => d[(v * W + x) * 4 + 3] >= 200
      if (!ok(y - 3) || !ok(y - 6)) continue
      for (let v = y; v < Math.min(H, haut + 22); v++) {
        const i = (v * W + x) * 4
        const j = ((y - 2 - ((v - y) % 4)) * W + x) * 4
        d[i] = d[j]
        d[i + 1] = d[j + 1]
        d[i + 2] = d[j + 2]
        d[i + 3] = 255
      }
    }
    // … et s'arrête dans la nouvelle : coupée au bord de son ouverture, le bas du pantalon rentrant un peu de chaque côté
    // (plus large qu'elle, il dépassait d'un coin à angle droit). Les mains d'un bébé, juste à côté, restent.
    const yc = o.y * H, yh = yc - 0.036 * H
    // la largeur du bas là où il commence à rentrer (sans les mains)
    let e0 = W, e1 = -1
    for (let x = 0; x < W; x++) {
      const i = (Math.floor(yh) * W + x) * 4
      if (d[i + 3] < 128 || (m[i] >= 128 && (x < o.g * W + 2 || x > o.d * W - 2))) continue
      if (x < e0) e0 = x
      if (x > e1) e1 = x
    }
    const f0 = o.g * W + 0.07 * o.m * W, f1 = o.d * W - 0.07 * o.m * W
    const p0 = Math.min(f0, e0 - 0.5), p1 = Math.max(f1, e1 + 0.5)
    for (let y = Math.max(0, Math.floor(yh)); y < H; y++) {
      const t = Math.min(1, (y - yh) / (yc - yh))
      const g = p0 + (f0 - p0) * t ** 1.7, dr = p1 + (f1 - p1) * t ** 1.7
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4
        if (!d[i + 3]) continue
        if (m[i] >= 128 && y < 0.81 * H && (x < o.g * W + 2 || x > o.d * W - 2)) continue
        const f = y > yc ? 0 : Math.max(0, Math.min(1, Math.min(x - g, dr - x) + 0.5))
        if (f < 1) d[i + 3] = Math.round(d[i + 3] * f)
      }
    }
    ctx.putImageData(img, 0, 0)
    const url = await new Promise<string>((ok) => cv.toBlob((bl) => ok(bl ? URL.createObjectURL(bl) : cv.toDataURL()), 'image/png'))
    sansChaussuresFait.set(key, url)
    return url
  })()
  sansChaussures.set(key, job)
  job.catch(() => sansChaussures.delete(key))
  return job
}

/** Changer de bas (jupe, short, robe) : sous l'ourlet `ourlet` (fraction de la toile), le pantalon ou la jupe de
 *  la figurine est retiré jusqu'aux chaussures, et des jambes nues en feutrine sont redessinées derrière
 *  (public/art/persos/jambe.webp, prise sur une figurine en short, teintée de la couleur de ses mains).
 *  Le nouvel habit remplace ainsi son bas au lieu de se poser par-dessus. */
const jambes = new Map<string, Promise<string>>()
const jambesFait = new Map<string, string>()
/** `haut` : où son haut d'origine est coupé (`depuis`, fraction de la toile).
 *  - Une robe à bretelles se porte par-dessus son haut, comme une robe chasuble (Elisa, 18 déc. : « que chaque vêtement
 *    aille aux personnages » — les bras et les épaules nus redessinés avaient l'air découpés dans du carton, surtout sur
 *    les bébés) : seul ce qui dépasse sous son ourlet (une tunique) s'en va, d'un trait droit qu'on ne voit pas.
 *  - Un bas de la boutique sur une tunique ou une grenouillère (`ourlet`) : son haut est raccourci à hauteur des
 *    poignets et repasse devant le bas, comme n'importe quel haut. La coupe se voit : c'est un ourlet, à peine arrondi
 *    (plus bas au milieu), au bord adouci et un peu ombré — pas un trait droit avec une encoche de chaque côté. */
export type HautNu = { depuis: number; ourlet?: boolean }
const cleJambes = (src: string, ourlet: number | null, haut?: HautNu | null) => `${src}|${ourlet == null ? '' : ourlet.toFixed(3)}|${haut ? `${haut.depuis.toFixed(3)},${haut.ourlet ? 1 : 0}` : ''}`
export const jambesPret = (src: string, ourlet: number | null, haut?: HautNu | null) => jambesFait.get(cleJambes(src, ourlet, haut))
/** `ourlet` nul : pas de jambes nues à dessiner (un jean), seulement son haut à raccourcir. */
export function renderJambes(p: Perso, src: string, ourlet: number | null, haut?: HautNu | null): Promise<string> {
  const key = cleJambes(src, ourlet, haut)
  const hit = jambes.get(key)
  if (hit) return hit
  const corps = CORPS[p.id]
  if (!corps) return Promise.resolve(src)
  const job = (async () => {
    const [im, mask, jambe] = await Promise.all([load(src), load(`./art/persos/${p.id}-m.webp`), load('./art/persos/jambe.webp')])
    const W = im.naturalWidth, H = im.naturalHeight
    const cv = document.createElement('canvas')
    cv.width = W
    cv.height = H
    const ctx = cv.getContext('2d', { willReadFrequently: true })!
    const m = masqueTenue(ctx, mask, p.id, W, H)
    ctx.clearRect(0, 0, W, H)
    ctx.drawImage(im, 0, 0)
    const img = ctx.getImageData(0, 0, W, H)
    const d = img.data
    const [pl, wl, pr, wr, , , , hy] = corps
    const peau = ourlet == null ? null : couleurJambes(p, d, m, W, H, hy)
    const y0 = ourlet == null ? H : Math.max(0, Math.round((ourlet - 0.025) * H))
    // le haut de ses chaussures (d'après le masque) : les jambes nues s'arrêtent là
    const hautCh = Math.round((TENUES[p.id]?.ct ?? corps[4] - 0.06) * H)
    const pieds = [[pl, wl], [pr, wr]].map(([cx, fw]) => ({ cx, fw, haut: hautCh }))
    // la ligne où son haut est coupé, colonne par colonne : droite, ou en ourlet (2 à 3 pixels plus bas au milieu)
    let coupe: Float32Array | null = null
    if (haut) {
      coupe = new Float32Array(W).fill(haut.depuis * H)
      if (haut.ourlet) {
        const yc = Math.round(haut.depuis * H)
        let xa = W, xb = -1
        for (let y = Math.max(0, yc - 4); y <= Math.min(H - 1, yc + 4); y++)
          for (let x = 0; x < W; x++) {
            const i = (y * W + x) * 4
            if (d[i + 3] > 128 && zoneHabit(m[i + 2]) === Z_HAUT) {
              if (x < xa) xa = x
              if (x > xb) xb = x
            }
          }
        if (xb > xa) {
          const c = (xa + xb) / 2, r = (xb - xa) / 2
          for (let x = 0; x < W; x++) {
            const u = Math.max(-1, Math.min(1, (x - c) / r))
            coupe[x] += 0.006 * H * (1 - u * u)
          }
        }
      }
    }
    // son ancien bas s'en va tout entier (avec ses collants, ses chaussettes) — pas seulement sous l'ourlet : sa
    // ceinture dépassait au-dessus du nouveau, ses côtés autour ; et son haut, sous la ligne où il est coupé
    const retire = new Uint8Array(W * H)
    for (let k = 0; k < W * H; k++) {
      const i = k * 4
      if (!d[i + 3]) continue
      const z = zoneHabit(m[i + 2])
      if (ourlet != null && (z === Z_BAS || z === Z_JAMBES)) {
        d[i + 3] = 0
        retire[k] = 1
      } else if (coupe && z === Z_HAUT) {
        // le milieu du pixel par rapport à la ligne (négatif : au-dessus)
        const dy = ((k / W) | 0) + 0.5 - coupe[k % W]
        if (dy >= 0.5) {
          d[i + 3] = 0
          retire[k] = 1
        } else if (haut!.ourlet && dy > -4) {
          // le bord de l'ourlet : adouci sur un pixel, et l'étoffe qui s'arrondit, un peu dans l'ombre
          if (dy > -0.5) d[i + 3] = Math.round(d[i + 3] * (0.5 - dy))
          const f = 1 - 0.15 * (1 + dy / 4) * (1 + dy / 4)
          d[i] *= f
          d[i + 1] *= f
          d[i + 2] *= f
        }
      }
    }
    sansLisere(d, m, retire, W, H)
    if (ourlet != null) {
      chaussuresNettes(d, m, retire, W, H, hautCh)
      mainsNettes(d, m, retire, W, H)
    }
    sansMiettes(d, W, H)
    ctx.putImageData(img, 0, 0)
    if (ourlet != null && peau) {
      // une jambe teintée à la couleur de sa peau (ou de son collant)
      const tc = jambeTeintee(jambe, peau)
      // derrière ce qui reste (les chaussures passent devant)
      ctx.globalCompositeOperation = 'destination-over'
      for (const { cx, fw, haut } of pieds) {
        // dans la largeur de sa chaussure (sur une petite figurine, la jambe dépassait d'un trait à côté)
        const chaussure = (x: number) => {
          if (x < 0 || x >= W) return false
          let n = 0
          for (let y = haut + 4; y < Math.min(H, haut + 14); y++) if (d[(y * W + x) * 4 + 3] > 200 && zoneHabit(m[(y * W + x) * 4 + 2]) === Z_CHAUSSURES) n++
          return n >= 7
        }
        let c0 = Math.round(cx * W), c1 = c0
        while (chaussure(c0 - 1)) c0--
        while (chaussure(c1 + 1)) c1++
        const lw = c1 - c0 > fw * 0.5 * W ? Math.min(fw * 0.82 * W, c1 - c0 + 1) : fw * 0.82 * W
        const mil = c1 - c0 > fw * 0.5 * W ? Math.max(c0 + lw * 0.42, Math.min(c1 - lw * 0.42, cx * W)) : cx * W
        // ses propres jambes, si elle les a déjà nues (un short, une robe) : on ne redessine que ce qui manque au-dessus —
        // sinon la seconde jambe, pas tout à fait à la même place, dépassait d'un trait à côté de la vraie
        let bout = haut + 0.018 * H
        for (let y = Math.min(H - 1, haut - 2); y > y0; y--) {
          let n = 0
          for (let x = Math.max(0, Math.round((cx - fw / 2) * W)); x <= Math.min(W - 1, Math.round((cx + fw / 2) * W)); x++) if (m[(y * W + x) * 4] >= 128 && d[(y * W + x) * 4 + 3] > 200) n++
          if (n < lw * 0.7) break
          bout = y + 1
        }
        ctx.save()
        ctx.beginPath()
        ctx.rect(0, 0, W, bout)
        ctx.clip()
        ctx.drawImage(tc, mil - lw / 2, y0 - 0.01 * H, lw, haut - y0 + 0.028 * H)
        ctx.restore()
      }
    }
    ctx.globalCompositeOperation = 'source-over'
    const url = await new Promise<string>((ok) => cv.toBlob((bl) => ok(bl ? URL.createObjectURL(bl) : cv.toDataURL()), 'image/png'))
    jambesFait.set(key, url)
    return url
  })()
  jambes.set(key, job)
  job.catch(() => jambes.delete(key))
  return job
}

/** Remplacer un habit de la figurine par un nouveau (`pieces` : images posées dans leurs boîtes, fractions de la toile).
 *  Dans la bande `[y0, y1]`, ce qui dépasse du nouvel habit et n'est ni peau ni cheveux (c'était l'ancien) est retiré :
 *  - `etendue` : on garde tout ce qui est entre ses bords sur chaque ligne (l'encolure creuse d'un pull garde le cou) ;
 *  - `forme` : on garde seulement ce qu'il couvre (deux chaussures, et rien entre elles).
 *  `jambes` : les trous laissés (un pantalon raccourci au-dessus de chaussures plus basses) montrent des jambes nues. */
export type PieceHabit = { art: string; l: number; t: number; w: number; h: number; flip?: boolean; manches?: [number, number] }

/** Le dessin et le masque de détourage doivent suivre exactement la même couture.
 * On garde l'encolure et l'ourlet intacts. Sur les côtés, la manche se raccourcit
 * progressivement à partir de l'épaule, sans découper le poignet tricoté. */
const ajustements = new Map<string, Promise<string>>()
export function cleManches(q?: PieceHabit) {
  if (!q?.manches || Math.min(...q.manches) > 0.985) return null
  return q.art + ':' + q.manches.join(',')
}
export function ajusterManches(q: PieceHabit): Promise<string> {
  const src = './art/persos/' + q.art + '.webp'
  const cle = cleManches(q)
  if (!cle || !q.manches) return Promise.resolve(src)
  const hit = ajustements.get(cle)
  if (hit) return hit
  const [g, d] = q.manches
  const job = load(src).then((im) => {
    const cv = document.createElement('canvas')
    const w = im.naturalWidth, h = im.naturalHeight
    cv.width = w
    cv.height = h
    const ctx = cv.getContext('2d')!
    const epaule = Math.round(h * DEBUT_MANCHE)
    ctx.drawImage(im, 0, 0, w, epaule, 0, 0, w, epaule)
    for (let x = 0; x < w; x++) {
      const cote = Math.min(x, w - x - 1) / w
      const u = Math.max(0, Math.min(1, (0.25 - cote) / 0.085))
      const perte = (1 - (x < w / 2 ? g : d)) * u * u * (3 - 2 * u)
      ctx.drawImage(im, x, epaule, 1, h - epaule, x, epaule, 1, (h - epaule) * (1 - perte))
    }
    return cv.toDataURL('image/png')
  }).catch(() => {
    ajustements.delete(cle)
    return src
  })
  if (ajustements.size >= 24) ajustements.delete(ajustements.keys().next().value!)
  ajustements.set(cle, job)
  return job
}
export type Remplacement = { pieces: PieceHabit[]; y0: number; y1: number; regle: 'etendue' | 'forme'; jambes?: boolean; zones?: number[] }
const sans = new Map<string, Promise<string>>()
const sansFait = new Map<string, string>()
const cleSans = (src: string, r: Remplacement) =>
  `${src}|${r.regle}|${r.y0.toFixed(3)},${r.y1.toFixed(3)}|${r.jambes ? 1 : 0}|${r.zones?.join('') ?? ''}|${r.pieces.map((q) => `${q.art},${q.l.toFixed(3)},${q.t.toFixed(3)},${q.w.toFixed(3)},${q.h.toFixed(3)},${q.flip ? 1 : 0}`).join(';')}`
export const sansPret = (src: string, r: Remplacement) => sansFait.get(cleSans(src, r))
export function renderSans(p: Perso, src: string, r: Remplacement): Promise<string> {
  const key = cleSans(src, r)
  const hit = sans.get(key)
  if (hit) return hit
  const job = (async () => {
    const arts = [...new Set(r.pieces.map((q) => q.art))]
    const [im, mask, jambe, ...imgs] = await Promise.all([load(src), load(`./art/persos/${p.id}-m.webp`), load('./art/persos/jambe.webp'), ...arts.map((a) => load(`./art/persos/${a}.webp`))])
    const W = im.naturalWidth, H = im.naturalHeight
    const cv = document.createElement('canvas')
    cv.width = W
    cv.height = H
    const ctx = cv.getContext('2d', { willReadFrequently: true })!
    const m = masqueTenue(ctx, mask, p.id, W, H)
    ctx.clearRect(0, 0, W, H)
    for (const q of r.pieces) {
      const hab = imgs[arts.indexOf(q.art)]
      ctx.save()
      if (q.flip) {
        ctx.translate((q.l * 2 + q.w) * W, 0)
        ctx.scale(-1, 1)
      }
      ctx.drawImage(hab, q.l * W, q.t * H, q.w * W, q.h * H)
      ctx.restore()
    }
    const n = ctx.getImageData(0, 0, W, H).data
    ctx.clearRect(0, 0, W, H)
    ctx.drawImage(im, 0, 0)
    const img = ctx.getImageData(0, 0, W, H)
    const d = img.data
    const ya = Math.max(0, Math.round(r.y0 * H)), yz = Math.min(H, Math.round(r.y1 * H))
    // les cheveux, élargis de 3 pixels (les perles des tresses ne sont pas dans le masque)
    const cheveux = new Uint8Array(W * H)
    for (let y = Math.max(0, ya - 3); y < Math.min(H, yz + 3); y++)
      for (let x = 0; x < W; x++) {
        if (m[(y * W + x) * 4 + 1] < 128) continue
        for (let yy = Math.max(0, y - 3); yy <= Math.min(H - 1, y + 3); yy++)
          for (let xx = Math.max(0, x - 3); xx <= Math.min(W - 1, x + 3); xx++) cheveux[yy * W + xx] = 1
      }
    let troue = false
    if (r.zones) {
      // l'habit d'origine que le nouveau remplace (son bas, ses chaussures…) s'en va tout entier, d'après le masque :
      // rien de lui ne dépasse plus autour du nouveau, ni au-dessus
      const retire = new Uint8Array(W * H)
      for (let k = 0; k < W * H; k++) {
        const i = k * 4
        if (!d[i + 3] || !r.zones.includes(zoneHabit(m[i + 2]))) continue
        d[i + 3] = 0
        retire[k] = 1
        // un trou à combler seulement là où le nouvel habit ne couvre pas
        if (n[i + 3] <= 60) troue = true
      }
      sansLisere(d, m, retire, W, H)
    } else
    for (let y = ya; y < yz; y++) {
      let x0 = W, x1 = -1
      if (r.regle === 'etendue')
        for (let x = 0; x < W; x++)
          if (n[(y * W + x) * 4 + 3] > 60) {
            if (x < x0) x0 = x
            x1 = x
          }
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4
        if (r.regle === 'etendue' ? x >= x0 && x <= x1 : n[i + 3] > 60) continue
        if (!d[i + 3] || m[i] > 128 || cheveux[y * W + x] || m[i + 2] > 40) continue
        d[i + 3] = 0
        troue = true
      }
    }
    sansMiettes(d, W, H)
    ctx.putImageData(img, 0, 0)
    const corps = CORPS[p.id]
    if (r.jambes && troue && corps) {
      // des jambes nues derrière (de la couleur de sa peau, ou de son collant), là où l'ancien a laissé un jour
      const [pl, wl, pr, wr, , , , hy] = corps
      const tc = jambeTeintee(jambe, couleurJambes(p, d, m, W, H, hy))
      ctx.globalCompositeOperation = 'destination-over'
      for (const [cx, fw] of [[pl, wl], [pr, wr]]) {
        const lw = fw * 0.82 * W
        ctx.drawImage(tc, cx * W - lw / 2, ya - 0.03 * H, lw, yz - ya + 0.02 * H)
      }
      ctx.globalCompositeOperation = 'source-over'
    }
    const url = await new Promise<string>((ok) => cv.toBlob((bl) => ok(bl ? URL.createObjectURL(bl) : cv.toDataURL()), 'image/png'))
    sansFait.set(key, url)
    return url
  })()
  sans.set(key, job)
  job.catch(() => sans.delete(key))
  return job
}

/** Enfiler un haut ou une veste « porté » (hab-<nom>.webp, manches le long du corps) : l'ancien haut de la figurine
 *  ne doit plus dépasser. Dans la bande du nouvel habit, ce qui n'est ni peau ni cheveux et qu'il ne couvre pas :
 *  - au-dessus de lui, au milieu (l'encolure) : devient de la peau sous un haut (`peau`), reste sous une veste (`garde`,
 *    on voit le haut porté dessous) ;
 *  - au-dessus de lui, sur les côtés (une épaule plus haute que celle du nouvel habit) : prend son tissu ;
 *  - sur les côtés (anciennes manches, entre le bras et le corps) : s'en va ;
 *  - sous son ourlet (`peau` seulement) : un ancien haut un peu plus long est « rentré » — le bas de la figurine
 *    remonte jusqu'à l'ourlet. Un haut vraiment plus long (robe, tunique) reste visible dessous. */
export type Enfile = { piece: PieceHabit; mode: 'peau' | 'garde'; menton: number; buste?: [number, number]; poignets?: number }
const enfile = new Map<string, Promise<string>>()
const enfileFait = new Map<string, string>()
const cleEnfile = (src: string, e: Enfile) => `${src}|${e.mode}|${e.menton.toFixed(3)}|${e.buste?.map((v) => v.toFixed(3)).join(',') ?? ''},${e.poignets?.toFixed(3) ?? ''}|${e.piece.art},${e.piece.l.toFixed(4)},${e.piece.t.toFixed(4)},${e.piece.w.toFixed(4)},${e.piece.h.toFixed(4)}|${cleManches(e.piece) ?? ''}`
export const enfilePret = (src: string, e: Enfile) => enfileFait.get(cleEnfile(src, e))
export function renderEnfile(p: Perso, src: string, e: Enfile): Promise<string> {
  const key = cleEnfile(src, e)
  const hit = enfile.get(key)
  if (hit) return hit
  const job = (async () => {
    const q = e.piece
    const [im, mask, hab] = await Promise.all([load(src), load(`./art/persos/${p.id}-m.webp`), ajusterManches(q).then(load)])
    const W = im.naturalWidth, H = im.naturalHeight
    const cv = document.createElement('canvas')
    cv.width = W
    cv.height = H
    const ctx = cv.getContext('2d', { willReadFrequently: true })!
    const m = masqueTenue(ctx, mask, p.id, W, H)
    ctx.clearRect(0, 0, W, H)
    ctx.drawImage(hab, q.l * W, q.t * H, q.w * W, q.h * H)
    const n = ctx.getImageData(0, 0, W, H).data
    ctx.clearRect(0, 0, W, H)
    ctx.drawImage(im, 0, 0)
    const img = ctx.getImageData(0, 0, W, H)
    const d = img.data
    /** l'image avant qu'on y touche (un trou d'épingle la retrouve, voir plus bas) */
    const d0 = new Uint8ClampedArray(d)
    // la bande où l'on travaille : jamais plus haut que le menton (le visage, les lunettes ne sont pas un habit)
    let ya = Math.max(0, Math.round(Math.max(q.t - 0.05, e.menton - 0.03) * H))
    const yz = Math.min(H, Math.round((q.t + q.h + 0.012) * H))
    // … sauf son ancien haut lui-même, qui peut monter plus haut sur les côtés (une capuche derrière la nuque : il en
    // restait un bout de chaque côté de la mâchoire) : d'après le masque, on part de son point le plus haut
    for (let y = Math.max(0, Math.round((e.menton - 0.12) * H)); y < ya; y++) {
      let ici = false
      for (let x = 0; x < W && !ici; x++) {
        const i = (y * W + x) * 4
        ici = zoneHabit(m[i + 2]) === Z_HAUT && m[i] < 128 && m[i + 1] < 128
      }
      if (ici) {
        ya = y
        break
      }
    }
    // en largeur : tout l'ancien haut, même plus large que le nouvel habit (une veste ample laissait un trait de sa manche
    // le long du bras)
    let xa = Math.max(0, Math.floor(q.l * W) - 2), xz = Math.min(W, Math.ceil((q.l + q.w) * W) + 2)
    for (let y = ya; y < yz; y++)
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4
        if (m[i + 3] > 0 && zoneHabit(m[i + 2]) === Z_HAUT && m[i + 1] < 128) {
          if (x < xa) xa = x
          if (x >= xz) xz = x + 1
        }
      }
    const cx = (q.l + q.w / 2) * W
    const max0 = Math.round(0.11 * H)
    // la demi-largeur du cou (pas celle de l'encolure, plus large)
    const nuque = 0.06 * W
    const cou = q.w * W * 0.17
    // couvert : sous le nouvel habit, là où il est bien opaque (sous son bord adouci, l'ancien se verrait au travers)
    const couvert = (x: number, y: number) => n[(y * W + x) * 4 + 3] > 215
    // les cheveux (sans marge : un liseré de l'ancien habit resterait le long des cheveux)
    const cheveux = new Uint8Array(W * H)
    for (let y = ya; y < Math.min(H, yz + max0 + 6); y++)
      for (let x = 0; x < W; x++) {
        if (m[(y * W + x) * 4 + 1] < 128) continue
        cheveux[y * W + x] = 1
      }
    /** ce qu'on a retiré : derrière, s'il y a des cheveux juste à côté, ils continuent (voir plus bas) */
    const vide = new Uint8Array(W * H)
    const oter = (x: number, y: number) => {
      d[(y * W + x) * 4 + 3] = 0
      vide[y * W + x] = 1
    }
    // le bord des cheveux contre l'ancien habit (deux pixels, où les deux se mélangent) va avec l'habit : il ne compte
    // plus comme des cheveux, et à la fin ce qu'il en reste reprend leur couleur (voir « rogné », plus bas)
    const rogne = new Uint8Array(W * H)
    for (let tour = 0; tour < 2; tour++) {
      const habit = (x: number, y: number) => {
        if (x < 0 || x >= W || y < 0 || y >= H) return false
        if (rogne[y * W + x]) return true
        const i = (y * W + x) * 4
        return d[i + 3] > 200 && zoneHabit(m[i + 2]) === Z_HAUT && !cheveux[y * W + x]
      }
      const bord: number[] = []
      for (let y = ya; y < yz; y++)
        for (let x = xa; x < xz; x++)
          if (cheveux[y * W + x] && (habit(x - 1, y) || habit(x + 1, y) || habit(x, y - 1) || habit(x, y + 1))) bord.push(y * W + x)
      for (const k of bord) {
        cheveux[k] = 0
        rogne[k] = 1
        m[k * 4 + 1] = 0
      }
    }
    /** un pixel de son haut d'origine (d'après le masque — plus « ni peau ni cheveux » : son bas, ses bijoux n'en sont pas) */
    const ancien = (x: number, y: number) => {
      const i = (y * W + x) * 4
      return d[i + 3] > 0 && zoneHabit(m[i + 2]) === Z_HAUT && !cheveux[y * W + x]
    }
    // par colonne : où le nouvel habit commence et où il finit
    const debut = new Int32Array(W).fill(-1), fin = new Int32Array(W).fill(-1)
    for (let x = xa; x < xz; x++)
      for (let y = 0; y < H; y++)
        if (couvert(x, y)) {
          if (debut[x] < 0) debut[x] = y
          fin[x] = y
        }
    // l'ourlet du corps de l'habit (au milieu), et par ligne le corps de l'habit : le morceau qui contient le milieu.
    // Près de l'ourlet (qui s'arrondit, se fend…) et dessous, on garde celui d'un peu plus haut.
    const cxi = Math.round(cx)
    let ourlet = -1
    for (let x = Math.max(xa, Math.round(cx - cou)); x < Math.min(xz, Math.round(cx + cou)); x++) ourlet = Math.max(ourlet, fin[x])
    const yRef = Math.max(ya, ourlet - Math.round(0.03 * H))
    const tx0 = new Int32Array(H).fill(-1), tx1 = new Int32Array(H).fill(-1)
    const morceau = (y: number): [number, number] => {
      // on part du milieu ; s'il est dans une ouverture (encolure, veste ouverte), on cherche le tissu de chaque côté
      let g = cxi, r = cxi
      while (g > xa && !couvert(g, y) && cxi - g < cou * 1.6) g--
      while (r < xz - 1 && !couvert(r, y) && r - cxi < cou * 1.6) r++
      if (!couvert(g, y) && !couvert(r, y)) return [-1, -1]
      let a = couvert(g, y) ? g : r, b = couvert(r, y) ? r : g
      while (a > xa && couvert(a - 1, y)) a--
      while (b < xz - 1 && couvert(b + 1, y)) b++
      return [a, b]
    }
    const [r0, r1] = morceau(yRef)
    for (let y = ya; y < yz; y++) {
      const [a, b] = y <= yRef ? morceau(y) : [r0, r1]
      tx0[y] = a
      tx1[y] = b
    }
    // les colonnes du buste (entre les mains) : sous l'ourlet, seul ce qui est là peut rester
    const b0 = Math.max(r0, Math.round((e.buste?.[0] ?? 0) * W)), b1 = Math.min(r1, Math.round((e.buste?.[1] ?? 1) * W))
    // Son haut d'origine descend-il bien plus bas que ses poignets (une grenouillère, une tunique, une robe) ? Alors, à
    // côté du buste et sous la ligne des poignets, ce n'est pas une manche qui dépasse : c'est son corps. Sous une veste,
    // on l'enlevait jusqu'en bas — une encoche rectangulaire dans la hanche des bébés, entre le ventre et la main.
    let sousPoignets = yz
    if (e.poignets != null) {
      const bas: number[] = []
      for (let x = b0; x <= b1; x++)
        for (let y = H - 1; y >= ya; y--) {
          const i = (y * W + x) * 4
          if (d[i + 3] > 0 && zoneHabit(m[i + 2]) === Z_HAUT && m[i] < 128 && m[i + 1] < 128) {
            bas.push(y)
            break
          }
        }
      bas.sort((u, v) => u - v)
      if (bas.length && bas[bas.length >> 1] > (e.poignets + 0.05) * H) sousPoignets = Math.min(yz, Math.round((e.poignets + 0.015) * H))
    }
    // la couleur du cou
    let sr = 0, sg = 0, sb = 0, k = 0
    const yc = Math.round(e.menton * H)
    /** les pixels du cou (pour en tirer aussi sa peau la plus claire, voir `claire`) */
    const duCou: number[] = []
    for (let y = Math.max(0, yc - Math.round(0.01 * H)); y < Math.min(H, yc + Math.round(0.05 * H)); y++)
      for (let x = Math.max(0, Math.round(cx - cou)); x < Math.min(W, Math.round(cx + cou)); x++) {
        const i = (y * W + x) * 4
        if (m[i] < 200 || d[i + 3] < 250) continue
        sr += d[i]
        sg += d[i + 1]
        sb += d[i + 2]
        k++
        duCou.push(i)
      }
    // (un bébé n'a pas de cou : sous son menton on ne trouve que l'ombre du menton, et son encolure devenait un carré
    // marron — même sur une peau claire. Quand le « cou » trouvé est bien plus sombre que le bas du visage, ou qu'il
    // n'y en a pas, on prend la peau du bas du visage, un peu ombrée.)
    let vr = 0, vg = 0, vb = 0, vk = 0
    for (let y = Math.max(0, yc - Math.round(0.06 * H)); y < Math.max(0, yc - Math.round(0.015 * H)); y++)
      for (let x = Math.max(0, Math.round(cx - cou)); x < Math.min(W, Math.round(cx + cou)); x++) {
        const i = (y * W + x) * 4
        if (m[i] < 200 || d[i + 3] < 250) continue
        vr += d[i]
        vg += d[i + 1]
        vb += d[i + 2]
        vk++
      }
    const visage = vk > 12 ? [(vr / vk) * 0.93, (vg / vk) * 0.92, (vb / vk) * 0.91] : null
    const clarte = (c: number[]) => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11
    const cou0 = k > 12 ? [sr / k, sg / k, sb / k] : null
    const peau = cou0 && (!visage || clarte(cou0) >= clarte(visage) * 0.86) ? cou0 : visage ?? lab2rgb(...(VISAGES[p.id]?.sk ?? [75, 12, 28]))
    // La peau hors de l'ombre du menton : le quart le plus clair du cou. La moyenne du cou est prise en bonne partie dans
    // cette ombre : un décolleté peint de cette couleur (le col ouvert d'une chemise) était bien plus sombre et plus rose
    // que le visage — un aplat qu'on remarquait.
    let claire = peau
    if (peau === cou0 && duCou.length >= 16) {
      const tri = duCou.map((i) => [d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11, i]).sort((u, v) => v[0] - u[0])
      const n = Math.max(4, tri.length >> 2)
      let r = 0, g = 0, b = 0
      for (let t = 0; t < n; t++) {
        const i = tri[t][1]
        r += d[i]
        g += d[i + 1]
        b += d[i + 2]
      }
      claire = [r / n, g / n, b / n]
    }
    const rentre: number[] = []
    const poitrine = (q.t + q.h * 0.5) * H
    const sousMenton = e.menton * H - 2
    /** ce qu'on a repeint en peau (le cou, dans l'encolure du nouvel habit) */
    const nu = new Uint8Array(W * H)
    /** la peau du cou à la hauteur `y` : dans l'ombre du menton juste dessous, puis de plus en plus claire en descendant */
    const teinte = (y: number): [number, number, number] => {
      const t = Math.max(0, Math.min(1, (y - sousMenton) / (0.03 * H)))
      const a = 0.87 * (1 - t), b = 0.98 * t
      return [peau[0] * a + claire[0] * b, (peau[1] * a + claire[1] * b) * 0.99, (peau[2] * a + claire[2] * b) * 0.98]
    }
    const enPeau = (i: number, y: number) => {
      const c = teinte(y)
      d[i] = c[0]
      d[i + 1] = c[1]
      d[i + 2] = c[2]
      d[i + 3] = 255
      nu[i >> 2] = 1
    }
    // l'encolure de l'habit : entre les deux pointes de son col (ses points les plus hauts, de chaque côté du milieu)
    let colG = -1, colD = -1
    {
      const demi = Math.round(q.w * W * 0.3)
      let haut = H
      for (let x = cxi; x >= Math.max(xa, cxi - demi); x--)
        if (debut[x] >= 0 && debut[x] < haut) {
          haut = debut[x]
          colG = x
        }
      haut = H
      for (let x = cxi; x < Math.min(xz, cxi + demi); x++)
        if (debut[x] >= 0 && debut[x] < haut) {
          haut = debut[x]
          colD = x
        }
      if (colG < 0 || colD < 0) colG = colD = -1
    }
    // la hauteur des pointes du col, et jusqu'où descend l'encolure
    const yPics = colG >= 0 ? Math.min(debut[colG], debut[colD]) : -1
    // Dans l'encolure, ce qui n'est rangé nulle part dans le masque (l'ombre de la tête sur l'ancien haut, un bout de
    // col) suit l'ancien haut : sinon il en restait des miettes sombres sous le menton, autour du nouveau col
    const autre = new Uint8Array(W * H)
    if (colG >= 0) {
      let yBas = 0
      for (let x = colG; x <= colD; x++) if (debut[x] > yBas) yBas = debut[x]
      for (let y = Math.max(ya, Math.round(sousMenton - 0.012 * H)); y <= Math.min(H - 1, yBas); y++)
        for (let x = Math.max(xa, colG - 6); x <= Math.min(xz - 1, colD + 6); x++) {
          const i = (y * W + x) * 4
          if (d[i + 3] >= 160 && m[i] < 128 && m[i + 1] < 128 && m[i + 2] < 5 && !cheveux[y * W + x]) autre[y * W + x] = 1
        }
    }
    for (let y = ya; y < yz; y++)
      for (let x = xa; x < xz; x++) {
        if (couvert(x, y) || !(ancien(x, y) || autre[y * W + x])) continue
        const i = (y * W + x) * 4
        // le cou, qui se resserre au-dessus du menton (derrière la tête)
        const milieu = Math.abs(x - cx) < nuque * Math.max(0.35, Math.min(1, 1 - (sousMenton - y) / (0.035 * H)))
        if (debut[x] < 0) oter(x, y)
        else if (y < debut[x]) {
          // au-dessus du nouvel habit : la peau du cou au milieu ; sur les côtés, une épaule plus haute que la sienne s'en va.
          if (x > colG && x < colD) {
            // Sous une veste, tout ce qui est dans son encolure (entre les deux pointes de son col) reste : le haut porté
            // dessous s'y voit — sinon un jour s'ouvrait entre le cou et le revers
            if (e.mode === 'garde') continue
            // Sous un haut, l'encolure montre la peau sur toute sa largeur : le cou sous le menton, qui s'évase en épaules
            // jusqu'aux pointes du col (avant, seule une colonne étroite : autour, l'ancien haut restait dans le col des
            // bébés, ou un jour)
            if (y >= sousMenton) {
              const t = yPics > sousMenton ? Math.min(1, (y - sousMenton) / (yPics - sousMenton)) : 1
              if (Math.abs(x - cx) < nuque + (Math.max(cx - colG, colD - cx) - nuque) * t) {
                enPeau(i, y)
                continue
              }
            }
          }
          if (!milieu) oter(x, y)
          else if (e.mode === 'peau') enPeau(i, y)
        } else if (y > fin[x]) {
          // sous le nouvel habit : sous les manches, l'ancienne s'en va ; sous l'ourlet, on verra s'il faut le rentrer
          if (e.mode === 'peau') rentre.push(x)
          else if ((x < b0 || x > b1) && y < sousPoignets) oter(x, y)
        } else if (tx0[y] >= 0 && x > tx0[y] && x < tx1[y]) {
          // dans une ouverture du corps de l'habit : un col ouvert laisse voir la peau, une veste le haut porté dessous
          if (e.mode === 'peau' && y < poitrine) enPeau(i, y)
        } else oter(x, y) // entre le bras et le corps
      }
    // Le bord de la peau contre l'ancien haut (quelques pixels où les deux se mêlent : un fil rouge restait à la base
    // du cou de f14, sous son pull rouge ; sous le menton d'un bébé, l'ombre de son col faisait une bande sombre de cinq
    // pixels) : là où il touche le cou repeint et n'a pas la couleur de la peau, il est repeint — sur quatre pixels au plus
    const [pL, pA, pB] = rgb2lab(peau[0], peau[1], peau[2])
    for (let tour = 0; tour < 4; tour++) {
      const plus: number[] = []
      for (let y = Math.max(1, ya); y < Math.min(H - 1, yz); y++)
        for (let x = Math.max(1, xa); x < Math.min(W - 1, xz); x++) {
          const k0 = y * W + x, i = k0 * 4
          if (nu[k0] || m[i] < 128 || d[i + 3] < 8 || y < sousMenton) continue
          if (!(nu[k0 - 1] || nu[k0 + 1] || nu[k0 - W] || nu[k0 + W])) continue
          const [L, A, B] = rgb2lab(d[i], d[i + 1], d[i + 2])
          if (Math.hypot((L - pL) * 0.4, A - pA, B - pB) > 15) plus.push(k0)
        }
      for (const k0 of plus) enPeau(k0 * 4, (k0 / W) | 0)
    }
    // Là où la peau repeinte commence juste sous la vraie (le décolleté d'un col ouvert, le cou d'un bébé), les dernières
    // lignes de la vraie peau portent l'ombre de l'ancien col : un trait en travers de la gorge, comme un collier, ou une
    // bande sombre sous le menton. Sur cinq pixels, elles rejoignent peu à peu la teinte de la peau repeinte.
    {
      const vraie = (k0: number) => m[k0 * 4] >= 128 && !nu[k0] && d[k0 * 4 + 3] >= 250
      const fait = new Uint8Array(W * H)
      for (let x = Math.max(0, xa); x < Math.min(W, xz); x++)
        for (let y = Math.max(6, Math.round(sousMenton)); y < Math.min(H - 1, yz); y++) {
          const k0 = y * W + x
          if (!nu[k0] || !vraie(k0 - W)) continue
          for (let n = 0; n < 5; n++) {
            const yy = y - 1 - n, kk = yy * W + x
            if (!vraie(kk)) break
            if (fait[kk]) continue
            fait[kk] = 1
            const w = (5 - n) / 6, c = teinte(yy), i = kk * 4
            d[i] = d[i] * (1 - w) + c[0] * w
            d[i + 1] = d[i + 1] * (1 - w) + c[1] * w
            d[i + 2] = d[i + 2] * (1 - w) + c[2] * w
          }
        }
    }
    // La peau repeinte se fond dans la vraie : un aplat clair, posé à côté du cou qui est dans l'ombre du menton, faisait
    // un point clair au coin du col (quelques pixels, mais on ne voyait qu'eux). Près de la vraie peau, la peau repeinte
    // prend peu à peu sa couleur ; loin d'elle (le décolleté d'une chemise), elle garde la sienne.
    for (let tour = 0; tour < 4; tour++) {
      const c = new Uint8ClampedArray(d)
      for (let y = Math.max(1, ya); y < Math.min(H - 1, yz); y++)
        for (let x = Math.max(1, xa); x < Math.min(W - 1, xz); x++) {
          const k0 = y * W + x
          if (!nu[k0]) continue
          let r = 0, g = 0, b = 0, n = 0
          for (let dy = -1; dy <= 1; dy++)
            for (let dx = -1; dx <= 1; dx++) {
              const j = k0 + dy * W + dx
              if (j === k0 || c[j * 4 + 3] < 250) continue
              const vraie = m[j * 4] >= 128 && !nu[j]
              if (!vraie && !nu[j]) continue
              const w = vraie ? 2 : 1
              r += c[j * 4] * w
              g += c[j * 4 + 1] * w
              b += c[j * 4 + 2] * w
              n += w
            }
          if (!n) continue
          const i = k0 * 4
          d[i] = (c[i] + r / n) / 2
          d[i + 1] = (c[i + 1] + g / n) / 2
          d[i + 2] = (c[i + 2] + b / n) / 2
        }
    }
    // sous l'ourlet : un ancien haut un peu plus long est rentré (le bas remonte, en miroir, jusqu'à l'ourlet).
    // On le décide pour tout l'habit, pas colonne par colonne (sinon des rayures) : d'abord où finit l'ancien haut
    // dans chaque colonne, puis une ligne d'ourlet lissée ; un haut vraiment long (tunique, robe) reste dessous.
    const max = max0
    const cols = [...new Set(rentre)].sort((u, v) => u - v)
    const finAncien = new Map<number, number>()
    for (const x of cols) {
      const y0 = fin[x] + 1
      // où finit l'ancien haut dans cette colonne : d'après le masque (avant, à sa couleur — son bord-côte ou l'ombre
      // de son ourlet, un peu différents, n'étaient pas comptés : un fil de l'ancien haut restait sous le nouvel ourlet)
      let y1 = y0, rate = 0
      for (let y = y0; y < Math.min(H, y0 + max * 2); y++) {
        if (ancien(x, y)) {
          y1 = y + 1
          rate = 0
        } else if (++rate >= 3) break
      }
      if (y1 > y0) finAncien.set(x, y1)
    }
    const mediane = (v: number[]) => [...v].sort((u, w) => u - w)[v.length >> 1]
    const longs = cols.filter((x) => x >= b0 && x <= b1 && finAncien.has(x)).map((x) => finAncien.get(x)! - fin[x] - 1)
    // une tunique, une robe (un ourlet bien plus bas que les poignets) ne se rentre pas : elle reste dessous — si elle
    // dépasse vraiment du nouvel habit. Quand il n'en dépasse qu'un liseré (moins de 0,025 de la toile), ce liseré se
    // rentre comme pour un haut ordinaire (sinon il restait, avec le bout des anciennes manches de chaque côté).
    const ourlets = cols.filter((x) => x >= b0 && x <= b1 && finAncien.has(x)).map((x) => finAncien.get(x)!)
    const tunique = e.poignets != null && ourlets.length > 0 && mediane(ourlets) > (e.poignets + 0.05) * H && mediane(longs) >= 0.025 * H
    const rentrer = longs.length > 0 && mediane(longs) <= max && !tunique
    /** le bas de la figurine (son pantalon, sa jupe, ses jambes, ses chaussures) : ni peau, ni cheveux, ni son haut */
    const estBas = (x: number, y: number) => {
      const j = (y * W + x) * 4
      return d[j + 3] >= 200 && m[j] <= 128 && m[j + 1] < 128 && zoneHabit(m[j + 2]) !== Z_HAUT
    }
    // par ligne, d'où à où va ce bas (pour savoir si l'on est entre ses jambes ou au-delà de ses hanches)
    const bas0 = new Int32Array(H).fill(-2), bas1 = new Int32Array(H).fill(-2)
    const etendueBas = (y: number) => {
      if (bas0[y] === -2) {
        let a = -1, b = -1
        for (let x = 0; x < W; x++)
          if (estBas(x, y)) {
            if (a < 0) a = x
            b = x
          }
        bas0[y] = a
        bas1[y] = b
      }
      return [bas0[y], bas1[y]]
    }
    // sous l'ancien ourlet, la bande où il fait de l'ombre sur le bas : elle est refaite avec lui (sinon un fil sombre
    // restait en travers du pantalon, sous le nouvel ourlet)
    const bande = Math.round(0.009 * H)
    for (const x of cols) {
      const y0 = fin[x] + 1
      const buste = x >= b0 && x <= b1
      // la ligne de l'ancien ourlet, lissée sur les colonnes voisines
      const autour: number[] = []
      for (let k = -4; k <= 4; k++) if (finAncien.has(x + k)) autour.push(finAncien.get(x + k)!)
      const y1 = autour.length ? mediane(autour) : y0
      if (!rentrer || y1 - y0 > max || y1 <= y0) {
        // hors du buste (sous une manche), ce qui ne peut pas être rentré s'en va — sauf sous une tunique, qui continue
        // derrière les mains jusqu'à son ourlet (sinon une encoche de chaque côté, à côté des mains)
        if (!buste && !tunique) for (let y = y0; y < yz; y++) if (ancien(x, y)) oter(x, y)
        continue
      }
      // où finit l'ancien haut dans cette colonne (jamais plus haut que la ligne lissée), puis la bande de son ombre
      const fx = Math.max(y1, finAncien.get(x) ?? y1)
      const yE = Math.min(H - 1, fx + bande)
      for (let y = y0; y < yE; y++) {
        const vieux = ancien(x, y)
        if (!vieux && !(y >= y1 && estBas(x, y))) continue
        const i = (y * W + x) * 4
        // en miroir autour de l'ancien ourlet : le haut du pantalon (ou de la jupe) remonte
        const ys = Math.min(H - 1, yE + (yE - 1 - y))
        let xs = estBas(x, ys) ? x : -1
        if (xs < 0) {
          if (!vieux) continue
          // rien dessous dans cette colonne : entre ses jambes le bas continue (on prend le plus proche sur la ligne,
          // sinon un jour montait entre les jambes jusqu'au nouvel ourlet) ; au-delà de ses hanches, l'ancien haut s'en va
          const [a, b] = etendueBas(ys)
          if (a >= 0 && x > a && x < b) for (let k = 1; k < W && xs < 0; k++) xs = x - k >= a && estBas(x - k, ys) ? x - k : x + k <= b && estBas(x + k, ys) ? x + k : -1
          if (xs < 0) {
            if (!buste || d[(ys * W + x) * 4 + 3] < 200) oter(x, y)
            continue
          }
        }
        const j = (ys * W + xs) * 4
        d[i] = d[j]
        d[i + 1] = d[j + 1]
        d[i + 2] = d[j + 2]
        d[i + 3] = 255
      }
      // sous une manche, plus bas : un coin de l'ancien haut qui pendrait encore s'en va (d'après le masque)
      if (!buste) for (let y = yE; y < yz; y++) if (ancien(x, y)) oter(x, y)
    }
    // derrière ce qu'on a retiré, les cheveux longs continuent : là où ils touchent le trou du côté extérieur, ils le
    // remplissent (en miroir de leur bord), au lieu de laisser un jour entre la nouvelle manche et les cheveux
    // (le bord des cheveux qui touchait l'ancien haut, « rogné » plus haut, ne les arrête pas : il est mêlé de l'ancien
    // haut, et il est refait avec eux quand le trou le longe — sinon un jour restait entre les cheveux et le nouvel habit,
    // aux épaules des figurines aux cheveux longs)
    const loin = Math.round(0.12 * W)
    /** les cheveux qu'on a refaits derrière ce qu'on a retiré */
    const rempli = new Uint8Array(W * H)
    const estCheveu = (x: number, y: number) => x >= 0 && x < W && m[(y * W + x) * 4 + 1] >= 128 && d[(y * W + x) * 4 + 3] > 200
    for (let y = ya; y < yz; y++)
      for (let x = xa; x < xz; x++) {
        const k0 = y * W + x
        if (!rogne[k0] || vide[k0] || couvert(x, y)) continue
        let pres = false
        for (let dy = -2; dy <= 2 && !pres; dy++)
          for (let dx = -2; dx <= 2; dx++) {
            const yy = y + dy, xx = x + dx
            if (yy >= 0 && yy < H && xx >= 0 && xx < W && vide[yy * W + xx] && !rogne[yy * W + xx]) {
              pres = true
              break
            }
          }
        if (pres) oter(x, y)
      }
    for (let y = ya; y < yz; y++)
      for (let x = xa; x < xz; x++) {
        if (!vide[y * W + x]) continue
        const s = x < cx ? -1 : 1
        let xh = -1
        for (let k = 1; k <= loin; k++) {
          const xx = x + s * k
          if (xx < 0 || xx >= W) break
          if (estCheveu(xx, y)) {
            xh = xx
            break
          }
          // on ne traverse que ce qu'on a retiré (et le bord rogné des cheveux) : les cheveux doivent toucher le trou.
          // Avant, le fond transparent se traversait aussi : une mèche qui pend loin de la tête (fa1) « remplissait »
          // de sa couleur, en rayures, le vide laissé par une capuche — un pavé beige à côté du cou.
          if (!vide[y * W + xx] && !cheveux[y * W + xx] && !rogne[y * W + xx]) break
        }
        if (xh < 0) continue
        // … et il en faut une vraie épaisseur (pas une mèche de trois pixels, répétée en rayures)
        let epais = 0
        while (epais < 6 && estCheveu(xh + s * epais, y)) epais++
        if (epais < 6) continue
        // en miroir de leur bord (leur relief continue, pas une rayure d'une seule couleur), sinon au plus loin possible
        let xs = xh
        for (let k = Math.min(Math.abs(xh - x), 24); k > 0; k--)
          if (estCheveu(xh + s * k, y)) {
            xs = xh + s * k
            break
          }
        const j = (y * W + xs) * 4, i = (y * W + x) * 4
        // un peu dans l'ombre : ils passent derrière le bras
        d[i] = d[j] * 0.93
        d[i + 1] = d[j + 1] * 0.92
        d[i + 2] = d[j + 2] * 0.91
        d[i + 3] = 255
        rempli[y * W + x] = 1
      }
    // Ces cheveux refaits ligne par ligne, chacune en miroir de son propre bord, étaient rayés à l'horizontale : ils sont
    // lissés de haut en bas (les mèches tombent droit), avec les cheveux d'origine juste au-dessus et au-dessous.
    for (let tour = 0; tour < 2; tour++) {
      const c = new Uint8ClampedArray(d)
      for (let y = Math.max(1, ya); y < Math.min(H - 1, yz); y++)
        for (let x = xa; x < xz; x++) {
          const k0 = y * W + x
          if (!rempli[k0]) continue
          const i = k0 * 4
          let r = c[i] * 2, g = c[i + 1] * 2, b = c[i + 2] * 2, n = 2
          for (const j0 of [k0 - W, k0 + W]) {
            if (!rempli[j0] && !(cheveux[j0] && c[j0 * 4 + 3] > 200)) continue
            r += c[j0 * 4]
            g += c[j0 * 4 + 1]
            b += c[j0 * 4 + 2]
            n++
          }
          d[i] = r / n
          d[i + 1] = g / n
          d[i + 2] = b / n
        }
    }
    // Les trous d'épingle autour du col : un petit îlot de ce qu'on a retiré, que rien n'a rempli et que des pixels
    // visibles entourent de tous côtés (il ne donne pas sur le fond), laissait voir le fond à travers — un point clair
    // entre le cou et le col, sous un fil à demi transparent du nouvel habit ou au bord de la mâchoire. Il est rebouché.
    // (Seulement autour du col : entre un bras et le corps, le jour est voulu.)
    {
      const yCol = Math.min(yz, Math.round((q.t + q.h * 0.3) * H))
      const xCol0 = Math.max(xa, Math.round(cx - q.w * W * 0.3)), xCol1 = Math.min(xz, Math.round(cx + q.w * W * 0.3))
      const vu = new Uint8Array(W * H)
      const bouche = new Uint8Array(W * H)
      for (let y = ya; y < yCol; y++)
        for (let x = xCol0; x < xCol1; x++) {
          const k0 = y * W + x
          if (!vide[k0] || d[k0 * 4 + 3] > 0 || vu[k0]) continue
          const ilot = [k0]
          vu[k0] = 1
          let ouvert = false
          for (let t = 0; t < ilot.length && ilot.length <= 60; t++) {
            const kx = ilot[t] % W, ky = (ilot[t] / W) | 0
            for (let v = 0; v < 4; v++) {
              const xx = kx + (v === 0 ? 1 : v === 1 ? -1 : 0), yy = ky + (v === 2 ? 1 : v === 3 ? -1 : 0)
              if (xx < 0 || xx >= W || yy < 0 || yy >= H) {
                ouvert = true
                continue
              }
              const j = yy * W + xx
              if (d[j * 4 + 3] > 40) continue
              // le fond — ou un grand vide déjà parcouru, dont celui-ci n'est qu'un reste
              if (!vide[j] || vu[j] === 2) ouvert = true
              else if (!vu[j]) {
                vu[j] = 1
                ilot.push(j)
              }
            }
          }
          if (ouvert || ilot.length > 60) {
            // (on le note : parcouru seulement en partie, ses restes passeraient sinon pour des trous d'épingle, et
            // l'ancien haut y revenait par miettes le long de l'épaule)
            for (const k of ilot) vu[k] = 2
            continue
          }
          // de proche en proche, avec la couleur de ce qui l'entoure — la peau du cou, l'ombre sous la mâchoire, les
          // cheveux — mais pas celle de l'ancien haut resté sous le nouveau (un point rouge sous un gilet), ni un aplat de
          // peau claire au milieu de l'ombre du menton
          const reste = new Set(ilot)
          for (let tour = 0; tour < 10 && reste.size; tour++) {
            const faits: number[] = []
            for (const k of reste) {
              let r = 0, g = 0, b = 0, c = 0
              for (let dy = -1; dy <= 1; dy++)
                for (let dx = -1; dx <= 1; dx++) {
                  const j = k + dy * W + dx
                  if (j < 0 || j >= W * H || reste.has(j) || d[j * 4 + 3] <= 200) continue
                  if (!nu[j] && !rempli[j] && !bouche[j] && m[j * 4] < 128 && m[j * 4 + 1] < 128 && zoneHabit(m[j * 4 + 2]) === Z_HAUT) continue
                  r += d[j * 4]
                  g += d[j * 4 + 1]
                  b += d[j * 4 + 2]
                  c++
                }
              if (c) faits.push(k, r / c, g / c, b / c)
            }
            if (!faits.length) break
            for (let f = 0; f < faits.length; f += 4) {
              const k = faits[f], i = k * 4
              d[i] = faits[f + 1]
              d[i + 1] = faits[f + 2]
              d[i + 2] = faits[f + 3]
              d[i + 3] = 255
              bouche[k] = 1
              vide[k] = 0
              reste.delete(k)
            }
          }
          // rien autour que l'ancien haut : il revient tel quel
          for (const k of reste) {
            const i = k * 4
            d[i] = d0[i]
            d[i + 1] = d0[i + 1]
            d[i + 2] = d0[i + 2]
            d[i + 3] = d0[i + 3]
            vide[k] = 0
          }
        }
    }
    // Le bord « rogné » des cheveux qui est encore là reprend la couleur des cheveux d'à côté. Mêlé de l'ancien haut, il
    // en laissait un liseré le long des cheveux, devant le nouvel habit ; et rendu transparent sous le nouvel habit
    // (jusqu'au 18 déc. 2026), il laissait aux cheveux un bord en escalier et, juste à côté, un pointillé de l'ancien haut
    // (les cheveux longs devant la manche d'un blazer).
    for (let tour = 0; tour < 2; tour++) {
      const faits: number[] = []
      for (let y = Math.max(1, ya); y < Math.min(H - 1, yz); y++)
        for (let x = Math.max(1, xa); x < Math.min(W - 1, xz); x++) {
          const k0 = y * W + x
          if (rogne[k0] !== 1 || !d[k0 * 4 + 3]) continue
          let r = 0, g = 0, b = 0, c = 0
          for (let dy = -1; dy <= 1; dy++)
            for (let dx = -1; dx <= 1; dx++) {
              const j = k0 + dy * W + dx
              if (!(cheveux[j] || rogne[j] === 2) || d[j * 4 + 3] <= 200) continue
              r += d[j * 4]
              g += d[j * 4 + 1]
              b += d[j * 4 + 2]
              c++
            }
          if (c) faits.push(k0, r / c, g / c, b / c)
        }
      for (let f = 0; f < faits.length; f += 4) {
        const i = faits[f] * 4
        d[i] = faits[f + 1]
        d[i + 1] = faits[f + 2]
        d[i + 2] = faits[f + 3]
      }
      for (let f = 0; f < faits.length; f += 4) rogne[faits[f]] = 2
    }
    // Les bras nus d'une figurine en manches courtes : dans les manches longues du nouvel habit. Ce qui en dépassait, du
    // haut du bras au poignet, s'en va (Elisa, 22 déc. : un bout de bras de chaque côté du trench).
    if (e.poignets != null) {
      const yb = Math.min(yz, Math.round((e.poignets - 0.012) * H))
      for (let y = Math.round((e.menton + 0.05) * H); y < yb; y++)
        for (let x = 0; x < W; x++) {
          if (x >= b0 && x <= b1) continue
          const i = (y * W + x) * 4
          if (d[i + 3] && m[i] >= 128 && m[i + 1] < 128 && n[i + 3] < 60) oter(x, y)
        }
    }
    sansLisere(d, m, vide, W, H)
    sansMiettes(d, W, H)
    ctx.putImageData(img, 0, 0)
    const url = await new Promise<string>((ok) => cv.toBlob((bl) => ok(bl ? URL.createObjectURL(bl) : cv.toDataURL()), 'image/png'))
    enfileFait.set(key, url)
    return url
  })()
  enfile.set(key, job)
  job.catch(() => enfile.delete(key))
  return job
}

/** Le haut d'origine de la figurine, seul (d'après le masque) : il repasse devant un bas de la boutique — le jean,
 *  la jupe se glissent sous son pull au lieu de se poser dessus comme un bloc.
 *  `bas` (fraction de la toile) : un haut raccourci (une tunique, voir HautNu) s'arrête là — plus bas, dans ce qui était
 *  sa zone, il n'y a plus que les jambes nues redessinées, qui ne doivent pas repasser devant la jupe. */
const hautSeul = new Map<string, Promise<string>>()
const hautSeulFait = new Map<string, string>()
const cleHautSeul = (src: string, bas?: number | null) => `${src}|${bas == null ? '' : bas.toFixed(4)}`
export const hautSeulPret = (src: string, bas?: number | null) => hautSeulFait.get(cleHautSeul(src, bas))
export function renderHautSeul(p: Perso, src: string, bas?: number | null): Promise<string> {
  const key = cleHautSeul(src, bas)
  const hit = hautSeul.get(key)
  if (hit) return hit
  const job = (async () => {
    const [im, mask] = await Promise.all([load(src), load(`./art/persos/${p.id}-m.webp`)])
    const W = im.naturalWidth, H = im.naturalHeight
    const cv = document.createElement('canvas')
    cv.width = W
    cv.height = H
    const ctx = cv.getContext('2d', { willReadFrequently: true })!
    const m = masqueTenue(ctx, mask, p.id, W, H)
    ctx.clearRect(0, 0, W, H)
    ctx.drawImage(im, 0, 0)
    const img = ctx.getImageData(0, 0, W, H)
    const d = img.data
    const a = new Uint8Array(W * H)
    const fin = bas == null ? W * H : Math.min(W * H, Math.round(bas * H) * W)
    for (let k = 0; k < fin; k++) a[k] = zoneHabit(m[k * 4 + 2]) === Z_HAUT ? 1 : 0
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const k = y * W + x
        if (!a[k]) {
          d[k * 4 + 3] = 0
          continue
        }
        // son bord, adouci : un pixel du haut qui touche autre chose n'est qu'à moitié là
        let dedans = 0, tout = 0
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++) {
            const yy = y + dy, xx = x + dx
            if (yy < 0 || yy >= H || xx < 0 || xx >= W) continue
            tout++
            dedans += a[yy * W + xx]
          }
        if (dedans < tout) d[k * 4 + 3] = Math.round(d[k * 4 + 3] * Math.min(1, (dedans + 2) / tout))
      }
    ctx.putImageData(img, 0, 0)
    const url = await new Promise<string>((ok) => cv.toBlob((bl) => ok(bl ? URL.createObjectURL(bl) : cv.toDataURL()), 'image/png'))
    hautSeulFait.set(key, url)
    return url
  })()
  hautSeul.set(key, job)
  job.catch(() => hautSeul.delete(key))
  return job
}
