// Lire le code-barres d'un article (Elisa, 14 déc. : « on peut scanner aussi l'article en boutique ») : les codes des
// produits vendus en magasin (EAN-13, EAN-8, UPC), décodés sur le téléphone par ZXing — l'image ne part nulle part.
// Chargé à la demande (import()) : la bibliothèque ne pèse rien tant qu'on n'ouvre pas le scanner d'un cadeau.
// (les modules un par un, pas toute la bibliothèque : QR, PDF417, Aztec… n'ont rien à faire ici)
import BarcodeFormat from '@zxing/library/esm/core/BarcodeFormat'
import BinaryBitmap from '@zxing/library/esm/core/BinaryBitmap'
import DecodeHintType from '@zxing/library/esm/core/DecodeHintType'
import HybridBinarizer from '@zxing/library/esm/core/common/HybridBinarizer'
import MultiFormatOneDReader from '@zxing/library/esm/core/oned/MultiFormatOneDReader'
import RGBLuminanceSource from '@zxing/library/esm/core/RGBLuminanceSource'
import UPCEANReader from '@zxing/library/esm/core/oned/UPCEANReader'
import BitArray from '@zxing/library/esm/core/common/BitArray'
import NotFoundException from '@zxing/library/esm/core/NotFoundException'
import Result from '@zxing/library/esm/core/Result'
import ResultPoint from '@zxing/library/esm/core/ResultPoint'

const FORMATS = [BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A]
const vite = new Map<DecodeHintType, unknown>([[DecodeHintType.POSSIBLE_FORMATS, FORMATS]])
// « applique » : ZXing essaie aussi l'image tournée d'un quart de tour (un code tenu debout) et lit plus de lignes
const applique = new Map<DecodeHintType, unknown>([[DecodeHintType.POSSIBLE_FORMATS, FORMATS], [DecodeHintType.TRY_HARDER, true]])
const lecteurVite = new MultiFormatOneDReader(vite)
const lecteurApplique = new MultiFormatOneDReader(applique)

/** La clé de contrôle d'un code EAN/UPC (le dernier chiffre) est-elle la bonne ? */
export function codeValide(code: string): boolean {
  if (!/^(\d{8}|\d{12,14})$/.test(code)) return false
  const chiffres = [...code].map(Number)
  const cle = chiffres.pop()!
  const somme = chiffres.reverse().reduce((s, c, i) => s + c * (i % 2 === 0 ? 3 : 1), 0)
  return (10 - (somme % 10)) % 10 === cle
}

/** UPC-E comprime un UPC-A de 12 chiffres, et sa clé porte sur la forme développée (pas sur les 8 chiffres
 *  visibles, qui ne sont pas un EAN-8). Le port JavaScript ZXing installé ne décode pas ce format correctement.
 *  Garder ses lecteurs EAN/UPC-A, et lire le UPC-E séparément avec leurs mêmes primitives, puis interroger les
 *  catalogues avec le code UPC-A normalisé. Les deux gardes, la zone calme et la clé sont obligatoires. */
const PARITES_UPCE = [
  [0x38, 0x34, 0x32, 0x31, 0x2c, 0x26, 0x23, 0x2a, 0x29, 0x25],
  [0x07, 0x0b, 0x0d, 0x0e, 0x13, 0x19, 0x1c, 0x15, 0x16, 0x1a],
]
const FIN_UPCE = Int32Array.from([1, 1, 1, 1, 1, 1])

function developperUPCE(systeme: number, six: string, cle: number): string {
  const [a, b, c, d, e, f] = six
  const milieu = '012'.includes(f) ? a + b + f + '0000' + c + d + e
    : f === '3' ? a + b + c + '00000' + d + e
    : f === '4' ? a + b + c + d + '00000' + e
    : a + b + c + d + e + '0000' + f
  return systeme + milieu + cle
}

class LecteurUPCE extends UPCEANReader {
  getBarcodeFormat() { return BarcodeFormat.UPC_E }
  decodeMiddle(row: BitArray, debut: Int32Array, _resultat: string) {
    const compteurs = new Int32Array(4)
    let pos = debut[1], six = '', parite = 0
    for (let i = 0; i < 6; i++) {
      if (pos >= row.getSize()) throw new NotFoundException()
      const d = UPCEANReader.decodeDigit(row, compteurs, pos, UPCEANReader.L_AND_G_PATTERNS)
      six += d % 10
      pos += compteurs.reduce((a, b) => a + b, 0)
      if (d >= 10) parite |= 1 << (5 - i)
    }
    for (let systeme = 0; systeme < PARITES_UPCE.length; systeme++) {
      const cle = PARITES_UPCE[systeme].indexOf(parite)
      if (cle < 0) continue
      const code = developperUPCE(systeme, six, cle)
      if (codeValide(code)) return { rowOffset: pos, resultString: code }
    }
    throw new NotFoundException()
  }
  decodeRow(numero: number, row: BitArray): Result {
    const debut = UPCEANReader.findStartGuardPattern(row)
    const { rowOffset, resultString } = this.decodeMiddle(row, debut, '')
    const fin = UPCEANReader.findGuardPatternWithoutCounters(row, rowOffset, true, FIN_UPCE)
    const calme = fin[1] + fin[1] - fin[0]
    if (fin[0] !== rowOffset || calme > row.getSize() || !row.isRange(fin[1], calme, false)) throw new NotFoundException()
    return new Result(resultString, new Uint8Array(0), 0, [
      new ResultPoint((debut[0] + debut[1]) / 2, numero), new ResultPoint((fin[0] + fin[1]) / 2, numero),
    ], BarcodeFormat.UPC_E)
  }
}
const lecteurUPCE = new LecteurUPCE()

/** Une moyenne qui glisse, de `r` points de chaque côté, le long des colonnes (`pas` : la largeur) ou des lignes (`pas` : 1). */
function moyenne(g: Uint8ClampedArray, l: number, h: number, r: number, colonnes: boolean): Float32Array {
  const o = new Float32Array(g.length), lignes = colonnes ? l : h, longueur = colonnes ? h : l, pas = colonnes ? l : 1, saut = colonnes ? 1 : l
  for (let k = 0; k < lignes; k++) {
    let s = 0, n = 0
    for (let i = -r; i < longueur; i++) {
      if (i + r < longueur) { s += g[k * saut + (i + r) * pas]; n++ }
      if (i - r - 1 >= 0) { s -= g[k * saut + (i - r - 1) * pas]; n-- }
      if (i >= 0) o[k * saut + i * pas] = s / n
    }
  }
  return o
}
/** Ce qu'une image prise à la main demande avant d'être lue (essayé le 27 déc. sur dix emballages filmés : un rayon sombre et une mise au
 *  point ratée ne se lisaient jamais). Les barres sont droites : lissées de haut en bas, le grain s'en va et elles restent
 *  nettes ; puis on creuse l'écart entre une barre et ses voisines, que le flou avait gommé. Trois façons, du sombre au très flou. */
const FACONS = [{ haut: 3, creux: 0, large: 0 }, { haut: 2, creux: 4, large: 3 }, { haut: 3, creux: 10, large: 1 }]
function preparer(g: Uint8ClampedArray, l: number, h: number, { haut, creux, large }: (typeof FACONS)[number]): Uint8ClampedArray {
  const lisse = new Uint8ClampedArray(moyenne(g, l, h, haut, true))
  if (!creux) return lisse
  const autour = moyenne(lisse, l, h, large, false), o = new Uint8ClampedArray(g.length)
  for (let i = 0; i < o.length; i++) o[i] = lisse[i] + creux * (lisse[i] - autour[i])
  return o
}

/** Le code-barres lu dans des pixels RGBA (ceux d'un canvas), tenu à plat ou debout ; null s'il n'y en a pas de lisible.
 *  `toutEssayer` (une photo, lue une seule fois) : ZXing lit plus de lignes, plus lentement. `tour` : la caméra regarde plusieurs fois
 *  par seconde ; l'image telle quelle d'abord, puis préparée d'une façon, et au tour suivant d'une autre. */
export function codeDansPixels(rgba: Uint8ClampedArray, largeur: number, hauteur: number, toutEssayer: boolean, tour = 0): string | null {
  const gris = new Uint8ClampedArray(largeur * hauteur)
  for (let i = 0, j = 0; i < gris.length; i++, j += 4) gris[i] = (rgba[j] * 306 + rgba[j + 1] * 601 + rgba[j + 2] * 117) >> 10
  const lire = (g: Uint8ClampedArray, l: number, h: number): string | null => {
    const image = new BinaryBitmap(new HybridBinarizer(new RGBLuminanceSource(g, l, h)))
    const options = toutEssayer ? applique : vite
    try {
      const texte = (toutEssayer ? lecteurApplique : lecteurVite).decode(image, options).getText()
      if (codeValide(texte)) return texte
    } catch { /* pas d'EAN ou d'UPC-A */ }
    try {
      const texte = lecteurUPCE.decode(image, options).getText()
      return codeValide(texte) ? texte : null
    } catch { return null }

  }
  // le code tenu debout : la même image, tournée d'un quart de tour
  const tourner = (): Uint8ClampedArray => {
    const d = new Uint8ClampedArray(gris.length)
    for (let y = 0; y < hauteur; y++) for (let x = 0; x < largeur; x++) d[x * hauteur + (hauteur - 1 - y)] = gris[y * largeur + x]
    return d
  }
  if (toutEssayer) {
    // une photo ne se lit qu'une fois : deux lectures d'accord, sinon rien (floue, une seule a parfois la bonne clé et le mauvais article)
    const vus = new Set<string>()
    for (const [g, l, h] of [[gris, largeur, hauteur], [tourner(), hauteur, largeur]] as const) {
      for (const facon of [null, ...FACONS]) {
        const c = lire(facon ? preparer(g, l, h, facon) : g, l, h)
        if (c && vus.has(c)) return c
        if (c) vus.add(c)
      }
    }
    return null
  }
  let tourne: Uint8ClampedArray | undefined
  const debout = () => (tourne ??= tourner())
  const facon = FACONS[tour % FACONS.length]
  return lire(gris, largeur, hauteur) ?? lire(debout(), hauteur, largeur) ?? lire(preparer(gris, largeur, hauteur, facon), largeur, hauteur) ?? lire(preparer(debout(), hauteur, largeur, facon), hauteur, largeur)
}
