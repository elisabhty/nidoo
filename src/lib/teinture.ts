// Teindre les cheveux (ou le voile) d'une figurine, pixel par pixel, sans rien d'autre que des tableaux :
// ce fichier ne touche ni au navigateur ni aux images, pour pouvoir être vérifié par les tests.
//
// Avant (jusqu'au 25 novembre 2026), on décalait la couleur moyenne et on multipliait le relief : des cheveux
// noirs passés au bleu voyaient leurs reflets, et surtout leur bord (mêlé au fond blanc d'origine), partir au
// blanc — un liseré blanc tout autour de la tête, des éclats dans les barbes (Elisa : « il y a vraiment un souci
// au niveau des personnages »). Maintenant :
// - le relief est ramené à une amplitude fixée par la couleur d'arrivée (les creux et les reflets des cheveux
//   de départ deviennent les creux et les reflets de la nouvelle couleur, jamais plus) ;
// - le bord extérieur ne peut pas être plus clair que la couleur elle-même ;
// - là où les cheveux se mêlent à la peau (la frange sur le front, une barbe clairsemée), le pixel est traité
//   comme un mélange : sa part de cheveux change de couleur, sa part de peau reste de la peau ;
// - la barbe a ses propres repères (elle est souvent plus claire que les cheveux).
//
// Depuis le 23 décembre 2026 (Elisa : « ses cheveux roses, on dirait que c'est pas une couleur qui fait naturelle ») : une
// couleur n'est plus un seul ton éclairci ou assombri, mais trois (ses creux, son milieu, ses reflets), comme de vrais
// cheveux colorés dont l'ombre est plus profonde et plus vive que la lumière. Le relief se lit en deux temps, la masse des
// mèches puis le détail des brins : des cheveux noirs gardent leurs boucles au lieu de devenir des plaques. Et ils
// foncent un peu contre la peau, là où la tête leur fait de l'ombre.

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
  const a = new Uint8Array(W * H), b = new Uint8Array(W * H)
  for (let y = 0; y < H; y++) {
    let n = 0
    for (let x = -r; x < W; x++) {
      if (x + r < W) n += src[y * W + x + r]
      if (x - r - 1 >= 0) n -= src[y * W + x - r - 1]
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
    for (let x = 0; x < W; x++) {
      let t = 0
      for (let y = -r; y < H; y++) {
        if (y + r < H) t += b[(y + r) * W + x]
        if (y - r - 1 >= 0) t -= b[(y - r - 1) * W + x]
        if (y >= 0) c[y * W + x] = t
      }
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

type Zone = { p10: number; p50: number; p90: number; f4: number; f50: number; f96: number; det: number; a: number; b: number; n: number }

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
  /** ses yeux (centre et rayon, en pixels) */
  yeux?: [number, number, number][]
  /** des lunettes sont dessinées sur elle : leurs branches ne sont pas des cheveux */
  lunettes?: boolean
  /** la couleur moyenne des cheveux de la figurine (pour écarter serre-têtes, perles, bijoux) */
  cheveux: Lab
  /** la couleur de sa peau */
  peau: Lab
  /** la ligne (en pixels) sous laquelle commence la barbe : sous les yeux */
  ySep: number
  /** la figurine a une barbe : la peau se voit au travers, plus loin du bord */
  barbe: boolean
  /** où écrire, pour chaque pixel, sa part de cheveux teints (0 à 1) : la peau ne se teint que sur le reste */
  part?: Float32Array
  /** l'échelle de l'image par rapport à la toile de 300 px (2 pour les figurines HD) : les distances suivent */
  ech?: number
}

/**
 * Teint les cheveux dans `d` (RGBA, modifié sur place), d'après le masque `m` (RGBA : rouge = peau, vert = cheveux,
 * bleu = traits du visage). Renvoie, pour chaque pixel, ce qui a été teint (0 à 255) : utile aux tests.
 */
export function teindreCheveux(d: Uint8ClampedArray, m: Uint8ClampedArray, W: number, H: number, o: Teinture): Uint8Array {
  const N = W * H
  const L = new Float32Array(N), A = new Float32Array(N), B = new Float32Array(N)
  const vide = new Uint8Array(N), peau = new Uint8Array(N), chev = new Uint8Array(N)
  const [hL, hA, hB] = o.cheveux
  const e = o.ech ?? 1
  // les repères de couleur, en haut (les cheveux) et en bas (la barbe, les longueurs)
  const zoneDe = (k: number) => (((k / W) | 0) >= o.ySep ? 1 : 0)
  const histo = [0, 1].map(() => ({ l: new Uint32Array(1001), f: new Uint32Array(1001), d: new Uint32Array(1001), a: 0, b: 0, n: 0 }))
  const sur = new Uint8Array(N), poids = new Float32Array(N)
  let bx0 = W, by0 = H, bx1 = -1, by1 = -1
  for (let k = 0; k < N; k++) {
    const i = k * 4
    if (d[i + 3] < 40) vide[k] = 1
    if (m[i] > 128) peau[k] = 1
    if (m[i + 1] <= 0 || d[i + 3] < 8) continue
    const [l, a, b] = rgb2lab(d[i], d[i + 1], d[i + 2])
    L[k] = l
    A[k] = a
    B[k] = b
    const x = k % W, y = (k / W) | 0
    if (x < bx0) bx0 = x
    if (x > bx1) bx1 = x
    if (y < by0) by0 = y
    if (y > by1) by1 = y
    if (m[i + 1] > 128) chev[k] = 1
    if (d[i + 3] > 128 && long2(a - hA, b - hB) < 26) poids[k] = (m[i + 1] / 255) * (d[i + 3] / 255)
    if (m[i + 1] > 128 && d[i + 3] > 230 && long2(a - hA, b - hB) < 22) {
      sur[k] = 1
      const z = histo[zoneDe(k)]
      z.l[borne(Math.round(l * 10), 0, 1000)]++
      z.a += a
      z.b += b
      z.n++
    }
  }
  if (bx1 < 0) return new Uint8Array(N)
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
    p10: centileDe(z.l, z.n, 0.1), p50: centileDe(z.l, z.n, 0.5), p90: centileDe(z.l, z.n, 0.9),
    f4: centileDe(z.f, z.n, 0.04), f50: centileDe(z.f, z.n, 0.5), f96: centileDe(z.f, z.n, 0.96),
    det: centileDe(z.d, z.n, 0.85), a: z.n ? z.a / z.n : 0, b: z.n ? z.b / z.n : 0, n: z.n,
  })
  let haut = reperes(histo[0])
  let bas = reperes(histo[1])
  if (haut.n < 150 && bas.n < 150) haut = bas = { p10: hL - 8, p50: hL, p90: hL + 10, f4: hL - 6, f50: hL, f96: hL + 7, det: 4, a: hA, b: hB, n: 0 }
  else if (haut.n < 150) haut = bas
  else if (bas.n < 150) bas = haut
  const bord = autour(vide, W, H, 2)
  const presPeau = autour(peau, W, H, 3 * e)
  const presPeauLoin = o.barbe ? autour(peau, W, H, 9 * e) : presPeau
  const presChev = autour(chev, W, H, 2 * e)
  // les brins que le masque a laissés à la peau (le bout d'une frange), ou à personne (dans l'anneau d'une créole, sous le
  // menton) : sans eux, un filet et des taches de l'ancienne couleur restaient autour du visage
  const presBrins = autour(chev, W, H, 4 * e), presTrous = autour(chev, W, H, 14 * e)
  const [tL, tA, tB] = o.vers
  const amp = amplitude(tL)
  const [oL, oA, oB] = o.ombre ?? [Math.max(2, tL - amp.bas * 1.3), tA * 1.08, tB * 1.05]
  const [rL, rA, rB] = o.reflet ?? [Math.min(98, tL + amp.haut), tA * 0.8, tB * 0.8]
  const racine = o.racine ?? 0.3
  // à quelle distance du vide et de la peau (1 : contre, 0 : loin), en douceur
  const un = new Float32Array(N).fill(1)
  const dedans = flouDans(Float32Array.from(vide, (v) => 1 - v), un, W, H, 4 * e, 1, ou)
  const contre = flouDans(Float32Array.from(peau), un, W, H, 7 * e, 2, ou)
  const [sL, sA, sB] = o.peau
  // les yeux, leurs cils et leurs sourcils ne sont pas des cheveux, même tout près d'une mèche
  const milieu = o.yeux ? o.yeux.reduce((n, v) => n + v[0], 0) / o.yeux.length : 0
  const regard = (x: number, y: number) => {
    let v = 9
    for (const [cx, cy, r] of o.yeux ?? []) {
      const sx = cx + Math.sign(cx - milieu) * r * 0.2 // le sourcil part un peu vers la tempe
      v = Math.min(v, long2((x - cx) / (r * 1.7), (y - cy) / (r * 1.5)), long2((x - sx) / (r * 1.6), (y - cy + r * 2) / (r * 0.72)))
    }
    if (o.lunettes && o.yeux) {
      const [cx, cy, r] = o.yeux[0]
      v = Math.min(v, Math.max(Math.abs(x - milieu) / (Math.abs(cx - milieu) + r * 5), Math.abs(y - cy) / (r * 1.75)))
    }
    return borne((1.3 - v) / 0.3, 0, 1)
  }
  // le mélange d'un pixel que le masque n'a pas donné aux cheveux : 0, une mèche ; 1, de la peau
  const partDe = (k: number, l: number, a: number, b: number, z: { zA: number; zB: number; zp50: number; axA: number; axB: number; ax2: number }) => {
    const { zA, zB, zp50, axA, axB, ax2 } = z
    // loin de la peau, rien à démêler : c'est un bout de mèche si c'en est la couleur (le contour d'un chignon, une boucle)
    const seule = m[k * 4] <= 128 && !presPeau[k]
    const teint = ax2 > 100 ? borne(((a - zA) * axA + (b - zB) * axB) / ax2, 0, 1) : 1
    const clair = borne((l - zp50) / (sL - zp50 || 1), 0, 1)
    // de la peau dans l'ombre des cheveux est plus sombre, mais garde sa couleur : ce n'est pas un brin
    const v0 = long2(zA, zB)
    // (une mèche dans l'ombre est plus terne, dans la même teinte)
    const meche = long2(a - zA, b - zB) < 15 || (v0 >= 12 && Math.abs((a * zB - b * zA) / v0) < 7 && (a * zA + b * zB) / v0 > 2 && (a * zA + b * zB) / v0 < v0 + 8)
    if (seule) return meche ? 0 : 1
    const part = Math.abs(sL - zp50) > 16 ? clair * 0.65 + (ax2 > 100 ? teint : clair) * 0.35 : teint
    // une oreille dans l'ombre est aussi sombre qu'une mèche, mais sa teinte reste celle de la peau
    return m[k * 4] > 128 && ax2 > 100 ? Math.max(part, borne((teint - 0.3) / 0.35, 0, 1)) : part
  }
  // d'une zone à l'autre en douceur (les cheveux longs passent la ligne sans couture)
  const ligne = (y: number) => {
    const wz = borne((y - (o.ySep - 6 * e)) / (12 * e), 0, 1)
    const zA = haut.a + (bas.a - haut.a) * wz, zB = haut.b + (bas.b - haut.b) * wz
    const axA = sA - zA, axB = sB - zB
    return { wz, zA, zB, axA, axB, ax2: axA * axA + axB * axB, zp50: haut.p50 + (bas.p50 - haut.p50) * wz }
  }
  // dans la peau, seule une moustache (ou la barbe, autour de la bouche) a des brins que le masque oublie. Ailleurs, le bord
  // d'une joue ou une oreille dans l'ombre passaient pour des mèches et prenaient une bande de leur couleur : leur bord se
  // mélange après coup (bordsDePeau)
  const bouche = (x: number, y: number) => {
    if (!o.barbe || !o.yeux?.length) return false
    const [cx, cy, r] = o.yeux[0]
    return y > cy + r * 1.1 && Math.abs(x - milieu) < Math.abs(cx - milieu) + r
  }
  const brins = chev.slice()
  for (let y = by0; y <= by1; y++) {
    const z = ligne(y)
    for (let x = bx0; x <= bx1; x++) {
      const k = y * W + x, i = k * 4
      if (m[i] <= 128 || !presBrins[k] || chev[k] || d[i + 3] < 8 || !bouche(x, y)) continue
      const [l, a, b] = rgb2lab(d[i], d[i + 1], d[i + 2])
      if (partDe(k, l, a, b, z) < 0.35) brins[k] = 1
    }
  }
  const contreBrins = autour(brins, W, H, e)
  const fait = new Uint8Array(N)
  for (let y = 0; y < H; y++) {
    const z = ligne(y)
    const { wz, zA, zB, axA, axB, ax2 } = z
    const zp10 = haut.p10 + (bas.p10 - haut.p10) * wz, zp50 = haut.p50 + (bas.p50 - haut.p50) * wz, zp90 = haut.p90 + (bas.p90 - haut.p90) * wz
    const f50 = haut.f50 + (bas.f50 - haut.f50) * wz
    const monte = Math.max(3, haut.f96 + (bas.f96 - haut.f96) * wz - f50), descend = Math.max(3, f50 - haut.f4 - (bas.f4 - haut.f4) * wz)
    const det = Math.max(1.5, haut.det + (bas.det - haut.det) * wz)
    // la tête fait de l'ombre sur les cheveux au-dessus des yeux ; dessous, c'est le corps (ombrer, dans habille.ts)
    const haute = borne((o.ySep + 14 * e - y) / (26 * e), 0, 1)
    for (let x = 0; x < W; x++) {
      const k = y * W + x
      const i = k * 4
      if (d[i + 3] < 8) continue
      let w = m[i + 1] / 255
      // le dernier rang de pixels du contour, que le masque n'a pas toujours pris : il suit les cheveux, sinon un
      // filet de l'ancienne couleur resterait autour de la tête
      const frange = w < 0.5 && bord[k] && presChev[k] && m[i] <= 128 && m[i + 2] <= 40
      if (frange) {
        const [l, a, b] = rgb2lab(d[i], d[i + 1], d[i + 2])
        L[k] = l
        A[k] = a
        B[k] = b
        if (long2(a - zA, b - zB) < 16) w = 0.9
      }
      let melange = -1
      if (w < 0.5 && !frange && m[i + 2] < 5 && (m[i] > 128 ? contreBrins[k] && bouche(x, y) : presTrous[k])) {
        const [l, a, b] = rgb2lab(d[i], d[i + 1], d[i + 2])
        const part = partDe(k, l, a, b, z)
        // des cheveux gris clair sur une peau claire se ressemblent trop : il faut en être bien plus sûr (la tempe d'un papi
        // prenait une bande de couleur)
        const oui = borne(((Math.abs(sL - zp50) < 30 ? 0.5 : 0.88) - part) / 0.16, 0, 1) * (1 - regard(x, y))
        if (oui > w) {
          w = oui
          melange = part
          L[k] = l
          A[k] = a
          B[k] = b
        }
      }
      if (w <= 0) continue
      const l = L[k], a = A[k], b = B[k]
      // la part de peau dans ce pixel : là où les cheveux touchent la peau (ou dans une barbe), d'après sa couleur
      // qui glisse de celle des cheveux vers celle de la peau
      let t = 0
      const zone = wz > 0 ? presPeauLoin[k] : presPeau[k]
      if (melange >= 0) t = melange
      else if (zone && ax2 > 100) {
        t = borne(((a - zA) * axA + (b - zB) * axB) / ax2, 0, 1)
        if (Math.abs(sL - zp50) > 12) t = Math.min(t, borne(((l - zp50) / (sL - zp50)) * 1.25, 0, 1))
      } else if (zone && Math.abs(sL - zp50) > 18) {
        // des cheveux de la même teinte que la peau (châtains sur peau claire) : seule la clarté les distingue
        t = borne((l - zp50) / (sL - zp50), 0, 1)
        t = t < 0.25 ? 0 : (t - 0.25) / 0.75
      }
      // garde-fou : une raie, un serre-tête, une perle, un nœud, un bijou classés « cheveux » gardent leur couleur.
      // Des cheveux colorés (roux, blonds) restent des cheveux quand ils sont plus ternes (dans l'ombre) ou plus vifs
      // (un reflet) : c'est la teinte qui compte, pas la vivacité. Des cheveux sans couleur (noirs, gris, blancs) :
      // tout ce qui est coloré n'en est pas.
      const da = a - (zA + t * axA), db = b - (zB + t * axB)
      const vif = long2(zA, zB)
      let garde: number
      if (vif < 8) garde = borne((21 - long2(da, db)) / 7, 0, 1)
      else {
        const le = (da * zA + db * zB) / vif // le long de la teinte des cheveux : négatif = plus terne
        const travers = Math.abs((da * zB - db * zA) / vif)
        garde = borne((12 + 0.2 * vif - travers) / 6, 0, 1) * borne((le + vif + 10) / 6, 0, 1) * borne((vif * 1.2 + 12 - le) / 8, 0, 1)
      }
      if (melange === 0) garde = 1 // déjà reconnu comme une mèche
      w *= garde
      if (w <= 0) continue
      // le relief : la masse, puis le détail ; un pixel mêlé de peau n'en a pas (sa clarté vient de la peau)
      const masse = Math.tanh(((forme[k] - f50) / (forme[k] >= f50 ? monte : descend)) * 0.9) * 0.75
      const brin = Math.tanh(((lisse[k] - forme[k]) / det) * 0.75) * 0.62 * (1 - t)
      let r = borne(masse + brin, -1.15, 1.15)
      // vers le bord de la silhouette (mêlé au fond clair d'origine), jamais de reflet : plus de liseré autour de la tête
      const auBord = borne((1 - dedans[k]) * 2.1, 0, 1)
      if (auBord > 0) r = r * (1 - auBord) + Math.min(r, masse * 0.6 - 0.18) * auBord
      const u = r >= 0 ? r ** 1.15 : (-r) ** 0.95
      const [xL, xA, xB] = r >= 0 ? [rL, rA, rB] : [oL, oA, oB]
      const q = racine * haute * borne(contre[k] * 2, 0, 1) * (1 - 0.3 * r)
      let nL = tL + (xL - tL) * u, nA = tA + (xA - tA) * u, nB = tB + (xB - tB) * u
      nL += (oL * 0.92 - nL) * q
      nA += (oA - nA) * q
      nB += (oB - nB) * q
      const bordure = bord[k] ? 0.15 : 0.35
      const cL = nL + t * (sL - nL), cA = nA + da * bordure + t * (sA - (nA + da * bordure)), cB = nB + db * bordure + t * (sB - (nB + db * bordure))
      const [R, G, Bl] = lab2rgb(l + w * (cL - l), a + w * (cA - a), b + w * (cB - b))
      d[i] = R
      d[i + 1] = G
      d[i + 2] = Bl
      fait[k] = Math.round(w * 255)
      if (o.part) o.part[k] = w * (1 - t)
    }
  }
  return fait
}

/**
 * Le bord de la peau, quand elle ou les cheveux changent de couleur (Elisa, 23 déc. : un liseré orange autour du visage, des sourcils et des
 * mains d'une figurine passée à la peau foncée). Sur ce bord, un pixel est un mélange : un peu de peau, un peu de cheveux
 * (ou de manche, de sourcil…). Le masque le donnait tout entier à l'un des deux, et il gardait de l'ancienne peau. Ici on
 * mesure sa part de peau dans l'image d'origine (`d0`), entre la peau et l'autre matière prises juste à côté, et on refait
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
    else autre[k] = 1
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
      if (!(peau[k] ? presAutre[k] : autre[k] && presPeau[k])) continue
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
