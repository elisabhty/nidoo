// Les marionnettes : chaque proche, avec sa tenue, en membres prêts à bouger (découpe : membres.ts ; gestes :
// gestesPersos.ts ; à l'écran : components/PersoVivant.tsx).
//
// Le calcul se fait une fois par tenue, en tâche de fond, puis les membres sont gardés sur l'appareil avec les tenues déjà
// habillées (tenuesGardees.ts) : aux lancements suivants, ils sont prêts tout de suite.

import { CORPS } from './corps'
import { calquesDe, cleHabille, composer, enImage, pliDe, porteDe, poignetHabille, poseDe, toile, tour, type Calques } from './habille'
import { type Look } from './look'
import { MAINS } from './mains'
import { demembrer, LH, LW, type Entree, type Membres, type NomMembre, type Pixels } from './membres'
import { menton, persoOf, type Perso } from './persos'
import { TENUES } from './tenues'
import { garderTenue, lireTenueAvec } from './tenuesGardees'
import { VISAGES } from './visages'

/** Un membre dans la planche : son rectangle, sa place dans la toile et son point de rotation (fractions de 300x440). */
export type Piece = { sx: number; sy: number; sw: number; sh: number; l: number; t: number; w: number; h: number; px: number; py: number }
export type Marionnette = { planche: CanvasImageSource; pieces: Partial<Record<NomMembre, Piece>> }

/** À changer quand la découpe change : les membres gardés sur l'appareil sont refaits. */
const VERSION = 'm3'
/** Les zones du masque des figurines (voir hd_personnages.py) : les jambes nues, les chaussures. */
const Z_JAMBES = 30
/** Les bas (et robes) à jambes : chaque jambe part avec le tissu qui la couvre. */
const A_JAMBES = ['jean', 'tonneau', 'cotele', 'tailleur']

const toutDeSuite = <T>(f: () => Promise<T>) => f()
const souffler = () => new Promise<void>((ok) => setTimeout(ok, 0))
const vide = () => new Uint8ClampedArray(LW * LH * 4) as Pixels

/** Des jambes nues continuent un peu sous la jupe : elles peuvent se lever et s'écarter sans qu'un jour s'ouvre. */
function sousLaJupe(d: Pixels, haut: number) {
  const fin = Math.min(LH - 60, haut + 70)
  const debut = new Int16Array(LW).fill(fin)
  for (let x = 1; x < LW - 1; x++) {
    let y0 = Math.max(0, haut - 8)
    while (y0 < fin && d[(y0 * LW + x) * 4 + 3] < 230) y0++
    debut[x] = y0
  }
  // (l'ourlet s'arrondit un peu d'un côté à l'autre ; ce qui commence bien plus bas, c'est le bord d'une chaussure ou d'une
  // chaussette plus large que la cheville : le prolonger dressait un piquet de chaque côté)
  const bas = Math.min(...debut) + 18
  for (let x = 1; x < LW - 1; x++) {
    let y0 = debut[x]
    if (y0 >= fin || y0 > bas) continue
    y0 += 2
    for (let t = 1; t <= 46; t++) {
      const y = y0 - t, i = (y * LW + x) * 4, m = ((y0 + (t % 40)) * LW + x) * 4
      if (y < 0 || d[m + 3] < 230) break
      d[i] = d[m] * 0.9
      d[i + 1] = d[m + 1] * 0.88
      d[i + 2] = d[m + 2] * 0.87
      d[i + 3] = 255
    }
  }
}

/** Un bas a-t-il deux jambes ? Dans son dernier tiers, un pantalon s'ouvre (ou se plie) au milieu, une jupe non. */
function deuxJambes(bas: Pixels, mil: number): boolean {
  let y0 = -1, y1 = -1
  for (let y = 0; y < LH; y++) if (bas[(y * LW + mil - 26) * 4 + 3] > 140 || bas[(y * LW + mil + 26) * 4 + 3] > 140) { if (y0 < 0) y0 = y; y1 = y }
  if (y0 < 0) return true
  let n = 0, t = 0
  for (let y = Math.round(y1 - (y1 - y0) * 0.36); y < y1 - 8; y++) {
    t++
    const l = (x: number) => { const i = (y * LW + x) * 4; return bas[i + 3] < 120 ? -1 : 0.3 * bas[i] + 0.59 * bas[i + 1] + 0.11 * bas[i + 2] }
    let creux = false
    for (let x = mil - 10; x <= mil + 10 && !creux; x++) {
      const c = l(x), a = (l(x - 13) + l(x - 11) + l(x + 11) + l(x + 13)) / 4
      if (c < 0 || c < a * 0.84 - 2) creux = true
    }
    if (creux) n++
  }
  return n > t * 0.55
}

/** Sa tête sans sa tresse posée devant l'épaule (`B` du masque, de 1 à 9), pour l'ombre qu'elle fait sur l'habit : la tresse suit la
 *  tête, et son ombre restait dessinée sur la manche, bras levé. */
function sansTresse(tete: Pixels, m: Pixels, p: Perso): Pixels {
  if (p.b) return tete
  const sous = Math.round(menton(p) * LH + 4) * LW
  let o: Pixels | null = null
  for (let k = 0; k < LW * LH; k++) {
    if (m[k * 4 + 1] <= 90 || !m[k * 4 + 2] || m[k * 4 + 2] > 9) continue
    o ??= tete.slice() as Pixels
    o[k * 4 + 3] = 0
  }
  return o ? (o.fill(0, sous * 4), o) : tete
}

/** Ce dont la découpe a besoin, tiré des calques de sa tenue. */
export function entreeDe(p: Perso, look: Look, c: Calques): Entree {
  const h = porteDe(look)
  const q = poseDe(p)
  const M = MAINS[p.id], C = CORPS[p.id], v = VISAGES[p.id]
  const { masque } = c
  // ses jambes nues : leur zone, ou de la peau bien plus bas que ses mains
  const sousMains = Math.round((Math.max(M[1], M[3]) + (M[4] * 2.4 * LW) / LH) * LH) * LW
  const estJambe = (k: number) => Math.abs(masque[k * 4 + 2] - Z_JAMBES) < 5 || (k > sousMains && masque[k * 4] > 128)

  // ───── le dessous : jambes, chaussures, pantalon ; une jupe reste avec le buste
  const dessous = vide()
  let jupe: Pixels | null = null, jambesNues: number | null = null
  const ombreHaut = c.mien.haut && c.mien.bas ? 0 : 0.34
  if (c.jambes) composer(dessous, c.jambes)
  if (!c.bottesDevant) composer(dessous, c.pieds, c.jambes ? { dy: 2, r: 6, force: 0.25 } : undefined)
  if (c.bas && c.mien.bas) {
    let nues = 0
    for (let k = 0; k < LW * LH; k++) if (estJambe(k) && c.bas[k * 4 + 3] > 128) nues++
    if (nues > 2500) {
      // sa jupe, sa robe ou son short à elle : les jambes d'un côté, l'étoffe de l'autre
      const jambes = c.bas.slice() as Pixels, etoffe = c.bas.slice() as Pixels
      let y0 = LH
      for (let k = 0; k < LW * LH && y0 === LH; k++) if (estJambe(k) && jambes[k * 4 + 3] > 200) y0 = (k / LW) | 0
      for (let k = 0; k < LW * LH; k++) {
        // sous l'ourlet, tout est à la jambe : une chaussette, un genou qu'on n'avait pas reconnu
        if (estJambe(k) || k > (y0 + 34) * LW) etoffe[k * 4 + 3] = 0
        else jambes[k * 4 + 3] = 0
      }
      sousLaJupe(jambes, y0)
      jambesNues = y0 - 6
      const d2 = vide()
      composer(d2, jambes)
      composer(d2, dessous)
      dessous.set(d2)
      jupe = etoffe
    } else if (!deuxJambes(c.bas, Math.round(q.px * LW))) {
      // une jupe longue : seuls ses pieds dépassent
      let y0 = 0
      while (y0 < LH && !(dessous[(y0 * LW + Math.round((C[0] * LW))) * 4 + 3] > 200)) y0++
      sousLaJupe(dessous, y0)
      jambesNues = y0 - 6
      jupe = c.bas.slice() as Pixels
    } else composer(dessous, c.bas)
  } else if (c.bas) {
    if (A_JAMBES.includes(h.bas)) composer(dessous, c.bas, { dy: 5, r: 8, force: 0.3 })
    else {
      jupe = c.bas
      composer(dessous, c.bas, { dy: 5, r: 8, force: 0.3 }, true)
    }
  }
  if (c.bottesDevant) composer(dessous, c.pieds, c.mien.pieds ? undefined : { dy: -2, r: 6, force: 0.3 })
  if (!c.mien.bas && !A_JAMBES.includes(h.bas) && h.robe !== 'salopette') {
    // sous une jupe ou une robe de la boutique, les jambes commencent bien plus haut que l'ourlet
    const o = h.robe ? c.haut : c.bas!
    let y = LH - 1
    const mil = Math.round(q.px * LW)
    while (y > 0 && o[(y * LW + mil) * 4 + 3] < 128) y--
    jambesNues = Math.min(y - 8, Math.round(0.86 * LH))
  }
  // l'ombre de ce qu'il porte en haut, sur le bas
  const ombres: [Pixels, { dy: number; r: number; force: number }][] = [[c.haut, { dy: 6, r: 10, force: ombreHaut }]]
  if (c.veste) ombres.push([c.veste, { dy: 5, r: 10, force: 0.36 }])
  for (const [d, o] of ombres) {
    if (!o.force) continue
    composer(dessous, d, o, true)
    if (jupe) composer(jupe, d, o, true)
  }

  // ───── le dessus : son haut, sa veste ; l'ombre de l'écharpe et de la tête sur eux
  const dessus = vide()
  composer(dessus, c.haut)
  if (c.veste) composer(dessus, c.veste, { dy: 5, r: 10, force: 0.36 })
  if (c.cou) composer(dessus, c.cou, { dy: 6, r: 10, force: 0.36 }, true)
  const tete = c.ombreTete ? sansTresse(c.tete, masque, p) : c.tete
  if (c.ombreTete) for (const d of [dessus, c.cou]) if (d) composer(d, tete, { dy: 7, r: 12, force: c.ombreTete }, true)

  // ───── les repères
  const ph = poignetHabille(p, look)
  const cx = q.cx
  const poignets: Entree['poignets'] = ph
    ? [[ph[0] * LW, ph[1] * LH, ph[2] * LW], [(2 * cx - ph[0]) * LW, ph[1] * LH, ph[2] * LW]]
    : [[M[0] * LW, M[1] * LH, M[4] * LW], [M[2] * LW, M[3] * LH, M[4] * LW]]
  const couvre = h.veste || h.robe || h.haut
  const pg = couvre ? pliDe(q, couvre, 0) : null, pd = couvre ? pliDe(q, couvre, 1) : null
  const plis: Entree['plis'] = pg && pd ? [pg, pd] : null
  const peauV = c.peauVeste
  const avecVeste = c.veste
  return {
    fond: c.fond,
    dessous,
    jupe,
    dessus,
    echarpe: c.cou,
    tete: c.tete,
    peau: peauV && avecVeste ? (k) => (avecVeste[k * 4 + 3] > 60 ? peauV(k) : c.peauHaut(k)) : c.peauHaut,
    poignets,
    plis,
    combinaison: h.robe === 'salopette',
    unTenant: !!h.robe || (c.mien.haut && c.mien.bas && !h.veste),
    menton: menton(p) * LH,
    milieu: q.px * LW,
    hanches: C[7] * LH,
    jambesNues,
    yeux: v ? [v.e[0] * LW, v.e[1] * LH, v.e[2] * LW, v.e[3] * LH, v.e[4] * LW] : null,
    visage: (k) => masque[k * 4] > 128,
    lunettes: !!p.l,
  }
}

/** Ranger les membres sur une seule planche (par étagères), à l'échelle demandée. */
function ranger(m: Membres, e: number): { cv: HTMLCanvasElement; pieces: Marionnette['pieces'] } {
  const noms = (Object.keys(m) as NomMembre[]).sort((a, b) => m[b]!.h - m[a]!.h)
  const L = Math.round(1100 * e), G = 4
  let x = G, y = G, haut = 0
  const pieces: Marionnette['pieces'] = {}
  for (const n of noms) {
    const q = m[n]!
    const w = Math.max(1, Math.round(q.w * e)), h = Math.max(1, Math.round(q.h * e))
    if (x + w + G > L) (x = G), (y += haut + G), (haut = 0)
    pieces[n] = { sx: x, sy: y, sw: w, sh: h, l: q.x / LW, t: q.y / LH, w: q.w / LW, h: q.h / LH, px: q.px / LW, py: q.py / LH }
    x += w + G
    haut = Math.max(haut, h)
  }
  const { cv, ctx } = toile(L, y + haut + G)
  ctx.imageSmoothingQuality = 'high'
  for (const n of noms) {
    const q = m[n]!, r = pieces[n]!
    const { cv: t, ctx: c } = toile(q.w, q.h)
    const id = c.createImageData(q.w, q.h)
    id.data.set(q.d)
    c.putImageData(id, 0, 0)
    ctx.drawImage(t, r.sx, r.sy, r.sw, r.sh)
  }
  return { cv, pieces }
}

/** En mémoire : la famille au jardin, et les dernières essayées en grand (une planche pèse quelques mégaoctets). */
const faites = new Map<string, Marionnette>()
const retenir = (cle: string, m: Marionnette, echelle: number) => {
  faites.set(cle, m)
  const pareilles = [...faites.keys()].filter((k) => k.startsWith(`${VERSION}/${echelle}/`))
  for (const k of pareilles.slice(0, Math.max(0, pareilles.length - (echelle === 1 ? 5 : 24)))) {
    faites.delete(k)
    encours.delete(k)
  }
}
const encours = new Map<string, Promise<Marionnette>>()
const cleDe = (look: Look, e: number) => `${VERSION}/${e}/${cleHabille(look) || persoOf(look).id}${persoOf(look).id === 'fi7' ? '/bras' : ''}`

/** `echelle` : 0.5 pour le jardin (300x440), 1 pour une page où il est en grand. */
export const marionnettePrete = (look: Look, echelle = 0.5) => faites.get(cleDe(look, echelle))

/** L'atelier, quand il est ouvert (atelier.ts) : il découpe à côté de l'écran, qui reste libre. */
export const decoupe: { faire?: (look: Look, echelle: number) => Promise<Marionnette> } = {}
/** Découper sa figurine, et la garder sur l'appareil (en grand, elle ne sert que le temps d'un essayage : on ne la garde pas). */
export async function decouper(look: Look, echelle: number) {
  const p = persoOf(look)
  const { cv, pieces } = ranger(await demembrer(entreeDe(p, look, await calquesDe(p, look)), souffler), echelle)
  const rangee = echelle === 1 ? null : enImage(cv).then((b) => b && garderTenue(cleDe(look, echelle), b, JSON.stringify(pieces)))
  return { cv, pieces, rangee }
}

export function marionnetteDe(look: Look, echelle = 0.5): Promise<Marionnette> {
  const cle = cleDe(look, echelle)
  const deja = encours.get(cle)
  if (deja) return deja
  const job = (async () => {
    const garde = echelle === 1 ? null : await lireTenueAvec(cle)
    if (garde?.plus) {
      try {
        const im = new Image()
        im.src = garde.url
        await im.decode()
        URL.revokeObjectURL(garde.url)
        const m = { planche: im, pieces: JSON.parse(garde.plus) as Marionnette['pieces'] }
        retenir(cle, m, echelle)
        return m
      } catch {
        /* illisible : on la refait */
      }
    }
    // en grand, il est sous nos yeux dans la cabine : il n'attend pas derrière les dix looks de la collection
    const m = (await decoupe.faire?.(look, echelle).catch(() => null)) ?? (await (echelle === 1 ? toutDeSuite : tour)(async () => {
      const { cv, pieces } = await decouper(look, echelle)
      return { planche: cv, pieces }
    }))
    retenir(cle, m, echelle)
    return m
  })()
  encours.set(cle, job)
  job.catch(() => encours.delete(cle))
  return job
}
