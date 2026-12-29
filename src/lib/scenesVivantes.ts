// Les scènes des attentions, dessinées avec les vrais personnages, à l'instant t (0 à 1, puis on recommence). Une seule fois le
// dessin : l'appli le joue (components/sceneVivante.tsx) ; le widget, l'île dynamique et l'écran verrouillé en montrent l'image
// au meilleur moment (`fixe`), rangée à côté des bustes (lib/widgets.tsx).
//
// Un personnage est en morceaux (lib/marionnettes.ts) : son corps, sa tête, ses deux bras. Un bras ne reçoit pas un angle réglé à
// la main : il vise (la joue, le cœur, la main de l'autre), et trouve son angle tout seul, quels que soient sa taille, sa carrure
// ou son manteau (Elisa, 26 déc. : « vérifie les défauts physiques »).
import { charger } from './habille'
import { porteA } from './look'
import { marionnetteDe, type Marionnette } from './marionnettes'
import {
  bouche, copie, crayon, emmanchureDe, enMiroirDuBras, fermerLesYeux, figurine, fonduALEpaule, hancheRonde, installer, menage, morceaux, partiesDuBras, poignetDe, rosir, saMontre, fondDuCol, sansMoignon, tailleDe,
  teteNette, tient, TIENT, toile, unBras, type Emmanchure, type Figurine, type Qui,
} from './posesGestes'
import { skinLab } from './personnalise'
import { menton } from './persos'
import { rgb2lab } from './teinture'
import type { ThoughtKind } from './types'
import { VISAGES } from './visages'

/** La fenêtre d'une scène, en points de dessin : les proportions de celle de l'île dynamique (156 × 102). */
export const LARGE = 940, HAUT = 614

type C = CanvasRenderingContext2D
type Point = [number, number]
type Visage = 'normal' | 'joie' | 'doux' | 'bisou' | 'rire'
type Cote = 'g' | 'd'
/** Une image rognée à ce qu'elle montre, et sa place sur la photo du personnage. */
type Morceau = { im: HTMLCanvasElement; x: number; y: number }
type Bras = {
  epaule: Point
  coude: Point
  /** de l'épaule au creux de la main, au repos */
  main: Point
  axe: number
  poignet: Point
  /** au repos : tel que sur sa photo, sans couture */
  entier: Morceau
  manche: Morceau
  fondue: Morceau
  /** plié : jusqu'au coude (et la même, fondue à l'épaule), puis l'avant-bras */
  haut: Morceau
  hautFondu: Morceau
  avant: Morceau
  avantMiroir: Morceau
  ombreAvant: Morceau
  /** un bras nu : l'avant-bras et sa main d'un seul tenant, et les mêmes retournés (sinon l'ombre changeait de côté au poignet) */
  avantNu: Morceau | null
  avantNuMiroir: Morceau | null
  /** retournée, la main reste au milieu de sa manche */
  glisse: number
  ombre: Morceau
  creux: Morceau
  /** sous un manteau de la boutique, sa main dépasse moins */
  court: boolean
  /** où s'arrête son corps, sous ce bras */
  emmanchure: Emmanchure
  montre: { im: CanvasImageSource; x: number; y: number; w: number; h: number }[]
  /** levé (tendu, puis coude plié), ses cheveux le cacheraient : il passe devant eux */
  cache?: [boolean, boolean]
}
export type Acteur = {
  f: Figurine
  m: Marionnette
  taille: number
  cou: Point
  menton: Point
  corps: Morceau
  /** ses cheveux de derrière : ils penchent avec la tête */
  fond: Morceau | null
  echarpe: Morceau | null
  ombre: Morceau
  g: Bras | null
  d: Bras | null
  tete: (v: Visage) => Morceau
  /** jusqu'où vont ses cheveux, de chaque côté, à la hauteur des yeux ; et l'écart entre ses yeux */
  cheveux: [number, number]
  yeux: number
  /** il tient une feuille devant lui */
  tient: () => Promise<HTMLCanvasElement>
  tenue?: HTMLCanvasElement
  /** où une marque de rouge à lèvres se pose sur sa peau (en écarts entre ses yeux) */
  joues: [number, number, number][]
}

/** Rogner (un pixel vide autour : le bord reste doux quand il tourne) ; `bas` : rien plus bas. */
function rogner(t: HTMLCanvasElement, bas = t.height): Morceau {
  const h = Math.min(t.height, Math.round(bas)), l = t.width
  const d = crayon(t).getImageData(0, 0, l, h).data
  let x0 = l, y0 = h, x1 = -1, y1 = -1
  for (let y = 0; y < h; y++)
    for (let x = 0; x < l; x++) if (d[(y * l + x) * 4 + 3] > 6) {
      if (x < x0) x0 = x
      if (x > x1) x1 = x
      if (y < y0) y0 = y
      y1 = y
    }
  if (x1 < 0) return { im: toile(1, 1), x: 0, y: 0 }
  x0 = Math.max(0, x0 - 1); y0 = Math.max(0, y0 - 1); x1 = Math.min(l - 1, x1 + 1); y1 = Math.min(h - 1, y1 + 1)
  const im = toile(x1 - x0 + 1, y1 - y0 + 1)
  crayon(im).drawImage(t, x0, y0, im.width, im.height, 0, 0, im.width, im.height)
  return { im, x: x0, y: y0 }
}
const poser = (c: C, q: Morceau) => c.drawImage(q.im, q.x, q.y)

/** Au coin du pull, une fente laissait voir le fond entre l'ourlet et le pantalon : elle prend la couleur d'en dessous. */
function sansFente(t: HTMLCanvasElement, max: number) {
  const c = crayon(t), l = t.width, h = t.height, im = c.getImageData(0, 0, l, h), d = im.data
  for (let x = 0; x < l; x++)
    for (let y = Math.round(h * 0.4), vide = -1; y < h; y++) {
      if (d[(y * l + x) * 4 + 3] > 200) {
        if (vide > 0 && y - vide <= max) for (let j = vide - 1; j < y; j++) for (let i = 0; i < 4; i++) d[(j * l + x) * 4 + i] = d[(Math.min(h - 1, y + 2) * l + x) * 4 + i]
        vide = 0
      } else if (!vide) vide = y
    }
  c.putImageData(im, 0, 0)
}

/** Une moyenne, un minimum ou un maximum sur un carré de côté 2r + 1, en deux passes. */
function voisins(a: Uint8ClampedArray, l: number, h: number, r: number, quoi: 'moyenne' | 'min' | 'max'): Uint8ClampedArray {
  let de = a
  for (const [pas, n, m, saut] of [[1, l, h, l], [l, h, l, 1]]) {
    const o = new Uint8ClampedArray(l * h)
    for (let j = 0; j < m; j++) {
      const d = j * saut
      let s = 0
      if (quoi === 'moyenne') for (let i = 0; i < r; i++) s += de[d + i * pas]
      for (let i = 0; i < n; i++) {
        if (quoi === 'moyenne') {
          if (i + r < n) s += de[d + (i + r) * pas]
          if (i - r - 1 >= 0) s -= de[d + (i - r - 1) * pas]
          o[d + i * pas] = s / (2 * r + 1)
        } else {
          let v = quoi === 'min' ? 255 : 0
          for (let e = Math.max(0, i - r); e <= Math.min(n - 1, i + r); e++) { const x = de[d + e * pas]; if (quoi === 'min' ? x < v : x > v) v = x }
          o[d + i * pas] = v
        }
      }
    }
    de = o
  }
  return de
}
/** Le bord d'un morceau découpé : doux, sans marche ni miette (`rentre` : un rien plus mince ; `pointes` : ce qui dépasse, plus
 *  fin que ça, s'en va). */
function bordDoux(q: Morceau, rentre = 0, pointes = 0, lisse = false): Morceau {
  const l = q.im.width, h = q.im.height, c = crayon(q.im), im = c.getImageData(0, 0, l, h), d = im.data
  let a: Uint8ClampedArray = new Uint8ClampedArray(l * h)
  for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3]
  if (pointes) {
    const o = voisins(voisins(a, l, h, pointes, 'min'), l, h, pointes + 1, 'max')
    a = a.map((x, i) => Math.min(x, o[i]))
  }
  // un bras : ses petites vagues s'en vont aussi (le découpage suivait chaque fibre du voisin)
  if (lisse) {
    const m = voisins(voisins(a, l, h, 4, 'moyenne'), l, h, 3, 'moyenne')
    a = a.map((x, i) => Math.min(x, Math.max(0, (m[i] - 148) * 3.2 + 128)))
  }
  const m = voisins(a, l, h, 2, 'moyenne')
  for (let i = 0; i < a.length; i++) if (m[i] < 250 || pointes) d[i * 4 + 3] = Math.min(a[i], Math.max(0, (m[i] - 90 - 50 * rentre) * 2))
  c.putImageData(im, 0, 0)
  return q
}

/** Sous le menton et la nuque : ni miette de cheveux, ni bord haché (les boucles d'oreilles, fines, restent). */
function nuqueNette(f: Figurine, t: HTMLCanvasElement, haut: number): HTMLCanvasElement {
  const c = crayon(t), l = t.width, y0 = Math.max(0, Math.round(haut)), h = t.height - y0
  if (h < 12) return t
  const im = c.getImageData(0, y0, l, h), d = im.data, a = new Uint8ClampedArray(l * h)
  for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3]
  const gros = voisins(voisins(a, l, h, 5, 'min'), l, h, 6, 'max'), m = voisins(voisins(a, l, h, 3, 'moyenne'), l, h, 3, 'moyenne')
  for (let y = 8; y < h - 8; y++)
    for (let x = 0; x < l; x++) {
      const i = y * l + x, n = (y + y0) * l + x, cheveu = f.cheveux[n] > 90, peau = f.peau[n] > 110
      if (!a[i] || !(cheveu || peau)) continue
      d[i * 4 + 3] = Math.min(a[i], cheveu ? gros[i] : 255, Math.max(0, (m[i] - 138) * 3.2 + 128))
    }
  c.putImageData(im, 0, y0)
  return t
}

/** Une moitié de manche, arrondie au coude : les deux moitiés s'y rejoignent sans marche, quel que soit le pli. */
function moitie(t: HTMLCanvasElement, [x, y]: Point, axe: number, r: number, bas: boolean): HTMLCanvasElement {
  const o = toile(t.width, t.height), c = crayon(o)
  c.save()
  c.drawImage(t, 0, 0)
  c.globalCompositeOperation = 'destination-in'
  c.translate(x, y)
  c.rotate(axe)
  c.beginPath()
  c.arc(0, 0, r, 0, 7)
  c.rect(-3000, bas ? 0 : -3000, 6000, 3000)
  c.fill()
  c.restore()
  return o
}
/** La largeur de la manche au coude, de chaque côté de son axe. */
function epaisseur(t: HTMLCanvasElement, [x, y]: Point, axe: number): [number, number] {
  const d = crayon(t).getImageData(0, 0, t.width, t.height).data
  const bord = (s: number) => {
    let r = 0
    while (r < 120) {
      const X = Math.round(x + s * r * Math.cos(axe)), Y = Math.round(y + s * r * Math.sin(axe))
      if (X < 0 || Y < 0 || X >= t.width || Y >= t.height || d[(Y * t.width + X) * 4 + 3] < 120) break
      r++
    }
    return r
  }
  return [Math.max(12, bord(-1)), Math.max(12, bord(1))]
}

/** L'ombre douce d'un morceau, faite une fois : la calculer à chaque image ferait chauffer l'iPhone. */
function ombreDe(q: Morceau, flou: number, force: number): Morceau {
  const b = flou * 2, im = toile(q.im.width + 2 * b, q.im.height + 2 * b), c = crayon(im)
  // (presque noire : violette, elle éclaircissait un pull foncé et faisait un halo)
  c.shadowColor = `rgba(26,10,22,${force * 0.86})`
  c.shadowBlur = flou
  c.shadowOffsetX = 5000
  c.drawImage(q.im, b - 5000, b)
  return { im, x: q.x - b, y: q.y - b }
}

/** Les morceaux qu'on garde, prêts à être posés à chaque image (sur une toile que la carte graphique connaît) ; les toiles qui
 *  ont servi à les découper s'en vont (menage). */
function gardes<T extends object>(garder: (t: HTMLCanvasElement) => HTMLCanvasElement, o: T): T {
  const net = (q: Morceau): Morceau => {
    const im = garder(toile(q.im.width, q.im.height))
    im.getContext('2d')!.drawImage(q.im, 0, 0)
    return { ...q, im }
  }
  return Object.fromEntries(Object.entries(o).map(([cle, v]) => [cle, (v as Morceau | null)?.im instanceof HTMLCanvasElement ? net(v as Morceau) : v])) as T
}
/** Un bras, découpé au coude et au poignet. */
function moitiesDuBras(f: Figurine, m: Marionnette, nom: 'brasG' | 'brasD', entier: HTMLCanvasElement, epaule: Point): Omit<Bras, 'montre'> {
  sansFente(entier, 9)
  const p = partiesDuBras(f, m, nom, entier, true), w = poignetDe(f, nom === 'brasG' ? -1 : 1).w
  const long: Point = [-Math.sin(p.axe), Math.cos(p.axe)], demi = Math.hypot(p.x - epaule[0], p.y - epaule[1]) * 0.5
  const milieu: Point = [p.x - long[0] * demi, p.y - long[1] * demi], miroir = enMiroirDuBras(p.manche, p.axe, p.x, p.y), fondue = fonduALEpaule(p.manche, epaule[1], f)
  // le coude est au milieu de la manche : ses deux moitiés y tournent sans faire de coin
  const [gauche, droite] = epaisseur(p.manche, milieu, p.axe), r = (gauche + droite) / 2, ecart = (droite - gauche) / 2
  const coude: Point = [milieu[0] + ecart * Math.cos(p.axe), milieu[1] + ecart * Math.sin(p.axe)], avant = moitie(entier, coude, p.axe, r, true)
  // (dans le miroir, tout était de l'autre côté : l'avant-bras revient à sa place, au coude comme au poignet)
  const [pg, pd] = epaisseur(p.manche, [p.x - long[0] * w * 0.14, p.y - long[1] * w * 0.14], p.axe), auPoignet = pd - pg
  const revenir = (t: HTMLCanvasElement) => {
    const o = toile(t.width, t.height), c = crayon(o)
    c.translate(p.x, p.y)
    c.rotate(p.axe)
    c.transform(1, 0, (auPoignet - 2 * ecart) / demi, 1, auPoignet, 0)
    c.rotate(-p.axe)
    c.translate(-p.x, -p.y)
    c.drawImage(t, 0, 0)
    return o
  }
  const revenu = revenir(miroir)
  // un bras nu retourné : son ombre passe doucement d'un côté à l'autre, sans trait au coude
  const retourne = p.nu ? moitie(revenir(enMiroirDuBras(entier, p.axe, p.x, p.y)), coude, p.axe, r, true) : null
  if (retourne) {
    const haut = toile(avant.width, avant.height), ch = crayon(haut), g = ch.createLinearGradient(coude[0], coude[1], coude[0] + long[0] * demi * 0.75, coude[1] + long[1] * demi * 0.75)
    g.addColorStop(0.1, '#000')
    g.addColorStop(1, 'rgba(0,0,0,0)')
    ch.drawImage(avant, 0, 0)
    ch.globalCompositeOperation = 'destination-in'
    ch.fillStyle = g
    ch.fillRect(0, 0, haut.width, haut.height)
    crayon(retourne).drawImage(haut, 0, 0)
  }
  // sous la manche, sa main continue ; mais pas son tout premier bord, où traînent des fils de la manche (répétés, ils rayaient la main)
  const nette = toile(p.main.width, p.main.height), cn = crayon(nette)
  cn.drawImage(p.main, 0, 0)
  // (elle ne garde que ce qui a encore de la main au-dessus : son bord s'en va, où qu'il soit)
  cn.globalCompositeOperation = 'destination-in'
  for (const q of [2, 4, 5.5]) cn.drawImage(p.main, long[0] * q, long[1] * q)
  // au repos aussi, sa main sort net de sa manche
  const court = poignetDe(f, nom === 'brasG' ? -1 : 1).h, repos = p.nu || court ? entier : toile(entier.width, entier.height)
  if (repos !== entier) {
    const cr = crayon(repos)
    for (let q = 12; q >= 0; q -= 1) cr.drawImage(nette, -long[0] * q, -long[1] * q)
    cr.drawImage(p.manche, 0, 0)
  }
  const [hg, hd] = epaisseur(p.main, [p.x + long[0] * w * 0.12, p.y + long[1] * w * 0.12], p.axe)
  const main = toile(p.main.width, p.main.height), cm = crayon(main)
  for (let q = 19; q >= 4; q -= 1) cm.drawImage(nette, -long[0] * q, -long[1] * q)
  // … et n'en sort pas plus large qu'elle : elle s'arrondit à partir du poignet
  cm.globalCompositeOperation = 'destination-in'
  cm.translate(p.x, p.y)
  cm.rotate(p.axe)
  cm.beginPath()
  cm.moveTo(-pg + 2, -w)
  cm.lineTo(-pg + 2, -w * 0.02)
  cm.quadraticCurveTo(-pg - w * 0.3, w * 0.2, -w * 2, w)
  cm.lineTo(-w * 2, w * 4)
  cm.lineTo(w * 2, w * 4)
  cm.lineTo(w * 2, w)
  cm.quadraticCurveTo(pd + w * 0.3, w * 0.2, pd - 2, -w * 0.02)
  cm.lineTo(pd - 2, -w)
  cm.fill()
  return {
    epaule, coude, axe: p.axe, poignet: [p.x, p.y], main: [p.x + long[0] * w * 0.55 - epaule[0], p.y + long[1] * w * 0.55 - epaule[1]],
    court, entier: bordDoux(rogner(repos), 0, 0, true), manche: bordDoux(rogner(p.manche), 0, 0, true), fondue: bordDoux(rogner(fondue)),
    haut: bordDoux(rogner(moitie(p.manche, coude, p.axe, r, false)), 0, 0, true), hautFondu: bordDoux(rogner(moitie(fondue, coude, p.axe, r, false))),
    avant: bordDoux(rogner(moitie(p.manche, coude, p.axe, r, true)), 0, 0, true), avantMiroir: bordDoux(rogner(moitie(revenu, coude, p.axe, r, true)), 0, 0, true), ombreAvant: ombreDe(rogner(avant), 11, 0.31), avantNu: p.nu ? bordDoux(rogner(avant), 0, 0, true) : null, avantNuMiroir: retourne && bordDoux(rogner(retourne), 0, 0, true), glisse: auPoignet / 2 + (hd - hg) / 2,
    ombre: ombreDe(rogner(entier), 14, 0.3), creux: bordDoux(rogner(main), 1), emmanchure: emmanchureDe(entier, epaule, nom === 'brasG' ? -1 : 1),
  }
}

/** Un personnage prêt à jouer ; null : il n'a pas de poses (un personnage d'avant). */
async function creer(qui: Qui): Promise<Acteur | null> {
  const f = await figurine(qui)
  if (!f) return null
  const m = await marionnetteDe(f.look, 1)
  const z = m.pieces.tete
  if (!z) return null
  const cou = f.en(z.px, z.py), mt = f.en(f.p.m[2], menton(f.p)), bas = mt[1] + 430
  const bras = async (nom: 'brasG' | 'brasD'): Promise<Bras | null> => {
    const q = m.pieces[nom]
    if (!q) return null
    const entier = await unBras(f, m, nom, false, false), montre = await saMontre(f, nom)
    const b = menage((garder) => gardes(garder, moitiesDuBras(f, m, nom, entier, f.en(q.px, q.py))))
    entier.width = entier.height = 0
    return { ...b, montre }
  }
  const g = await bras('brasG'), d = await bras('brasD')
  const visages: Partial<Record<Visage, Morceau>> = {}
  const tete = (v: Visage) => visages[v] ??= menage((garder) => {
    const x = copie(f)
    if (v !== 'normal') fermerLesYeux(x, v === 'doux' ? 'doux' : 'joie')
    rosir(x, { normal: 0.2, joie: 0.5, doux: 0.42, bisou: 0.4, rire: 0.5 }[v])
    if (v === 'bisou' || v === 'rire') bouche(x, v)
    return gardes(garder, { q: rogner(nuqueNette(f, teteNette(x, m, true), mt[1] - 80), bas) }).q
  })
  const pieces = menage((garder) => {
    const tout = morceaux(f, m, ['jambeG', 'jambeD', 'bassin', 'buste'])
    hancheRonde(f, tout, -1)
    hancheRonde(f, tout, 1)
    sansFente(tout, 14)
    if (g) sansMoignon(tout, g.epaule, g.emmanchure, -1)
    if (d) sansMoignon(tout, d.epaule, d.emmanchure, 1)
    const col = Math.min(g?.epaule[1] ?? Infinity, d?.epaule[1] ?? Infinity)
    // (ses cheveux longs y sont déjà)
    if (col < Infinity && !m.pieces.fond) fondDuCol(tout, mt[1] - 40, col, /^b\d/.test(f.p.id))
    const corps = bordDoux(rogner(tout, bas), 0, 6), seule = (n: 'fond' | 'echarpeDevant') => (m.pieces[n] ? rogner(morceaux(f, m, [n]), bas) : null)
    return gardes(garder, { corps, ombre: ombreDe(corps, 26, 0.34), fond: seule('fond'), echarpe: seule('echarpeDevant') })
  })
  // les marques se posent sur la peau : ni frange, ni voile, ni barbe, ni bord de chapeau
  const v = VISAGES[f.p.id], [ax, ay] = f.en(v.e[0], v.e[1]), [bx, by] = f.en(v.e[2], v.e[3]), e = bx - ax, coiffe = !!porteA(f.look, 'T'), teint = skinLab(f.p, f.look)
  const surLaPeau = ([u, w]: [number, number, number]) => !(coiffe && w < 0) && [[0, 0], [0.15, 0], [-0.15, 0], [0, 0.1], [0, -0.1]].every(([i, j]) => {
    const x = Math.round((ax + bx) / 2 + (u + i) * e), y = Math.round((ay + by) / 2 + (w + j) * e)
    if (!(f.peau[y * f.t.width + x] > 120)) return false
    // (au front, une mèche peut passer devant : la couleur de la photo le dit)
    const [L, A, B] = rgb2lab(...(crayon(f.t).getImageData(x, y, 1, 1).data.slice(0, 3) as unknown as [number, number, number]))
    return w >= 0 || Math.hypot((L - teint[0]) * 0.8, A - teint[1], B - teint[2]) < 24
  })
  const joues: [number, number, number][] = []
  for (const choix of [
    [[-0.64, 0.46, 0.25], [-0.5, 0.62, 0.25], [-0.7, 0.24, 0.25]], [[0.66, 0.42, -0.35], [0.5, 0.62, -0.3], [0.72, 0.24, -0.35]],
    [[0.34, -0.7, 0.2], [-0.34, -0.7, -0.2], [0.26, -0.56, 0.16], [0.1, -0.74, 0.1], [0.02, -0.5, 0.12]], [[0.36, 0.78, -0.15], [-0.36, 0.78, 0.2]],
  ] as [number, number, number][][]) {
    const q = choix.find((o) => surLaPeau(o) && joues.every((x) => Math.hypot(o[0] - x[0], o[1] - x[1]) > 0.42))
    if (q) joues.push(q)
  }
  const acteur: Acteur = {
    f, m, taille: tailleDe(f), cou, menton: mt, ...pieces, cheveux: [0, 0], yeux: e, g, d, tete,
    tient: async () => (acteur.tenue ??= await tient(copie(f), 480)), joues: joues.length ? joues : [[-0.64, 0.46, 0.25]],
  }
  for (const n of ['g', 'd'] as const) {
    const b = acteur[n], q = tete('joie')
    if (!b) continue
    const d = crayon(q.im).getImageData(0, 0, q.im.width, q.im.height).data, u: Point = [b.coude[0] - b.epaule[0], b.coude[1] - b.epaule[1]], w: Point = [b.main[0] - u[0], b.main[1] - u[1]]
    const tourne = ([x, y]: Point, a: number): Point => { const r = rad(n === 'g' ? a : -a); return [x * Math.cos(r) - y * Math.sin(r), x * Math.sin(r) + y * Math.cos(r)] }
    const cache = (haut: number, bas: number) => {
      const c = tourne(u, haut), m = tourne(w, bas)
      let vus = 0
      for (const k of [0.6, 0.8, 1, 1.2, 1.4, 1.6, 1.8, 2]) {
        const x = Math.round(b.epaule[0] + c[0] * Math.min(1, k) + m[0] * Math.max(0, k - 1) - q.x), y = Math.round(b.epaule[1] + c[1] * Math.min(1, k) + m[1] * Math.max(0, k - 1) - 10 - q.y)
        if (x < 0 || y < 0 || x >= q.im.width || y >= q.im.height || d[(y * q.im.width + x) * 4 + 3] < 120) vus++
      }
      return vus < 7
    }
    b.cache = [cache(105, 105), cache(60, 132)]
  }
  for (const q of [tete('joie'), ...(pieces.fond ? [pieces.fond] : [])]) {
    const y0 = Math.max(0, Math.round(ay - e * 0.9 - q.y)), h = Math.min(q.im.height, Math.round(ay + e * 0.8 - q.y)) - y0
    if (h < 1) continue
    const d = crayon(q.im).getImageData(0, y0, q.im.width, h).data
    for (let i = 0; i < q.im.width * h; i++) if (d[i * 4 + 3] > 120) {
      const x = q.x + (i % q.im.width) - cou[0]
      acteur.cheveux = [Math.max(acteur.cheveux[0], -x), Math.max(acteur.cheveux[1], x)]
    }
  }
  return acteur
}

/** Les derniers acteurs : moi, et les proches qu'on vient de voir. */
const acteurs = new Map<string, Promise<Acteur | null>>()
export function acteur(q: Qui): Promise<Acteur | null> {
  const cle = `${q.avatar}|${q.graine}`
  const p = acteurs.get(cle) ?? creer(q).catch(() => null)
  acteurs.delete(cle)
  acteurs.set(cle, p)
  if (acteurs.size > 4) acteurs.delete([...acteurs.keys()][0])
  void p.then((x) => { if (!x) acteurs.delete(cle) })
  return p
}

// ───────── le temps ─────────

const lisse = (t: number) => t * t * (3 - 2 * t)
/** Une valeur au fil du temps : [instant, valeur]… */
const k = (t: number, ...c: [number, number][]) => {
  if (t <= c[0][0]) return c[0][1]
  for (let i = 1; i < c.length; i++) if (t <= c[i][0]) return c[i - 1][1] + (c[i][1] - c[i - 1][1]) * lisse((t - c[i - 1][0]) / (c[i][0] - c[i - 1][0] || 1))
  return c[c.length - 1][1]
}
const onde = (t: number, n: number, d = 0) => Math.sin((t * n + d) * Math.PI * 2)
/** Il arrive en rebondissant : 0 avant t0, 1 après. */
const pop = (t: number, t0: number, d = 0.09) => {
  const u = (t - t0) / d
  return u <= 0 ? 0 : u >= 1 ? 1 : 1 + 2.4 * (u - 1) ** 3 + 1.4 * (u - 1) ** 2
}
const entre = (a: number, b: number, u: number) => a + (b - a) * u
const rad = (d: number) => (d * Math.PI) / 180

// ───────── un personnage ─────────

/** L'angle d'un bras s'ouvre vers le dehors (0 : le long du corps, 90 : à l'horizontale ; négatif : vers le cœur), et son
 *  allongement (raccourci, il vient vers nous) ; puis le pli du coude (négatif : vers le cœur), et l'allongement
 *  de l'avant-bras. */
type Angle = [number, number, number?, number?]
type Pose = { x: number; y: number; /** son échelle, avant sa taille (un enfant est plus petit) */ e?: number; penche?: number; tete?: number; v?: Visage; g?: Angle; d?: Angle; /** ce bras passe devant la tête */ devant?: Cote[]; /** cette main se pose sur le voile (ou les cheveux) qui descend sur le cœur */ surLeCoeur?: Cote[]; sans?: Cote[] }

const place = (q: Acteur, p: Pose) => installer(q.f, p.x, p.y, p.penche ?? 0, (p.e ?? 1) * q.taille)
function dansSonCorps(c: C, q: Acteur, p: Pose, faire: () => void) {
  const a = place(q, p)
  c.save()
  c.translate(a.vers[0], a.vers[1])
  c.rotate(rad(a.angle))
  c.scale(a.echelle, a.echelle)
  c.translate(-a.pivot[0], -a.pivot[1])
  faire()
  c.restore()
}
/** Où est, dans la scène, un point de sa photo. */
function ou(q: Acteur, p: Pose, [x, y]: Point): Point {
  const a = place(q, p), r = rad(a.angle), dx = (x - a.pivot[0]) * a.echelle, dy = (y - a.pivot[1]) * a.echelle
  return [a.vers[0] + dx * Math.cos(r) - dy * Math.sin(r), a.vers[1] + dx * Math.sin(r) + dy * Math.cos(r)]
}
/** Tout entier dans l'image : ses cheveux ne touchent ni le haut, ni le bord (un afro, des couettes, un grand chignon). Il
 *  descend un peu ; sous un bonnet à pompon ou un grand chapeau, il est un peu plus petit, sinon on ne verrait plus ses bras. */
function cadrer(q: Acteur, p: Pose, gauche = true, droite = true): Pose {
  const haut = Math.min(q.tete('joie').y, q.fond?.y ?? Infinity)
  const bords = (p: Pose) => {
    const droit = { ...p, penche: 0, tete: 0 }
    return [...ou(q, droit, [q.cou[0] - q.cheveux[0], haut]), ou(q, droit, [q.cou[0] + q.cheveux[1], haut])[0]]
  }
  const trop = 14 - bords(p)[1], y = p.y + Math.min(DESCEND, Math.max(0, trop))
  const n: Pose = { ...p, y, e: (p.e ?? 1) * (trop > DESCEND ? (y - 14) / (p.y + trop - 14) : 1) }, [x0, , x1] = bords(n)
  return { ...n, x: n.x + (gauche ? Math.max(0, 10 - x0) : 0) - (droite ? Math.max(0, x1 - LARGE + 10) : 0) }
}
const DESCEND = 36
/** Deux personnages enlacés, décalés (et rapetissés) ensemble pour tenir dans l'image : de combien, à droite et vers le bas,
 *  et leur échelle. */
function cadrerADeux(g: Acteur, d: Acteur, ecart: number, y: number): [number, number, number] {
  const e = Math.min(cadrer(g, { x: 470, y }).e!, cadrer(d, { x: 470, y }).e!), xg = 470 - (ecart * e) / 2, xd = 470 + (ecart * e) / 2
  const a = cadrer(g, { x: xg, y, e }, true, false), b = cadrer(d, { x: xd, y, e }, false, true)
  return [a.x - xg + b.x - xd, Math.max(a.y, b.y) - y, e]
}
/** Un point de son visage (en écarts entre ses yeux, depuis leur milieu), une fois la tête penchée. */
function visageEn(q: Acteur, p: Pose, u: number, v: number): Point {
  const s = VISAGES[q.f.p.id], [ax, ay] = q.f.en(s.e[0], s.e[1]), [bx, by] = q.f.en(s.e[2], s.e[3]), e = bx - ax, r = rad(p.tete ?? 0)
  const dx = (ax + bx) / 2 + u * e - q.cou[0], dy = (ay + by) / 2 + v * e - q.cou[1]
  return ou(q, p, [q.cou[0] + dx * Math.cos(r) - dy * Math.sin(r), q.cou[1] + dx * Math.sin(r) + dy * Math.cos(r)])
}
/** Un point de son buste : `u` vers la droite de l'image, `v` sous le menton (pixels de sa photo). */
const busteEn = (q: Acteur, p: Pose, u: number, v: number) => ou(q, p, [q.menton[0] + u, q.menton[1] + v])

/** Sa main va sur son cœur, à `u`, `v` de son menton : si son voile (ou ses cheveux) descend jusque-là, elle se pose dessus. Elle passait
 *  dessous, et on ne voyait qu'une manche sans main (Elisa, 29 déc.). */
const auCoeur = new WeakMap<Acteur, Partial<Record<Cote, Cote[]>>>()
function mainAuCoeur(q: Acteur, n: Cote, u: number, v: number): Cote[] {
  const su = auCoeur.get(q) ?? {}
  auCoeur.set(q, su)
  if (su[n]) return su[n]!
  const t = q.tete('doux'), d = crayon(t.im), w = 14
  let couverts = 0
  for (const [i, j] of [[0, 0], [w, 0], [-w, 0], [0, w], [0, -w], [w, -w], [-w, -w]]) {
    const x = Math.round(q.menton[0] + u + i - t.x), y = Math.round(q.menton[1] + v + j - t.y)
    if (x >= 0 && y >= 0 && x < t.im.width && y < t.im.height && d.getImageData(x, y, 1, 1).data[3] > 120) couverts++
  }
  return (su[n] = couverts > 1 ? [n] : [])
}

/** L'épaule monte et rentre un peu quand le bras se lève. */
const HAUSSE = (a: number) => Math.min(1, Math.max(0, (a - 50) / 70))
/** Un angle en degrés, entre -180 et 180. */
const demiTour = (g: number) => ((((g * 180) / Math.PI + 540) % 360) + 360) % 360 - 180
/** L'angle et l'allongement pour que sa main se pose sur ce point de la scène. */
function viser(q: Acteur, p: Pose, n: Cote, [X, Y]: Point): Angle {
  const b = q[n]
  if (!b) return [0, 1]
  const a = place(q, p), r = -rad(a.angle), s = n === 'g' ? 1 : -1
  const dx = (X - a.vers[0]) / a.echelle, dy = (Y - a.vers[1]) / a.echelle
  const but: Point = [a.pivot[0] + dx * Math.cos(r) - dy * Math.sin(r), a.pivot[1] + dx * Math.sin(r) + dy * Math.cos(r)]
  let angle = 0, long = 1
  // (l'épaule bouge avec l'angle : deux tours suffisent)
  for (let i = 0; i < 3; i++) {
    const h = HAUSSE(angle), tx = but[0] - b.epaule[0] - s * 7 * h, ty = but[1] - b.epaule[1] + 13 * h
    const g = Math.atan2(ty, tx) - Math.atan2(b.main[1], b.main[0])
    angle = s * demiTour(g)
    long = Math.hypot(tx, ty) / Math.hypot(b.main[0], b.main[1]) / 1.04
  }
  return [angle, Math.min(1.14, Math.max(0.46, long))]
}
/** Le même, coude plié (il sort vers le dehors) : l'avant-bras vient devant lui, comme pour vrai. */
function plier(q: Acteur, p: Pose, n: Cote, [X, Y]: Point): Angle {
  const b = q[n]
  if (!b) return [0, 1]
  const a = place(q, p), r = -rad(a.angle), s = n === 'g' ? 1 : -1
  const dx = (X - a.vers[0]) / a.echelle, dy = (Y - a.vers[1]) / a.echelle
  const but: Point = [a.pivot[0] + dx * Math.cos(r) - dy * Math.sin(r), a.pivot[1] + dx * Math.sin(r) + dy * Math.cos(r)]
  const u: Point = [b.coude[0] - b.epaule[0], b.coude[1] - b.epaule[1]], w: Point = [b.main[0] - u[0], b.main[1] - u[1]]
  const l1 = Math.hypot(...u) * 1.04, l2 = Math.hypot(...w) * 1.04
  let haut = 0, bas = 0, long = 1
  for (let i = 0; i < 3; i++) {
    const h = HAUSSE(haut), tx = but[0] - b.epaule[0] - s * 7 * h, ty = but[1] - b.epaule[1] + 13 * h, d = Math.hypot(tx, ty)
    // un peu loin : il s'allonge à peine, le coude encore souple
    long = Math.min(1.12, Math.max(1, d / ((l1 + l2) * 0.965)))
    const D = Math.min((l1 + l2) * 0.965, Math.max(d / long, Math.abs(l1 - l2) * 1.02 + 1)), sens = Math.atan2(ty, tx), ouvre = Math.acos(Math.min(1, Math.max(-1, (l1 * l1 + D * D - l2 * l2) / (2 * l1 * D))))
    // des deux coudes possibles, celui du dehors
    const [A, B] = [sens + ouvre, sens - ouvre], t = s * Math.cos(A) < s * Math.cos(B) ? A : B
    const ex = Math.cos(t) * l1, ey = Math.sin(t) * l1
    haut = s * demiTour(t - Math.atan2(u[1], u[0]))
    bas = s * demiTour(Math.atan2(Math.sin(sens) * D - ey, Math.cos(sens) * D - ex) - Math.atan2(w[1], w[0]))
  }
  return [haut, long, ((((bas - haut + 540) % 360) + 360) % 360) - 180, long]
}
/** La main au visage : le coude contre lui, le haut du bras vient vers nous (raccourci), et l'avant-bras monte. */
function porter(q: Acteur, p: Pose, n: Cote, [X, Y]: Point): Angle {
  const b = q[n]
  if (!b) return [0, 1]
  const a = place(q, p), r = -rad(a.angle), s = n === 'g' ? 1 : -1, haut = 12, court = 0.5
  const dx = (X - a.vers[0]) / a.echelle, dy = (Y - a.vers[1]) / a.echelle
  const but: Point = [a.pivot[0] + dx * Math.cos(r) - dy * Math.sin(r), a.pivot[1] + dx * Math.sin(r) + dy * Math.cos(r)]
  const u: Point = [b.coude[0] - b.epaule[0], b.coude[1] - b.epaule[1]], w: Point = [b.main[0] - u[0], b.main[1] - u[1]], g = Math.atan2(u[1], u[0]) + rad(s * haut), l = Math.hypot(...u) * 1.04 * court
  const ex = but[0] - b.epaule[0] - Math.cos(g) * l, ey = but[1] - b.epaule[1] - Math.sin(g) * l
  const bas = s * demiTour(Math.atan2(ey, ex) - Math.atan2(w[1], w[0]))
  return [haut, court, ((((bas - haut + 540) % 360) + 360) % 360) - 180, Math.min(1.14, Math.max(0.8, Math.hypot(ex, ey) / Math.hypot(...w) / 1.04))]
}
/** Où est le creux de sa main, sur sa photo, le bras à cet angle (tendu). */
function bout(q: Acteur, n: Cote, [a, e]: Angle): Point {
  const b = q[n]
  if (!b) return q.menton
  const s = n === 'g' ? 1 : -1, h = HAUSSE(a), r = rad(s * a)
  return [b.epaule[0] + s * 7 * h + 1.04 * e * (b.main[0] * Math.cos(r) - b.main[1] * Math.sin(r)), b.epaule[1] - 13 * h + 1.04 * e * (b.main[0] * Math.sin(r) + b.main[1] * Math.cos(r))]
}
/** Du repos à ce geste, `u` de 0 à 1. */
const vers = ([a, e, c = 0, f = e]: Angle, u: number, [x, y, z = 0, w = y]: Angle = [0, 1]): Angle => [entre(x, a, u), entre(y, e, u), entre(z, c, u), entre(w, f, u)]

/** Un bras, tourné autour de l'épaule. Écarté du corps, sa main se retourne (le pouce vers le haut) et l'épaule monte ; ramené
 *  vers le cœur, c'est le beau bord de la manche qu'on voit. `quoi` : tout, sans le haut de la manche, ou l'avant-bras seul ; `ombre` : il passe
 *  devant quelqu'un. */
function bras(c: C, q: Acteur, n: Cote, [a, e, pli = 0, f = e]: Angle, quoi: 'tout' | 'fondu' | 'avant' = 'tout', ombre = a < 0, /** l'avant-bras à part (la famille qui fait coucou) */ sansAvant = false) {
  const b = q[n]
  if (!b) return
  const s = n === 'g' ? 1 : -1, [x, y] = b.epaule, h = HAUSSE(a), plie = Math.abs(pli) > 2 || a + pli < -10 || (!!b.avantNu && a > 10)
  c.save()
  c.translate(x + s * 7 * h, y - 13 * h)
  c.rotate(rad(s * a))
  // (il se raccourcit dans sa longueur, pas de travers)
  c.rotate(b.axe)
  const allonge = (l: number) => (c.scale(1.04, 1.04 * l), c.rotate(-b.axe))
  if (!plie && Math.abs(a) <= 10 && e === 1) {
    allonge(e)
    c.translate(-x, -y)
    poser(c, b.entier)
    for (const o of b.montre) c.drawImage(o.im, o.x, o.y, o.w, o.h)
    c.restore()
    return
  }
  if (plie) {
    // le coude, dans le sens du bras ; l'avant-bras y tourne sans être raccourci avec lui
    const dx = b.coude[0] - x, dy = b.coude[1] - y, X = dx * Math.cos(b.axe) + dy * Math.sin(b.axe), Y = dy * Math.cos(b.axe) - dx * Math.sin(b.axe)
    if (quoi !== 'avant') {
      c.save()
      allonge(e)
      c.translate(-x, -y)
      poser(c, quoi === 'fondu' && a > 0 ? b.hautFondu : b.haut)
      c.restore()
    }
    if (sansAvant) return void c.restore()
    c.translate(X * 1.04, Y * 1.04 * e)
    c.rotate(rad(s * pli))
    allonge(f)
    c.translate(-b.coude[0], -b.coude[1])
  } else {
    allonge(e)
    c.translate(-x, -y)
  }
  const tour = a + pli
  if ((ombre || pli < 0) && Math.abs(tour) > 14) {
    c.save()
    // l'ombre tombe vers le bas, quel que soit l'angle du bras : au-dessus, le bord reste net
    const M = c.getTransform()
    c.setTransform(M.a, M.b, M.c, M.d, M.e, M.f + 5 * Math.hypot(M.a, M.b))
    c.globalAlpha = Math.min(1, (Math.abs(tour) - 14) / 16)
    poser(c, plie ? b.ombreAvant : b.ombre)
    c.restore()
  }
  // la main tourne comme un poignet : de profil un instant, puis de l'autre côté
  const u = Math.min(1, Math.max(0, (tour - 22) / 40)), l = u < 0.5 ? 1 - 1.2 * u : -(0.4 + 1.2 * (u - 0.5))
  const dUnTenant = plie && !!b.avantNu
  if (b.avantNu && dUnTenant) {
    if (u < 1) poser(c, b.avantNu)
    if (u && b.avantNuMiroir) {
      c.save()
      c.globalAlpha *= u
      poser(c, b.avantNuMiroir)
      c.restore()
    }
  }
  c.save()
  c.translate(b.poignet[0], b.poignet[1])
  c.rotate(b.axe)
  c.translate(b.glisse * u, 0)
  // (elle garde sa taille quand le bras vient vers nous)
  c.scale(l, Math.min(1.5, 1 / Math.max(0.5, plie ? f : e)) ** 0.8)
  c.rotate(-b.axe)
  c.translate(-b.poignet[0], -b.poignet[1])
  if (!dUnTenant) poser(c, b.creux)
  c.restore()
  const w = dUnTenant ? -1 : Math.min(1, Math.max(0, (-tour - 10) / 16))
  if (w >= 0 && w < 1) poser(c, plie ? b.avant : quoi === 'fondu' && a > 0 ? b.fondue : b.manche)
  if (w > 0) {
    c.save()
    c.globalAlpha = w
    poser(c, b.avantMiroir)
    c.restore()
  }
  for (const o of b.montre) c.drawImage(o.im, o.x, o.y, o.w, o.h)
  c.restore()
}

const leve = (a?: Angle) => !!a && (Math.abs(a[0]) > 14 || Math.abs(a[2] ?? 0) > 2)
/** Tout le personnage. */
function perso(c: C, q: Acteur, p: Pose, bas = 0) {
  if (bas) p = { ...p, y: p.y + bas }
  const ici = (['g', 'd'] as const).filter((n) => !p.sans?.includes(n))
  const devant = (n: Cote) => p.devant?.includes(n) || ((p[n]?.[0] ?? 0) > 50 && !!q[n]?.cache?.[p[n]?.[2] ? 1 : 0])
  dansSonCorps(c, q, p, () => {
    const [x, y] = q.cou
    const aLaTete = (im: Morceau) => {
      c.save()
      c.translate(x, y)
      c.rotate(rad(p.tete ?? 0))
      c.translate(-x, -y)
      poser(c, im)
      c.restore()
    }
    if (q.fond) aLaTete(q.fond)
    // un bras levé part de derrière son vêtement, puis repasse sur l'épaule
    for (const n of ici) if (leve(p[n])) bras(c, q, n, p[n]!)
    poser(c, q.corps)
    for (const n of ici) if (!devant(n)) bras(c, q, n, p[n] ?? [0, 1], leve(p[n]) ? 'fondu' : 'tout')
    if (q.echarpe) poser(c, q.echarpe)
    aLaTete(q.tete(p.v ?? 'joie'))
    for (const n of ici) if (devant(n)) bras(c, q, n, p[n] ?? [0, 1], leve(p[n]) ? 'fondu' : 'tout')
      // (l'avant-bras seul : le haut du bras, lui, reste sous le voile)
      else if (p.surLeCoeur?.includes(n) && Math.abs(p[n]?.[2] ?? 0) > 30) bras(c, q, n, p[n]!, 'avant')
  })
}
/** Son ombre sur celui de derrière. */
const ombreSur = (c: C, q: Acteur, p: Pose, dx: number) => dansSonCorps(c, q, p, () => {
  c.translate(dx, 10)
  poser(c, q.ombre)
})

// ───────── les objets ─────────

const IMG: Record<string, CanvasImageSource & { width: number; height: number }> = {}
const objet = (c: C, n: string, x: number, y: number, t: number, r = 0, o = 1) => {
  const im = IMG[n]
  if (!im || t <= 0 || o <= 0) return
  const s = t / Math.max(im.width, im.height)
  c.save()
  c.globalAlpha *= Math.min(1, o)
  c.translate(x, y)
  c.rotate(rad(r))
  c.drawImage(im, (-im.width * s) / 2, (-im.height * s) / 2, im.width * s, im.height * s)
  c.restore()
}
const coeur = (c: C, x: number, y: number, t: number, r = 0, o = 1) => objet(c, 'picto-coeur', x, y, t, r, o)

/** Le haut et le bas du fond de chaque geste (les mêmes : TEINTE_GESTE, components/scenesGestes.tsx, et Geste.teinte, Gestes.swift). */
const FONDS: Record<ThoughtKind, [string, string]> = { calin: ['#FFF0F4', '#FBC6D7'], bisou: ['#FFEDEA', '#F9B7BC'], coeur: ['#F6F1FF', '#D2C0FB'], courage: ['#FFF7DF', '#FFD484'], mot: ['#EEF8FF', '#BDDFF8'] }
/** Le fond : sa couleur, et le grand cœur ou les rayons. Le widget et l'île ont le leur (VuesGestes.swift). */
function fond(c: C, g: ThoughtKind, t: number, decor?: 'coeur' | 'violet' | 'rayons') {
  const d = c.createLinearGradient(0, 0, 0, HAUT)
  d.addColorStop(0, FONDS[g][0])
  d.addColorStop(1, FONDS[g][1])
  c.fillStyle = d
  c.fillRect(0, 0, LARGE, HAUT)
  if (decor === 'coeur') coeur(c, 470, 300, 860 * (1 + 0.012 * onde(t, 2)), 0, 0.38)
  if (decor === 'violet') objet(c, 'geste-coeur', 470, 330, 640 * (1 + 0.012 * onde(t, 2)), 0, 0.2)
  if (decor === 'rayons') {
    c.save()
    c.translate(470, 350)
    c.rotate(rad(30 * t))
    c.fillStyle = 'rgba(255,255,255,0.36)'
    for (let i = 0; i < 12; i++) {
      c.rotate(rad(30))
      c.beginPath()
      c.moveTo(0, 0)
      c.lineTo(-130, -1100)
      c.lineTo(130, -1100)
      c.fill()
    }
    c.restore()
  }
}

const COULEURS = ['#F28BAE', '#B79CF8', '#FFBE4A', '#8CD0A8', '#7FBDF0']
const hasard = (i: number, a: number) => Math.abs(Math.sin(i * a) * 43758.5453) % 1
function confettis(c: C, t: number) {
  for (let i = 0; i < 44; i++) {
    const a = hasard(i, 12.9898), b = hasard(i, 78.233), y = ((b + t) % 1) * (HAUT + 60) - 30
    c.save()
    c.globalAlpha *= Math.min(1, Math.max(0, (Math.min(y, HAUT - y) - 10) / 26))
    // (jamais à cheval sur le bord : dans le widget, l'image s'arrête au milieu de la carte et le coupait net)
    c.translate(30 + a * (LARGE - 60) + onde(t, 1, b) * 18, y)
    c.rotate(rad(360 * (t + a) * (i % 2 ? 1 : -1)))
    c.fillStyle = COULEURS[i % 5]
    c.beginPath()
    if (i % 3) c.roundRect(-9, -5, 18, 10, 3)
    else c.arc(0, 0, 7, 0, 7)
    c.fill()
    c.restore()
  }
}

let famille = ''
const police = (t: number, p: number) => `${p} ${t}px ${(famille ||= getComputedStyle(document.documentElement).getPropertyValue('--font-sans') || 'sans-serif')}`
export type Rect = { x: number; y: number; l: number; h: number }
/** Les mêmes mots sur autant de lignes, aussi égales que possible : pas de « à » seul au bout, ni de mot orphelin. */
function equilibrer(c: C, mots: string[], n: number, l: number): string[] | null {
  if (n < 2) return null
  let mieux: string[] | null = null, note = Infinity
  const essayer = (i: number, faites: string[], pire: number) => {
    if (pire >= note) return
    if (faites.length === n - 1) {
      const s = mots.slice(i).join(' '), w = c.measureText(s).width
      if (w <= l && Math.max(pire, w) < note) [mieux, note] = [[...faites, s], Math.max(pire, w)]
      return
    }
    for (let j = i + 1; j <= mots.length - (n - 1 - faites.length); j++) {
      const s = mots.slice(i, j).join(' '), w = c.measureText(s).width
      if (w > l) break
      essayer(j, [...faites, s], Math.max(pire, w * (mots[j - 1].length < 3 ? 1.08 : 1)))
    }
  }
  essayer(0, [], 0)
  return mieux
}
/** La taille des lettres et les lignes d'un texte dans ce rectangle : aussi grand que possible (`max`), jamais coupé. */
const poses = new Map<string, [number, string[]]>()
function mettreEnLignes(c: C, s: string, r: Rect, max: number, p: number, parLigne: number): [number, string[]] {
  const cle = [s, r.l, r.h, max, p, parLigne].join('|'), su = poses.get(cle)
  if (su) return su
  // (« Allez Elisa ! », « à ce soir ! » : pas de « ! » seul à la ligne)
  const mots = s.trim().replace(/ ([!?:;»])/g, '\u00A0$1').split(' ')
  /** sur `n` lignes, les plus grandes lettres possibles */
  const sur = (n: number): [number, string[]] | null => {
    for (let taille = Math.floor(Math.min(max, r.h / n / 1.24)); taille > 14; taille -= 2) {
      c.font = police(taille, p)
      const lignes = n < 2 ? (c.measureText(mots.join(' ')).width <= r.l ? [mots.join(' ')] : null) : equilibrer(c, mots, n, r.l)
      if (lignes) return [taille, lignes]
    }
    return null
  }
  const essais = Array.from({ length: Math.min(parLigne, mots.length) }, (_, i) => sur(i + 1)).filter((x) => !!x)
  const grand = Math.max(14, ...essais.map((x) => x[0]))
  // (le moins de lignes possible, tant que les lettres restent presque aussi grandes)
  const pris: [number, string[]] = essais.find((x) => x[0] >= grand * 0.84) ?? [14, [mots.join(' ')]]
  if (poses.size > 40) poses.clear()
  poses.set(cle, pris)
  return pris
}
function ecrire(c: C, s: string, r: Rect, max: number, encre: string, p = 700, parLigne = 4) {
  const [taille, lignes] = mettreEnLignes(c, s, r, max, p, parLigne)
  c.font = police(taille, p)
  c.fillStyle = encre
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  lignes.forEach((l, i) => c.fillText(l, r.x + r.l / 2, r.y + r.h / 2 + (i - (lignes.length - 1) / 2) * taille * 1.24))
}
/** La finesse de ces objets : assez pour l'écran le plus fin. */
const FIN = 1.5
const ombre = (c: C, coul: string, flou: number, y: number, faire: () => void) => {
  c.save()
  c.shadowColor = coul
  c.shadowBlur = flou * FIN
  c.shadowOffsetY = y * FIN
  faire()
  c.restore()
}
/** Un objet dessiné une fois avec son ombre, puis posé tel quel : recalculer l'ombre à chaque image ferait chauffer l'iPhone.
 *  `faire` dessine dans le rectangle (x, y, l, h) de la scène. */
const cuits = new Map<string, HTMLCanvasElement>()
function cuit(c: C, cle: string, x: number, y: number, l: number, h: number, faire: (c: C) => void) {
  const m = 44, e = FIN
  let t = cuits.get(cle)
  if (!t) {
    t = toile((l + 2 * m) * e, (h + 2 * m) * e)
    const o = t.getContext('2d')!
    o.scale(e, e)
    o.translate(m - x, m - y)
    faire(o)
    cuits.set(cle, t)
  }
  c.drawImage(t, x - m, y - m, l + 2 * m, h + 2 * m)
}
function feuille(c: C, x: number, y: number, l: number, h: number, couture?: string) {
  cuit(c, `feuille ${l} ${h} ${couture}`, x - l / 2, y, l, h, (c) => {
    ombre(c, 'rgba(60,50,90,0.24)', 26, 10, () => {
      c.fillStyle = '#FFFCF4'
      c.beginPath()
      c.roundRect(x - l / 2, y, l, h, 46)
      c.fill()
    })
    if (!couture) return
    c.strokeStyle = couture
    c.lineWidth = 5
    c.setLineDash([20, 16])
    c.beginPath()
    c.roundRect(x - l / 2 + 17, y + 17, l - 34, h - 34, 32)
    c.stroke()
  })
}
const rond = (c: C, x: number, y: number, r: number) => {
  c.beginPath()
  c.arc(x, y, r, 0, 7)
  c.fillStyle = '#fff'
  c.fill()
}
function marque(c: C, q: Acteur, p: Pose, [u, v, r]: [number, number, number], s: number) {
  if (s <= 0) return
  const [x, y] = visageEn(q, p, u, v), vis = VISAGES[q.f.p.id], a = place(q, p)
  const w = (q.f.en(vis.e[2], 0)[0] - q.f.en(vis.e[0], 0)[0]) * a.echelle * 0.34
  c.save()
  c.translate(x, y)
  c.rotate(r + rad(a.angle + (p.tete ?? 0)))
  c.scale(s, s)
  c.fillStyle = 'rgba(214,38,92,0.88)'
  c.beginPath()
  c.moveTo(-w / 2, 0)
  c.bezierCurveTo(-w * 0.34, -w * 0.2, -w * 0.2, -w * 0.36, -w * 0.1, -w * 0.32)
  c.quadraticCurveTo(-w * 0.03, -w * 0.3, 0, -w * 0.23)
  c.quadraticCurveTo(w * 0.03, -w * 0.3, w * 0.1, -w * 0.32)
  c.bezierCurveTo(w * 0.2, -w * 0.36, w * 0.34, -w * 0.2, w / 2, 0)
  c.quadraticCurveTo(0, -w * 0.12, -w / 2, 0)
  c.fill()
  c.beginPath()
  c.moveTo(-w / 2, 0)
  c.quadraticCurveTo(0, w * 0.1, w / 2, 0)
  c.bezierCurveTo(w * 0.3, w * 0.36, -w * 0.3, w * 0.36, -w / 2, 0)
  c.fill()
  c.restore()
}

// ───────── les scènes ─────────

export type Jeu = { de: Acteur; a: Acteur; /** le petit mot */ mot: string; /** celui qui reçoit : « Allez Elisa ! » */ prenom: string }
/** `texte` : non pour l'image du widget, qui l'écrit lui-même (il se lit mieux, et VoiceOver le dit). */
type Regle = { t: number; fond: boolean; texte: boolean }
export type Scene = {
  /** en millisecondes, une fois tout entière */
  duree: number
  /** l'instant de l'image du widget et de l'île */
  fixe: number
  /** un mot à lire : une fois arrivé, il reste là, et seul ce passage se rejoue */
  boucle?: [number, number]
  /** où s'écrit le mot (les mêmes nombres : VuesGestes.swift) */
  texte?: Rect
  /** la même, dans les deux sens (un câlin) ; ou celui qui l'envoie y est seul */
  pareil?: boolean
  seul?: boolean
  dessiner: (c: C, j: Jeu, r: Regle) => void
}

/** À deux : celui de gauche et celui de droite, le plus petit devant ; à taille égale, `devant`. */
function duo(j: Jeu, devant: 'gauche' | 'droite') {
  const petit = j.a.taille < j.de.taille ? 'droite' : j.a.taille > j.de.taille ? 'gauche' : devant
  return petit === 'droite'
    ? { D: j.de, F: j.a, s: 1 as const, dedansD: 'd' as Cote, dedansF: 'g' as Cote, dehorsD: 'g' as Cote }
    : { D: j.a, F: j.de, s: -1 as const, dedansD: 'g' as Cote, dedansF: 'd' as Cote, dehorsD: 'd' as Cote }
}
/** Côte à côte, serrés : ceux de devant ne cachent pas les yeux de l'autre, même avec beaucoup de cheveux. */
function cote(D: Acteur, F: Acteur, s: 1 | -1, e = 1) {
  const deux = 140 * (D.taille + F.taille), vu = F.cheveux[s > 0 ? 0 : 1] * F.taille + 0.8 * D.yeux * D.taille + 46
  return Math.min(deux * 1.36, Math.max(deux, vu)) * e
}
const battement = (t: number, n: number) => 1 + 0.08 * Math.max(0, onde(t, n))

/** Bras dessus, bras dessous. `serre` : de 0 à 1, ils se serrent ; `main` : et celui de derrière pose la sienne sur la main de
 *  l'autre. */
function enlaces(c: C, j: Jeu, devant: 'gauche' | 'droite', serre: number, balance: number, main?: number) {
  const { D, F, s, dedansD, dedansF, dehorsD } = duo(j, devant)
  const large = cote(D, F, s) - 14 * serre, m = 470 + balance * 6
  const [dx, dy, e] = cadrerADeux(j.de, j.a, large, 382), ecart = large * e
  const pD: Pose = { e, x: m + dx - (s * ecart) / 2, y: 382 + dy, penche: s * (3.5 + 1.5 * serre) + balance, tete: s * (1 + 2 * serre), v: 'joie', sans: [dedansD] }
  const pF: Pose = { e, x: m + dx + (s * ecart) / 2, y: 382 + dy, penche: -s * (3.5 + 1.5 * serre) + balance, tete: -s * (1 + 2 * serre), v: 'joie', sans: [dedansF] }
  dansSonCorps(c, D, pD, () => bras(c, D, dedansD, [80, 1]))
  // sa main, sur le ventre de l'autre ; le haut de la manche se perd dans son épaule
  const a = viser(F, pF, dedansF, busteEn(D, pD, s * 6, 148))
  const [px, py] = ou(F, pF, bout(F, dedansF, a)), sur = main === undefined ? undefined : vers(plier(D, pD, dehorsD, [px - s * (11 - (D[dehorsD]?.court ? 9 : 0) - (F[dedansF]?.court ? 7 : 0)), py - 2]), main)
  perso(c, D, sur ? { ...pD, sans: [dedansD, dehorsD] } : pD)
  if (sur) dansSonCorps(c, D, pD, () => bras(c, D, dehorsD, sur))
  ombreSur(c, F, pF, -8 * s)
  dansSonCorps(c, F, pF, () => {
    if (F.fond) poser(c, F.fond)
    bras(c, F, dedansF, a)
  })
  perso(c, F, { ...pF, sans: [dedansF] })
  // (par-dessus son vêtement, sous ses cheveux)
  dansSonCorps(c, F, pF, () => bras(c, F, dedansF, a, 'fondu', true))
  if (sur) dansSonCorps(c, D, pD, () => bras(c, D, dehorsD, sur, main! > 0.5 ? 'avant' : 'tout'))
  dansSonCorps(c, F, pF, () => {
    if (F.echarpe) poser(c, F.echarpe)
    c.translate(F.cou[0], F.cou[1])
    c.rotate(rad(pF.tete ?? 0))
    c.translate(-F.cou[0], -F.cou[1])
    poser(c, F.tete('joie'))
  })
}

const CALINS: Scene[] = [
  {
    duree: 5000, fixe: 0.42, pareil: true,
    dessiner(c, j, { t, fond: f }) {
      if (f) fond(c, 'calin', t, 'coeur')
      const v = k(t, [0.1, 0], [0.32, 1], [0.6, 1], [0.86, 0])
      enlaces(c, j, 'droite', v, onde(t, 1) * 0.8)
      for (const [x, y, q, r, d] of [[96, 150, 66, -16, 0], [846, 120, 52, -8, 0.3], [866, 238, 84, 14, 0.6]]) coeur(c, x, y - 12 * v + 6 * onde(t, 1, d), q * (0.94 + 0.12 * v), r)
    },
  },
  {
    // serré, longtemps : tête contre tête, la main sur la main de l'autre
    duree: 5600, fixe: 0.44, pareil: true,
    dessiner(c, j, { t, fond: f }) {
      if (f) fond(c, 'calin', t, 'coeur')
      const v = k(t, [0.04, 0], [0.26, 1], [0.76, 1], [0.97, 0])
      enlaces(c, j, 'droite', v * (1.7 + 0.5 * onde(t, 3) * (t > 0.26 && t < 0.76 ? 1 : 0)), 0, v)
      const h = pop(t, 0.24) * k(t, [0.8, 1], [0.94, 0])
      for (const [x, y, q, r] of [[470, 44, 92, 0], [318, 60, 50, -20], [622, 60, 50, 20], [84, 170, 58, -18], [856, 170, 58, 18]]) coeur(c, x, y + 16 - 22 * k(t, [0.24, 0], [0.9, 1]), q * h, r)
    },
  },
  {
    // les cœurs tournent autour d'eux : ils passent derrière, puis devant
    duree: 6000, fixe: 0.35, pareil: true,
    dessiner(c, j, { t, fond: f }) {
      if (f) fond(c, 'calin', t, 'coeur')
      const N = 9
      const ronde = (devant: boolean) => {
        for (let i = 0; i < N; i++) {
          const a = (t + i / N) * Math.PI * 2, z = Math.sin(a)
          if (z > 0 !== devant) continue
          coeur(c, 470 + Math.cos(a) * 404, 300 + z * 236 + Math.cos(a) * 20, 46 + 34 * (z + 1) / 2 + (i % 3) * 8, Math.cos(a) * 18, 0.82 + 0.18 * z)
        }
      }
      ronde(false)
      enlaces(c, j, 'gauche', 0.5 + 0.5 * onde(t, 2), onde(t, 1) * 1.4)
      ronde(true)
    },
  },
]

const BISOUS: Scene[] = [
  {
    duree: 5200, fixe: 0.45,
    dessiner(c, j, { t, fond: f }) {
      if (f) fond(c, 'bisou', t, 'coeur')
      const recu = t > 0.58 && t < 0.94
      const b: Pose = cadrer(j.a, { x: 722 + 0.45 * Math.max(0, j.a.cheveux[0] * j.a.taille - 160), y: 398, e: 0.9, penche: k(t, [0.56, 0], [0.62, 2], [0.9, 0]), tete: k(t, [0.56, -3], [0.64, 7], [0.9, 5], [0.98, -3]), v: recu ? 'joie' : 'normal' })
      b.g = vers(plier(j.a, b, 'g', busteEn(j.a, b, 22, 108)), k(t, [0.6, 0], [0.72, 1], [0.88, 1], [0.97, 0]))
      b.surLeCoeur = mainAuCoeur(j.a, 'g', 22, 108)
      perso(c, j.a, b)
      const a: Pose = cadrer(j.de, { x: 236, y: 376, e: 0.96, penche: k(t, [0.16, -2], [0.4, 5], [0.7, 0]), tete: k(t, [0.1, 0], [0.2, -4], [0.4, 7], [0.7, 0]), v: t > 0.12 && t < 0.5 ? 'bisou' : 'joie' })
      // la main à la bouche, puis tendue vers l'autre
      const bouchee = porter(j.de, a, 'd', visageEn(j.de, a, 0.26, 1.12)), tendue: Angle = [94, 1]
      const [u, w] = [k(t, [0.04, 0], [0.16, 1], [0.28, 1], [0.42, 0]), k(t, [0.28, 0], [0.42, 1], [0.62, 1], [0.8, 0])]
      a.d = [bouchee[0] * u + tendue[0] * w, 1 + (bouchee[1] - 1) * u, (bouchee[2] ?? 0) * u, 1 + ((bouchee[3] ?? 1) - 1) * u]
      if (u > 0.2) a.devant = ['d']
      perso(c, j.de, a)
      const d: Point = [Math.max(388, visageEn(j.de, a, 1.5, 0.3)[0]), 316], fin = visageEn(j.a, b, -0.76, 0.54)
      const v = k(t, [0.32, 0], [0.6, 1]), en = (x: number): Point => [(1 - x) ** 2 * d[0] + 2 * x * (1 - x) * ((d[0] + fin[0]) / 2) + x * x * fin[0], (1 - x) ** 2 * d[1] + 2 * x * (1 - x) * 50 + x * x * fin[1]]
      if (t > 0.32 && t < 0.62) {
        for (let i = 1; i < 6; i++) if (v - i * 0.13 > 0) coeur(c, ...en(v - i * 0.13), 52 - i * 6, i * 14, 0.9 - i * 0.13)
        objet(c, 'geste-bisou', ...en(v), (104 + 40 * v) * pop(t, 0.32, 0.05) * k(v, [0.72, 1], [1, 0.6]), -12 + 20 * v)
      }
      const s = pop(t, 0.6) * k(t, [0.84, 1], [0.94, 0])
      for (const [x, y, q] of [[560, 150, 62], [884, 170, 54], [850, 82, 40], [604, 62, 42]]) coeur(c, x, y - 26 * k(t, [0.6, 0], [0.94, 1]), q * s, x / 20 - 36)
    },
  },
  {
    duree: 5600, fixe: 0.72,
    dessiner(c, j, { t, fond: f }) {
      if (f) fond(c, 'bisou', t, 'coeur')
      const places = j.a.joues, coups = places.map((_, i) => 0.12 + (0.5 * i) / Math.max(1, places.length - 1) * (places.length > 1 ? 0.9 : 0))
      const n = Math.max(0, ...coups.map((x) => 1 - Math.abs(t - x) / 0.07)), fin = k(t, [0.9, 1], [0.97, 0])
      const large = cote(j.de, j.a, 1), [dx, dy, e] = cadrerADeux(j.de, j.a, large, 390), ecart = large * e
      const a: Pose = { e, x: 470 + dx - ecart / 2 - 4 + 22 * n, y: 390 + dy, penche: 3 + 5 * n, tete: 2 + 8 * n, v: t < 0.7 && n > 0.25 ? 'bisou' : 'joie', sans: ['d'] }
      const b: Pose = { e, x: 470 + dx + ecart / 2 - 4 + 5 * n, y: 394 + dy, penche: -3 + 4 * n, tete: -4 + 8 * n, v: 'joie' }
      dansSonCorps(c, j.de, a, () => bras(c, j.de, 'd', [78, 1]))
      perso(c, j.de, a)
      ombreSur(c, j.a, b, -8)
      perso(c, j.a, b)
      places.forEach((q, i) => marque(c, j.a, b, q, pop(t, coups[i]) * fin))
      coups.forEach((x, i) => coeur(c, 470 + i * 14, 140 - 80 * k(t, [x, 0], [x + 0.24, 1]) - i * 8, 78 * pop(t, x) * k(t, [x + 0.12, 1], [x + 0.24, 0]), i * 16 - 20))
      const s = pop(t, 0.64) * fin
      for (const [x, y, q] of [[104, 130, 66], [842, 130, 74], [884, 250, 44], [66, 250, 40], [764, 60, 44]]) coeur(c, x, y - 14 * k(t, [0.64, 0], [0.95, 1]), q * s, x / 22 - 22)
    },
  },
]

const COEURS: Scene[] = [
  {
    duree: 6000, fixe: 0.55,
    dessiner(c, j, { t, fond: f }) {
      if (f) fond(c, 'coeur', t)
      const a: Pose = cadrer(j.de, { x: 254 - 0.5 * Math.max(0, j.de.cheveux[1] * j.de.taille - 175), y: 392, e: 1.02, penche: 2, tete: 6 + 2 * onde(t, 1), v: 'doux' })
      a.d = plier(j.de, a, 'd', busteEn(j.de, a, -14, 112))
      a.surLeCoeur = mainAuCoeur(j.de, 'd', -14, 112)
      perso(c, j.de, a)
      const y = 34 + 9 * onde(t, 1, 0.2), va = k(t, [0.93, 1], [0.99, 0])
      const [p1, p2, p3] = [pop(t, 0.03) * va, pop(t, 0.08) * va, pop(t, 0.13, 0.12) * va]
      if (p1 > 0) rond(c, 472, 300, 17 * p1)
      if (p2 > 0) rond(c, 512, 246 + 4 * onde(t, 1), 27 * p2)
      if (p3 <= 0) return
      c.save()
      c.translate(700, 180)
      c.scale(p3 * (1 + 0.012 * onde(t, 1)), p3 * (1 + 0.012 * onde(t, 1)))
      c.translate(-700, -180)
      c.save()
      c.translate(480, y)
      cuit(c, 'nuage', 0, 0, 432, 340, (c) => ombre(c, 'rgba(94,63,196,0.22)', 22, 10, () => {
        c.scale(4.32, 4.32)
        c.fillStyle = '#fff'
        c.fill(new Path2D('M28 71C13 72 3 62 5 49C-2 38 6 25 18 26C21 10 40 3 51 11C62 2 82 7 84 22C96 24 101 39 94 48C97 62 86 72 73 69C64 77 48 78 41 72C36 75 31 74 28 71Z'))
      }))
      c.restore()
      c.save()
      c.beginPath()
      c.arc(690, y + 165, 116, 0, 7)
      const g = c.createLinearGradient(0, y + 50, 0, y + 280)
      g.addColorStop(0, '#EFE6FF')
      g.addColorStop(1, '#D5C6F7')
      c.fillStyle = g
      c.fill()
      c.clip()
      // (dans le nuage, un enfant est aussi grand qu'un autre)
      perso(c, j.a, { x: 690, y: y + 144, e: 0.58 / j.a.taille, tete: 4 * onde(t, 2), v: 'rire' })
      c.restore()
      objet(c, 'geste-coeur', 806, y + 250, 104 * battement(t, 4), 12)
      c.restore()
    },
  },
  {
    duree: 5600, fixe: 0.5, seul: true,
    dessiner(c, j, { t, fond: f }) {
      if (f) fond(c, 'coeur', t, 'rayons')
      const v = k(t, [0.12, 0], [0.36, 1], [0.74, 1], [0.94, 0]), q = j.de
      for (let i = 0; i < 9; i++) {
        const u = (t + i / 9) % 1, a = ((i * 0.618) % 1) - 0.5
        coeur(c, 470 + a * 860 + onde(u, 1, a) * 14, 440 - u * 420, 52 * (0.7 + 0.5 * ((i * 0.377) % 1)), a * 40, Math.min(1, u * 6, (1 - u) * 3))
      }
      const a: Pose = cadrer(q, { x: 470, y: 350 + 4 * v, e: 0.96 / q.taille ** 0.5, tete: 5 * onde(t, 1), v: v > 0.4 ? 'joie' : 'doux', sans: ['g', 'd'] })
      const [x, y] = busteEn(q, a, 0, 122), taille = (212 + 18 * v) * (1 + 0.04 * Math.max(0, onde(t, 4))) * q.taille ** 0.5
      const g = plier(q, a, 'g', [x + 12, y + taille * (0.22 - 0.03 * v)]), d = plier(q, a, 'd', [x - 12, y + taille * (0.1 - 0.03 * v)])
      perso(c, q, { ...a, sans: undefined, g, d })
      c.save()
      c.translate(x, y)
      c.scale(taille / 240, taille / 240)
      cuit(c, 'coeur', -120, -120, 240, 240, (c) => ombre(c, 'rgba(70,40,130,0.32)', 26, 9, () => objet(c, 'geste-coeur', 0, 0, 240)))
      c.restore()
      // il le serre dans ses bras
      dansSonCorps(c, q, a, () => (bras(c, q, 'g', g, 'avant'), bras(c, q, 'd', d, 'avant')))
    },
  },
  {
    duree: 6000, fixe: 0.42,
    dessiner(c, j, { t, fond: f }) {
      if (f) fond(c, 'coeur', t, 'violet')
      const recu = k(t, [0.62, 0], [0.72, 1], [0.9, 1], [1, 0]), parti = k(t, [0.02, 0], [0.14, 1], [0.6, 1], [0.8, 0])
      const a: Pose = cadrer(j.de, { x: 226, y: 410, e: 0.92, penche: 2 * parti, tete: 6 * parti, v: 'doux' }), b: Pose = cadrer(j.a, { x: 716, y: 410, e: 0.92, penche: -2 * recu, tete: -6 * recu, v: recu > 0.5 ? 'joie' : 'normal' })
      a.d = vers(plier(j.de, a, 'd', busteEn(j.de, a, -16, 112)), parti)
      b.g = vers(plier(j.a, b, 'g', busteEn(j.a, b, 16, 112)), recu)
      a.surLeCoeur = mainAuCoeur(j.de, 'd', -16, 112)
      b.surLeCoeur = mainAuCoeur(j.a, 'g', 16, 112)
      perso(c, j.de, a)
      perso(c, j.a, b)
      const en = (u: number): Point => [(1 - u) ** 2 * 356 + 2 * u * (1 - u) * 471 + u * u * 590, (1 - u) ** 2 * 120 + 2 * u * (1 - u) * -4 + u * u * 120]
      const u = k(t, [0.12, 0], [0.66, 1]), s = pop(t, 0.08) * k(t, [0.86, 1], [0.95, 0]), [x, y] = en(u)
      for (let i = 0; i < 8; i++) if (i / 7 < u - 0.06) coeur(c, ...en(i / 7), 34, i * 24 - 80, s)
      objet(c, 'geste-coeur', x, y + 6, (132 + 30 * recu) * s * battement(t, 5), 10 * onde(t, 2))
      for (const [X, Y, q] of [[886, 230, 54], [886, 120, 40], [844, 58, 46]]) coeur(c, X, Y - 20 * recu, q * recu, X / 20 - 38)
    },
  },
]

const allez = (p: string) => `Allez ${p} !`
/** Il tient une feuille : ses mains sont posées sur son bord, à `y`. */
const porteur = (c: C, q: Acteur, y: number, l: number) => q.tenue && c.drawImage(q.tenue, 470 - (l * TIENT.large) / 2, y - l * TIENT.ligne, l * TIENT.large, l * TIENT.haut)

const COURAGES: Scene[] = [
  {
    duree: 5000, fixe: 0.12, seul: true, texte: { x: 180, y: 416, l: 580, h: 180 },
    dessiner(c, j, { t, fond: f, texte }) {
      if (f) fond(c, 'courage', t, 'rayons')
      c.save()
      c.translate(470, 420 - 10 * Math.abs(onde(t, 2)))
      c.rotate(rad(-2 + 3.4 * onde(t, 2)))
      c.translate(-470, -420)
      feuille(c, 470, 388, 640, 340, '#F2B34B')
      if (texte) ecrire(c, allez(j.prenom), this.texte!, 92, '#B75208', 800, 2)
      porteur(c, j.de, 392, 404)
      c.restore()
    },
  },
  {
    duree: 5000, fixe: 0.42,
    dessiner(c, j, { t, fond: f }) {
      if (f) fond(c, 'courage', t, 'rayons')
      const v = k(t, [0.1, 0], [0.22, -0.16], [0.36, 1], [0.62, 1], [0.84, 0]), u = Math.max(0, v), saut = -14 * k(t, [0.26, 0], [0.36, 1], [0.5, 0])
      const a: Pose = cadrer(j.de, { x: 214, y: 404 + saut, e: 0.92, penche: 4 * v, tete: 4 * v, v: 'rire' }), b: Pose = cadrer(j.a, { x: 726, y: 404 + saut, e: 0.92, penche: -4 * v, tete: -4 * v, v: 'joie' })
      // leurs mains se rejoignent au milieu : un enfant s'avance, l'adulte se baisse un peu
      const but: Point = [470, Math.max(visageEn(j.de, a, 0, 0.7)[1], visageEn(j.a, b, 0, 0.7)[1]) - 30]
      const portee = (q: Acteur, p: Pose, n: Cote) => {
        const B = q[n]
        if (!B) return 0
        const [x, y] = ou(q, p, B.epaule), L = Math.hypot(...B.main) * place(q, p).echelle * 1.02, dy = Math.min(L * 0.92, Math.abs(but[1] - y))
        return Math.abs(but[0] - x) - Math.sqrt(L * L - dy * dy) - 12
      }
      a.x += Math.max(-30, portee(j.de, a, 'd')) * u
      b.x -= Math.max(-30, portee(j.a, b, 'g')) * u
      a.d = v < 0 ? [70 * v, 1] : vers(viser(j.de, a, 'd', [but[0] - 15, but[1]]), v)
      b.g = v < 0 ? [70 * v, 1] : vers(viser(j.a, b, 'g', [but[0] + 15, but[1]]), v)
      perso(c, j.de, a)
      perso(c, j.a, b)
      const s = pop(t, 0.35, 0.07) * k(t, [0.56, 1], [0.7, 0])
      for (let i = 0; i < 10; i++) {
        const r = rad(i * 36), d = 62 + 56 * k(t, [0.35, 0], [0.6, 1])
        c.save()
        c.translate(but[0] + Math.cos(r) * d * 0.9, but[1] + Math.sin(r) * d)
        c.rotate(r)
        c.globalAlpha = s
        c.fillStyle = i % 2 ? '#FF9A4A' : '#fff'
        c.beginPath()
        c.roundRect(-20, -6, 40, 12, 6)
        c.fill()
        c.restore()
      }
      for (const [x, y, q] of [[392, 120, 74], [548, 112, 84], [470, 48, 62]]) objet(c, 'picto-etoile', x, y + 20 - 24 * k(t, [0.35, 0], [0.6, 1]), q * s, (x - 470) / 5)
    },
  },
  {
    duree: 5000, fixe: 0.11, seul: true, texte: { x: 150, y: 458, l: 640, h: 108 },
    dessiner(c, j, { t, fond: f, texte }) {
      if (f) fond(c, 'courage', t, 'rayons')
      confettis(c, t)
      const u = Math.abs(onde(t, 2)), a: Angle = [92 + 24 * u, 1]
      perso(c, j.de, { ...cadrer(j.de, { x: 470, y: 356, e: 0.86 / j.de.taille ** 0.6 }), tete: 4 * onde(t, 2), v: 'rire', g: a, d: a }, 36 - 36 * u)
      const y = 506 + 5 * onde(t, 2)
      c.save()
      c.translate(470, y)
      cuit(c, 'ruban', -430, -52, 860, 126, (c) => ombre(c, 'rgba(138,79,0,0.34)', 22, 10, () => {
        c.fillStyle = '#C96A12'
        for (const s of [-1, 1]) {
          c.beginPath()
          for (const [X, Y] of [[300, -26], [430, -26], [392, 24], [430, 74], [300, 74]]) c.lineTo(s * X, Y)
          c.fill()
        }
        c.fillStyle = '#F08A24'
        c.beginPath()
        c.roundRect(-340, -52, 680, 112, 34)
        c.fill()
      }))
      c.restore()
      if (texte) ecrire(c, allez(j.prenom), { ...this.texte!, y: y - 48 }, 74, '#fff', 800, 1)
    },
  },
]

const MOTS: Scene[] = [
  {
    duree: 6000, fixe: 0.3, seul: true, texte: { x: 142, y: 366, l: 648, h: 236 },
    dessiner(c, j, { t, fond: f, texte }) {
      if (f) fond(c, 'mot', t)
      c.save()
      c.translate(470, 400 - 7 * onde(t, 1))
      c.rotate(rad(1.2 + 1.4 * onde(t, 1, 0.1)))
      c.translate(-470, -400)
      feuille(c, 470, 338, 760, 400)
      if (texte) ecrire(c, j.mot, this.texte!, 72, '#3B3350')
      porteur(c, j.de, 342, 356)
      c.restore()
      coeur(c, 846, 566, 92 * battement(t, 3), 10)
    },
  },
  {
    duree: 6000, fixe: 0.55, boucle: [0.3, 0.8], seul: true, texte: { x: 480, y: 110, l: 396, h: 296 },
    dessiner(c, j, { t, fond: f, texte }) {
      if (f) fond(c, 'mot', t)
      const w = k(t, [0.02, 0], [0.12, 1], [0.82, 1], [0.96, 0])
      perso(c, j.de, { ...cadrer(j.de, { x: 238, y: 398, e: 0.9 / j.de.taille ** 0.5 }), penche: 2 * w, tete: 5 * w + 2 * onde(t, 2) * w, v: 'rire', g: [60 * w, 1, w * (72 + 17 * onde(t, 4))], d: [6 * w, 1] })
      const s = pop(t, 0.14, 0.12) * k(t, [0.9, 1], [0.97, 0])
      if (s <= 0) return
      c.save()
      c.translate(412, 404)
      c.scale(s, s)
      c.rotate(rad(0.8 * onde(t, 2)))
      c.translate(-412, -404)
      cuit(c, 'bulle', 456, 84, 444, 350, (c) => ombre(c, 'rgba(27,101,156,0.26)', 26, 10, () => {
        c.fillStyle = '#fff'
        c.beginPath()
        c.roundRect(456, 84, 444, 350, 64)
        c.fill()
      }))
      c.fillStyle = '#fff'
      c.beginPath()
      c.moveTo(458, 318)
      c.quadraticCurveTo(452, 374, 412, 404)
      c.quadraticCurveTo(470, 408, 506, 376)
      c.lineTo(506, 318)
      c.fill()
      if (texte) ecrire(c, j.mot, this.texte!, 66, '#3B3350')
      coeur(c, 870, 418, 88 * battement(t, 4), 10)
      c.restore()
    },
  },
  {
    duree: 6400, fixe: 0.6, boucle: [0.5, 0.75], seul: true, texte: { x: 172, y: 276, l: 596, h: 164 },
    dessiner(c, j, { t, fond: f, texte }) {
      if (f) fond(c, 'mot', t)
      const o = k(t, [0.06, 0], [0.2, 1], [0.9, 1], [1, 0]), v = k(t, [0.18, 0], [0.42, 1], [0.86, 1], [0.95, 0]), y = 408, l = 860, x0 = 40
      cuit(c, 'enveloppe', x0, y, l, 240, (c) => ombre(c, 'rgba(27,101,156,0.26)', 24, 8, () => {
        c.fillStyle = '#7DB4DE'
        c.beginPath()
        c.roundRect(x0, y, l, 300, 30)
        c.fill()
      }))
      const rabat = (h: number, coul: string) => {
        c.fillStyle = coul
        c.beginPath()
        c.moveTo(x0 + 10, y + 12)
        c.quadraticCurveTo(410, y + h, 470, y + h * 1.06)
        c.quadraticCurveTo(530, y + h, x0 + l - 10, y + 12)
        c.closePath()
        c.fill()
      }
      if (o > 0.5) rabat(-330 * (o * 2 - 1), '#8FC1E8')
      // la lettre monte, et celui qui l'envoie avec elle
      c.save()
      c.beginPath()
      c.rect(0, -200, LARGE, y + 390)
      c.clip()
      c.translate(0, 420 * (1 - v) + 3 * onde(t, 4) * v)
      feuille(c, 470, 258, 660, 420)
      if (texte) ecrire(c, j.mot, this.texte!, 66, '#3B3350')
      porteur(c, j.de, 262, 272)
      c.restore()
      cuit(c, 'rabat', x0, y, l, 260, (c) => ombre(c, 'rgba(27,101,156,0.3)', 18, -4, () => {
        c.fillStyle = '#A9D3F2'
        c.beginPath()
        c.moveTo(x0, y + 40)
        c.quadraticCurveTo(470, y + 104, x0 + l, y + 40)
        c.lineTo(x0 + l, HAUT + 40)
        c.lineTo(x0, HAUT + 40)
        c.fill()
      }))
      if (o <= 0.5) rabat(170 * (1 - o * 2), '#BFE0F7')
      coeur(c, 470, y + 140, 100 * battement(t, 4))
    },
  },
]

export const SCENES: Record<ThoughtKind, Scene[]> = { calin: CALINS, bisou: BISOUS, coeur: COEURS, courage: COURAGES, mot: MOTS }

/** Tout ce qu'il faut pour jouer cette scène ; null : un des deux n'a pas de poses. */
export async function preparer(geste: ThoughtKind, n: number, de: Qui, a: Qui): Promise<Pick<Jeu, 'de' | 'a'> | null> {
  const [x, y] = [await acteur(de), await acteur(a)]
  if (!x || !y) return null
  for (const o of ['picto-coeur', 'geste-bisou', 'picto-etoile', 'geste-coeur']) if (!IMG[o]) IMG[o] = (await charger(`./art/${o}.webp`)) as (typeof IMG)[string]
  if (geste === 'courage' || geste === 'mot') {
    await x.tient()
    await Promise.all([700, 800].map((p) => document.fonts.load(police(40, p), 'Éàç'))).catch(() => undefined)
  }
  // tout ce dont elle aura besoin se dessine une fois hors de l'écran : elle commence sans à-coup
  const c = crayon(toile(94, 61)), s = SCENES[geste][n]
  c.scale(0.1, 0.1)
  for (let i = 0; i < 12; i++) s.dessiner(c, { de: x, a: y, mot: '', prenom: '' }, { t: i / 12, fond: false, texte: false })
  return { de: x, a: y }
}

/** L'instant de la scène, `ms` millisecondes après son début. */
export function instant({ duree, boucle }: Pick<Scene, 'duree' | 'boucle'>, ms: number): number {
  const t = ms / duree
  return !boucle ? t % 1 : t < boucle[1] ? t : boucle[0] + ((t - boucle[0]) % (boucle[1] - boucle[0]))
}

/** Dessiner la scène à l'instant t (0 à 1) dans une toile de `LARGE` × `HAUT` points de dessin. */
export function jouer(c: C, geste: ThoughtKind, n: number, j: Jeu, t: number, o: { fond?: boolean; texte?: boolean } = {}) {
  SCENES[geste][n].dessiner(c, j, { t: ((t % 1) + 1) % 1, fond: o.fond ?? true, texte: o.texte ?? true })
}

/** L'image du widget et de l'île : la scène à son meilleur moment, sans son fond ni son texte (ils les dessinent). */
export async function imageScene(geste: ThoughtKind, n: number, de: Qui, a: Qui, l = 600): Promise<string | null> {
  const j = await preparer(geste, n, de, a)
  if (!j) return null
  const t = toile(l, (l * HAUT) / LARGE), c = crayon(t)
  c.scale(l / LARGE, l / LARGE)
  jouer(c, geste, n, { ...j, mot: '', prenom: '' }, SCENES[geste][n].fixe, { fond: false, texte: false })
  return t.toDataURL('image/png')
}

// ───────── la famille fait coucou (le widget « Notre maison ») ─────────

/** Le cadre d'un proche qui fait coucou : la hauteur et l'échelle de son personnage en pied (lib/widgets.tsx, 180 × 264), en plus
 *  large, pour son bras. */
export const COUCOU = { l: 300, h: 264 }
/** Son bras levé, coude plié, et son avant-bras droit vers le ciel : le widget le balance autour du coude. */
const SALUE: Angle = [66, 1, 82, 1]
export type Salut = { /** lui, sans l'avant-bras qui salue */ corps: string; /** l'avant-bras et la main, à leur place */ main: string; /** son coude, en part du cadre */ coude: [number, number] }
/** `echelle` : sa taille parmi la famille (un enfant est plus petit) ; null : un personnage d'avant, qui n'a pas de poses. */
export async function imageCoucou(qui: Qui, echelle: number): Promise<Salut | null> {
  const q = await acteur(qui)
  if (!q?.d) return null
  const e = (0.3 * echelle), a = installer(q.f, 0, 0, 0, e)
  // ses pieds en bas du cadre, son corps au milieu (installer place son menton : on remonte de là)
  const X = COUCOU.l / 2 + (a.pivot[0] - q.f.t.width / 2) * e, Y = COUCOU.h - (q.f.t.height - a.pivot[1]) * e
  const p: Pose = { x: X, y: Y - (1 - e) * 230 - 190 * e, e: e / q.taille, v: 'joie', tete: 4 }
  const dessin = (faire: (c: C) => void) => {
    const t = toile(COUCOU.l, COUCOU.h), c = crayon(t)
    dansSonCorps(c, q, p, () => faire(c))
    return t.toDataURL('image/png')
  }
  const jambes = menage((garder) => garder(morceaux(q.f, q.m, ['jambeG', 'jambeD', 'bassin'])))
  const b = q.d, h = HAUSSE(SALUE[0]), r = rad(-SALUE[0]), dx = (b.coude[0] - b.epaule[0]) * 1.04, dy = (b.coude[1] - b.epaule[1]) * 1.04
  const coude = ou(q, p, [b.epaule[0] - 7 * h + dx * Math.cos(r) - dy * Math.sin(r), b.epaule[1] - 13 * h + dx * Math.sin(r) + dy * Math.cos(r)])
  const [x, y] = q.cou
  const aLaTete = (c: C, im: Morceau) => {
    c.save()
    c.translate(x, y)
    c.rotate(rad(p.tete ?? 0))
    c.translate(-x, -y)
    poser(c, im)
    c.restore()
  }
  const corps = dessin((c) => {
    c.drawImage(jambes, 0, 0)
    if (q.fond) aLaTete(c, q.fond)
    bras(c, q, 'd', SALUE, 'tout', false, true)
    poser(c, q.corps)
    bras(c, q, 'g', [0, 1])
    if (q.echarpe) poser(c, q.echarpe)
    aLaTete(c, q.tete('joie'))
    // (devant ses cheveux longs : derrière, on ne voyait plus que l'avant-bras, tout seul)
    bras(c, q, 'd', SALUE, 'fondu', false, true)
  })
  const main = dessin((c) => bras(c, q, 'd', SALUE, 'avant', false))
  jambes.width = jambes.height = 0
  return { corps, main, coude: [coude[0] / COUCOU.l, coude[1] / COUCOU.h] }
}
