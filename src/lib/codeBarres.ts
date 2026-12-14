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

const FORMATS = [BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A, BarcodeFormat.UPC_E]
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

/** Le code-barres lu dans des pixels RGBA (ceux d'un canvas), tenu à plat ou debout ; null s'il n'y en a pas de lisible.
 *  `toutEssayer` (une photo, lue une seule fois) : ZXing lit plus de lignes, plus lentement. */
export function codeDansPixels(rgba: Uint8ClampedArray, largeur: number, hauteur: number, toutEssayer: boolean): string | null {
  const gris = new Uint8ClampedArray(largeur * hauteur)
  for (let i = 0, j = 0; i < gris.length; i++, j += 4) gris[i] = (rgba[j] * 306 + rgba[j + 1] * 601 + rgba[j + 2] * 117) >> 10
  const lire = (g: Uint8ClampedArray, l: number, h: number): string | null => {
    try {
      const image = new BinaryBitmap(new HybridBinarizer(new RGBLuminanceSource(g, l, h)))
      const texte = (toutEssayer ? lecteurApplique : lecteurVite).decode(image, toutEssayer ? applique : vite).getText()
      return codeValide(texte) ? texte : null
    } catch {
      return null // rien de lisible sur cette image
    }
  }
  const aPlat = lire(gris, largeur, hauteur)
  if (aPlat) return aPlat
  // le code tenu debout : la même image, tournée d'un quart de tour
  const debout = new Uint8ClampedArray(gris.length)
  for (let y = 0; y < hauteur; y++) for (let x = 0; x < largeur; x++) debout[x * hauteur + (hauteur - 1 - y)] = gris[y * largeur + x]
  return lire(debout, hauteur, largeur)
}
