// Les gestes, faits pour de vrai par les figurines de la famille (Elisa, 25 déc. : « un widget qui retranscrit de la
// manière la plus mignonne les gestes ») : un câlin les bras autour de l'autre et les yeux fermés, un bisou qui laisse sa
// marque sur la joue, les yeux clos de celui qui pense à toi, deux mains qui tiennent une pancarte.
//
// Une figurine est une seule image, les bras le long du corps. On la photographie avec sa tenue (lib/bustes.ts), on
// découpe un bras de l'épaule à la main, on le tourne autour de l'épaule ; la peau revient sur les yeux et un trait les
// ferme ; les cheveux repassent devant le bras. L'appli range ces images à côté des bustes (lib/widgets.tsx) : le widget
// et l'île dynamique n'ont plus qu'à les montrer.
import { createRoot } from 'react-dom/client'
import { Character } from '../components/Character'
import { toileDe } from './bustes'
import { charger, poignetHabille, poseDe } from './habille'
import { echelleCarrure, lookOf, porteA, type Look } from './look'
import { MAINS } from './mains'
import { skinLab } from './personnalise'
import { accPlace, accTop, CH, CW, menton, persoOf, type Perso } from './persos'
import { lab2rgb, rgb2lab } from './teinture'
import { VISAGES } from './visages'

const L = 600, H = 880
type Point = [number, number]
type Yeux = 'joie' | 'doux'

const toile = (l: number, h: number) => {
  const t = document.createElement('canvas')
  t.width = Math.round(l)
  t.height = Math.round(h)
  return t
}
const crayon = (t: HTMLCanvasElement) => {
  const c = t.getContext('2d', { willReadFrequently: true })
  if (!c) throw new Error('TOILE')
  c.imageSmoothingQuality = 'high'
  return c
}
const attendre = (ms: number) => new Promise<void>((ok) => window.setTimeout(ok, ms))

/** Une figurine photographiée en grand, avec de quoi la mettre en pose. */
type Figurine = {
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
function figurine({ avatar, graine }: Qui): Promise<Figurine | null> {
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
function copie(f: Figurine): Figurine {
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
function fermerLesYeux(f: Figurine, yeux: Yeux) {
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
function bouche(f: Figurine, laquelle: 'bisou' | 'rire') {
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
    c.beginPath()
    c.moveTo(-w / 2, -w * 0.1)
    c.quadraticCurveTo(0, -w * 0.02, w / 2, -w * 0.1)
    c.bezierCurveTo(w * 0.44, w * 0.44, w * 0.2, w * 0.56, 0, w * 0.56)
    c.bezierCurveTo(-w * 0.2, w * 0.56, -w * 0.44, w * 0.44, -w / 2, -w * 0.1)
    c.closePath()
    c.fillStyle = '#5A2626'
    c.fill()
    c.save()
    c.clip()
    c.beginPath()
    c.ellipse(0, w * 0.46, w * 0.27, w * 0.19, 0, 0, Math.PI * 2)
    c.fillStyle = '#F07A8C'
    c.fill()
    c.restore()
    c.strokeStyle = '#4A1E20'
    c.lineWidth = w * 0.07
    c.lineJoin = 'round'
    c.stroke()
  }
  c.restore()
}

/** Les joues qui rosissent, seulement sur la figurine (jamais sur le vide autour). */
function rosir(f: Figurine, force: number) {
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

/** Un bras (cote -1 : à gauche de l'image), découpé de l'épaule à la main. Le côté coupé s'assombrit : il garde le relief
 *  d'un petit boudin de feutrine. */
function brasDe(f: Figurine, cote: 1 | -1): Bras {
  const [lx, ly, rx, ry, w0] = MAINS[f.p.id]
  const h = poignetHabille(f.p, f.look)
  const q = h ? poseDe(f.p) : null
  const w = (h ? h[2] : w0) * L
  const [x, y] = f.en(h && q ? (cote < 0 ? h[0] : 2 * q.cx - h[0]) : cote < 0 ? lx : rx, h ? h[1] : cote < 0 ? ly : ry)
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
  mainSeule(f, t, x, y, w, !!h)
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
function poser(c: CanvasRenderingContext2D, im: HTMLCanvasElement, a: Place, ombre?: { x?: number; y: number; flou: number; force: number }) {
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
const tailleDe = (f: Figurine) => TAILLE[f.look.a ?? f.p.a] ?? 1

/** Une figurine dans la scène : son menton à `y` (plus bas pour un petit), penchée autour de sa taille. */
function installer(f: Figurine, x: number, y: number, angle: number, e = tailleDe(f)): Place {
  const [cx, ch] = f.en(f.p.m[2], menton(f.p))
  const pivot: Point = [cx, ch + 190]
  return { pivot, vers: [x, y + (1 - e) * 230 + 190 * e], angle, echelle: e }
}

const reduire = (t: HTMLCanvasElement, l: number) => {
  const o = toile(l, (t.height * l) / t.width)
  crayon(o).drawImage(t, 0, 0, o.width, o.height)
  return o
}

/** Le câlin : `a` et `b` joue contre joue, un bras chacun autour de l'autre. */
function calin(qui: Figurine, avec: Figurine): HTMLCanvasElement {
  const S = toile(940, 660), c = crayon(S)
  const a = copie(qui), b = copie(avec)
  for (const f of [a, b]) {
    fermerLesYeux(f, 'joie')
    rosir(f, 0.5)
  }
  const ecart = (294 * (tailleDe(a) + tailleDe(b))) / 2
  const pa = installer(a, 470 - ecart / 2, 402, 4), pb = installer(b, 470 + ecart / 2, 402, -4)
  const ba = brasDe(a, 1), bb = brasDe(b, -1)
  // le plus petit devant ; à taille égale, celui de droite
  const bDevant = pb.echelle <= pa.echelle
  const [fd, pd, fv, pv] = bDevant ? [a, pa, b, pb] : [b, pb, a, pa]
  poser(c, fd.t, pd)
  poser(c, fv.t, pv, { x: bDevant ? -8 : 8, y: 8, flou: 30, force: 0.5 })
  const brasA: Place = { pivot: ba.epaule, vers: pose(pa, ba.epaule), angle: -61, echelle: pa.echelle * 1.08 }
  const brasB: Place = { pivot: bb.epaule, vers: pose(pb, bb.epaule), angle: 61, echelle: pb.echelle * 1.08 }
  const o = { y: 10, flou: 20, force: 0.55 }
  // le bras de celui de derrière passe sous l'autre bras ; les cheveux de chacun retombent dessus
  poser(c, (bDevant ? ba : bb).t, bDevant ? brasA : brasB, o)
  poser(c, (bDevant ? bb : ba).t, bDevant ? brasB : brasA, o)
  // (celle de derrière, non : ses cheveux passeraient devant l'autre)
  fv.tete = reprendreTete(fv)
  poser(c, fv.tete, pv)
  return S
}

/** La tête, telle qu'elle est maintenant (les yeux viennent de se fermer) : ce que garde `tete`, repris de la photo. */
function reprendreTete(f: Figurine): HTMLCanvasElement {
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
function marquer(f: Figurine) {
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
function buste(f: Figurine, cote: number): HTMLCanvasElement {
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
  n += plus
  x -= plus / 2
  y -= plus * 0.3
  const k = L / CW
  const t = toile(cote, cote)
  crayon(t).drawImage(f.t, x * k, f.haut + y * k, n * k, n * k, 0, 0, cote, cote)
  return t
}

/** Sa main, et le bout de sa manche : posée sur le bord d'une pancarte ou d'une lettre. */
function main(f: Figurine): HTMLCanvasElement {
  const b = brasDe(f, -1)
  const w = b.main, n = w * 1.9
  const t = toile(n, n), c = crayon(t)
  const [x, y] = [n / 2, w * 0.42]
  // le poignet : arrondi, sans le tissu du corps qui le touchait
  c.beginPath()
  c.roundRect(x - w * 0.72, 0, w * 1.23, n, [w * 0.2, w * 0.2, 0, 0])
  c.clip()
  c.drawImage(b.t, -(b.poignet[0] - x), -(b.poignet[1] - y))
  return t
}

export type PoseGeste = 'calin' | 'bisou' | 'pense' | 'joie' | 'main'
export type Qui = { avatar: string; graine: string }
/** La largeur de chaque image : ce qu'il en faut au plus grand sur un iPhone, pas plus (l'île dynamique refuse les trop grandes). */
const LARGEUR: Record<PoseGeste, number> = { calin: 560, bisou: 560, pense: 340, joie: 340, main: 96 }

/** Une pose, dessinée : `de` fait le geste, à `a` (pour le câlin et le bisou) ; null si une figurine manque. */
export async function toileGeste(geste: PoseGeste, de: Qui, a?: Qui): Promise<HTMLCanvasElement | null> {
  const x = await figurine(de)
  if (!x) return null
  if (geste === 'main') return main(x)
  if (geste === 'pense' || geste === 'joie') {
    const f = copie(x)
    fermerLesYeux(f, geste === 'joie' ? 'joie' : 'doux')
    rosir(f, geste === 'joie' ? 0.42 : 0.34)
    if (geste === 'joie') bouche(f, 'rire')
    return buste(f, 480)
  }
  const y = a ? await figurine(a) : null
  return y ? (geste === 'calin' ? calin(x, y) : bisou(x, y)) : null
}

/** La même, en PNG (data URL). */
export async function imageGeste(geste: PoseGeste, de: Qui, a?: Qui, l = LARGEUR[geste]): Promise<string | null> {
  const t = await toileGeste(geste, de, a)
  return t ? reduire(t, l).toDataURL('image/png') : null
}
