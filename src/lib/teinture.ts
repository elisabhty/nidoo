// Teindre les cheveux (ou le voile) d'une figurine, pixel par pixel, sans rien d'autre que des tableaux :
// ce fichier ne touche ni au navigateur ni aux images, pour pouvoir être vérifié par les tests.
//
// - le relief est ramené à une amplitude fixée par la couleur d'arrivée (les creux et les reflets des cheveux de départ
//   deviennent les creux et les reflets de la nouvelle couleur, jamais plus) : des cheveux noirs passés au bleu ne partent
//   pas au blanc ;
// - le bord extérieur ne peut pas être plus clair que la couleur elle-même ;
// - la barbe a ses propres repères (elle est souvent plus claire que les cheveux).
//
// Depuis le 23 décembre 2026 (Elisa : « ses cheveux roses, on dirait que c'est pas une couleur qui fait naturelle ») : une
// couleur n'est plus un seul ton éclairci ou assombri, mais trois (ses creux, son milieu, ses reflets), comme de vrais
// cheveux colorés dont l'ombre est plus profonde et plus vive que la lumière. Le relief se lit en deux temps, la masse des
// mèches puis le détail des brins : des cheveux noirs gardent leurs boucles au lieu de devenir des plaques. Et ils
// foncent un peu contre la peau, là où la tête leur fait de l'ombre.
//
// Depuis le 25 décembre 2026 (Elisa : « que ça soit découper merveilleusement bien et qu'on voit aucun défaut ») : le masque
// dit la PART de cheveux de chaque pixel (scripts/banc/decoupes), et non plus « cheveux ou pas ». Avant, un filet noir
// restait le long des épaules, la frange gardait des pointes brunes, une perle ou une branche de lunettes se teignait, et ce
// fichier devinait ce que le masque avait oublié. Maintenant il ne devine plus : là où un pixel est un mélange, on lui retire
// sa part de l'ancienne couleur (celle des cheveux d'à côté) et on lui rend la même part de la nouvelle.

export type Lab = [number, number, number]

const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
// (les 256 niveaux d'une image, calculés une fois)
const LIN = Float64Array.from({ length: 256 }, (_, k) => lin(k / 255))
const gam = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)
const fl = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116)
const fi = (t: number) => (t ** 3 > 0.008856 ? t ** 3 : (t - 16 / 116) / 7.787)

export function rgb2lab(r: number, g: number, b: number): Lab {
  const R = LIN[r] ?? lin(r / 255), G = LIN[g] ?? lin(g / 255), B = LIN[b] ?? lin(b / 255)
  const x = fl((R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047)
  const y = fl(R * 0.2126 + G * 0.7152 + B * 0.0722)
  const z = fl((R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883)
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)]
}
export function lab2rgb(L: number, a: number, b: number): [number, number, number] {
  const y = (L + 16) / 116, x = a / 500 + y, z = y - b / 200
  const X = fi(x) * 0.95047, Y = fi(y), Z = fi(z) * 1.08883
  const R = gam(X * 3.2406 + Y * -1.5372 + Z * -0.4986)
  const G = gam(X * -0.9689 + Y * 1.8758 + Z * 0.0415)
  const B = gam(X * 0.0557 + Y * -0.204 + Z * 1.057)
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v * 255)))
  return [c(R), c(G), c(B)]
}

const borne = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v)
// (dix fois plus vite que Math.hypot, appelé pour chaque pixel)
const long2 = (x: number, y: number) => Math.sqrt(x * x + y * y)

/** Tout ce qui est à `r` pixels ou moins d'un pixel marqué (carré : bien assez précis pour 2 à 9 pixels). */
export function autour(src: Uint8Array, W: number, H: number, r: number): Uint8Array {
  const a = new Uint8Array(W * H)
  // (seulement là où il y en a : une main, deux yeux ; le reste de l'image est loin de tout)
  let x0 = W, x1 = -1, y0 = H, y1 = -1
  for (let y = 0; y < H; y++) {
    const o = y * W, f = src.indexOf(1, o)
    if (f < 0) break
    if (f >= o + W) { y = ((f / W) | 0) - 1; continue }
    if (y < y0) y0 = y
    y1 = y
    if (f - o < x0) x0 = f - o
    let g = o + W - 1
    while (!src[g]) g--
    if (g - o > x1) x1 = g - o
  }
  if (x1 < 0) return a
  x0 = Math.max(0, x0 - r); x1 = Math.min(W - 1, x1 + r); y0 = Math.max(0, y0 - r); y1 = Math.min(H - 1, y1 + r)
  const w = x1 - x0 + 1, h = y1 - y0 + 1, b = new Uint8Array(w * h)
  for (let y = 0; y < h; y++) {
    let n = 0
    const o = (y + y0) * W + x0, p = y * w
    for (let x = -r; x < w; x++) {
      if (x + r < w) n += src[o + x + r]
      if (x - r - 1 >= 0) n -= src[o + x - r - 1]
      if (x >= 0) b[p + x] = n > 0 ? 1 : 0
    }
  }
  // (de haut en bas, toutes les colonnes à la fois : la mémoire se lit dans l'ordre)
  const n = new Int32Array(w)
  for (let y = -r; y < h; y++) {
    if (y + r < h) for (let x = 0, k = (y + r) * w; x < w; x++, k++) n[x] += b[k]
    if (y - r - 1 >= 0) for (let x = 0, k = (y - r - 1) * w; x < w; x++, k++) n[x] -= b[k]
    if (y >= 0) for (let x = 0, k = (y + y0) * W + x0; x < w; x++, k++) a[k] = n[x] > 0 ? 1 : 0
  }
  return a
}

/** L'amplitude du relief d'une couleur de cheveux : combien ses reflets sont plus clairs, ses creux plus sombres. */
export function amplitude(T: number): { haut: number; bas: number } {
  return { haut: 6 + 14 * Math.sin((Math.PI * borne(T, 0, 100)) / 100), bas: 4 + 0.22 * T }
}

/** Un flou qui ne mélange que ce qui compte (`w`) : trois passages d'une moyenne glissante, presque une gaussienne. */
function flouDans(v0: Float32Array, w0: Float32Array, W0: number, H0: number, r: number, passages: number, boite: [number, number, number, number]): Float32Array {
  // (seulement là où il y a des cheveux, avec la marge du flou : le reste de l'image n'en dépend pas)
  const g = r * passages + 1
  const x0 = Math.max(0, boite[0] - g), y0 = Math.max(0, boite[1] - g)
  const W = Math.min(W0 - 1, boite[2] + g) - x0 + 1, H = Math.min(H0 - 1, boite[3] + g) - y0 + 1
  const v = new Float32Array(W * H), w = new Float32Array(W * H)
  for (let y = 0; y < H; y++) {
    const o = (y + y0) * W0 + x0
    v.set(v0.subarray(o, o + W), y * W)
    w.set(w0.subarray(o, o + W), y * W)
  }
  let num = new Float32Array(W * H), den = Float32Array.from(w)
  for (let k = 0; k < num.length; k++) num[k] = v[k] * w[k]
  const passe = (a: Float32Array<ArrayBuffer>) => {
    const b = new Float32Array(W * H), c = new Float32Array(W * H)
    for (let y = 0; y < H; y++) {
      let t = 0
      const o = y * W
      for (let x = -r; x < W; x++) {
        if (x + r < W) t += a[o + x + r]
        if (x - r - 1 >= 0) t -= a[o + x - r - 1]
        if (x >= 0) b[o + x] = t
      }
    }
    // (toutes les colonnes à la fois, comme dans `autour`)
    const t = new Float64Array(W)
    for (let y = -r; y < H; y++) {
      if (y + r < H) for (let x = 0, k = (y + r) * W; x < W; x++, k++) t[x] += b[k]
      if (y - r - 1 >= 0) for (let x = 0, k = (y - r - 1) * W; x < W; x++, k++) t[x] -= b[k]
      if (y >= 0) for (let x = 0, k = y * W; x < W; x++, k++) c[k] = t[x]
    }
    return c
  }
  // (sans diviser entre deux passages : les grandeurs restent sous 1e7, la précision suffit ; les restes sont écartés)
  for (let n = 0; n < passages; n++) {
    num = passe(num)
    den = passe(den)
  }
  const seuil = (2 * r + 1) ** (2 * passages) * 1e-4
  for (let k = 0; k < num.length; k++) num[k] = den[k] > seuil ? num[k] / den[k] : v[k]
  const s = new Float32Array(W0 * H0)
  for (let y = 0; y < H; y++) s.set(num.subarray(y * W, (y + 1) * W), (y + y0) * W0 + x0)
  return s
}

type Zone = { p50: number; f4: number; f50: number; f96: number; det: number; a: number; b: number; n: number }

/** Le centile d'un histogramme au dixième de L. */
function centileDe(h: Uint32Array, n: number, f: number) {
  let k = 0
  for (let i = 0; i < h.length; i++) {
    k += h[i]
    if (k >= n * f) return i / 10
  }
  return (h.length - 1) / 10
}

export type Teinture = {
  /** la couleur d'arrivée des cheveux (ou du voile) */
  vers: Lab
  /** la couleur de leurs creux et de leurs reflets (sinon, déduites de la couleur d'arrivée) */
  ombre?: Lab
  reflet?: Lab
  /** combien ils foncent contre la peau, de 0 à 1 */
  racine?: number
  /** la couleur moyenne des cheveux de la figurine */
  cheveux: Lab
  /** la ligne (en pixels) sous laquelle commence la barbe : sous les yeux */
  ySep: number
  /** l'échelle de l'image par rapport à la toile de 300 px (2 pour les figurines HD) : les distances suivent */
  ech?: number
}

/** Ce qu'on lit une fois dans une chevelure pour la teindre : ses repères, la masse de ses mèches, le vide et la peau autour. */
export type Relief = { haut: Zone; bas: Zone; forme: Float32Array; dedans: Float32Array; contre: Float32Array; ou: [number, number, number, number] }

/** Un pixel tout en cheveux (ou tout en peau) : au-dessus de cette part, il ne contient rien d'autre. */
const PUR = 247

/** Lire le relief d'une chevelure (image `d`, masque `m` : rouge = part de peau, vert = part de cheveux). Rien s'il n'y en a pas. */
export function reliefDe(d: Uint8ClampedArray, m: Uint8ClampedArray, W: number, H: number, o: Teinture): Relief | null {
  const N = W * H, e = o.ech ?? 1
  const [hL, hA, hB] = o.cheveux
  const L = new Float32Array(N), poids = new Float32Array(N), plein = new Float32Array(N), peau = new Float32Array(N), sur = new Uint8Array(N)
  // les repères de couleur, en haut (les cheveux) et en bas (la barbe, les longueurs)
  const zoneDe = (k: number) => (((k / W) | 0) >= o.ySep ? 1 : 0)
  const histo = [0, 1].map(() => ({ l: new Uint32Array(1001), f: new Uint32Array(1001), d: new Uint32Array(1001), a: 0, b: 0, n: 0 }))
  let bx0 = W, by0 = H, bx1 = -1, by1 = -1
  for (let k = 0; k < N; k++) {
    const i = k * 4
    if (d[i + 3] >= 40) plein[k] = 1
    if (m[i] > 128) peau[k] = 1
    if (!m[i + 1] || d[i + 3] < 8) continue
    const x = k % W, y = (k / W) | 0
    if (x < bx0) bx0 = x
    if (x > bx1) bx1 = x
    if (y < by0) by0 = y
    if (y > by1) by1 = y
    // (un pixel mêlé de peau fausserait le relief)
    if (m[i + 1] < PUR) continue
    const [l, a, b] = rgb2lab(d[i], d[i + 1], d[i + 2])
    L[k] = l
    poids[k] = d[i + 3] / 255
    if (d[i + 3] <= 230) continue
    sur[k] = 1
    const z = histo[zoneDe(k)]
    z.l[borne(Math.round(l * 10), 0, 1000)]++
    z.a += a
    z.b += b
    z.n++
  }
  if (bx1 < 0) return null
  // le relief, en deux temps : la masse des mèches (`forme`), puis le détail des brins autour d'elle
  const ou: [number, number, number, number] = [bx0, by0, bx1, by1]
  const lisse = flouDans(L, poids, W, H, 1, 1, ou)
  const forme = flouDans(L, poids, W, H, 4 * e, 3, ou)
  for (let k = 0; k < N; k++) {
    if (!sur[k]) continue
    const z = histo[zoneDe(k)]
    z.f[borne(Math.round(forme[k] * 10), 0, 1000)]++
    z.d[borne(Math.round(Math.abs(lisse[k] - forme[k]) * 10), 0, 1000)]++
  }
  const reperes = (z: (typeof histo)[number]): Zone => ({
    p50: centileDe(z.l, z.n, 0.5), f4: centileDe(z.f, z.n, 0.04), f50: centileDe(z.f, z.n, 0.5), f96: centileDe(z.f, z.n, 0.96),
    det: centileDe(z.d, z.n, 0.85), a: z.n ? z.a / z.n : 0, b: z.n ? z.b / z.n : 0, n: z.n,
  })
  let haut = reperes(histo[0])
  let bas = reperes(histo[1])
  if (haut.n < 150 && bas.n < 150) haut = bas = { p50: hL, f4: hL - 6, f50: hL, f96: hL + 7, det: 4, a: hA, b: hB, n: 0 }
  else if (haut.n < 150) haut = bas
  else if (bas.n < 150) bas = haut
  // à quelle distance du vide et de la peau (1 : contre, 0 : loin), en douceur
  const un = new Float32Array(N).fill(1)
  return { haut, bas, forme, dedans: flouDans(plein, un, W, H, 4 * e, 1, ou), contre: flouDans(peau, un, W, H, 7 * e, 2, ou), ou }
}

/**
 * La couleur d'une matière (`pur` : les pixels qui ne sont faits que d'elle) juste à côté d'un pixel où elle se mêle à une
 * autre : la moyenne de ses voisins, les plus proches comptant le plus. Rien si elle n'est nulle part autour.
 */
function voisine(d: Uint8ClampedArray, pur: (k: number) => boolean, W: number, H: number, x: number, y: number, r: number): [number, number, number] | null {
  // (de plus en plus loin : au bout d'une longue mèche, les vrais cheveux sont à trente pixels)
  for (const R of [r, r * 2, r * 7]) {
    let n = 0, a = 0, b = 0, c = 0
    const pas = R > r * 2 ? 3 : 1
    for (let v = Math.max(0, y - R); v <= Math.min(H - 1, y + R); v += pas)
      for (let u = Math.max(0, x - R); u <= Math.min(W - 1, x + R); u += pas) {
        const k = v * W + u
        if (!pur(k)) continue
        const p = 1 / ((u - x) * (u - x) + (v - y) * (v - y) + 1), i = k * 4
        n += p
        a += d[i] * p
        b += d[i + 1] * p
        c += d[i + 2] * p
      }
    if (n) return [a / n, b / n, c / n]
  }
  return null
}

/**
 * Teint les cheveux dans `d` (RGBA, modifié sur place), d'après le masque `m` (RGBA : rouge = part de peau, vert = part de
 * cheveux). `lu` : le relief déjà lu, quand la chevelure est faite de deux calques (devant et derrière les épaules) : ils se
 * teignent alors comme une seule. Renvoie, pour chaque pixel, ce qui a été teint (0 à 255) : utile aux tests.
 */
export function teindreCheveux(d: Uint8ClampedArray, m: Uint8ClampedArray, W: number, H: number, o: Teinture, lu = reliefDe(d, m, W, H, o)): Uint8Array {
  const N = W * H, fait = new Uint8Array(N)
  if (!lu) return fait
  const { haut, bas, forme, dedans, contre } = lu
  const e = o.ech ?? 1
  const [tL, tA, tB] = o.vers
  const amp = amplitude(tL)
  const [oL, oA, oB] = o.ombre ?? [Math.max(2, tL - amp.bas * 1.3), tA * 1.08, tB * 1.05]
  const [rL, rA, rB] = o.reflet ?? [Math.min(98, tL + amp.haut), tA * 0.8, tB * 0.8]
  const racine = o.racine ?? 0.3
  // le détail des brins, dans cette image-ci
  const L = new Float32Array(N), poids = new Float32Array(N)
  let x0 = W, y0 = H, x1 = -1, y1 = -1
  for (let k = 0; k < N; k++) {
    const i = k * 4
    if (!m[i + 1] || d[i + 3] < 8) continue
    const x = k % W, y = (k / W) | 0
    if (x < x0) x0 = x
    if (x > x1) x1 = x
    if (y < y0) y0 = y
    if (y > y1) y1 = y
    if (m[i + 1] < PUR) continue
    L[k] = rgb2lab(d[i], d[i + 1], d[i + 2])[0]
    poids[k] = d[i + 3] / 255
  }
  if (x1 < 0) return fait
  const lisse = flouDans(L, poids, W, H, 1, 1, [x0, y0, x1, y1])
  const avant = d.slice()
  const pur = (k: number) => m[k * 4 + 1] >= PUR && avant[k * 4 + 3] > 200
  for (let y = y0; y <= y1; y++) {
    // d'une zone à l'autre en douceur (les cheveux longs passent la ligne sans couture)
    const wz = borne((y - (o.ySep - 6 * e)) / (12 * e), 0, 1), mel = (a: number, b: number) => a + (b - a) * wz
    const zA = mel(haut.a, bas.a), zB = mel(haut.b, bas.b), f50 = mel(haut.f50, bas.f50)
    const monte = Math.max(3, mel(haut.f96, bas.f96) - f50), descend = Math.max(3, f50 - mel(haut.f4, bas.f4)), det = Math.max(1.5, mel(haut.det, bas.det))
    // la tête fait de l'ombre sur les cheveux au-dessus des yeux ; dessous, c'est le corps (ombrer, dans habille.ts)
    const haute = borne((o.ySep + 14 * e - y) / (26 * e), 0, 1), vif = long2(zA, zB)
    for (let x = x0; x <= x1; x++) {
      const k = y * W + x, i = k * 4, part = m[i + 1] / 255
      if (!part || avant[i + 3] < 8) continue
      // ce qu'il y a de cheveux dans ce pixel : lui-même s'il n'est que ça, sinon la couleur de ceux d'à côté
      let r = avant[i], g = avant[i + 1], u = avant[i + 2]
      const net = borne((part - 0.85) / 0.115, 0, 1)
      if (net < 1) {
        const f = voisine(avant, pur, W, H, x, y, 3 * e + 1) ?? lab2rgb(...o.cheveux)
        r = f[0] + (r - f[0]) * net
        g = f[1] + (g - f[1]) * net
        u = f[2] + (u - f[2]) * net
      }
      const [, a, b] = rgb2lab(r, g, u)
      // le relief : la masse, puis le détail
      const masse = Math.tanh(((forme[k] - f50) / (forme[k] >= f50 ? monte : descend)) * 0.9) * 0.75
      const brin = poids[k] ? Math.tanh(((lisse[k] - forme[k]) / det) * 0.75) * 0.62 * net : 0
      let q = borne(masse + brin, -1.15, 1.15)
      // vers le bord de la silhouette (mêlé au fond clair d'origine), jamais de reflet : pas de liseré autour de la tête
      const auBord = borne((1 - dedans[k]) * 2.1, 0, 1)
      if (auBord > 0) q = q * (1 - auBord) + Math.min(q, masse * 0.6 - 0.18) * auBord
      const v = q >= 0 ? q ** 1.15 : (-q) ** 0.95
      const [xL, xA, xB] = q >= 0 ? [rL, rA, rB] : [oL, oA, oB]
      const s = racine * haute * borne(contre[k] * 2, 0, 1) * (1 - 0.3 * q)
      let nL = tL + (xL - tL) * v, nA = tA + (xA - tA) * v, nB = tB + (xB - tB) * v
      nL += (oL * 0.92 - nL) * s
      nA += (oA - nA) * s
      nB += (oB - nB) * s
      // une mèche d'une autre teinte le reste un peu. Mais un creux plus terne n'est pas une autre teinte : ceux de cheveux roux
      // passés au noir devenaient bleus
      let da = a - zA, db = b - zB
      if (vif > 8) {
        const le = (da * zA + db * zB) / vif, garde = borne(le, -4, 8) - le
        da += (garde * zA) / vif
        db += (garde * zB) / vif
      }
      const n = borne(long2(da, db) / 14, 1, 9), bordure = (auBord > 0.4 ? 0.15 : 0.35) / n
      nA += da * bordure
      nB += db * bordure
      const [R, G, B] = lab2rgb(nL, nA, nB)
      d[i] = avant[i] + part * (R - r)
      d[i + 1] = avant[i + 1] + part * (G - g)
      d[i + 2] = avant[i + 2] + part * (B - u)
      fait[k] = m[i + 1]
    }
  }
  return fait
}

type Rvb = [number, number, number]

/** Passer une peau d'une couleur à une autre en gardant son relief, ses joues et ses ombres. */
export function nouvellePeau(de: Lab, vers: Lab): (r: number, g: number, b: number) => Rvb {
  const k = borne((vers[0] / de[0]) ** 0.75, 0.45, 1.35)
  // sur une peau foncée, un relief clair ne devient pas gris : ses écarts de couleur suivent la vivacité de la nouvelle peau
  const c = 0.85 * (vers[0] < de[0] ? borne(long2(vers[1], vers[2]) / Math.max(1, long2(de[1], de[2])), 0.45, 1) : 1)
  const plus = borne((vers[0] - de[0]) / 18, 0, 1)
  return (r, g, u) => {
    const [L, a, b] = rgb2lab(r, g, u)
    let nL = vers[0] + (L - de[0]) * k
    let nA = vers[1] + (a - de[1]) * c, nB = vers[2] + (b - de[2]) * c
    // une peau claire tirée d'une peau foncée : ses reflets de laine devenaient des points blancs, et ses ombres (l'oreille, le
    // cou) grises et presque noires. Une peau claire a des reflets discrets, et des ombres plus douces et chaudes
    if (plus) {
      const e = nL - vers[0], doux = e > 0 ? 7 * (1 - Math.exp(-e / 7)) : -58 * (1 - Math.exp(e / 58))
      nL = vers[0] + e + (doux - e) * plus
      if (nL < vers[0]) {
        const s = borne(nL / vers[0], 0, 1) ** 0.2
        nA += Math.max(0, vers[1] * s - nA) * plus
        nB += Math.max(0, vers[2] * s - nB) * plus
      }
    }
    return lab2rgb(nL, nA, nB)
  }
}

const PEAU = 0, CHEVEU = 1, SOURCIL = 2, BIJOU = 3, RESTE = 4
/** De quoi est fait un pixel qui n'est fait que d'une matière ; -1 : un mélange. */
function matiere(m: Uint8ClampedArray, i: number) {
  if (m[i] >= PUR) return PEAU
  if (m[i + 1] >= PUR) return CHEVEU
  if (m[i] > 5 || m[i + 1] > 5) return -1
  return m[i + 2] >= 60 && m[i + 2] < 110 ? SOURCIL : m[i + 2] === 50 ? BIJOU : RESTE
}

/**
 * Là où la peau se mêle à autre chose (des cheveux, un sourcil, une monture de lunettes), le masque dit sa part. Y ajouter
 * seulement l'écart de la nouvelle peau laissait, sur une peau foncée, un liseré orange à la racine des cheveux et un fil noir
 * autour des sourcils. Ici, on refait le même mélange avec les nouvelles couleurs des deux matières (prises juste à côté), puis
 * on y remet l'ombre qu'il avait. `d0` : l'image d'origine ; `d` : celle où chaque matière pure a déjà sa nouvelle couleur.
 * `de` : la couleur moyenne de sa peau ; `peau` : le passage à la nouvelle (rien : elle ne change pas, seuls les sourcils sont
 * à refaire). `force` : de 0 (rien n'a changé, le pixel reste le même) à 1.
 */
export function remelanger(d: Uint8ClampedArray, d0: Uint8ClampedArray, m: Uint8ClampedArray, W: number, H: number, de: Lab, peau: ((r: number, g: number, b: number) => Rvb) | null, force: number) {
  const N = W * H, quoi = new Int8Array(N).fill(-1)
  for (let k = 0; k < N; k++) if (d0[k * 4 + 3] > 200) quoi[k] = matiere(m, k * 4)
  const lum = (r: number, g: number, b: number) => r * 0.3 + g * 0.59 + b * 0.11 + 6
  const moyenne = lab2rgb(...de)
  // autour d'un œil, l'autre matière est tantôt le blanc, tantôt le trait noir : ses voisins ne disent rien, le pixel si
  const iris = new Uint8Array(N)
  for (let k = 0; k < N; k++) if (m[k * 4 + 2] > 230) iris[k] = 1
  const oeil = autour(iris, W, H, 16)
  const garde = 1 - 0.85 * borne(force, 0, 1), o: number[] = []
  for (let k = 0; k < N; k++) {
    const i = k * 4, z = m[i + 2]
    if (m[i] < 6 || m[i] >= PUR || d0[i + 3] < 8) continue
    const avec = m[i + 1] > 5 ? CHEVEU : z >= 60 && z < 110 ? SOURCIL : z === 50 ? BIJOU : RESTE
    if (!peau && avec !== SOURCIL) continue
    const x = k % W, y = (k / W) | 0
    // (au fond d'une fente, entre deux mèches, il n'y a pas de peau pure à côté : sa couleur moyenne)
    const S = voisine(d0, (q) => quoi[q] === PEAU, W, H, x, y, 5) ?? moyenne, V = peau ? peau(S[0], S[1], S[2]) : S
    const a0 = avec === RESTE && oeil[k] ? null : voisine(d0, (q) => quoi[q] === avec, W, H, x, y, 5), a1 = a0 && voisine(d, (q) => quoi[q] === avec, W, H, x, y, 5)
    let s = m[i] / 255
    if (!a0 || !a1) {
      // (elle n'est mêlée à rien de connu : sa part change, le reste ne bouge pas)
      // (et jamais plus de peau que sa couleur n'en permet : l'autre matière deviendrait plus noire que le noir)
      for (let c = 0; c < 3; c++) s = Math.min(s, d0[i + c] / Math.max(S[c], 1))
      for (let c = 0; c < 3; c++) o.push(i + c, d0[i + c] + (V[c] - S[c]) * s)
      continue
    }
    // sa couleur dit aussi sa part, si les deux matières sont bien différentes : sur un bord franc (un sourcil, une monture),
    // mieux que le masque ; et une mèche fine, plus sombre que son mélange, est plus « cheveux » que le masque ne le croit
    let n2 = 0, t = 0
    for (let c = 0; c < 3; c++) { const e = S[c] - a0[c]; n2 += e * e; t += (d0[i + c] - a0[c]) * e }
    const net = avec === SOURCIL || avec === BIJOU, sur = n2 / (n2 + 2500), vu = borne(t / Math.max(n2, 1), 0, 1)
    const clarte = lum(d0[i], d0[i + 1], d0[i + 2]), melange = () => [0, 1, 2].map((c) => S[c] * s + a0[c] * (1 - s))
    let b0 = melange()
    if (net) s += (vu - s) * sur
    else if (avec === CHEVEU && vu < s) s += (vu - s) * sur * borne((0.95 - clarte / lum(b0[0], b0[1], b0[2])) / 0.3, 0, 1)
    b0 = melange()
    const b1 = [0, 1, 2].map((c) => V[c] * s + a1[c] * (1 - s))
    const ombre = borne(clarte / lum(b0[0], b0[1], b0[2]), net ? 0.85 : 0.35, net ? 1.2 : 1.6)
    for (let c = 0; c < 3; c++) o.push(i + c, b1[c] * ombre + (d0[i + c] - b0[c] * ombre) * garde)
  }
  for (let n = 0; n < o.length; n += 2) d[o[n]] = o[n + 1]
}

/**
 * Près d'un visage clair, des cheveux bruns ou noirs prennent sa lumière : leurs racines et leurs boucles y sont presque
 * orange. Quand la peau fonce, cette lumière s'éteint avec elle (sinon : un liseré orange tout autour d'un visage foncé).
 */
export function lueurDeLaPeau(d: Uint8ClampedArray, d0: Uint8ClampedArray, m: Uint8ClampedArray, W: number, H: number, de: Lab, vers: Lab, ech = 2) {
  if (vers[0] > de[0] - 4) return
  const N = W * H, peau = new Float32Array(N), un = new Float32Array(N).fill(1), cheveu = new Uint8Array(N)
  let x0 = W, y0 = H, x1 = -1, y1 = -1
  for (let k = 0; k < N; k++) {
    const i = k * 4
    if (d0[i + 3] < 200) continue
    if (m[i] > 128) peau[k] = 1
    if (m[i + 1] < PUR) continue
    cheveu[k] = 1
    const x = k % W, y = (k / W) | 0
    if (x < x0) x0 = x
    if (x > x1) x1 = x
    if (y < y0) y0 = y
    if (y > y1) y1 = y
  }
  if (x1 < 0) return
  const ou: [number, number, number, number] = [x0, y0, x1, y1]
  const pres = flouDans(peau, un, W, H, 5 * ech, 2, ou)
  // leur vraie couleur : celle des cheveux d'à côté, loin de la peau
  const loin = new Float32Array(N), c = [new Float32Array(N), new Float32Array(N), new Float32Array(N)]
  let n = 0
  const moy = [0, 0, 0]
  for (let k = 0; k < N; k++) {
    if (!cheveu[k]) continue
    const i = k * 4, l = rgb2lab(d[i], d[i + 1], d[i + 2])
    for (let q = 0; q < 3; q++) c[q][k] = l[q]
    if (pres[k] > 0.03) continue
    loin[k] = 1
    n++
    for (let q = 0; q < 3; q++) moy[q] += l[q]
  }
  if (n < 400) return
  const ref = c.map((v) => flouDans(v, loin, W, H, 9 * ech, 3, ou)), assez = flouDans(loin, un, W, H, 9 * ech, 3, ou)
  for (let k = 0; k < N; k++) {
    if (!cheveu[k] || pres[k] < 0.03) continue
    const i = k * 4, p = borne(assez[k] / 0.03, 0, 1)
    const r = [0, 1, 2].map((q) => (moy[q] / n) * (1 - p) + (p ? ref[q][k] * p : 0))
    const u0 = de[0] - r[0], u1 = de[1] - r[1], u2 = de[2] - r[2], n2 = u0 * u0 + u1 * u1 + u2 * u2, ecart = Math.sqrt(n2)
    // (des cheveux aussi clairs que la peau ne lui doivent rien)
    const vu = borne((ecart - 22) / 22, 0, 1) * borne((pres[k] - 0.03) / 0.22, 0, 1)
    if (!vu) continue
    const L = c[0][k], a = c[1][k], b = c[2][k]
    const part = borne(((L - r[0]) * u0 + (a - r[1]) * u1 + (b - r[2]) * u2) / n2, 0, 1) * vu
    const nL = Math.max(Math.min(L, r[0] * 0.6), L + part * (vers[0] - de[0]))
    // une ombre orange le reste moins à mesure qu'elle fonce
    const t = 1 + ((nL + 4) / (L + 4) - 1) * vu, vif = 1 - 0.35 * vu
    const v = lab2rgb(nL, r[1] + (a - r[1]) * t * vif, r[2] + (b - r[2]) * t * vif)
    for (let q = 0; q < 3; q++) d[i + q] = v[q]
  }
}

/**
 * Le bord de la peau, quand elle ou les cheveux changent de couleur (Elisa, 23 déc. : un liseré orange autour du visage, des sourcils et des
 * mains d'une figurine passée à la peau foncée). Sur ce bord, un pixel est un mélange : un peu de peau, un peu de manche ou
 * de sourcil (contre des cheveux, le masque dit déjà la part de chacun : rien à refaire ici). Le masque le donnait tout entier
 * à l'un des deux, et il gardait de l'ancienne peau. Ici on mesure sa part de peau dans l'image d'origine (`d0`), entre la peau et l'autre matière prises juste à côté, et on refait
 * le même mélange avec leurs nouvelles couleurs (dans `d`, modifié sur place).
 */
export function bordsDePeau(d: Uint8ClampedArray, d0: Uint8ClampedArray, m: Uint8ClampedArray, W: number, H: number) {
  const N = W * H, R = 5
  const peau = new Uint8Array(N), autre = new Uint8Array(N), iris = new Uint8Array(N)
  for (let k = 0; k < N; k++) {
    const i = k * 4
    if (d0[i + 3] < 40) continue
    if (m[i + 2] > 230) iris[k] = 1
    if (m[i] > 128) peau[k] = 1
    else if (m[i + 1] < 6 && matiere(m, i) === RESTE) autre[k] = 1
  }
  const presAutre = autour(autre, W, H, 2), presPeau = autour(peau, W, H, 2)
  const contrePeau = autour(peau, W, H, 1), oeil = autour(iris, W, H, 7)
  // d'abord la part de peau de chaque pixel du bord, et les couleurs de ses deux matières ; ensuite seulement on écrit
  const part = new Float32Array(N).fill(-1)
  const ou: number[] = [], matieres: number[] = []
  const f0 = [0, 0, 0], f1 = [0, 0, 0], g0 = [0, 0, 0], g1 = [0, 0, 0]
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const k = y * W + x
      if (m[k * 4 + 1] > 5 || (m[k * 4] > 5 && m[k * 4] < PUR) || !(peau[k] ? presAutre[k] : autre[k] && presPeau[k])) continue
      let nf = 0, ng = 0, nm = 0, ns = 0
      f0.fill(0); f1.fill(0); g0.fill(0); g1.fill(0)
      const ya = Math.max(0, y - R), yb = Math.min(H - 1, y + R), xa = Math.max(0, x - R), xb = Math.min(W - 1, x + R)
      // l'autre matière : sa moyenne juste à côté ; un trait trop fin (la bouche, un cil) : son pixel le plus loin de la peau
      for (let v = ya; v <= yb; v++)
        for (let u = xa; u <= xb; u++) {
          const q = v * W + u, j = q * 4
          const d2 = (u - x) * (u - x) + (v - y) * (v - y), p = 1 / (d2 + 1)
          if (d2 <= 4 && (peau[q] || autre[q])) { ns++; nm += peau[q] }
          if (peau[q]) {
            if (presAutre[q]) continue
            nf += p
            for (let c = 0; c < 3; c++) { f0[c] += d0[j + c] * p; f1[c] += d[j + c] * p }
          } else if (autre[q] && !contrePeau[q] && d0[j + 3] > 200) {
            ng += p
            for (let c = 0; c < 3; c++) { g0[c] += d0[j + c] * p; g1[c] += d[j + c] * p }
          }
        }
      if (!nf) continue
      for (let c = 0; c < 3; c++) { f0[c] /= nf; f1[c] /= nf }
      // les candidats : la moyenne d'à côté, le pixel le plus loin de la peau, le plus clair (le blanc d'un œil)
      let loin = -1, la = -1, lum = -1, clair = -1
      for (let v = Math.max(0, y - 3); v <= Math.min(H - 1, y + 3); v++)
        for (let u = Math.max(0, x - 3); u <= Math.min(W - 1, x + 3); u++) {
          const q = v * W + u, j = q * 4
          if (!autre[q]) continue
          const e = (d0[j] - f0[0]) ** 2 + (d0[j + 1] - f0[1]) ** 2 + (d0[j + 2] - f0[2]) ** 2
          if (e > loin) { loin = e; la = j }
          const l = d0[j] + d0[j + 1] + d0[j + 2]
          // (seulement s'il est vraiment blanc : un pixel déjà mêlé de peau ne dit rien de l'œil)
          if (l > lum && l > 420 && Math.max(d0[j], d0[j + 1], d0[j + 2]) - Math.min(d0[j], d0[j + 1], d0[j + 2]) < l * 0.09) { lum = l; clair = j }
        }
      const i = k * 4
      if (ng) for (let c = 0; c < 3; c++) { g0[c] /= ng; g1[c] /= ng }
      if (la < 0 && !ng) continue
      // le bon est celui dont le mélange avec la peau redonne le mieux ce pixel
      let t = 0, n2 = 0, reste = 1e9
      const b0 = [0, 0, 0], b1 = [0, 0, 0]
      for (const c of [ng ? -2 : -1, la, clair]) {
        if (c === -1) continue
        const r0 = c < 0 ? g0[0] : d0[c], v0 = c < 0 ? g0[1] : d0[c + 1], u0 = c < 0 ? g0[2] : d0[c + 2]
        const ex = f0[0] - r0, ey = f0[1] - v0, ez = f0[2] - u0
        const m2 = ex * ex + ey * ey + ez * ez
        const p = m2 ? borne(((d0[i] - r0) * ex + (d0[i + 1] - v0) * ey + (d0[i + 2] - u0) * ez) / m2, 0, 1) : 0
        const e = long2(long2(d0[i] - r0 - p * ex, d0[i + 1] - v0 - p * ey), d0[i + 2] - u0 - p * ez) + (c < 0 ? 0 : c === la ? 5 : 9)
        if (e >= reste) continue
        reste = e; t = p; n2 = m2
        b0[0] = r0; b0[1] = v0; b0[2] = u0
        for (let q = 0; q < 3; q++) b1[q] = c < 0 ? g1[q] : d[c + q]
      }
      // ni l'un, ni l'autre, ni leur mélange (un bijou) : on n'y touche pas (autour d'un œil, un trait brun-orange n'en est pas un)
      if (autre[k] && reste > (oeil[k] ? 90 : 46)) continue
      // deux matières presque de la même couleur (des cheveux blonds contre une peau claire) : c'est le masque qui sait
      const s = n2 / (n2 + 2600)
      part[k] = t * s + (nm / ns) * (1 - s)
      ou.push(k)
      matieres.push(f0[0], f0[1], f0[2], f1[0], f1[1], f1[2], b0[0], b0[1], b0[2], b1[0], b1[1], b1[2])
    }
  for (let n = 0; n < ou.length; n++) {
    const k = ou[n], i = k * 4, o = n * 12, x = k % W
    // ni la peau ni ce qui la touche n'a changé (une manche, quand seuls les cheveux se teignent) : rien à refaire
    let ecart = 0
    for (let c = 0; c < 6; c++) ecart += Math.abs(matieres[o + c + (c < 3 ? 0 : 3)] - matieres[o + c + (c < 3 ? 3 : 6)])
    if (ecart < 6) continue
    // un bord est continu : un pixel tout seul ne décide pas contre ses voisins
    let som = part[k] * 3, nb = 3
    const serie: number[] = m[i + 1] > 128 || m[i] > 128 ? [] : [part[k]]
    for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) {
      const q = k + v * W + u
      if ((!u && !v) || x + u < 0 || x + u >= W || q < 0 || q >= N) continue
      if (part[q] >= 0) { som += part[q]; nb++; if (serie.length) serie.push(part[q]) }
    }
    if (serie.length) {
      // l'œil, la bouche, un vêtement : rien n'y change que la peau qui s'y mêle, le dessin reste
      const t = serie.sort((a, b) => a - b)[serie.length >> 1]
      for (let c = 0; c < 3; c++) d[i + c] = d0[i + c] + t * (matieres[o + 3 + c] - matieres[o + c]) + (1 - t) * (matieres[o + 9 + c] - matieres[o + 6 + c])
      continue
    }
    const t = som / nb
    let relief = 0
    for (let c = 0; c < 3; c++) relief += d0[i + c] - (matieres[o + 6 + c] + part[k] * (matieres[o + c] - matieres[o + 6 + c]))
    relief = borne(relief / 3, -22, 22) * 0.4
    for (let c = 0; c < 3; c++) d[i + c] = matieres[o + 9 + c] + t * (matieres[o + 3 + c] - matieres[o + 9 + c]) + relief
  }
}
