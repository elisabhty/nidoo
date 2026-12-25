// Découper une figurine en membres (Elisa, 25 déc. 2026 : « faire bouger les animaux, les personnages »).
//
// Une figurine est une image fixe : elle glissait et se penchait d'un bloc. On la découpe maintenant comme une poupée de
// feutrine à jointures — la tête, le buste, les deux bras, le bassin, les deux jambes — d'après ses calques habillés
// (habille.ts, `calquesDe`), donc avec les vêtements qu'elle porte vraiment, quels qu'ils soient. Rien n'est redessiné ni
// téléchargé en plus : au repos, les membres remis en place redonnent la figurine, au pixel près.
//
// La coupe d'un bras suit le pli sombre entre la manche et le corps (le chemin le plus sombre, de l'aisselle au poignet),
// puis le tour de la main. Chaque jointure est un disque partagé par les deux morceaux : le bras peut tourner jusqu'en
// haut sans jamais ouvrir de trou à l'épaule. Aucun accès à la page ici : que des calculs (tests/membres.test.mjs).

export const LW = 600, LH = 880

export type Pixels = Uint8ClampedArray
/** Un morceau : son image (rognée), sa place dans la toile 600x880 et le point autour duquel il tourne. */
export type Membre = { x: number; y: number; w: number; h: number; d: Pixels; px: number; py: number }
export type NomMembre = 'fond' | 'jambeG' | 'jambeD' | 'bassin' | 'buste' | 'brasG' | 'brasD' | 'echarpe' | 'tete' | 'dort' | 'rit'
export type Membres = Partial<Record<NomMembre, Membre>>

export type Entree = {
  /** ses cheveux derrière les épaules (null : ceux que son haut porte encore) */
  fond: Pixels | null
  /** jambes, chaussures et pantalon, déjà assemblés */
  dessous: Pixels
  /** une jupe, qui reste avec le buste (null : pas de jupe) */
  jupe: Pixels | null
  /** son haut et sa veste, déjà assemblés, bras et mains compris */
  dessus: Pixels
  /** son écharpe : elle passe par-dessus les épaules, elle ne part pas avec les bras */
  echarpe: Pixels | null
  tete: Pixels
  /** où est la peau de ses mains, dans `dessus` */
  peau: (k: number) => boolean
  /** où sont ses cheveux, dans `dessus` (des restes derrière les épaules) */
  cheveux: (k: number) => boolean
  /** les poignets, à gauche et à droite de l'image : x, y et largeur d'une main (pixels) */
  poignets: [[number, number, number], [number, number, number]]
  /** le pli entre chaque manche et le corps, quand on le connaît (un haut de la boutique) : x à la hauteur y */
  plis: [(y: number) => number, (y: number) => number] | null
  /** une salopette : ses jambes sont dans `dessus` */
  combinaison: boolean
  /** le menton, le milieu des pieds, la hauteur des hanches, l'ourlet du haut (pixels) */
  menton: number
  milieu: number
  hanches: number
  /** le haut des jambes nues sous une robe ou une jupe d'origine (null : un pantalon) */
  jambesNues: number | null
  /** ses yeux : x, y à gauche, x, y à droite, rayon (pixels) ; la peau tout autour */
  yeux: [number, number, number, number, number] | null
  visage: (k: number) => boolean
  /** des lunettes dessinées sur elle : la paupière reste dans le verre */
  lunettes: boolean
}

const borne = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v)
const doux = (t: number) => t * t * (3 - 2 * t)
const lum = (d: Pixels, i: number) => 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]

/** Le chemin le plus sombre de la ligne y0 à la ligne y1, près de `ligne(y)` (à `large` pixels au plus). Un vide (le jour
 *  entre deux membres) ou le bord de la peau l'attirent encore plus. Rend x pour chaque ligne. */
export function pli(d: Pixels, y0: number, y1: number, ligne: (y: number) => number, large: number, o: { peau?: (k: number) => boolean; sens?: 1 | -1 } = {}): Float32Array {
  const n = y1 - y0 + 1, m = 2 * large + 1
  const cout = new Float32Array(n * m), vient = new Int8Array(n * m)
  const sens = o.sens ?? 1
  const l = new Float32Array(m + 24)
  for (let j = 0; j < n; j++) {
    const y = y0 + j, c = Math.round(ligne(y))
    // la clarté de la ligne, un peu lissée
    for (let i = 0; i < m + 24; i++) {
      const x = borne(c - large - 12 + i, 1, LW - 2), k = (y * LW + x) * 4
      l[i] = d[k + 3] < 90 ? -1 : (lum(d, k - 4) + 2 * lum(d, k) + lum(d, k + 4)) / 4
    }
    for (let i = 0; i < m; i++) {
      const x = borne(c - large + i, 1, LW - 2), k = y * LW + x
      let e: number
      if (l[i + 12] < 0) e = -2.2
      else {
        let s = 0, q = 0
        for (let t = i + 2; t <= i + 22; t++) if (l[t] >= 0) { s += l[t]; q++ }
        e = borne((l[i + 12] - s / Math.max(1, q)) / 9, -2, 1)
      }
      if (o.peau) {
        // dans la peau du bras : jamais ; juste au bord, du côté du corps : exactement là
        const ici = o.peau(k)
        if (ici) e = 1.6
        else if (o.peau(k - sens) || o.peau(k - 2 * sens)) e = -2.6
      }
      e += 0.0016 * (i - large) ** 2
      let best = 1e9, v = 0
      if (j) {
        const c0 = Math.round(ligne(y - 1))
        for (let t = -2; t <= 2; t++) {
          const i0 = i + (c - c0) + t
          if (i0 < 0 || i0 >= m) continue
          const p = cout[(j - 1) * m + i0] + 0.22 * Math.abs(t)
          if (p < best) { best = p; v = t }
        }
        if (best > 1e8) { best = cout[(j - 1) * m + borne(i, 0, m - 1)] + 2; v = 0 }
      } else best = 0
      cout[j * m + i] = best + e
      vient[j * m + i] = v
    }
  }
  let i = 0
  for (let t = 1; t < m; t++) if (cout[(n - 1) * m + t] < cout[(n - 1) * m + i]) i = t
  const r = new Float32Array(n)
  for (let j = n - 1; j >= 0; j--) {
    const c = Math.round(ligne(y0 + j))
    r[j] = c - large + i
    if (j) i = borne(i + (c - Math.round(ligne(y0 + j - 1))) + vient[j * m + i], 0, m - 1)
  }
  // adouci : une coupe aux ciseaux, pas un escalier
  const s = new Float32Array(n)
  for (let j = 0; j < n; j++) {
    let a = 0, b = 0
    for (let t = -4; t <= 4; t++) if (j + t >= 0 && j + t < n) { a += r[j + t]; b++ }
    s[j] = a / b
  }
  return s
}

/** Rogner un calque à ce qu'il montre. */
export function rogner(d: Pixels, px: number, py: number): Membre | undefined {
  let x0 = LW, y0 = LH, x1 = -1, y1 = -1
  for (let y = 0; y < LH; y++)
    for (let x = 0; x < LW; x++)
      if (d[(y * LW + x) * 4 + 3] > 6) {
        if (x < x0) x0 = x
        if (x > x1) x1 = x
        if (y < y0) y0 = y
        if (y > y1) y1 = y
      }
  if (x1 < 0) return undefined
  // un pixel vide tout autour : le bord reste doux quand le membre tourne
  x0 = Math.max(0, x0 - 2); y0 = Math.max(0, y0 - 2); x1 = Math.min(LW - 1, x1 + 2); y1 = Math.min(LH - 1, y1 + 2)
  const w = x1 - x0 + 1, h = y1 - y0 + 1
  const o = new Uint8ClampedArray(w * h * 4)
  for (let y = 0; y < h; y++) o.set(d.subarray(((y0 + y) * LW + x0) * 4, ((y0 + y) * LW + x0 + w) * 4), y * w * 4)
  return { x: x0, y: y0, w, h, d: o, px, py }
}

type Bras = { bras: Pixels; px: number; py: number; /** la largeur de la manche */ w: number; /** le bas de la main */ bas: number; aisselle: number }

/** Couper un bras (`cote` : -1 à gauche de l'image, 1 à droite). `d` perd son bras ; ce qui était caché derrière la main
 *  (le bas d'une robe, d'un manteau) est comblé avec l'étoffe d'à côté. */
function couperBras(d: Pixels, e: Entree, cote: -1 | 1): Bras | null {
  const [wx0, wy0, hw] = e.poignets[cote < 0 ? 0 : 1]
  // tout se calcule comme si le bras était à gauche
  const X = (x: number) => (cote < 0 ? x : LW - 1 - x)
  const K = (x: number, y: number) => y * LW + X(x)
  const wx = X(wx0), wy = Math.round(wy0)
  const long = wy - e.menton
  if (long < 80) return null
  const yA = Math.round(e.menton + 0.44 * long)
  const pk = (x: number, y: number) => x >= 0 && x < LW && e.peau(K(x, y)) && d[K(x, y) * 4 + 3] > 60
  const plein = (x: number, y: number) => d[K(x, y) * 4 + 3] > 140
  /** le premier pixel plein depuis le dehors */
  const dehors = (y: number) => {
    for (let x = 2; x < LW * 0.6; x++) if (plein(x, y) && plein(x + 1, y) && plein(x + 3, y)) return x
    return -1
  }

  // 1. le pli, de l'aisselle au poignet : dans un repère miroir pour le bras droit, d'où `ligne` et `sens`
  const interieur = wx + hw * 0.62
  const ligne = (y: number) => X(interieur + (wy - y) * 0.075)
  const connu = e.plis?.[cote < 0 ? 0 : 1]
  const s0 = connu ? null : pli(d, yA, wy, ligne, 27, { peau: e.peau, sens: cote < 0 ? 1 : -1 })
  const couture = (y: number) => X(connu ? connu(borne(y, yA, wy)) : s0![borne(Math.round(y) - yA, 0, s0!.length - 1)])

  // 2. l'épaule : au bout de l'axe du bras, un disque de la largeur de la manche
  const larg: number[] = [], mil: [number, number][] = []
  for (let y = yA + 6; y < yA + 0.45 * (wy - yA); y += 3) {
    const a = dehors(y)
    if (a < 0) continue
    const l = couture(y) - a
    if (l < 14 || l > 130) continue
    larg.push(l)
    mil.push([y, (a + couture(y)) / 2])
  }
  if (larg.length < 5) return null
  const w = [...larg].sort((a, b) => a - b)[larg.length >> 1]
  // la pente de l'axe du bras (moindres carrés)
  const my = mil.reduce((t, v) => t + v[0], 0) / mil.length, mx = mil.reduce((t, v) => t + v[1], 0) / mil.length
  const pente = borne(mil.reduce((t, v) => t + (v[0] - my) * (v[1] - mx), 0) / Math.max(1, mil.reduce((t, v) => t + (v[0] - my) ** 2, 0)), -0.45, 0.1)
  const r = w * 0.5
  const sy = yA - r * 1.3
  const bordEpaule = dehors(Math.round(sy))
  const sx = Math.max(mx + (sy - my) * pente, (bordEpaule < 0 ? 0 : bordEpaule) + r * 0.82)
  // sans son bras, le corps garde une épaule : du bord de la manche au pli, en biais, un peu sous l'aisselle
  const yE = Math.min(wy - 4, Math.round(yA + r * 0.9))
  const emmanchure = (y: number) => {
    const a = (bordEpaule < 0 ? sx - r : bordEpaule) + 1
    return a + (couture(yE) - 3 - a) * borne((y - sy) / (yE - sy), 0, 1) ** 1.15
  }

  // 3. la main : la peau d'un seul tenant autour du poignet, sous la manche
  const main = new Uint8Array(LW * LH)
  const file: number[] = []
  const x0 = Math.round(wx - hw * 1.25), x1 = Math.round(wx + hw * 1.15), yb = Math.min(LH - 2, Math.round(wy + hw * 1.9))
  for (let y = wy - 4; y < wy + hw * 0.8; y++) for (let x = Math.round(wx - hw * 0.3); x < wx + hw * 0.3; x++) if (pk(x, y) && !main[y * LW + x]) { main[y * LW + x] = 1; file.push(x, y) }
  let bas = wy
  while (file.length) {
    const y = file.pop()!, x = file.pop()!
    if (y > bas) bas = y
    for (const [a, b] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]] as const)
      if (a > x0 && a < x1 && b > wy - 10 && b < yb && !main[b * LW + a] && pk(a, b)) { main[b * LW + a] = 1; file.push(a, b) }
  }
  /** la main, ses bords compris (2 pixels) : 0 à 1 */
  const surMain = (x: number, y: number) => {
    let n = 0
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (main[(y + j) * LW + x + i]) n++
    return n ? borne(n / 6, 0, 1) : 0
  }

  // 4. la coupe
  const avant = d.slice()
  const bras = new Uint8ClampedArray(LW * LH * 4)
  const xMax = Math.round(Math.max(sx + r, interieur + 46))
  const reste = new Map<number, number>()
  for (let y = Math.max(2, Math.round(sy - r - 2)); y <= Math.min(LH - 3, bas + 3); y++) {
    const cs = y >= yA ? couture(y) : 0
    for (let x = 1; x <= xMax; x++) {
      const i = K(x, y) * 4
      if (!d[i + 3]) continue
      const dist = Math.hypot(x - sx, y - sy)
      // ce qui part avec le bras
      let a: number
      if (y > wy) a = Math.max(surMain(x, y), y < wy + 6 ? borne(couture(wy) - x + 0.5, 0, 1) : 0)
      else if (y >= yA) a = borne(cs - x + 0.5, 0, 1)
      else if (y >= sy) a = borne(sx + (couture(yA) - sx) * ((y - sy) / Math.max(1, yA - sy)) ** 0.6 * 1 - x + r * (1 - (y - sy) / Math.max(1, yA - sy)) + 0.5, 0, 1)
      else a = 0
      // l'épaule : le disque, fondu sur son bord du côté du corps
      const cap = borne((r - dist) / 3.5, 0, 1)
      const b = Math.max(a, y < yA ? cap : 0)
      if (b > 0) {
        bras[i] = d[i]
        bras[i + 1] = d[i + 1]
        bras[i + 2] = d[i + 2]
        bras[i + 3] = d[i + 3] * b
      }
      // ce qui reste au corps : tout, moins le bras ; il garde trois pixels sous la couture, et son épaule
      let q = 1
      if (y > wy) q = 1 - a
      else if (y > yE) q = 1 - borne(cs - 3 - x + 0.5, 0, 1)
      else if (y >= sy) q = 1 - borne(emmanchure(y) - x + 0.5, 0, 1)
      if (q < 1) reste.set(i, d[i + 3] * q)
    }
  }
  // un bras plus large que lui-même, ou en deux morceaux (une tresse, une cape l'a mêlé au corps) : il reste avec le corps
  let faux = 0, lignes = 0
  for (let y = Math.round(yA); y < wy; y += 2) {
    let a = -1, b = -1, n = 0
    for (let x = 0; x <= xMax; x++) if (bras[K(x, y) * 4 + 3] > 120) { if (a < 0) a = x; b = x; n++ }
    lignes++
    if (a < 0 || b - a + 1 > w * 1.42 || n < (b - a + 1) * 0.9 || n < w * 0.5) faux++
  }
  if (!connu && faux > lignes * 0.12) {
    d.set(avant)
    return null
  }
  for (const [i, a] of reste) d[i + 3] = a

  // 5. derrière la main : l'habit qui continue dessous (robe, manteau, tunique) retrouve son bord
  const y1 = Math.round(wy - hw * 0.35), y2 = bas + 5
  const b2 = y2 < LH - 1 ? dehors(y2) : -1
  if (b2 >= 0 && b2 < interieur + hw * 0.5) {
    const b1 = couture(y1) - 2
    for (let y = y1; y < y2; y++) {
      const bord = b1 + (b2 - b1) * ((y - y1) / (y2 - y1))
      // le premier pixel du corps encore intact, un peu plus loin que la trace de la main
      let xe = Math.max(0, Math.round(bord))
      while (xe < xMax + 40 && (d[K(xe, y) * 4 + 3] < 235 || surMain(xe, y) > 0 || surMain(Math.max(2, xe - 2), y) > 0)) xe++
      if (xe >= xMax + 40) continue
      for (let x = Math.floor(bord); x < xe + 1; x++) {
        if (x < 0) continue
        const m = K(Math.min(LW - 1, 2 * xe - x + 2), y) * 4, i = K(x, y) * 4
        const f = borne(x - bord + 0.5, 0, 1)
        // un peu plus sombre vers le bord : l'arrondi du corps
        const t = 1 - 0.16 * (1 - borne((x - bord) / 14, 0, 1))
        d[i] = d[m] * t
        d[i + 1] = d[m + 1] * t
        d[i + 2] = d[m + 2] * t
        d[i + 3] = 255 * f
      }
    }
  }
  return { bras, px: X(sx), py: sy, w, bas, aisselle: yE }
}

/** Sous l'ourlet d'un haut rentré, l'ombre du bras restait en une fine queue sombre de chaque côté de la taille : elle part
 *  (un pan de gilet, bien plus large, reste). */
function sansQueues(d: Pixels, hanches: number) {
  const al = (x: number, y: number) => d[(y * LW + x) * 4 + 3]
  for (let y = Math.round(hanches - 0.2 * LH); y < Math.min(LH - 2, hanches + 0.12 * LH); y++)
    for (const cote of [1, -1]) {
      let x = cote > 0 ? 1 : LW - 2
      while (x > 0 && x < LW - 1 && al(x, y) < 40) x += cote
      const a = x
      while (x > 0 && x < LW - 1 && al(x, y) >= 40) x += cote
      if (Math.abs(x - a) >= 24) continue
      for (let q = a; q !== x; q += cote) d[(y * LW + q) * 4 + 3] = 0
    }
}

/** Le flanc, là où le bras le touchait : son ombre y restait, comme un trait noir dès qu'il levait la main. Il reprend le
 *  tissu d'à côté, un peu plus sombre vers le bord : l'arrondi du corps. */
function flancPropre(d: Pixels, cote: -1 | 1, haut: number, bas: number, milieu: number) {
  const X = (x: number) => (cote < 0 ? x : LW - 1 - x)
  const m = Math.round(cote < 0 ? milieu : LW - 1 - milieu)
  const I = (x: number, y: number) => (y * LW + X(x)) * 4
  const lum = (i: number) => 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]
  const L = 12
  for (let y = haut; y < bas; y++) {
    let xe = 2
    while (xe < m && d[I(xe, y) + 3] < 140) xe++
    if (xe > m - 3 * L) continue
    let ref = 0, n = 0
    for (let x = xe + L + 2; x < xe + 2 * L + 4; x++) if (d[I(x, y) + 3] > 200) { ref += lum(I(x, y)); n++ }
    if (n < L) continue
    ref /= n
    for (let x = Math.max(0, xe - 2); x < xe + L; x++) {
      const i = I(x, y), t = borne((x - xe) / L, 0, 1), cible = ref * (0.76 + 0.24 * t)
      const w = borne((cible - lum(i)) / (0.1 * ref + 1), 0, 1) * borne((L - (x - xe)) / 3, 0, 1) * borne((y - haut) / 18, 0, 1)
      if (!w || !d[i + 3]) continue
      const k = I(2 * (xe + L) - x, y), f = 0.8 + 0.2 * t
      for (let q = 0; q < 3; q++) d[i + q] += (d[k + q] * f - d[i + q]) * w
    }
  }
}

/** Derrière une main, le bord du pantalon (ou de la jupe) : il reprend la ligne qu'il a juste dessous, sans les restes de
 *  main que le calque gardait ; ce qui manque est comblé avec l'étoffe d'à côté. */
function bordDerriereMain(s: Pixels, buste: Pixels, cote: -1 | 1, haut: number, bas: number, milieu: number, jupe: boolean) {
  const X = (x: number) => (cote < 0 ? x : LW - 1 - x)
  const m = cote < 0 ? milieu : LW - 1 - milieu
  const al = (x: number, y: number) => s[(y * LW + X(x)) * 4 + 3]
  const dehors = (y: number) => {
    for (let x = Math.max(2, Math.round(m - 190)); x < m; x++) if (al(x, y) > 140 && al(x + 1, y) > 140 && al(x + 4, y) > 140 && al(x + 8, y) > 140) return x
    return -1
  }
  // l'ourlet de son haut, de ce côté : au-dessus, rien ne dépasse de lui
  const bb = (x: number, y: number) => buste[(y * LW + X(x)) * 4 + 3]
  const bordHaut = (y: number) => {
    for (let x = Math.max(2, Math.round(m - 200)); x < m; x++) if (bb(x, y) > 140 && bb(x + 2, y) > 140 && bb(x + 6, y) > 140) return x
    return -1
  }
  // (un gilet ouvert laisse voir plus bas, au milieu, une ceinture ou un pan : on ne regarde que près de son flanc)
  const flanc: number[] = []
  for (let y = bas - 100; y < bas - 45; y += 5) { const x = bordHaut(y); if (x >= 0) flanc.push(x) }
  const refX = flanc.length ? flanc.sort((a, b) => a - b)[flanc.length >> 1] : m
  const auFlanc = (y: number) => { const x = bordHaut(y); return x >= 0 && x < refX + 34 }
  let ourlet = bas + 6
  while (ourlet > haut && !auFlanc(ourlet)) ourlet--
  // (ni son coin arrondi : on garde là le bord qu'il avait un peu plus haut)
  const coin = bordHaut(Math.max(2, ourlet - 16))
  for (let y = 2; y <= ourlet; y++) {
    let a = bordHaut(y)
    if (a < 0) continue
    if (y > ourlet - 16 && coin >= 0) a = Math.min(a, coin)
    for (let x = Math.max(0, a - 120); x < a + 3; x++) s[(y * LW + X(x)) * 4 + 3] = 0
  }
  const pts: [number, number][] = []
  for (let y = bas + 6; y < Math.min(LH - 2, bas + 66); y += 3) {
    const x = dehors(y)
    if (x < 0) break
    pts.push([y, x])
  }
  const med = (v: number[]) => v.sort((a, b) => a - b)[v.length >> 1]
  let pente: number, x0: number, fin = bas + 6
  if (jupe) {
    // une jupe : de l'ourlet du haut à son bord le plus large, sous la main (ou juste au-dessus de son ourlet)
    let yo = LH - 2
    while (yo > ourlet && al(Math.round(m) - 3, yo) < 140) yo--
    fin = Math.min(fin, yo - 9)
    if (fin < ourlet + 8 || coin < 0) return
    let xb = dehors(fin)
    for (let y = fin; y < Math.min(yo - 8, fin + 40); y++) { const x = dehors(y); if (x >= 0 && x < xb) xb = x }
    // (la trace de la main dépasse parfois de la jupe : son bord le plus fréquent, pas le plus loin)
    if (yo - fin < 14) { const v: number[] = []; for (let y = yo - 7; y < yo - 1; y++) { const x = dehors(y); if (x >= 0) v.push(x) } if (v.length) xb = med(v) - 2 }
    if (xb < 0) return
    pente = Math.min(0, (xb - (coin + 2)) / (fin - ourlet))
    x0 = xb
  } else {
    if (pts.length < 6) return
    const n = Math.min(6, pts.length >> 1)
    pente = borne(med(pts.slice(n).map(([y, x], i) => (x - pts[i][1]) / (y - pts[i][0]))), -0.25, 0.14)
    x0 = med(pts.slice(0, 5).map(([y, x]) => x - pente * (y - bas - 6)))
  }
  // un pantalon part de la taille (l'ourlet du haut) et s'arrondit vite sur la hanche, jusqu'à la ligne de la jambe
  const taille = coin >= 0 ? coin + 2 : x0
  for (let y = Math.max(2, ourlet - 12); y < fin; y++) {
    const droit = x0 + pente * (y - fin)
    const bord = y <= ourlet ? Math.max(droit, taille) : jupe || droit >= taille ? droit : taille + (droit - taille) * borne((y - ourlet) / Math.max(1, fin - ourlet), 0, 1) ** 0.6
    // le premier pixel plein du tissu, un peu en dedans du bord
    let xe = Math.round(bord) + 7
    while (xe < m && al(xe, y) < 235) xe++
    if (xe >= m) continue
    for (let x = Math.max(0, Math.round(bord) - 60); x < xe + 1; x++) {
      const i = (y * LW + X(x)) * 4
      const f = borne(x - bord + 0.5, 0, 1)
      if (!f) { s[i + 3] = 0; continue }
      const k = (y * LW + X(Math.min(LW - 1, 2 * xe - x + 1))) * 4
      const t = 1 - 0.2 * (1 - borne((x - bord) / 12, 0, 1))
      s[i] = s[k] * t
      s[i + 1] = s[k + 1] * t
      s[i + 2] = s[k + 2] * t
      s[i + 3] = 255 * f
    }
  }
}

/** Les miettes d'un calque (une ombre de menton restée seule, un fil) : on ne les voyait pas au repos, elles sautent aux
 *  yeux quand il bouge. Une boucle d'oreille, plus haute, reste. */
export function sansMiettes(d: Pixels, garde: (h: number, n: number) => boolean) {
  const vu = new Int32Array(LW * LH)
  const file = new Int32Array(LW * LH)
  const vus: { n: number; h: number }[] = [{ n: 0, h: 0 }]
  for (let k = 0; k < LW * LH; k++) {
    if (vu[k] || d[k * 4 + 3] < 40) continue
    const id = vus.length
    let a = 0, b = 0, y0 = LH, y1 = 0
    file[b++] = k
    vu[k] = id
    while (a < b) {
      const q = file[a++], x = q % LW, y = (q / LW) | 0
      if (y < y0) y0 = y
      if (y > y1) y1 = y
      for (let j = -1; j <= 1; j++)
        for (let i = -1; i <= 1; i++) {
          const u = x + i, v = y + j, t = v * LW + u
          if (u < 0 || v < 0 || u >= LW || v >= LH || vu[t] || d[t * 4 + 3] < 40) continue
          vu[t] = id
          file[b++] = t
        }
    }
    vus.push({ n: b, h: y1 - y0 + 1 })
  }
  const grand = Math.max(...vus.map((v) => v.n))
  for (let k = 0; k < LW * LH; k++) {
    const v = vus[vu[k]]
    if (!vu[k] ? d[k * 4 + 3] > 0 && !voisin(vu, k) : v.n < grand && !garde(v.h, v.n)) d[k * 4 + 3] = 0
  }
}
/** Un pixel presque transparent : il ne reste que contre un morceau gardé. */
function voisin(vu: Int32Array, k: number) {
  const x = k % LW, y = (k / LW) | 0
  for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (x + i >= 0 && x + i < LW && y + j >= 0 && y + j < LH && vu[(y + j) * LW + x + i]) return true
  return false
}

/** Le haut gardait, au-dessus du cou, un croissant de menton plus large que le cou : il rejoint la tête (dessous), sinon il
 *  resterait en l'air quand elle se penche. */
function mentonAvecLaTete(buste: Pixels, tete: Pixels, peau: (k: number) => boolean, cx: number, menton: number) {
  const c = Math.round(cx)
  const est = (x: number, y: number) => { const k = y * LW + x; return buste[k * 4 + 3] > 60 && peau(k) }
  // le cou : là où la peau, large sous le menton, cesse de se resserrer d'un coup (plus bas, l'encolure la referme doucement)
  const large = (y: number): [number, number] | null => {
    if (!est(c, y)) return null
    let a = c, b = c
    while (a > c - 160 && est(a - 1, y)) a--
    while (b < c + 160 && est(b + 1, y)) b++
    return [a, b]
  }
  let fin: [number, number, number] | null = null
  for (let y = Math.round(menton - 20); y < menton + 56 && !fin; y++) {
    const u = large(y), v = large(y + 3)
    if (u && v && u[1] - u[0] < 170 && u[1] - u[0] - (v[1] - v[0]) < 7) fin = [u[0], u[1], y]
  }
  if (!fin) return
  for (let y = Math.max(0, Math.round(menton - 70)); y < fin[2]; y++)
    for (let x = c - 190; x <= c + 190; x++) {
      if (x >= fin[0] - 2 && x <= fin[1] + 2) continue
      const k = y * LW + x, i = k * 4
      if (x < 0 || x >= LW || !buste[i + 3] || !peau(k)) continue
      const fa = tete[i + 3] / 255, fb = (buste[i + 3] / 255) * (1 - fa), t = fa + fb
      if (t > 0) for (let q = 0; q < 3; q++) tete[i + q] = (tete[i + q] * fa + buste[i + q] * fb) / t
      tete[i + 3] = t * 255
      buste[i + 3] = 0
    }
}

/** L'étoffe continue un peu sous la tête : quand elle se penche, on ne voit pas le jour au col ni sous un voile. */
function sousLaTete(d: Pixels, tete: Pixels, menton: number) {
  const monte = 30
  for (let x = 1; x < LW - 1; x++) {
    let y0 = Math.max(0, Math.round(menton - 60))
    const fin = Math.round(menton + 150)
    while (y0 < fin && d[(y0 * LW + x) * 4 + 3] < 230) y0++
    if (y0 >= fin) continue
    y0 += 3
    for (let t = 1; t <= monte; t++) {
      const y = y0 - t, i = (y * LW + x) * 4
      // seulement là où la tête (ou les cheveux) la cache tout à fait
      if (y < 1 || tete[i + 3] < 250 || tete[i - 1] < 250 || tete[i + 7] < 250) break
      const m = (Math.min(LH - 1, y0 + t) * LW + x) * 4
      if (d[m + 3] < 230) break
      const s = 0.86 - 0.004 * t
      d[i] = d[m] * s
      d[i + 1] = d[m + 1] * s
      d[i + 2] = d[m + 2] * s
      d[i + 3] = 255
    }
  }
}

/** Une tresse posée devant une épaule cachait un morceau de la manche et du corps : on le reprend, en miroir, de l'autre
 *  côté (caché au repos, il ne se voit que si la tête ou le bras bouge). */
function sousLesCheveux(d: Pixels, tete: Pixels, cx: number, y0: number, y1: number, cheveux: (k: number) => boolean) {
  const ajout: [number, number][] = []
  for (let y = Math.max(0, Math.round(y0)); y < y1; y++)
    for (let x = 0; x < LW; x++) {
      const k = y * LW + x
      if (d[k * 4 + 3] > 200 && !cheveux(k)) continue
      if (tete[k * 4 + 3] < 30 && !cheveux(k)) continue
      const x2 = Math.round(2 * cx - x)
      if (x2 < 0 || x2 >= LW) continue
      const m = y * LW + x2
      if (d[m * 4 + 3] > 200 && !cheveux(m)) ajout.push([k * 4, m * 4])
    }
  const a = d.slice()
  for (const [i, m] of ajout) for (let q = 0; q < 4; q++) d[i + q] = a[m + q]
  return new Set(ajout.map(([i]) => i >> 2))
}

/** Les fils trop fins (moins de sept pixels sur 600), au bout d'une main ou le long de l'ancien bras : ils dessinaient un
 *  trait dans l'air. */
function sansFils(m: Membre) {
  const { w, h, d } = m
  const plein = new Uint8Array(w * h), coeur = new Uint8Array(w * h)
  for (let k = 0; k < w * h; k++) if (d[k * 4 + 3] > 100) plein[k] = 1
  const D: [number, number][] = []
  for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if (i * i + j * j <= 10) D.push([i, j])
  for (let y = 3; y < h - 3; y++) for (let x = 3; x < w - 3; x++) if (plein[y * w + x] && D.every(([i, j]) => plein[(y + j) * w + x + i])) coeur[y * w + x] = 1
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (!d[(y * w + x) * 4 + 3]) continue
      let ok = false
      for (let j = -4; j <= 4 && !ok; j++) for (let i = -4; i <= 4; i++) if (i * i + j * j <= 19 && y + j >= 0 && y + j < h && x + i >= 0 && x + i < w && coeur[(y + j) * w + x + i]) { ok = true; break }
      if (!ok) d[(y * w + x) * 4 + 3] = 0
    }
}

type Jambes = { g: Pixels; d: Pixels; bassin: Pixels; pg: [number, number]; pd: [number, number] }

/** Couper les jambes : le long de leur milieu, sous l'entrejambe ; au-dessus, le bassin reste d'un seul morceau. */
function couperJambes(s: Pixels, e: Entree): Jambes | null {
  const mil = Math.round(e.milieu)
  const opaque = (x: number, y: number) => s[(y * LW + x) * 4 + 3] > 140
  // l'entrejambe : là où commence le pli (ou le jour) entre les deux jambes
  let y0 = e.jambesNues
  if (y0 == null) {
    let n = 0
    for (let y = Math.round(e.hanches - 12); y < LH * 0.9; y++) {
      let creux = false
      for (let x = mil - 9; x <= mil + 9 && !creux; x++) {
        const i = (y * LW + x) * 4
        if (s[i + 3] < 120) creux = true
        else {
          const l = lum(s, i), a = (lum(s, i - 11 * 4) + lum(s, i - 9 * 4) + lum(s, i + 9 * 4) + lum(s, i + 11 * 4)) / 4
          if (l < a * 0.8 - 3) creux = true
        }
      }
      n = creux ? n + 1 : 0
      if (n >= 14) { y0 = y - 13; break }
    }
    // un pli trop pâle pour être vu : là où il est d'habitude, si le bas a bien deux jambes (deux chaussures dessous)
    if (y0 == null || y0 > e.hanches + 0.1 * LH) y0 = Math.round(e.hanches + 0.045 * LH)
  }
  if (y0 == null || y0 > LH * 0.93) return null
  let y1 = LH - 1
  while (y1 > y0 && ![-60, -40, 40, 60].some((x) => opaque(mil + x, y1))) y1--
  if (y1 - y0 < 26) return null
  const c = pli(s, Math.round(y0), y1, () => mil, 15)
  const coupe = (y: number) => c[borne(y - Math.round(y0!), 0, c.length - 1)]
  // la largeur d'une jambe, juste sous l'entrejambe
  const yl = Math.min(y1, Math.round(y0) + 16)
  let xg = mil, xd = mil
  for (let x = mil; x > 0; x--) if (opaque(x, yl)) xg = x; else if (mil - x > 26) break
  for (let x = mil; x < LW; x++) if (opaque(x, yl)) xd = x; else if (x - mil > 26) break
  const rg = borne((mil - xg) / 2, 12, 90), rd = borne((xd - mil) / 2, 12, 90)
  const py = y0 + 2
  const pg: [number, number] = [mil - rg, py], pd: [number, number] = [mil + rd, py]
  const g = new Uint8ClampedArray(s.length), d = new Uint8ClampedArray(s.length), bassin = new Uint8ClampedArray(s.length)
  for (let y = 0; y < LH; y++)
    for (let x = 0; x < LW; x++) {
      const i = (y * LW + x) * 4
      const a = s[i + 3]
      if (!a) continue
      const met = (o: Pixels, f: number) => {
        if (f <= 0) return
        o[i] = s[i]
        o[i + 1] = s[i + 1]
        o[i + 2] = s[i + 2]
        o[i + 3] = a * f
      }
      const xc = coupe(y)
      // un peu plus que sa moitié : les deux jambes se touchent encore au repos
      const cg = borne(xc + 1.5 - x + 0.5, 0, 1), cd = borne(x - xc + 1.5 + 0.5, 0, 1)
      if (y >= py) {
        met(g, cg)
        met(d, cd)
      } else {
        met(g, borne(rg - Math.hypot(x - pg[0], y - py) + 0.5, 0, 1))
        met(d, borne(rd - Math.hypot(x - pd[0], y - py) + 0.5, 0, 1))
      }
      if (e.jambesNues == null) {
        // le bas du bassin suit l'arrondi de chaque cuisse
        const cx = x < mil ? pg[0] : pd[0], rr = x < mil ? rg : rd
        const u = (x - cx) / rr
        const yb = py + (Math.abs(u) < 1 ? rr * 0.55 * Math.sqrt(1 - u * u) : 0)
        met(bassin, borne(yb - y + 0.5, 0, 1))
      }
    }
  // le jour entre ses deux jambes n'était pas tout à fait vide : un fil restait collé à l'une d'elles
  for (const [o, sens, cx] of [[g, 1, pg[0]], [d, -1, pd[0]]] as const)
    for (let y = Math.round(py) + 4; y < LH; y++) {
      let vide = 0
      for (let x = Math.round(cx); x > 0 && x < LW; x += sens) {
        const i = (y * LW + x) * 4 + 3
        if (vide >= 2) o[i] = 0
        else vide = o[i] < 120 ? vide + 1 : 0
      }
    }
  return { g, d, bassin, pg, pd }
}

/** Ses yeux fermés, prêts à se poser sur sa tête : la peau d'autour referme chaque oeil (avec son grain de feutrine), puis
 *  ses cils : `dort`, un arc qui tombe ; `rit`, un arc qui monte. */
function paupieres(t: Pixels, e: Entree): { dort: Pixels; rit: Pixels } | null {
  if (!e.yeux) return null
  const [lx, ly, rx, ry, r] = e.yeux
  const dort = new Uint8ClampedArray(t.length), rit = new Uint8ClampedArray(t.length)
  const R = r * (e.lunettes ? 1.42 : 1.54)
  for (const [cx, cy] of [[lx, ly], [rx, ry]] as const) {
    // la couleur de la peau, tout autour de l'oeil
    const tour: { x: number; y: number; c: [number, number, number] }[] = []
    for (let k = 0; k < 40; k++) {
      const a = (k / 40) * Math.PI * 2
      let n = 0
      const c: [number, number, number] = [0, 0, 0]
      for (let q = 0; q < 5; q++)
        for (let j = -2; j <= 2; j++)
          for (let i = -2; i <= 2; i++) {
            const x = Math.round(cx + Math.cos(a) * (R + 1 + q * 2) + i), y = Math.round(cy + Math.sin(a) * (R + 1 + q * 2) + j)
            if (x < 0 || x >= LW || y < 0 || y >= LH) continue
            const m = (y * LW + x) * 4
            if (t[m + 3] < 250 || !e.visage(m >> 2)) continue
            c[0] += t[m]; c[1] += t[m + 1]; c[2] += t[m + 2]; n++
          }
      if (n > 24) tour.push({ x: cx + Math.cos(a) * R, y: cy + Math.sin(a) * R, c: [c[0] / n, c[1] / n, c[2] / n] })
    }
    if (tour.length < 10) return null
    // sans les couleurs qui jurent (une monture, un cil, une mèche) : loin de la peau du milieu
    const med = [0, 1, 2].map((q) => tour.map((v) => v.c[q]).sort((a, b) => a - b)[tour.length >> 1])
    const sain = tour.filter((v) => Math.abs(v.c[0] - med[0]) + Math.abs(v.c[1] - med[1]) + Math.abs(v.c[2] - med[2]) < 90)
    // le grain : celui de la joue, juste dessous
    const gx = 0, gy = Math.round(r * 2.3)
    const dessine = (o: Pixels, arc: (u: number) => number) => {
      const D = Math.ceil(R + 2)
      for (let j = -D; j <= D; j++)
        for (let i = -D; i <= D; i++) {
          const x = Math.round(cx) + i, y = Math.round(cy) + j, m = (y * LW + x) * 4
          const q = Math.hypot(x - cx, y - cy)
          const f = borne((R - q) / (R * 0.12), 0, 1)
          if (f <= 0 || t[m + 3] < 40) continue
          let a = 0, c0 = 0, c1 = 0, c2 = 0
          for (const v of sain) {
            const p = 1 / ((v.x - x) ** 2 + (v.y - y) ** 2 + 12) ** 1.1
            a += p; c0 += v.c[0] * p; c1 += v.c[1] * p; c2 += v.c[2] * p
          }
          // le relief de la laine, pris sur la joue
          const g = ((y + gy) * LW + x + gx) * 4
          let gr = 0
          if (y + gy + 3 < LH && t[g + 3] > 250 && e.visage(g >> 2)) {
            let s = 0
            for (const [u, v] of [[-3, 0], [3, 0], [0, -3], [0, 3], [-2, -2], [2, 2], [-2, 2], [2, -2]]) s += lum(t, g + (v * LW + u) * 4)
            gr = borne(lum(t, g) - s / 8, -14, 14) * 0.8
          }
          // la paupière est un peu bombée : plus claire en haut, une ombre légère au-dessus des cils
          const bombe = 1 + 0.035 * borne((cy - y) / R, -1, 1)
          let R0 = (c0 / a) * bombe + gr, G0 = (c1 / a) * bombe + gr, B0 = (c2 / a) * bombe + gr
          // les cils
          const u = (x - cx) / (r * 1.02)
          if (Math.abs(u) < 1.12) {
            const yc = cy + arc(borne(u, -1, 1)) * r
            const ep = r * 0.115 * (1 - 0.35 * Math.abs(u) ** 2)
            const du = Math.abs(u) > 1 ? (Math.abs(u) - 1) * r * 1.02 : 0
            const l = borne(ep - Math.hypot(y - yc, du) * (1 / Math.hypot(1, 0.5 * Math.abs(u))) + 0.8, 0, 1)
            if (l > 0) {
              R0 += (44 - R0) * l * 0.94
              G0 += (28 - G0) * l * 0.94
              B0 += (24 - B0) * l * 0.94
            }
          }
          o[m] = R0
          o[m + 1] = G0
          o[m + 2] = B0
          o[m + 3] = 255 * doux(f)
        }
    }
    dessine(dort, (u) => 0.2 + 0.36 * (1 - u * u))
    dessine(rit, (u) => 0.3 - 0.62 * (1 - u * u))
  }
  return { dort, rit }
}

/** La figurine habillée, en membres. `souffle` : laisser respirer la page entre deux étapes (une vingtaine de millisecondes
 *  chacune). */
export async function demembrer(e: Entree, souffle: () => Promise<void> = async () => {}): Promise<Membres> {
  const buste = e.dessus.slice() as Pixels
  const cx = (e.poignets[0][0] + e.poignets[1][0]) / 2
  const refait = sousLesCheveux(buste, e.tete, cx, e.menton + 24, Math.max(e.poignets[0][1], e.poignets[1][1]) + 170, e.cheveux)
  // les cheveux qui restaient collés au haut vont avec la tête
  const fond = (e.fond ?? new Uint8ClampedArray(buste.length)).slice() as Pixels
  for (let k = 0; k < LW * LH; k++)
    if (buste[k * 4 + 3] && e.cheveux(k) && !refait.has(k)) {
      if (buste[k * 4 + 3] >= fond[k * 4 + 3]) fond.set(buste.subarray(k * 4, k * 4 + 4), k * 4)
      buste[k * 4 + 3] = 0
    }
  await souffle()
  const entier = buste.slice()
  let g = couperBras(buste, e, -1), d = couperBras(buste, e, 1)
  await souffle()
  // deux manches de largeurs différentes : une tresse a brouillé la plus large, elle reste avec le corps
  if (!e.plis && g && d && Math.max(g.w, d.w) > Math.min(g.w, d.w) * 1.2) {
    buste.set(entier)
    if (g.w > d.w) (g = null), (d = couperBras(buste, e, 1))
    else (d = null), (g = couperBras(buste, e, -1))
  }
  const dessous = e.dessous
  if (e.combinaison) {
    // les bras partis, le bas de la salopette va avec les jambes (un peu de recouvrement, caché dessous)
    const y0 = Math.round(e.hanches - 0.03 * LH)
    for (let k = y0 * LW; k < LW * LH; k++) {
      const i = k * 4, a = buste[i + 3]
      if (!a) continue
      const fa = a / 255, fb = (dessous[i + 3] / 255) * (1 - fa), t = fa + fb
      for (let q = 0; q < 3; q++) dessous[i + q] = (buste[i + q] * fa + dessous[i + q] * fb) / t
      dessous[i + 3] = t * 255
      if (k > (y0 + 16) * LW) buste[i + 3] = 0
    }
  }
  if (g || d) sansQueues(buste, e.hanches)
  for (const [b, cote] of [[g, -1], [d, 1]] as const) if (b) flancPropre(buste, cote, b.aisselle - 12, Math.min(LH - 2, b.bas + 8), e.milieu)
  const haut = Math.round(e.hanches - 0.13 * LH)
  for (const [b, cote] of [[g, -1], [d, 1]] as const)
    for (const c of e.combinaison ? [] : [dessous, e.jupe]) if (b && c) bordDerriereMain(c, buste, cote, haut, b.bas, Math.round(e.milieu), c === e.jupe)
  mentonAvecLaTete(buste, e.tete, e.peau, cx, e.menton)
  sansMiettes(e.tete, (h, n) => h > 17 || n > 900)
  sansMiettes(buste, (h, n) => n > 2500)
  sousLaTete(buste, e.tete, e.menton)
  await souffle()
  const cou = e.menton + 6
  const j = couperJambes(dessous, e)
  await souffle()
  const y = paupieres(e.tete, e)
  await souffle()
  const m: Membres = {}
  const met = (nom: NomMembre, p: Pixels | null | undefined, x: number, yy: number) => {
    const r = p ? rogner(p, x, yy) : undefined
    if (r) m[nom] = r
  }
  met('fond', fond, cx, cou)
  if (j) {
    met('jambeG', j.g, ...j.pg)
    met('jambeD', j.d, ...j.pd)
    met('bassin', e.jupe ?? j.bassin, e.milieu, e.hanches)
  } else met('bassin', dessous, e.milieu, e.hanches)
  met('buste', buste, e.milieu, e.hanches)
  if (m.buste) sansFils(m.buste)
  if (g) met('brasG', g.bras, g.px, g.py)
  if (d) met('brasD', d.bras, d.px, d.py)
  if (m.brasG) sansFils(m.brasG)
  if (m.brasD) sansFils(m.brasD)
  met('echarpe', e.echarpe, cx, cou)
  met('tete', e.tete, cx, cou)
  if (y) {
    met('dort', y.dort, cx, cou)
    met('rit', y.rit, cx, cou)
  }
  return m
}
