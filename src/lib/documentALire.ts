// Ce qu'on donne à lire quand ce n'est pas un lien (Elisa, 11 déc. : « le billet, ça peut être une photo, un document,
// un QR code ») : la photo est réduite sur le téléphone (1600 px, JPEG) avant d'être lue, son QR code aussi (jsQR). Tout
// se lit dans le téléphone (src/lib/lecture) : rien ne part, ni la photo, ni le PDF (7 Mo au plus). L'aperçu (480 px) sert de photo à une envie.
import { qrDansImage } from '../components/scanQr'
import { ouvrirImage, type ImageOuverte } from './ouvrirImage'
import type { DocumentALire } from './lienImport'

export type DocumentPrepare = { doc: DocumentALire; qr: string | null; apercu: string | null; pdf: boolean; nom: string }

export const enBase64 = (b: Blob) =>
  new Promise<string>((ok, ko) => {
    const r = new FileReader()
    r.onload = () => ok(String(r.result).replace(/^data:[^,]*,/, ''))
    r.onerror = () => ko(r.error)
    r.readAsDataURL(b)
  })

export function reduire(image: ImageOuverte, cote: number, qualite: number): string {
  const e = Math.min(1, cote / Math.max(image.width, image.height))
  const c = document.createElement('canvas')
  c.width = Math.round(image.width * e)
  c.height = Math.round(image.height * e)
  const g = c.getContext('2d')
  if (!g) throw new Error('document')
  g.fillStyle = '#fff'
  g.fillRect(0, 0, c.width, c.height)
  g.drawImage(image, 0, 0, c.width, c.height)
  return c.toDataURL('image/jpeg', qualite)
}

/** `cote` : le grand côté de la photo envoyée (une page de livre, une écriture serrée en demandent plus).
 *  Échoue avec « gros » (un PDF de plus de 7 Mo) ou « document » (un fichier qui ne se lit pas). */
export async function preparerDocument(f: File, cote = 1600): Promise<DocumentPrepare> {
  const nom = f.name || 'Document'
  if (f.type === 'application/pdf' || /\.pdf$/i.test(nom)) {
    if (f.size > 7_000_000) throw new Error('gros')
    return { doc: { fichier: { type: 'application/pdf', donnees: await enBase64(f) } }, qr: null, apercu: null, pdf: true, nom }
  }
  let image: ImageOuverte
  try {
    image = await ouvrirImage(f)
  } catch {
    throw new Error('document')
  }
  try {
    const qr = await qrDansImage(image).catch(() => null)
    const grande = reduire(image, cote, 0.85)
    const apercu = reduire(image, 480, 0.7)
    return { doc: { fichier: { type: 'image/jpeg', donnees: grande.replace(/^data:[^,]*,/, '') }, ...(qr ? { texte: qr } : {}) }, qr, apercu, pdf: false, nom }
  } finally {
    image.close()
  }
}

/** Ce qu'on dit quand un document n'a pas pu être lu. */
export const SOUCIS_DOCUMENT: Record<string, string> = {
  document: 'Impossible de lire ce fichier. Essaie une photo ou une capture d’écran.',
  gros: 'Ce PDF dépasse 7 Mo. Essaie une capture d’écran.',
  verrou: 'Ce PDF est fermé par un mot de passe. Fais une capture d’écran.',
  reseau: 'Il faut un peu de réseau la première fois. Réessaie dans un instant.',
  indisponible: 'Lecture indisponible pour le moment. Réessaie ou saisis les informations manuellement.',
}
