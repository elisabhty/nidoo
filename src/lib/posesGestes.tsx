// Les gestes, faits pour de vrai par les figurines de la famille (Elisa, 25 déc. : « un widget qui retranscrit de la
// manière la plus mignonne les gestes ») : un câlin les bras autour de l'autre et les yeux fermés, un bisou qui laisse sa
// marque sur la joue, les yeux clos de celui qui pense à toi, les bras posés sur sa pancarte.
//
// Une figurine est une seule image, les bras le long du corps. On la photographie avec sa tenue (lib/bustes.ts), on
// découpe un bras de l'épaule à la main, on le tourne autour de l'épaule ; la peau revient sur les yeux et un trait les
// ferme ; les cheveux repassent devant le bras. L'appli range ces images à côté des bustes (lib/widgets.tsx) : le widget
// et l'île dynamique n'ont plus qu'à les montrer.
import { createRoot } from 'react-dom/client'
import { Character, parDessus } from '../components/Character'
import { toileDe } from './bustes'
import { charger, poignetHabille, poseDe } from './habille'
import { echelleCarrure, lookOf, porteA, type Look } from './look'
import { MAINS } from './mains'
import { marionnetteDe, type Marionnette } from './marionnettes'
import { skinLab } from './personnalise'
import { accPlace, accTop, CH, CW, menton, persoOf, type Perso } from './persos'
import { lab2rgb, rgb2lab } from './teinture'
import { VISAGES } from './visages'

const L = 600, H = 880
type Point = [number, number]
type Yeux = 'joie' | 'doux'

let bac: Set<HTMLCanvasElement> | null = null
export const toile = (l: number, h: number) => {
  const t = document.createElement('canvas')
  t.width = Math.round(l)
  t.height = Math.round(h)
  bac?.add(t)
  return t
}
/** Rendre tout de suite la mémoire des toiles de travail (un iPhone n'en donne qu'une quantité limitée, et ne la reprend pas
 *  toujours à temps). `faire` ne doit rien attendre ; ce qu'il garde, il le dit à `garder`. */
export function menage<T>(faire: (garder: (t: HTMLCanvasElement) => HTMLCanvasElement) => T): T {
  const avant = bac, ici = (bac = new Set<HTMLCanvasElement>())
  try {
    return faire((t) => (ici.delete(t), t))
  } finally {
    bac = avant
    for (const t of ici) t.width = t.height = 0
  }
}
export const crayon = (t: HTMLCanvasElement) => {
  const c = t.getContext('2d', { willReadFrequently: true })
  if (!c) throw new Error('TOILE')
  c.imageSmoothingQuality = 'high'
  return c
}
const attendre = (ms: number) => new Promise<void>((ok) => window.setTimeout(ok, ms))

/** Une figurine photographiée en grand, avec de quoi la mettre en pose. */
export type Figurine = {
  t: HTMLCanvasElement
  /** ce qui dépasse au-dessus de la toile (un chapeau), en pixels */
  haut: number
  p: Perso
  look: Look
  /** un repère du corps (en fractions de la toile 300 × 440) en pixels sur cette photo */
  en: (x: number, y: number) => Point
  /** sa tête et ses cheveux seuls : ils repassent devant le bras de l'autre */
  tete: HTMLCanvasElement
  /** où est sa peau (0 à 255), pixel par pixel ; ses mains comprises, tant qu'un haut de la boutique ne les a pas remplacées */
  peau: Uint8ClampedArray
}

/** La figurine d'un proche, dessinée hors de l'écran comme dans l'appli, puis photographiée une seule fois pour toutes ses poses. */
async function photographierFigurine(avatar: string, graine: string): Promise<Figurine | null> {
  const look = lookOf(avatar, graine)
  const p = persoOf(look)
  if (!VISAGES[p.id] || !MAINS[p.id]) return null
  const boite = document.createElement('div')
  boite.setAttribute('aria-hidden', 'true')
  boite.style.cssText = `position:fixed;left:-10000px;top:0;width:${L / 2}px;pointer-events:none`
  document.body.appendChild(boite)
  const racine = createRoot(boite)
  try {
    const pret = await new Promise<boolean>((ok) => {
      const t = window.setTimeout(() => ok(false), 6000)
      racine.render(<Character look={look} still className="block h-auto w-full" onPret={() => (window.clearTimeout(t), ok(true))} />)
    })
    const el = boite.firstElementChild
    if (!pret || !(el instanceof HTMLElement)) return null
    await attendre(320)
    const t = await toileDe(el, L)
    const haut = Math.max(0, t.height - H)
    const large = echelleCarrure(look), xc = p.m[2]
    const en = (x: number, y: number): Point => [(xc + (x - xc) * large) * L, haut + y * H]
    const m = crayon(toile(t.width, t.height))
    m.drawImage(await charger(`./art/persos/hd/${p.id}-m.webp`), 0, haut, L, H)
    const masque = m.getImageData(0, 0, t.width, t.height).data
    return { t, haut, p, look, en, tete: teteDe(t, masque, en(0, menton(p))[1] - 6), peau: masque.filter((_, i) => i % 4 === 0) }
  } catch {
    return null
  } finally {
    racine.unmount()
    boite.remove()
  }
}

/** Tout ce qui est au-dessus du menton (`bas`), et les cheveux qui tombent plus bas (d'après le masque de la figurine). */
function teteDe(photo: HTMLCanvasElement, masque: Uint8ClampedArray, bas: number): HTMLCanvasElement {
  const t = toile(photo.width, photo.height)
  const c = crayon(t)
  c.drawImage(photo, 0, 0)
  const im = c.getImageData(0, 0, t.width, t.height)
  for (let y = Math.ceil(bas); y < t.height; y++)
    for (let x = 0; x < t.width; x++) {
      const k = (y * t.width + x) * 4
      // sous le menton : les cheveux (ou le voile) seulement, avec un bord doux
      if (im.data[k + 3]) im.data[k + 3] *= Math.min(1, Math.max(0, (masque[k + 1] - 70) / 90))
    }
  c.putImageData(im, 0, 0)
  return t
}

/** Les deux dernières figurines photographiées : la mienne sert avec chacun de mes proches. */
const gardees = new Map<string, Promise<Figurine | null>>()
export function figurine({ avatar, graine }: Qui): Promise<Figurine | null> {
  const cle = `${avatar}|${graine}`
  let f = gardees.get(cle)
  if (!f) f = photographierFigurine(avatar, graine)
  gardees.delete(cle)
  gardees.set(cle, f)
  if (gardees.size > 2) gardees.delete([...gardees.keys()][0])
  void f.then((x) => { if (!x) gardees.delete(cle) })
  return f
}

/** Une copie qu'on peut retoucher (fermer les yeux, rosir les joues) sans toucher à la photo gardée. */
export function copie(f: Figurine): Figurine {
  const t = toile(f.t.width, f.t.height)
  crayon(t).drawImage(f.t, 0, 0)
  return { ...f, t }
}

// ───────── le visage ─────────

/** La peau d'alentour recouvre une petite ellipse du visage : elle se prolonge du bord vers le milieu, sans bord visible, avec
 *  le grain de la feutrine. Le bord ne compte que ce qui est vraiment de la peau (ni cil, ni sourcil, ni monture). */
function recouvrir(f: Figurine, cx: number, cy: number, rx: number, ry: number, fondu: number) {
  const c = crayon(f.t)
  const peau = skinLab(f.p, f.look)
  const l = Math.ceil(rx * 2.6), h = Math.ceil(ry * 2.6), x0 = Math.round(cx - l / 2), y0 = Math.round(cy - h / 2)
  const z = c.getImageData(x0, y0, l, h), d = z.data
  const bord: { x: number; y: number; c: [number, number, number] }[] = []
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2
    const x = Math.round(cx - x0 + Math.cos(a) * rx * 1.05), y = Math.round(cy - y0 + Math.sin(a) * ry * 1.05)
    let r = 0, g = 0, b = 0, q = 0
    for (let j = -1; j <= 1; j++)
      for (let n = -1; n <= 1; n++) {
        const k = ((y + j) * l + x + n) * 4
        if (!(d[k + 3] > 200)) continue
        r += d[k]; g += d[k + 1]; b += d[k + 2]; q++
      }
    if (!q) continue
    const [La, A, B] = rgb2lab(r / q, g / q, b / q)
    if (Math.hypot((La - peau[0]) * 0.8, A - peau[1], B - peau[2]) < 25) bord.push({ x, y, c: [r / q, g / q, b / q] })
  }
  // rien de sûr autour (une frange, de grosses lunettes) : la couleur de sa peau
  if (bord.length < 6) bord.splice(0, bord.length, { x: l / 2, y: h / 2, c: lab2rgb(peau[0], peau[1], peau[2]) })
  for (let y = 0; y < h; y++)
    for (let x = 0; x < l; x++) {
      const e = Math.hypot((x + x0 - cx) / rx, (y + y0 - cy) / ry)
      const q = Math.min(1, Math.max(0, (1 - e) / fondu))
      const k = (y * l + x) * 4
      if (!q || !d[k + 3]) continue
      let r = 0, g = 0, b = 0, w = 0
      for (const o of bord) {
        const p = 1 / ((o.x - x) ** 2 + (o.y - y) ** 2 + 6)
        r += o.c[0] * p; g += o.c[1] * p; b += o.c[2] * p; w += p
      }
      const grain = (Math.sin(x * 1.9 + y * 0.7) + Math.sin(x * 0.6 - y * 2.3) + Math.sin(x * 2.7 + y * 2.1)) * 1.5
      d[k] += (r / w + grain - d[k]) * q
      d[k + 1] += (g / w + grain - d[k + 1]) * q
      d[k + 2] += (b / w + grain - d[k + 2]) * q
    }
  c.putImageData(z, x0, y0)
}

/** Les yeux fermés : la peau revient dessus, puis un trait : ⌒ quand on sourit, ‿ quand on rêve. Sous des lunettes de
 *  soleil, on ne les voit pas. */
export function fermerLesYeux(f: Figurine, yeux: Yeux) {
  if (porteA(f.look, 'Y') === 'lunettes') return
  const v = VISAGES[f.p.id]
  const c = crayon(f.t)
  const r = v.e[4] * L
  // sous une monture, juste l'œil : la peau ne passe pas par-dessus les branches
  const R = r * (f.p.l || (f.look.j ?? 0) > 0 ? 1.34 : 1.54)
  for (const [ex, ey] of [f.en(v.e[0], v.e[1]), f.en(v.e[2], v.e[3])]) {
    recouvrir(f, ex, ey, R, R * 1.07, 0.13)
    c.beginPath()
    for (let i = 0; i <= 24; i++) {
      const u = -1 + i / 12, creux = 1 - Math.abs(u) ** 2.1
      const x = ex + u * 0.98 * r, y = yeux === 'joie' ? ey + (0.32 - 0.88 * creux) * r : ey + (-0.05 + 0.64 * creux) * r
      if (i) c.lineTo(x, y)
      else c.moveTo(x, y)
    }
    c.lineWidth = r * 0.28
    c.lineCap = c.lineJoin = 'round'
    c.strokeStyle = '#2B1A18'
    c.stroke()
  }
}

/** Une autre bouche, le temps du geste : les lèvres en cœur d'un bisou, le grand sourire de l'encouragement ; assez grandes
 *  pour se voir dans un petit widget. Sous une barbe ou une moustache, il garde la sienne. */
export function bouche(f: Figurine, laquelle: 'bisou' | 'rire') {
  const v = VISAGES[f.p.id]
  if (!v.bouche) return
  const [ax] = f.en(v.e[0], 0), [bx] = f.en(v.e[2], 0), [x, y] = f.en(v.mo[0], v.mo[1])
  const e = bx - ax
  recouvrir(f, x, y, e * 0.36, e * 0.15, 0.16)
  const c = crayon(f.t)
  c.save()
  c.translate(x, y - e * 0.01)
  if (laquelle === 'bisou') {
    for (const s of [1, -1]) {
      c.beginPath()
      c.ellipse(0, s * e * 0.046, e * 0.088, e * 0.066, 0, 0, Math.PI * 2)
      const g = c.createRadialGradient(-e * 0.02, s * e * 0.03 - e * 0.02, 0, 0, s * e * 0.046, e * 0.1)
      g.addColorStop(0, '#F2839B')
      g.addColorStop(1, '#CF4A6A')
      c.fillStyle = g
      c.fill()
    }
    c.beginPath()
    c.moveTo(-e * 0.06, 0)
    c.quadraticCurveTo(0, e * 0.012, e * 0.06, 0)
    c.strokeStyle = 'rgba(122,30,54,0.75)'
    c.lineWidth = e * 0.018
    c.lineCap = 'round'
    c.stroke()
  } else {
    const w = e * 0.38
    const levres = () => {
      c.beginPath()
      c.moveTo(-w / 2, -w * 0.1)
      c.quadraticCurveTo(0, -w * 0.02, w / 2, -w * 0.1)
      c.bezierCurveTo(w * 0.44, w * 0.44, w * 0.2, w * 0.56, 0, w * 0.56)
      c.bezierCurveTo(-w * 0.2, w * 0.56, -w * 0.44, w * 0.44, -w / 2, -w * 0.1)
      c.closePath()
    }
    levres()
    c.fillStyle = '#5A2626'
    c.fill()
    c.save()
    c.clip()
    c.beginPath()
    c.ellipse(0, w * 0.46, w * 0.27, w * 0.19, 0, 0, Math.PI * 2)
    c.fillStyle = '#F07A8C'
    c.fill()
    c.restore()
    // (le trait fait le tour des lèvres : il cerclait la langue, qui dépassait de la bouche)
    levres()
    c.strokeStyle = '#4A1E20'
    c.lineWidth = w * 0.07
    c.lineJoin = 'round'
    c.stroke()
  }
  c.restore()
}

/** Les joues qui rosissent, seulement sur la figurine (jamais sur le vide autour). */
export function rosir(f: Figurine, force: number) {
  const v = VISAGES[f.p.id]
  const c = crayon(f.t)
  const [ax, ay] = f.en(v.e[0], v.e[1]), [bx, by] = f.en(v.e[2], v.e[3])
  const e = bx - ax
  c.save()
  c.globalCompositeOperation = 'source-atop'
  for (const [x, y] of [[ax - e * 0.15, ay + e * 0.42], [bx + e * 0.15, by + e * 0.42]]) {
    c.save()
    c.translate(x, y)
    c.scale(1, 0.66)
    const g = c.createRadialGradient(0, 0, 0, 0, 0, e * 0.25)
    g.addColorStop(0, `rgba(255,98,118,${force})`)
    g.addColorStop(0.45, `rgba(255,98,118,${force * 0.72})`)
    g.addColorStop(1, 'rgba(255,98,118,0)')
    c.fillStyle = g
    c.fillRect(-e * 0.25, -e * 0.25, e * 0.5, e * 0.5)
    c.restore()
  }
  c.restore()
}

// ───────── les bras ─────────

type Bras = { t: HTMLCanvasElement; epaule: Point; poignet: Point; main: number }

/** Son poignet et la largeur de sa main, sur sa photo (`h` : un haut de la boutique a remplacé ses manches). */
export function poignetDe(f: Figurine, cote: 1 | -1) {
  const [lx, ly, rx, ry, w0] = MAINS[f.p.id]
  const h = poignetHabille(f.p, f.look)
  const q = h ? poseDe(f.p) : null
  const [x, y] = f.en(h && q ? (cote < 0 ? h[0] : 2 * q.cx - h[0]) : cote < 0 ? lx : rx, h ? h[1] : cote < 0 ? ly : ry)
  return { x, y, w: (h ? h[2] : w0) * L, h: !!h }
}

/** Un bras (cote -1 : à gauche de l'image), découpé de l'épaule à la main. Le côté coupé s'assombrit : il garde le relief
 *  d'un petit boudin de feutrine. */
function brasDe(f: Figurine, cote: 1 | -1): Bras {
  const { x, y, w, h } = poignetDe(f, cote)
  const ch = f.en(0, menton(f.p))[1]
  const epaule: Point = [x - cote * 0.62 * w, ch + 0.2 * (y - ch) + 6]
  const [ex, ey] = epaule
  const ext = cote < 0 ? 0 : f.t.width
  const t = toile(f.t.width, f.t.height)
  const c = crayon(t)
  c.beginPath()
  c.moveTo(ex + cote * 0.25 * w, ey - 0.85 * w)
  c.quadraticCurveTo(ex - cote * 0.8 * w, ey - 0.8 * w, ex - cote * 0.68 * w, ey + 0.35 * w)
  for (const [a, b] of [[x - cote * 0.68 * w, y - 0.75 * w], [x - cote * 0.6 * w, y - 0.12 * w], [x - cote * 0.52 * w, y + 0.08 * w], [x - cote * 0.54 * w, y + 0.55 * w], [x - cote * 0.36 * w, y + 1.25 * w], [ext, y + 1.4 * w], [ext, ey - 0.85 * w]]) c.lineTo(a, b)
  c.closePath()
  c.save()
  c.clip()
  c.drawImage(f.t, 0, 0)
  c.restore()
  // les cheveux qui tombaient sur l'épaule restent sur le corps (un peu plus large que le masque : pas de mèche oubliée)
  c.save()
  c.globalCompositeOperation = 'destination-out'
  for (const [a, b] of [[0, 0], [5, 0], [-5, 0], [0, 5], [0, -5], [4, 4], [-4, 4], [4, -4], [-4, -4]]) c.drawImage(f.tete, a, b)
  c.restore()
  mainSeule(f, t, x, y, w, h)
  // le relief : une ombre le long du bord coupé, perpendiculaire au bras
  const dx = x - ex, dy = y - ey, n = Math.hypot(dx, dy) || 1
  const [px, py] = [(dy / n) * cote, (-dx / n) * cote]
  const mx = (ex + x) / 2 - cote * 0.05 * w, my = (ey + y) / 2
  const g = c.createLinearGradient(mx - px * w * 0.72, my - py * w * 0.72, mx + px * w * 0.72, my + py * w * 0.72)
  g.addColorStop(0, 'rgba(45,16,40,0.46)')
  g.addColorStop(0.32, 'rgba(45,16,40,0.06)')
  g.addColorStop(0.75, 'rgba(45,16,40,0)')
  g.addColorStop(1, 'rgba(45,16,40,0.14)')
  c.save()
  c.globalCompositeOperation = 'source-atop'
  c.fillStyle = g
  c.fillRect(0, 0, t.width, t.height)
  c.restore()
  return { t, epaule, poignet: [x, y], main: w }
}

/** Sous le poignet, la photo montre aussi le pantalon ou la jupe derrière la main : on ne garde que la main. Sa peau vient du
 *  masque de la figurine (ou de sa couleur, sous un haut de la boutique) ; un liseré de tissu, trop mince pour une main, est
 *  retiré ; le pli du pouce, sombre lui aussi, reste. */
function mainSeule(f: Figurine, t: HTMLCanvasElement, x: number, y: number, w: number, habille: boolean) {
  const c = crayon(t)
  const x0 = Math.max(0, Math.round(x - w)), y0 = Math.round(y - w * 0.1), l = Math.round(w * 2), h = Math.min(t.height - y0, Math.round(w * 1.75))
  if (h < 1) return
  const im = c.getImageData(x0, y0, l, h), d = im.data
  const [pL, pA, pB] = skinLab(f.p, f.look)
  const lab = (k: number) => rgb2lab(d[k], d[k + 1], d[k + 2])
  // la peau, de 0 à 1
  const peau = new Float32Array(l * h)
  let lum = 0, q = 0
  for (let j = 0; j < h; j++)
    for (let i = 0; i < l; i++) {
      const n = j * l + i
      if (!d[n * 4 + 3]) continue
      const [La, A, B] = lab(n * 4)
      peau[n] = habille ? Math.min(1, Math.max(0, (36 - Math.hypot((La - pL) * 0.5, A - pA, B - pB)) / 12)) : f.peau[(y0 + j) * t.width + x0 + i] / 255
      if (peau[n] > 0.9) { lum += La; q++ }
    }
  if (!q) return
  lum /= q
  // ce qui est assez large et assez clair pour être la main : érodé, puis regonflé
  const r = Math.max(2, Math.round(w * 0.07))
  const net = new Uint8Array(l * h)
  for (let n = 0; n < net.length; n++) net[n] = peau[n] > 0.5 && lab(n * 4)[0] > lum * 0.52 ? 1 : 0
  const passe = (de: Uint8Array, rayon: number, tout: boolean) => {
    const vers = new Uint8Array(de.length)
    for (let j = 0; j < h; j++)
      for (let i = 0; i < l; i++) {
        let oui = tout
        for (let v = -rayon; v <= rayon && oui === tout; v++)
          for (let u = -rayon; u <= rayon; u++) {
            if (u * u + v * v > rayon * rayon + 1) continue
            const X = i + u, Y = j + v
            const plein = X >= 0 && Y >= 0 && X < l && Y < h && de[Y * l + X] === 1
            if (plein !== tout) { oui = !tout; break }
          }
        vers[j * l + i] = oui ? 1 : 0
      }
    return vers
  }
  const main = passe(passe(passe(net, r, true), r + 2, false), 1, true)
  // colonne par colonne : au-dessus de la main, la manche reste ; à partir de la main, elle seule
  const poignet = Math.round(y + w * 0.04) - y0
  for (let i = 0; i < l; i++) {
    let debut = 0
    while (debut < h && !(main[debut * l + i] && peau[debut * l + i] > 0.5)) debut++
    if (debut > poignet + w * 0.45) debut = poignet
    for (let j = debut; j < h; j++) {
      const n = j * l + i
      d[n * 4 + 3] *= main[n] ? Math.max(peau[n], main[Math.max(0, n - 1)] && main[Math.min(main.length - 1, n + 1)] && net[n] ? 1 : peau[n]) : 0
    }
  }
  c.putImageData(im, x0, y0)
}

// ───────── la scène ─────────

type Place = { pivot: Point; vers: Point; angle: number; echelle: number }
const rad = (d: number) => (d * Math.PI) / 180
/** Où arrive un point de la figurine une fois posée. */
const pose = (a: Place, [x, y]: Point): Point => {
  const c = Math.cos(rad(a.angle)) * a.echelle, s = Math.sin(rad(a.angle)) * a.echelle
  return [a.vers[0] + (x - a.pivot[0]) * c - (y - a.pivot[1]) * s, a.vers[1] + (x - a.pivot[0]) * s + (y - a.pivot[1]) * c]
}
type Ombre = { x?: number; y: number; flou: number; force: number }
function poser(c: CanvasRenderingContext2D, im: HTMLCanvasElement, a: Place, ombre?: Ombre) {
  const dessiner = () => {
    c.translate(a.vers[0], a.vers[1])
    c.rotate(rad(a.angle))
    c.scale(a.echelle, a.echelle)
    c.drawImage(im, -a.pivot[0], -a.pivot[1])
  }
  if (ombre) {
    // l'ombre se pose sur ce qui est déjà dessiné, jamais sur le vide
    c.save()
    c.globalCompositeOperation = 'source-atop'
    c.shadowColor = `rgba(58,20,48,${ombre.force})`
    c.shadowBlur = ombre.flou
    c.shadowOffsetX = ombre.x ?? 0
    c.shadowOffsetY = ombre.y
    dessiner()
    c.restore()
  }
  c.save()
  dessiner()
  c.restore()
}

/** Petit et grand : un enfant arrive un peu plus bas qu'un adulte, sans devenir minuscule. */
const TAILLE = [1, 0.95, 0.85, 0.7]
export const tailleDe = (f: Figurine) => TAILLE[f.look.a ?? f.p.a] ?? 1

/** Une figurine dans la scène : son menton à `y` (plus bas pour un petit), penchée autour de sa taille. */
export function installer(f: Figurine, x: number, y: number, angle: number, e = tailleDe(f)): Place {
  const [cx, ch] = f.en(f.p.m[2], menton(f.p))
  const pivot: Point = [cx, ch + 190]
  return { pivot, vers: [x, y + (1 - e) * 230 + 190 * e], angle, echelle: e }
}

const reduire = (t: HTMLCanvasElement, l: number) => {
  const o = toile(l, (t.height * l) / t.width)
  crayon(o).drawImage(t, 0, 0, o.width, o.height)
  return o
}

type NomBras = 'brasG' | 'brasD'
/** L'ordre de ses morceaux, de l'arrière vers l'avant (comme PersoVivant). */
const MORCEAUX = ['fond', 'jambeG', 'jambeD', 'bassin', 'buste', 'brasG', 'brasD', 'echarpe', 'tete'] as const
type Morceau = (typeof MORCEAUX)[number] | 'echarpeDevant'

/** Ses morceaux (lib/marionnettes.ts : le corps se referme derrière un bras qui s'en va), à la même place que sur sa photo. */
export function morceaux(f: Figurine, m: Marionnette, noms: readonly Morceau[]): HTMLCanvasElement {
  const t = toile(f.t.width, f.t.height), c = crayon(t)
  const large = echelleCarrure(f.look), xc = f.p.m[2] * L
  c.translate(xc * (1 - large), f.haut)
  c.scale(large, 1)
  for (const n of noms) {
    const q = m.pieces[n]
    if (q) c.drawImage(m.planche, q.sx, q.sy, q.sw, q.sh, q.l * L, q.t * H, q.w * L, q.h * H)
  }
  return t
}

/** Un de ses bras, seul : la manche, la main (sans le bord de robe ou de pantalon pris derrière elle) et sa montre. `leve` : le
 *  bras s'écarte du corps ; sa main se retourne, le pouce vers le haut (pendante, elle l'a vers la cuisse). */
export async function unBras(f: Figurine, m: Marionnette, nom: NomBras, leve = false, montre = true): Promise<HTMLCanvasElement> {
  let t = morceaux(f, m, [nom])
  const { x, y, w, h } = poignetDe(f, nom === 'brasG' ? -1 : 1)
  mainSeule(f, t, x, y, w, h)
  sansBout(t, x, y, w)
  unSeulMorceau(t, Math.max(2, Math.round(w * 0.06)))
  if (leve) t = mainRetournee(f, m, nom, t)
  if (montre) for (const q of await saMontre(f, nom)) crayon(t).drawImage(q.im, q.x, q.y, q.w, q.h)
  return t
}

/** Ce qu'il porte au poignet (toujours à gauche de l'image), à sa place sur sa photo. */
export async function saMontre(f: Figurine, nom: NomBras) {
  if (nom !== 'brasG') return []
  return Promise.all(parDessus(f.p, f.look).pPoignet.map(async (q) => {
    const [x, y] = f.en(q.l, q.t), [x1, y1] = f.en(q.l + q.w, q.t + q.h)
    return { im: await charger(`./art/persos/${q.art}.webp`), x, y, w: x1 - x, h: y1 - y }
  }))
}

/** Un liseré d'une autre couleur que sa main (le bas d'une tunique, d'un jean) y restait collé : il s'en va. */
function sansBout(t: HTMLCanvasElement, x: number, y: number, w: number, des = 0.3) {
  const c = crayon(t), x0 = Math.max(0, Math.round(x - w)), y0 = Math.round(y + w * des), l = Math.round(w * 2), h = Math.min(t.height - y0, Math.round(w * (1.9 - des)))
  if (h < 1) return
  const im = c.getImageData(x0, y0, l, h), d = im.data
  let r = 0, g = 0, b = 0, n = 0
  for (let j = Math.round(w * (0.35 - des)); j < w * (0.75 - des); j++) for (let i = Math.round(l * 0.38); i < l * 0.62; i++) { const k = (j * l + i) * 4; if (d[k + 3] > 200) { r += d[k]; g += d[k + 1]; b += d[k + 2]; n++ } }
  if (!n) return
  const [, A, B] = rgb2lab(r / n, g / n, b / n)
  for (let k = 0; k < d.length; k += 4) if (d[k + 3]) { const v = rgb2lab(d[k], d[k + 1], d[k + 2]); if (v[0] > 12 && Math.hypot(v[1] - A, v[2] - B) > 21) d[k + 3] = 0 }
  c.putImageData(im, x0, y0)
}

/** Sa manche et sa main, chacune de son côté du poignet ; `axe` : la direction de son bras. */
export function partiesDuBras(f: Figurine, m: Marionnette, nom: NomBras, t: HTMLCanvasElement) {
  const { x, y, w, h } = poignetDe(f, nom === 'brasG' ? -1 : 1), z = m.pieces[nom]!, [ex, ey] = f.en(z.px, z.py)
  const axe = Math.atan2(y - ey, x - ex) - Math.PI / 2
  /** ce qui est d'un côté du poignet, avec un bord doux (`sous` : la main, un peu plus haut pour passer sous la manche) */
  const part = (sous: boolean) => {
    const o = toile(t.width, t.height), c = crayon(o)
    c.drawImage(t, 0, 0)
    c.globalCompositeOperation = 'destination-in'
    c.translate(x, y)
    c.rotate(axe)
    const a = sous ? -0.2 * w : 0.02 * w, b = sous ? -0.12 * w : 0.12 * w
    const g = c.createLinearGradient(0, a, 0, b)
    g.addColorStop(sous ? 0 : 1, 'rgba(0,0,0,0)')
    g.addColorStop(sous ? 1 : 0, '#000')
    c.fillStyle = g
    c.fillRect(-3000, -3000, 6000, 6000)
    return o
  }
  const main = part(true)
  sansBout(main, x, y, w, -0.3)
  // (le bord de la manche, au ras de la main : dans le miroir, il faisait une miette de l'autre côté)
  if (!h) {
    const c = crayon(main), y0 = Math.max(0, Math.round(y - 0.3 * w)), n = Math.round(0.75 * w), im = c.getImageData(0, y0, t.width, n), d = im.data
    for (let k = 0; k < t.width * n; k++) if (d[k * 4 + 3]) d[k * 4 + 3] *= Math.min(1, Math.max(0, (f.peau[y0 * t.width + k] - 90) / 110))
    c.putImageData(im, 0, y0)
  }
  return { manche: part(false), main, axe, x, y }
}

/** Une image dans un miroir le long de son bras. */
export function enMiroirDuBras(im: HTMLCanvasElement, axe: number, x: number, y: number): HTMLCanvasElement {
  const o = toile(im.width, im.height), c = crayon(o)
  c.translate(x, y)
  c.rotate(axe)
  c.scale(-1, 1)
  c.rotate(-axe)
  c.translate(-x, -y)
  c.drawImage(im, 0, 0)
  return o
}

/** La main, dans un miroir le long du bras ; la manche reste devant elle. */
function mainRetournee(f: Figurine, m: Marionnette, nom: NomBras, t: HTMLCanvasElement): HTMLCanvasElement {
  const { manche, main, axe, x, y } = partiesDuBras(f, m, nom, t)
  const o = enMiroirDuBras(main, axe, x, y)
  crayon(o).drawImage(manche, 0, 0)
  return o
}

/** Son corps sans ce bras-là, sur la photo : le bras s'efface, et ce qu'il cachait revient derrière. */
export function sansBras(f: Figurine, m: Marionnette, partis: readonly NomBras[]): HTMLCanvasElement {
  const t = toile(f.t.width, f.t.height), c = crayon(t)
  c.drawImage(f.t, 0, 0)
  c.globalCompositeOperation = 'destination-out'
  const b = morceaux(f, m, partis)
  for (const [x, y] of [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3], [2, 2], [-2, 2], [2, -2], [-2, -2]]) c.drawImage(b, x, y)
  c.globalCompositeOperation = 'destination-over'
  c.drawImage(morceaux(f, m, MORCEAUX.filter((n) => !partis.includes(n as NomBras))), 0, 0)
  for (const n of partis) hancheRonde(f, t, n === 'brasG' ? -1 : 1)
  return t
}

/** Sa main cachait le coin du pantalon, plus large que le bas du pull : à découvert, il faisait une marche. On l'arrondit. */
export function hancheRonde(f: Figurine, t: HTMLCanvasElement, cote: 1 | -1) {
  const { y, w } = poignetDe(f, cote)
  const c = crayon(t), l = t.width, y0 = Math.round(y - w * 1.2), h = Math.min(t.height - y0, Math.round(w * 3.4))
  if (h < 12) return
  const im = c.getImageData(0, y0, l, h), d = im.data
  /** jusqu'où va le corps sur cette ligne, en partant du bord de l'image */
  const bord = (j: number) => {
    for (let i = 0; i < l; i++) if (d[(j * l + (cote < 0 ? i : l - 1 - i)) * 4 + 3] > 128) return i
    return -1
  }
  const bords = Array.from({ length: h }, (_, j) => bord(j))
  for (let j = 4; j < h; j++) {
    const saut = bords[j - 4] - bords[j]
    if (bords[j] < 0 || bords[j - 4] < 0 || saut < 3 || saut > w * 0.6) continue
    const r = Math.min(h - j, Math.round(saut * 2.6))
    for (let k = -3; k < r; k++) {
      const u = Math.max(0, k) / r, bout = bords[j] + saut * (1 - Math.sqrt(1 - (1 - u) ** 2))
      for (let i = 0; i < bout + 1 && i < l; i++) d[((j + k) * l + (cote < 0 ? i : l - 1 - i)) * 4 + 3] *= Math.min(1, Math.max(0, i - bout + 1))
    }
    break
  }
  // … le bas du pull, coupé droit là où pendait le bras, reprend un coin rond
  for (let j = 14; j < h - 4; j++) {
    const saut = bords[j + 3] - bords[j]
    if (bords[j] < 0 || bords[j + 3] < 0 || saut < 3 || saut > w * 0.6) continue
    let bas = j
    while (bas < j + 3 && bords[bas + 1] < bords[j + 3] - 1.5) bas++
    const r = 13
    for (let q = 0; q < r; q++) {
      const bout = bords[j] + r * (1 - Math.sqrt(1 - ((r - q) / r) ** 2)) * 0.8
      for (let i = 0; i < bout + 1 && i < l; i++) d[((bas - q) * l + (cote < 0 ? i : l - 1 - i)) * 4 + 3] *= Math.min(1, Math.max(0, i - bout + 1))
    }
    break
  }
  // … et le flanc n'a plus de crans : ce qui dépasse de sa ligne s'en va
  const net = Array.from({ length: h }, (_, j) => bord(j))
  for (let j = 0; j < h; j++) {
    if (net[j] < 0) continue
    let somme = 0, n = 0
    for (let q = -8; q <= 8; q++) { const b = net[j + q]; if (b >= 0 && Math.abs(b - net[j]) < w * 0.22) { somme += b; n++ } }
    const bout = somme / n
    if (bout > net[j] + 0.4) for (let i = 0; i < bout + 1 && i < l; i++) d[(j * l + (cote < 0 ? i : l - 1 - i)) * 4 + 3] *= Math.min(1, Math.max(0, i - bout + 1))
  }
  c.putImageData(im, 0, y0)
}

/** Le câlin : `qui` et `avec` joue contre joue. Celui de devant passe un bras devant l'autre ; celui de derrière, un bras dans
 *  son dos. L'autre bras de chacun reste le long de lui : deux bras chacun, pas un de plus (Elisa, 26 déc.). */
async function calin(qui: Figurine, avec: Figurine): Promise<HTMLCanvasElement> {
  const S = toile(940, 660), c = crayon(S)
  const a = copie(qui), b = copie(avec)
  for (const f of [a, b]) {
    fermerLesYeux(f, 'joie')
    rosir(f, 0.5)
  }
  const ecart = (280 * (tailleDe(a) + tailleDe(b))) / 2
  // (le bras vers l'autre : à droite de l'image pour celui de gauche)
  const gauche = { f: a, p: installer(a, 470 - ecart / 2, 402, 4), m: await marionnetteDe(a.look, 1), bras: 'brasD' as NomBras, s: 1 }
  const droite = { f: b, p: installer(b, 470 + ecart / 2, 402, -4), m: await marionnetteDe(b.look, 1), bras: 'brasG' as NomBras, s: -1 }
  // le plus petit devant ; à taille égale, celui de droite
  const [derriere, devant] = droite.p.echelle <= gauche.p.echelle ? [gauche, droite] : [droite, gauche]
  const corps = (q: typeof gauche, ombre?: Ombre) => poser(c, q.m.pieces[q.bras] ? sansBras(q.f, q.m, [q.bras]) : q.f.t, q.p, ombre)
  const tendre = async (q: typeof gauche, angle: number) => {
    const z = q.m.pieces[q.bras]
    if (!z) return () => undefined
    const epaule = q.f.en(z.px, z.py), im = await unBras(q.f, q.m, q.bras, true)
    const a: Place = { pivot: epaule, vers: pose(q.p, epaule), angle: q.p.angle - q.s * angle, echelle: q.p.echelle * 1.06 }
    // `fondu` : le haut de la manche se perd dans l'épaule, au lieu de se poser sur son gilet ou sa bretelle
    return (ombre?: Ombre, fondu = false) => {
      poser(c, fondu ? fonduALEpaule(im, epaule[1], q.f) : im, a, ombre)
    }
  }
  ;(await tendre(derriere, 84))()
  corps(derriere, { y: 6, flou: 14, force: 0.4 })
  // le bras de devant part de derrière son vêtement, puis repasse par-dessus l'épaule
  const bras = await tendre(devant, 64)
  bras({ y: 10, flou: 20, force: 0.5 })
  corps(devant, { x: 8 * devant.s, y: 8, flou: 30, force: 0.5 })
  bras(undefined, true)
  // son écharpe et ses cheveux retombent sur son bras (ceux de l'autre, non : ils passeraient devant lui)
  if (devant.m.pieces.echarpeDevant) poser(c, morceaux(devant.f, devant.m, ['echarpeDevant']), devant.p)
  poser(c, teteNette(devant.f, devant.m), devant.p)
  return S
}

/** Sa forme sans ce qui est plus fin que deux fois `r` pixels : rétrécie, puis regonflée. */
function sansFils(im: HTMLCanvasElement, r: number): HTMLCanvasElement {
  const tour = Array.from({ length: 16 }, (_, i): Point => [Math.cos((i * Math.PI) / 8), Math.sin((i * Math.PI) / 8)])
  const mince = toile(im.width, im.height), c = crayon(mince)
  c.drawImage(im, 0, 0)
  c.globalCompositeOperation = 'destination-in'
  for (const [x, y] of tour) c.drawImage(im, x * r, y * r)
  const o = toile(im.width, im.height), d = crayon(o)
  for (const q of [0, 0.55, 1]) for (const [x, y] of tour) d.drawImage(mince, x * (r + 1) * q, y * (r + 1) * q)
  return o
}

/** Sa tête : la photo (yeux fermés, joues, chapeau) jusqu'au menton ; plus bas, ses mèches sans le liseré de sa manche. */
export function teteNette(f: Figurine, m: Marionnette, penche = false): HTMLCanvasElement {
  const t = morceaux(f, m, ['tete']), c = crayon(t), bas = f.en(0, menton(f.p))[1] - 6, photo = reprendreTete(f)
  // (quand elle doit pencher, rien du col ne part avec elle : près du cou, on ne garde de la photo que ce qui est à la tête)
  const cou = penche ? bas - 74 : bas
  if (penche) {
    // … et sans les fils trop fins : un bout de col, une mèche rayée sous l'oreille
    const plein = sansFils(t, 5)
    c.globalCompositeOperation = 'destination-in'
    c.drawImage(plein, 0, 0)
    c.globalCompositeOperation = 'source-over'
    const pres = toile(t.width, t.height), d = crayon(pres)
    d.drawImage(t, 0, 0)
    d.globalCompositeOperation = 'source-in'
    d.drawImage(photo, 0, 0)
    c.drawImage(pres, 0, cou, t.width, bas - cou, 0, cou, t.width, bas - cou)
  }
  c.drawImage(photo, 0, 0, t.width, cou, 0, 0, t.width, cou)
  return t
}

/** La tête, telle qu'elle est maintenant (les yeux viennent de se fermer) : ce que garde `tete`, repris de la photo. */
export function reprendreTete(f: Figurine): HTMLCanvasElement {
  const t = toile(f.t.width, f.t.height), c = crayon(t)
  c.drawImage(f.tete, 0, 0)
  c.globalCompositeOperation = 'source-in'
  c.drawImage(f.t, 0, 0)
  return t
}

/** Le bisou : `a` se penche, les lèvres en cœur ; `b` recule un peu sous le « smack », la marque sur la joue. */
function bisou(qui: Figurine, aQui: Figurine): HTMLCanvasElement {
  const S = toile(940, 660), c = crayon(S)
  const a = copie(qui), b = copie(aQui)
  fermerLesYeux(a, 'joie')
  rosir(a, 0.34)
  bouche(a, 'bisou')
  fermerLesYeux(b, 'joie')
  rosir(b, 0.66)
  marquer(b)
  const ecart = (292 * (tailleDe(a) + tailleDe(b))) / 2
  poser(c, b.t, installer(b, 470 + ecart / 2, 402, 3))
  poser(c, a.t, installer(a, 470 - ecart / 2, 396, 9.5), { x: 8, y: 8, flou: 30, force: 0.5 })
  return S
}

/** La marque du bisou, sur la joue qu'on voit. */
export function marquer(f: Figurine) {
  const v = VISAGES[f.p.id]
  const [ax, ay] = f.en(v.e[0], v.e[1]), [bx, by] = f.en(v.e[2], v.e[3])
  const e = bx - ax, w = e * 0.3
  const c = crayon(f.t)
  c.save()
  c.globalCompositeOperation = 'source-atop'
  c.translate(bx + e * 0.13, by + e * 0.4)
  c.rotate(-0.3)
  c.fillStyle = 'rgba(214,38,92,0.86)'
  const levre = (s: 1 | -1) => {
    c.beginPath()
    c.moveTo(-w / 2, 0)
    if (s < 0) {
      c.bezierCurveTo(-w * 0.34, -w * 0.2, -w * 0.2, -w * 0.36, -w * 0.1, -w * 0.32)
      c.quadraticCurveTo(-w * 0.03, -w * 0.3, 0, -w * 0.23)
      c.quadraticCurveTo(w * 0.03, -w * 0.3, w * 0.1, -w * 0.32)
      c.bezierCurveTo(w * 0.2, -w * 0.36, w * 0.34, -w * 0.2, w / 2, 0)
      c.quadraticCurveTo(0, -w * 0.12, -w / 2, 0)
    } else {
      c.quadraticCurveTo(0, w * 0.1, w / 2, 0)
      c.bezierCurveTo(w * 0.3, w * 0.36, -w * 0.3, w * 0.36, -w / 2, 0)
    }
    c.closePath()
    c.fill()
  }
  levre(-1)
  levre(1)
  c.restore()
}

/** Le cadre des pastilles (Character, `bust`, `recul` 1.22) : ses poses de buste se superposent au buste ordinaire. */
function cadreDuBuste(f: Figurine): { x: number; y: number; n: number } {
  let x = f.p.m[5] * CW, y = f.p.m[6] * CH, n = f.p.m[7] * CW
  const chapeau = porteA(f.look, 'T')
  const pl = chapeau ? accPlace(f.p, chapeau) : null
  if (pl && accTop(pl) * CH < y) {
    const plus = y - accTop(pl) * CH + 4
    y -= plus
    n += plus
    x -= plus / 2
  }
  const plus = n * 0.22
  return { x: x - plus / 2, y: y - plus * 0.3, n: n + plus }
}
function buste(f: Figurine, cote: number): HTMLCanvasElement {
  const { x, y, n } = cadreDuBuste(f)
  const k = L / CW
  const t = toile(cote, cote)
  crayon(t).drawImage(f.t, x * k, f.haut + y * k, n * k, n * k, 0, 0, cote, cote)
  return t
}

/** Levé, on voit le dessous du bras : on le détache là où il touchait le corps. Tout du long, la couture se reconnaît à son
 *  ombre (ou au tissu d'à côté, qui n'a pas sa couleur) ; un liseré sombre du pantalon, au bord de la main, s'en va aussi. */
function detacher(b: Bras, cote: 1 | -1, manteau: boolean) {
  const c = crayon(b.t), [ex, ey] = b.epaule, [px, py] = b.poignet, w = b.main
  const im = c.getImageData(0, 0, b.t.width, b.t.height), d = im.data
  const long = Math.hypot(px - ex, py - ey) || 1
  const u: Point = [(px - ex) / long, (py - ey) / long], v: Point = [-cote * u[1], cote * u[0]] // le long du bras ; vers le corps
  const en = (q: number, e: number): Point => [ex + u[0] * q + v[0] * e, ey + u[1] * q + v[1] * e]
  /** la couleur moyenne d'un bout de bras (de q-f à q+f), à l'écart e */
  const teinte = (q: number, e: number, f: number) => {
    let r = 0, g = 0, l = 0, n = 0
    for (let i = -f; i <= f; i += 2) {
      const [x, y] = en(q + i, e), k = (Math.round(y) * b.t.width + Math.round(x)) * 4
      if (!(d[k + 3] > 200)) continue
      r += d[k]; g += d[k + 1]; l += d[k + 2]; n++
    }
    return n ? rgb2lab(r / n, g / n, l / n) : null
  }
  const PAS = 16, f = Math.round(long / PAS)
  const coutures: number[] = []
  for (let i = 0; i <= PAS; i++) {
    const q = (long * i) / PAS
    const la = teinte(q, 0, f)
    let bord = 0.6 * w, sombre = Infinity
    for (let e = 0.3 * w; e <= 0.72 * w; e += 1) {
      const t = teinte(q, e, f)
      if (!t || (la && Math.hypot(t[1] - la[1], t[2] - la[2]) > 13)) { bord = Math.min(bord, e - 2); break }
      if (t[0] < sombre) { sombre = t[0]; if (!la || t[0] < la[0] - 4) bord = e }
    }
    coutures.push(bord)
  }
  // une ligne douce : ni accroc, ni marche
  const milieu = coutures.map((_, i) => coutures.slice(Math.max(0, i - 2), i + 3).sort((x, y) => x - y)).map((l) => l[l.length >> 1])
  const lisse = milieu.map((_, i) => { const l = milieu.slice(Math.max(0, i - 2), i + 3); return l.reduce((x, y) => x + y, 0) / l.length })
  // le bord de la main : on pèle ce qui est bien plus sombre qu'elle
  const deLaMain = teinte(long + 0.45 * w, 0, Math.round(0.2 * w))
  const seuil = deLaMain ? deLaMain[0] * 0.72 : 0
  const x0 = Math.max(1, Math.round(px - w)), x1 = Math.min(b.t.width - 1, Math.round(px + w)), y0 = Math.round(py), y1 = Math.min(b.t.height - 1, Math.round(py + 1.6 * w))
  for (let tour = 0; tour < 7; tour++) {
    const partent: number[] = []
    for (let y = y0; y < y1; y++)
      for (let x = x0; x < x1; x++) {
        const k = (y * b.t.width + x) * 4
        if (!d[k + 3]) continue
        if ([k - 4, k + 4, k - b.t.width * 4, k + b.t.width * 4].every((o) => d[o + 3] > 60)) continue
        if (rgb2lab(d[k], d[k + 1], d[k + 2])[0] < seuil) partent.push(k)
      }
    for (const k of partent) d[k + 3] = 0
  }
  // … et le contour redevient rond
  const F = Math.max(3, Math.round(0.11 * w)), doux: [number, number][] = []
  for (let y = y0 + F; y < Math.min(y1, b.t.height - F); y++)
    for (let x = Math.max(x0, F); x < Math.min(x1, b.t.width - F); x++) {
      const k = (y * b.t.width + x) * 4
      if (!d[k + 3]) continue
      let q = 0, n = 0
      for (let j = -F; j <= F; j += 1)
        for (let i = -F; i <= F; i += 1) if (i * i + j * j <= F * F) { q += d[k + (j * b.t.width + i) * 4 + 3]; n++ }
      doux.push([k + 3, Math.min(d[k + 3], Math.max(0, Math.min(1, (q / n / 255 - 0.42) / 0.16)) * 255)])
    }
  for (const [k, v] of doux) d[k] = v
  c.putImageData(im, 0, 0)
  // ce qu'on garde : le bras jusqu'à sa couture, puis la main, et rien du manteau qui pend derrière
  const garde = toile(b.t.width, b.t.height), g = crayon(garde)
  g.beginPath()
  const contour: Point[] = [[-2 * w, -3 * w], [-2 * w, lisse[0]], ...lisse.map((e, i): Point => [(long * i) / PAS, e]), [long + 0.12 * w, Math.min(lisse[PAS], 0.56 * w)], [long + 0.12 * w, -3 * w]]
  for (const [q, e] of contour) g.lineTo(...en(q, e))
  g.fill()
  // (un manteau long descend plus bas que la main, d'un beige qui peut être celui de sa peau : on s'arrête aux doigts)
  const [mx, my] = en(long + (manteau ? 0.2 : 0.46) * w, 0)
  g.beginPath()
  g.ellipse(mx, my, 0.62 * w, (manteau ? 0.46 : 0.72) * w, Math.atan2(u[1], u[0]) - Math.PI / 2, 0, Math.PI * 2)
  g.fill()
  c.save()
  c.globalCompositeOperation = 'destination-in'
  c.drawImage(garde, 0, 0)
  c.restore()
}

const copieDe = (t: HTMLCanvasElement) => {
  const o = toile(t.width, t.height)
  crayon(o).drawImage(t, 0, 0)
  return o
}
/** Les miettes (un bout de robe, un pan de manteau pris avec la main) s'en vont : ne reste que le plus grand morceau, et ce
 *  qui n'y tient que par un fil de moins de deux fois `fil` pixels part aussi. */
function unSeulMorceau(t: HTMLCanvasElement, fil: number) {
  const c = crayon(t), im = c.getImageData(0, 0, t.width, t.height), d = im.data, l = t.width, h = t.height
  // la distance au vide, puis au cœur du plus grand morceau (de proche en proche)
  const loin = (plein: (n: number) => boolean) => {
    const o = new Int16Array(l * h).fill(-1)
    let file: number[] = []
    for (let n = 0; n < o.length; n++) if (plein(n)) { o[n] = 0; file.push(n) }
    for (let q = 1; q <= fil + 2 && file.length; q++) {
      const suite: number[] = []
      for (const n of file) {
        const x = n % l
        for (const m of [x ? n - 1 : -1, x < l - 1 ? n + 1 : -1, n - l, n + l]) if (m >= 0 && m < o.length && o[m] < 0) { o[m] = q; suite.push(m) }
      }
      file = suite
    }
    return o
  }
  const vide = loin((n) => d[n * 4 + 3] < 40)
  const coeur = (n: number) => d[n * 4 + 3] >= 40 && (vide[n] < 0 || vide[n] > fil)
  const vu = new Int32Array(l * h), tailles = [0]
  for (let n = 0; n < vu.length; n++) {
    if (vu[n] || !coeur(n)) continue
    const id = tailles.length, pile = [n]
    let q = 0
    vu[n] = id
    while (pile.length) {
      const m = pile.pop()!, x = m % l
      q++
      for (const o of [x ? m - 1 : -1, x < l - 1 ? m + 1 : -1, m - l, m + l]) if (o >= 0 && o < vu.length && !vu[o] && coeur(o)) { vu[o] = id; pile.push(o) }
    }
    tailles.push(q)
  }
  const grand = tailles.indexOf(Math.max(...tailles))
  const pres = loin((n) => vu[n] === grand)
  for (let n = 0; n < pres.length; n++) if (pres[n] < 0) d[n * 4 + 3] = 0
  c.putImageData(im, 0, 0)
}
/** Combien de pixels sont pleins. */
const surface = (t: HTMLCanvasElement) => {
  const d = crayon(t).getImageData(0, 0, t.width, t.height).data
  let n = 0
  for (let k = 3; k < d.length; k += 4) if (d[k] > 128) n++
  return n
}
/** Le même bras, de l'autre côté de l'axe `x`. */
function enMiroir(b: Bras, x: number): Bras {
  const t = toile(b.t.width, b.t.height), c = crayon(t)
  c.translate(2 * x, 0)
  c.scale(-1, 1)
  c.drawImage(b.t, 0, 0)
  const m = ([a, y]: Point): Point => [2 * x - a, y]
  return { t, epaule: m(b.epaule), poignet: m(b.poignet), main: b.main }
}

/** L'image « tient » : sa largeur et sa hauteur (en largeurs de buste), et la ligne où passe le haut de la pancarte. */
export const TIENT = { large: 1.6, haut: 1.05, ligne: 0.95 }
/** Il tient devant lui une pancarte, ou une lettre : les yeux rieurs, les bras ouverts posés dessus. Rien ne descend sous la
 *  ligne que ses bras : l'image se pose par-dessus la pancarte, dont le haut suit cette ligne. */
export async function tient(f: Figurine, cote: number): Promise<HTMLCanvasElement> {
  const m = await marionnetteDe(f.look, 1)
  fermerLesYeux(f, 'joie')
  rosir(f, 0.42)
  bouche(f, 'rire')
  const { x, n } = cadreDuBuste(f)
  const k = L / CW, r = cote / (n * k)
  const deux = (['brasG', 'brasD'] as const).filter((b) => m.pieces[b])
  const bras = await Promise.all(deux.map(async (nom) => {
    const z = m.pieces[nom]!, s = nom === 'brasG' ? 1 : -1, epaule = f.en(z.px, z.py), p = poignetDe(f, nom === 'brasG' ? -1 : 1)
    const a: Place = { pivot: epaule, vers: epaule, angle: 50 * s, echelle: 1.04 }
    // sa main passe par-dessus le bord
    return { im: await unBras(f, m, nom), a, main: pose(a, [p.x, p.y + p.w * 0.22]) }
  }))
  const bord = bras.length ? bras.reduce((t, b) => t + b.main[1], 0) / bras.length : f.en(0, menton(f.p))[1] + 150
  const corps = sansBras(f, m, deux)
  const t = toile(cote * TIENT.large, cote * TIENT.haut), c = crayon(t)
  c.translate((cote * (TIENT.large - 1)) / 2 - x * k * r, cote * TIENT.ligne - bord * r)
  c.scale(r, r)
  const jusquALaLigne = (im: HTMLCanvasElement) => c.drawImage(im, 0, 0, im.width, bord + 1.5, 0, 0, im.width, bord + 1.5)
  for (const b of bras) poser(c, b.im, b.a)
  jusquALaLigne(corps)
  for (const b of bras) poser(c, fonduALEpaule(b.im, b.a.pivot[1], f), b.a)
  if (m.pieces.echarpeDevant) jusquALaLigne(morceaux(f, m, ['echarpeDevant']))
  jusquALaLigne(teteNette(f, m)) // ses cheveux tombent devant ses épaules
  return t
}

/** Le haut de la manche se perd dans l'épaule, au lieu de se poser sur son gilet ou sa bretelle. */
export function fonduALEpaule(im: HTMLCanvasElement, y: number, f: Figurine): HTMLCanvasElement {
  const o = toile(im.width, im.height), g = crayon(o), r = poignetDe(f, 1).w * 0.62
  g.drawImage(im, 0, 0)
  const d = g.createLinearGradient(0, y - r, 0, y + r * 0.2)
  d.addColorStop(0, 'rgba(0,0,0,1)')
  d.addColorStop(1, 'rgba(0,0,0,0)')
  g.globalCompositeOperation = 'destination-out'
  g.fillStyle = d
  g.fillRect(0, 0, im.width, y + r * 0.2)
  return o
}

export type PoseGeste = 'calin' | 'bisou' | 'pense' | 'joie' | 'tient'
export type Qui = { avatar: string; graine: string }
/** La largeur de chaque image : ce qu'il en faut au plus grand sur un iPhone, pas plus (l'île dynamique refuse les trop grandes). */
const LARGEUR: Record<PoseGeste, number> = { calin: 560, bisou: 560, pense: 340, joie: 340, tient: 480 }

/** Une pose, dessinée : `de` fait le geste, à `a` (pour le câlin et le bisou) ; null si une figurine manque. */
export async function toileGeste(geste: PoseGeste, de: Qui, a?: Qui): Promise<HTMLCanvasElement | null> {
  const x = await figurine(de)
  if (!x) return null
  if (geste === 'tient') return await tient(copie(x), 480)
  if (geste === 'pense' || geste === 'joie') {
    const f = copie(x)
    fermerLesYeux(f, geste === 'joie' ? 'joie' : 'doux')
    rosir(f, geste === 'joie' ? 0.42 : 0.34)
    if (geste === 'joie') bouche(f, 'rire')
    return buste(f, 480)
  }
  const y = a ? await figurine(a) : null
  return y ? (geste === 'calin' ? await calin(x, y) : bisou(x, y)) : null
}

/** La même, en PNG (data URL). */
export async function imageGeste(geste: PoseGeste, de: Qui, a?: Qui, l = LARGEUR[geste]): Promise<string | null> {
  const t = await toileGeste(geste, de, a)
  return t ? reduire(t, l).toDataURL('image/png') : null
}
