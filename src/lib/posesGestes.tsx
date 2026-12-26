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
import { rgb2lab } from './teinture'
import { VISAGES } from './visages'
import { FERMES } from './visagesFermes'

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
  /** la même photo, sans ses yeux ni sa bouche */
  ferme: HTMLCanvasElement
  /** sa tête et ses cheveux seuls : ils repassent devant le bras de l'autre */
  tete: HTMLCanvasElement
  /** où est sa peau (0 à 255), pixel par pixel ; ses mains comprises, tant qu'un haut de la boutique ne les a pas remplacées */
  peau: Uint8ClampedArray
  /** … et ses cheveux */
  cheveux: Uint8ClampedArray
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
  const sansBouche = { ...look, u: 0 }
  try {
    const pret = await new Promise<boolean>((ok) => {
      const t = window.setTimeout(() => ok(false), 6000)
      let reste = 2
      const fini = () => { if (!--reste) { window.clearTimeout(t); ok(true) } }
      racine.render(<><div><Character look={look} still className="block h-auto w-full" onPret={fini} /></div><div><Character look={sansBouche} sansVisage still className="block h-auto w-full" onPret={fini} /></div></>)
    })
    const [el, elF] = [...boite.children].map((d) => d.firstElementChild)
    if (!pret || !(el instanceof HTMLElement) || !(elF instanceof HTMLElement)) return null
    await attendre(320)
    const t = await toileDe(el, L), ferme = await toileDe(elF, L)
    const haut = Math.max(0, t.height - H)
    const large = echelleCarrure(look), xc = p.m[2]
    const en = (x: number, y: number): Point => [(xc + (x - xc) * large) * L, haut + y * H]
    const m = crayon(toile(t.width, t.height))
    m.drawImage(await charger(`./art/persos/hd/${p.id}-m.webp`), 0, haut, L, H)
    const masque = m.getImageData(0, 0, t.width, t.height).data
    return { t, ferme, haut, p, look, en, tete: teteDe(t, masque, en(0, menton(p))[1] - 6), peau: masque.filter((_, i) => i % 4 === 0), cheveux: masque.filter((_, i) => i % 4 === 1) }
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

/** Entre les yeux et la bouche : au-dessus, ce qui se ferme ; au-dessous, ce qui sourit. */
const entreDeux = (f: Figurine) => {
  const v = VISAGES[f.p.id], [ax, ay] = f.en(v.e[0], v.e[1]), [bx, by] = f.en(v.e[2], v.e[3])
  return Math.round(Math.max(ay, by) + (bx - ax) * 0.36)
}

/** Les yeux fermés : la peau, sans l'œil ni ses cils (la photo `ferme`), puis un trait de feutre, plus fin aux bouts : ⌒ quand
 *  on sourit, ‿ quand on rêve. Sous des lunettes de soleil, on ne les voit pas. */
export function fermerLesYeux(f: Figurine, yeux: Yeux) {
  if (porteA(f.look, 'Y') === 'lunettes') return
  const v = VISAGES[f.p.id], c = crayon(f.t), r = v.e[4] * L
  const E = [f.en(v.e[0], v.e[1]), f.en(v.e[2], v.e[3])], x0 = Math.floor(E[0][0] - r * 3), y0 = Math.floor(Math.min(E[0][1], E[1][1]) - r * 3), l = Math.ceil(E[1][0] + r * 3) - x0, h = entreDeux(f) - y0
  c.clearRect(x0, y0, l, h)
  c.drawImage(f.ferme, x0, y0, l, h, x0, y0, l, h)
  for (const [ex, ey] of E) {
    // le milieu du trait, et son épaisseur
    const y = (u: number) => { const creux = 1 - Math.abs(u) ** 2.1; return yeux === 'joie' ? ey + (0.34 - 0.86 * creux) * r : ey + (-0.05 + 0.62 * creux) * r }
    const trait = (large: number, bas: number) => {
      const haut: Point[] = [], dessous: Point[] = []
      for (let i = 0; i <= 28; i++) {
        const u = -1 + i / 14, p = 0.04, tx = 0.96 * r * 2 * p, ty = y(Math.min(1, u + p)) - y(Math.max(-1, u - p)), n = Math.hypot(tx, ty) || 1
        const w = r * large * (1 - 0.52 * Math.abs(u) ** 3), x = ex + u * 0.96 * r, Y = y(u) + bas
        haut.push([x + (ty / n) * w, Y - (tx / n) * w])
        dessous.push([x - (ty / n) * w, Y + (tx / n) * w])
      }
      c.beginPath()
      for (const [x, Y] of haut) c.lineTo(x, Y)
      const [fx, fy] = [ex + 0.96 * r, y(1) + bas], [dx, dy] = [ex - 0.96 * r, y(-1) + bas], w = r * large * 0.48
      c.lineTo(fx, fy)
      for (const [x, Y] of dessous.reverse()) c.lineTo(x, Y)
      c.closePath()
      c.fill()
      for (const [x, Y] of [[fx, fy], [dx, dy]]) { c.beginPath(); c.arc(x, Y, w, 0, 7); c.fill() }
    }
    // le creux qu'il fait dans la feutrine
    c.save()
    c.globalCompositeOperation = 'source-atop'
    c.filter = 'none'
    c.fillStyle = 'rgba(92,44,20,0.10)'
    trait(0.24, r * 0.05)
    trait(0.19, r * 0.04)
    c.restore()
    c.fillStyle = '#2B1A18'
    trait(0.135, 0)
    c.fillStyle = 'rgba(150,104,84,0.34)'
    trait(0.035, -r * 0.045)
  }
}

/** Une autre bouche, le temps du geste : les lèvres en cœur d'un bisou, le grand sourire de l'encouragement ; assez grandes
 *  pour se voir dans un petit widget, sous le nez, jamais dessus. Sous une barbe ou une moustache, il garde la sienne. */
export function bouche(f: Figurine, laquelle: 'bisou' | 'rire') {
  const m = FERMES[f.p.id]
  if (m?.length !== 4) return
  const v = VISAGES[f.p.id], [ax] = f.en(v.e[0], 0), [bx] = f.en(v.e[2], 0), [x, y] = f.en(m[2], m[3]), e = bx - ax, c = crayon(f.t)
  const x0 = Math.round(x - e * 0.3), y0 = entreDeux(f), l = Math.round(e * 0.6), h = Math.round(y + e * 0.24) - y0
  c.clearRect(x0, y0, l, h)
  c.drawImage(f.ferme, x0, y0, l, h, x0, y0, l, h)
  c.save()
  if (laquelle === 'bisou') {
    c.translate(x, y + e * 0.02)
    c.scale(e * 1.14, e * 1.14)
    const haut = () => {
      c.beginPath()
      c.moveTo(-0.086, 0.002)
      c.bezierCurveTo(-0.094, -0.034, -0.052, -0.072, -0.022, -0.062)
      c.quadraticCurveTo(-0.006, -0.057, 0, -0.046)
      c.quadraticCurveTo(0.006, -0.057, 0.022, -0.062)
      c.bezierCurveTo(0.052, -0.072, 0.094, -0.034, 0.086, 0.002)
      c.quadraticCurveTo(0, 0.026, -0.086, 0.002)
    }
    const bas = () => {
      c.beginPath()
      c.moveTo(-0.076, 0.004)
      c.quadraticCurveTo(0, 0.022, 0.076, 0.004)
      c.bezierCurveTo(0.074, 0.05, 0.036, 0.078, 0, 0.078)
      c.bezierCurveTo(-0.036, 0.078, -0.074, 0.05, -0.076, 0.004)
    }
    // l'ombre qu'elles font sur la peau
    c.fillStyle = 'rgba(96,30,30,0.10)'
    for (const q of [1.14, 1.07]) {
      c.save()
      c.translate(0, 0.012)
      c.scale(q, q)
      haut(); c.fill()
      bas(); c.fill()
      c.restore()
    }
    const g = c.createLinearGradient(0, -0.066, 0, 0.012), b = c.createLinearGradient(0, 0.004, 0, 0.078)
    g.addColorStop(0, '#DE6A85')
    g.addColorStop(1, '#B93F5E')
    b.addColorStop(0, '#CC4F6E')
    b.addColorStop(0.5, '#E57D94')
    b.addColorStop(1, '#C74E6C')
    c.globalAlpha = 0.94
    c.fillStyle = b; bas(); c.fill()
    c.fillStyle = g; haut(); c.fill()
    c.globalAlpha = 1
    c.beginPath()
    c.moveTo(-0.056, 0.006)
    c.quadraticCurveTo(0, 0.02, 0.056, 0.006)
    c.strokeStyle = 'rgba(112,24,48,0.72)'
    c.lineWidth = 0.013
    c.lineCap = 'round'
    c.stroke()
  } else {
    c.translate(x, y - e * 0.022)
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

/** Les joues qui rosissent : la peau seulement, ni sa monture, ni sa barbe, ni le vide autour. */
export function rosir(f: Figurine, force: number) {
  const v = VISAGES[f.p.id], c = crayon(f.t), [pL, pA, pB] = skinLab(f.p, f.look)
  const [ax, ay] = f.en(v.e[0], v.e[1]), [bx, by] = f.en(v.e[2], v.e[3]), e = bx - ax, R = e * 0.25
  for (const [x, y] of [[ax - e * 0.15, ay + e * 0.42], [bx + e * 0.15, by + e * 0.42]]) {
    const x0 = Math.round(x - R), y0 = Math.round(y - R * 0.66), l = Math.ceil(R * 2), h = Math.ceil(R * 1.32), im = c.getImageData(x0, y0, l, h), d = im.data
    for (let j = 0; j < h; j++)
      for (let i = 0; i < l; i++) {
        const k = (j * l + i) * 4, u = Math.hypot((x0 + i - x) / R, (y0 + j - y) / (R * 0.66))
        if (u >= 1 || !d[k + 3]) continue
        const [La, A, B] = rgb2lab(d[k], d[k + 1], d[k + 2]), peau = Math.min(1, Math.max(0, (44 - Math.hypot((La - pL) * 0.9, (A - pA) * 0.8, B - pB)) / 14))
        const q = force * peau * (u < 0.45 ? 1 - (0.28 * u) / 0.45 : (0.72 * (1 - u)) / 0.55)
        d[k] += (255 - d[k]) * q
        d[k + 1] += (98 - d[k + 1]) * q
        d[k + 2] += (118 - d[k + 2]) * q
      }
    c.putImageData(im, x0, y0)
  }
}

// ───────── les bras ─────────

/** Son poignet et la largeur de sa main, sur sa photo (`h` : un haut de la boutique a remplacé ses manches). */
export function poignetDe(f: Figurine, cote: 1 | -1) {
  const [lx, ly, rx, ry, w0] = MAINS[f.p.id]
  const h = poignetHabille(f.p, f.look)
  const q = h ? poseDe(f.p) : null
  const [x, y] = f.en(h && q ? (cote < 0 ? h[0] : 2 * q.cx - h[0]) : cote < 0 ? lx : rx, h ? h[1] : cote < 0 ? ly : ry)
  return { x, y, w: (h ? h[2] : w0) * L, h: !!h }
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
  c.save()
  c.translate(xc * (1 - large), f.haut)
  c.scale(large, 1)
  for (const n of noms) {
    const q = m.pieces[n]
    if (q) c.drawImage(m.planche, q.sx, q.sy, q.sw, q.sh, q.l * L, q.t * H, q.w * L, q.h * H)
  }
  // (rendue à plat : ce qu'on y pose ensuite est déjà à sa place, même sous un chapeau)
  c.restore()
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

/** Sa manche et sa main, chacune de son côté du poignet ; `axe` : la direction de son bras. `auBord` : coupées juste au bord de la
 *  manche, s'il est un peu plus haut (sans quoi un peu de main reste avec elle, et se retourne avec elle). */
export function partiesDuBras(f: Figurine, m: Marionnette, nom: NomBras, t: HTMLCanvasElement, auBord = false) {
  const { x: xp, y: yp, w, h } = poignetDe(f, nom === 'brasG' ? -1 : 1), z = m.pieces[nom]!, [ex, ey] = f.en(z.px, z.py)
  const axe = Math.atan2(yp - ey, xp - ex) - Math.PI / 2
  let haut = 0, nu = false
  if (auBord && !h) {
    nu = true
    const peau = (q: number) => f.peau[Math.round(yp - Math.cos(axe) * q) * f.t.width + Math.round(xp + Math.sin(axe) * q)] ?? 0
    for (let q = -w * 0.1; q < w * 0.7; q++) if (peau(q) < 110) { haut = Math.max(0, q); nu = false; break }
  }
  const x = xp + Math.sin(axe) * haut, y = yp - Math.cos(axe) * haut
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
    for (let k = 0; k < t.width * n; k++) if (d[k * 4 + 3]) d[k * 4 + 3] *= Math.min(1, Math.max(0, (f.peau[y0 * t.width + k] - 170) / 70))
    c.putImageData(im, 0, y0)
  }
  const manche = part(false)
  // (et sur le bord de la manche, plus un point de peau)
  if (!h && !nu) {
    const c = crayon(manche), y0 = Math.max(0, Math.round(y - 0.5 * w)), n = Math.round(0.75 * w), im = c.getImageData(0, y0, t.width, n), d = im.data
    for (let k = 0; k < t.width * n; k++) if (d[k * 4 + 3]) d[k * 4 + 3] *= 1 - Math.min(1, Math.max(0, (f.peau[y0 * t.width + k] - 50) / 90))
    c.putImageData(im, 0, y0)
  }
  // (`nu` : un bras nu, sans bord de manche)
  return { manche, main, axe, x, y, nu }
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

/** Jusqu'où va son bras vers le dedans, ligne par ligne, au repos ; et l'arrondi de son épaule. */
export type Emmanchure = { dedans: Int16Array; cap: number }
export function emmanchureDe(bras: HTMLCanvasElement, epaule: Point, cote: 1 | -1): Emmanchure {
  const l = bras.width, h = bras.height, d = crayon(bras).getImageData(0, 0, l, h).data, dedans = new Int16Array(h).fill(-1)
  let haut = 0
  for (let y = 0; y < h; y++)
    for (let i = 0; i < l; i++) {
      const x = cote < 0 ? l - 1 - i : i
      if (d[(y * l + x) * 4 + 3] > 128) { dedans[y] = x; haut ||= y; break }
    }
  return { dedans, cap: Math.max(10, epaule[1] - haut) }
}
/** Le haut de la manche restait sur son corps, coupé en pointe : dès que le bras se levait, un angle dépassait sous l'aisselle
 *  (Elisa, 26 déc.). Le corps s'arrête à la couture : l'arrondi de l'épaule, puis une ligne douce jusqu'à son flanc. */
export function sansMoignon(t: HTMLCanvasElement, [px, py]: Point, { dedans, cap }: Emmanchure, cote: 1 | -1) {
  const c = crayon(t), l = t.width, im = c.getImageData(0, 0, l, t.height), d = im.data, y0 = Math.round(py)
  // (tout se compte depuis le bord de l'image, du côté du bras)
  const X = (x: number) => (cote < 0 ? x : l - 1 - x), long = dedans.reduce((n, x, y) => (x >= 0 ? y : n), y0) - y0
  const bord = (y: number) => { for (let i = 0; i < l; i++) if (d[(y * l + X(i)) * 4 + 3] > 128) return i; return l }
  // le creux de l'aisselle : là où le corps est le plus étroit, sous l'épaule
  let bas = y0, creux = -1
  for (let y = y0 + 8; y < y0 + long * 0.62; y++) { const b = bord(y); if (b < l && b > creux) { creux = b; bas = y } }
  let saillie = 0
  for (let y = y0; y < bas; y++) saillie = Math.max(saillie, creux - bord(y))
  if (creux < 0 || saillie < 5) return
  const ex = X(px), dehors = bord(y0)
  for (let y = Math.max(0, Math.round(py - cap * 5)); y < bas; y++) {
    // au-dessus : la pente de l'épaule (une miette de manche, cachée d'habitude par ses cheveux, n'en sort plus)
    let bout = dehors + (py - y) * 0.42
    if (y > py) {
      const u = (y - py) / (bas - py), t = Math.min(1, (y - py) / cap), ligne = ex + (creux - ex) * u - Math.sin(Math.PI * u) * cap * 0.12
      bout = Math.min(dehors + (ligne - dehors) * (1 - Math.sqrt(1 - t * t)), dedans[y] >= 0 ? X(dedans[y]) - 6 : l)
    }
    for (let i = 0; i < bout + 1 && i < l; i++) d[(y * l + X(i)) * 4 + 3] *= Math.min(1, Math.max(0, i - bout + 1))
  }
  c.putImageData(im, 0, 0)
}

/** Derrière son cou, l'intérieur du col ou de la capuche : quand la tête penche, on y voyait le décor.
    `petit` : un petit col rond de bébé, blanc parfois sur un pyjama bleu ; le fond prend alors sa couleur à lui. */
export function fondDuCol(t: HTMLCanvasElement, haut: number, bas: number, petit = false) {
  const c = crayon(t), l = t.width, y0 = Math.max(0, Math.round(haut)), h = Math.round(bas) - y0
  if (h < 2) return
  const im = c.getImageData(0, y0, l, h), d = im.data
  // chaque ligne, d'un bord à l'autre du col
  const lignes: [number, number][] = []
  for (let y = 0; y < h; y++) {
    const a = (x: number) => d[(y * l + x) * 4 + 3]
    let g = 0, r = l - 1, trou = false
    while (g < l && a(g) < 200) g++
    while (r > g && a(r) < 200) r--
    for (let x = g; x < r && !trou; x++) trou = a(x) < 60
    lignes.push([g, trou ? r : -1 - r])
  }
  const debut = lignes.findIndex(([, r]) => r > 0), fin = lignes.reduce((q, [, r], y) => (r > 0 ? y : q), 0) + 5
  if (debut < 0) return
  // la couleur de son vêtement, prise un peu plus bas sur les épaules, dans l'ombre de sa nuque
  let R = 0, G = 0, B = 0, n = 0
  for (let y = Math.min(h - 1, fin + 8); y < Math.min(h, fin + 26); y++) {
    const [g, bout] = lignes[y], r = bout < 0 ? -1 - bout : bout
    for (let q = 10; q < 26; q += 2) for (const x of [g + q, r - q]) { const k = (y * l + x) * 4; if (d[k + 3] > 250) { R += d[k]; G += d[k + 1]; B += d[k + 2]; n++ } }
  }
  if (petit) {
    R = G = B = n = 0
    for (let x = 0; x < l; x++) {
      let y = fin
      while (y >= debut && d[(y * l + x) * 4 + 3] > 60) y--
      if (y < debut || lignes[y][1] < 0 || x < lignes[y][0] || x > lignes[y][1]) continue
      for (let q = 5; q < 11 && y + q < h; q++) { const k = ((y + q) * l + x) * 4; if (d[k + 3] > 250) { R += d[k] * 1.5; G += d[k + 1] * 1.5; B += d[k + 2] * 1.5; n++ } }
    }
  }
  if (!n) return
  const ton = [R * 0.46, G * 0.43, B * 0.37].map((v) => v / n)
  lignes.forEach(([g, bout], y) => {
    if (y < debut || y > fin) return
    const r = bout < 0 ? -1 - bout : bout
    for (let x = g; x <= r; x++) {
      const k = (y * l + x) * 4, f = d[k + 3] / 255
      if (f === 1) continue
      for (let q = 0; q < 3; q++) d[k + q] = d[k + q] * f + ton[q] * (1 - f)
      d[k + 3] = 255
    }
  })
  c.putImageData(im, 0, y0)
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
  const [ax] = f.en(v.e[0], v.e[1]), [bx, by] = f.en(v.e[2], v.e[3])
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

/** La première ligne où il y a quelque chose. */
function sommet(t: HTMLCanvasElement): number {
  const d = crayon(t).getImageData(0, 0, t.width, t.height).data
  for (let i = 3; i < d.length; i += 4) if (d[i] > 40) return Math.floor(i / 4 / t.width)
  return 0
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
  const k = L / CW
  const deux = (['brasG', 'brasD'] as const).filter((b) => m.pieces[b])
  const bras = await Promise.all(deux.map(async (nom) => {
    const z = m.pieces[nom]!, s = nom === 'brasG' ? 1 : -1, epaule = f.en(z.px, z.py), p = poignetDe(f, nom === 'brasG' ? -1 : 1)
    const a: Place = { pivot: epaule, vers: epaule, angle: 50 * s, echelle: 1.04 }
    // sa main passe par-dessus le bord
    return { im: await unBras(f, m, nom), a, main: pose(a, [p.x, p.y + p.w * 0.22]) }
  }))
  const bord = bras.length ? bras.reduce((t, b) => t + b.main[1], 0) / bras.length : f.en(0, menton(f.p))[1] + 150
  const corps = sansBras(f, m, deux), tete = teteNette(f, m)
  // un bonnet à pompon, un grand chapeau : un peu plus petit, pour tenir tout entier
  const r = Math.min(cote / (n * k), (cote * 0.93) / (bord - sommet(tete)))
  const t = toile(cote * TIENT.large, cote * TIENT.haut), c = crayon(t)
  c.translate((cote * TIENT.large) / 2 - (x + n / 2) * k * r, cote * TIENT.ligne - bord * r)
  c.scale(r, r)
  const jusquALaLigne = (im: HTMLCanvasElement) => c.drawImage(im, 0, 0, im.width, bord + 1.5, 0, 0, im.width, bord + 1.5)
  for (const b of bras) poser(c, b.im, b.a)
  jusquALaLigne(corps)
  for (const b of bras) poser(c, fonduALEpaule(b.im, b.a.pivot[1], f), b.a)
  if (m.pieces.echarpeDevant) jusquALaLigne(morceaux(f, m, ['echarpeDevant']))
  jusquALaLigne(tete) // ses cheveux tombent devant ses épaules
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
