// Ton personnage à partir d'une photo (Elisa, 9 déc.) : la photo est réduite sur le téléphone (640 px, JPEG), envoyée
// une seule fois à lire-photo, qui dit à quoi la personne ressemble ; on choisit alors, parmi nos figurines, celle qui
// lui ressemble le plus (presentation.ts). Rien n'est gardé : ni la photo, ni ce qu'on en a lu.
import type { Presentation } from './presentation'
import type { PhotoLue } from './types'

/** La photo choisie, réduite à `max` px de côté au plus, en JPEG (data:image/jpeg;base64,…). */
export async function photoEnJpeg(fichier: Blob, max = 640): Promise<string> {
  const img = await createImageBitmap(fichier, { imageOrientation: 'from-image' } as ImageBitmapOptions)
  const k = Math.min(1, max / Math.max(img.width, img.height))
  const toile = document.createElement('canvas')
  toile.width = Math.max(1, Math.round(img.width * k))
  toile.height = Math.max(1, Math.round(img.height * k))
  toile.getContext('2d')!.drawImage(img, 0, 0, toile.width, toile.height)
  img.close?.()
  return toile.toDataURL('image/jpeg', 0.82)
}

/** Ce qu'on a lu sur la photo devient la présentation ; le style déjà choisi (même « je préfère ne pas dire ») reste. */
export function presentationDePhoto(l: PhotoLue, avant: Presentation): Presentation {
  return { ...avant, genre: avant.genre ?? l.style, age: l.age, cheveux: l.cheveux, teint: l.teint, lunettes: l.lunettes }
}

/** Ce que dit Panda quand la photo n'a pas pu servir. */
export function raisonPhoto(e: unknown): string {
  const m = e instanceof Error ? e.message : ''
  if (m === 'visage') return 'Je ne vois pas bien ton visage. Essaie une photo de face, où l’on ne voit que toi.'
  if (m === 'limite') return 'Beaucoup de photos d’un coup ! Réessaie dans un moment.'
  if (m === 'photo') return 'Cette photo ne s’ouvre pas. Essaie avec une autre.'
  return 'Je n’arrive pas à regarder la photo pour l’instant. Choisis plutôt ci-dessous.'
}
