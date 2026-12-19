import type { Billet } from './types'

type Piece = Pick<Billet, 'event_id' | 'type'>
type ResumePieces = { nombre: number; format: 'image' | 'pdf' | 'fichiers'; libelle: string }

/** Le format est connu, le contenu ne l'est pas. Une capture de QR code reste une image. */
export function piecesParEvenement(pieces: readonly Piece[]) {
  const resultat = new Map<string, ResumePieces>()
  for (const { event_id, type } of pieces) {
    const nombre = (resultat.get(event_id)?.nombre ?? 0) + 1
    const format = nombre > 1 ? 'fichiers' : type.startsWith('image/') ? 'image' : type === 'application/pdf' ? 'pdf' : 'fichiers'
    const libelle = nombre > 1 ? `${nombre} fichiers` : format === 'image' ? 'Image' : format === 'pdf' ? 'PDF' : 'Fichier'
    resultat.set(event_id, { nombre, format, libelle })
  }
  return resultat
}

/** Un nom lisible même pour les anciens fichiers sans nom, sans leur attribuer un usage. */
export function nomPiece(piece: Pick<Billet, 'nom' | 'type'>) {
  const nom = (piece.nom || '').replace(/\.(pdf|jpe?g|png|heic|webp)$/i, '').replace(/%20/g, ' ').replace(/_+/g, ' ').replace(/\s+/g, ' ').trim()
  return nom || (piece.type === 'application/pdf' ? 'PDF' : piece.type.startsWith('image/') ? 'Image' : 'Fichier')
}
