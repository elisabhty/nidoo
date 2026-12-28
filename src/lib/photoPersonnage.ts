// Ton personnage à partir d'une photo (Elisa, 9 déc.) : le téléphone regarde lui-même à quoi la personne ressemble
// (src/lib/lecture/visage.ts : la photo ne part nulle part) ; on choisit alors, parmi nos figurines, celle qui lui ressemble le plus
// (presentation.ts). Rien n'est gardé : ni la photo, ni ce qu'on en a lu.
import type { Presentation } from './presentation'
import type { PhotoLue } from './types'
import { ouvrirImage } from './ouvrirImage'

/** La photo choisie, réduite à `max` px de côté au plus, en JPEG (data:image/jpeg;base64,…). */
export async function photoEnJpeg(fichier: Blob, max = 1024): Promise<string> {
  const img = await ouvrirImage(fichier)
  // (l'image se rend quoi qu'il arrive : une photo de 48 Mpx gardée pour rien, c'est 190 Mo)
  try {
    const k = Math.min(1, max / Math.max(img.width, img.height))
    const toile = document.createElement('canvas')
    toile.width = Math.max(1, Math.round(img.width * k))
    toile.height = Math.max(1, Math.round(img.height * k))
    const g = toile.getContext('2d')
    if (!g) throw new Error('photo')
    g.drawImage(img, 0, 0, toile.width, toile.height)
    const url = toile.toDataURL('image/jpeg', 0.82)
    toile.width = toile.height = 0
    return url
  } finally {
    img.close()
  }
}

/** Ce qu'on a lu sur la photo devient la présentation ; le style déjà choisi (même « je préfère ne pas dire ») reste. */
export function presentationDePhoto(l: PhotoLue, avant: Presentation): Presentation {
  const rang = (liste: readonly string[], v?: string) => (v ? liste.indexOf(v) : -1)
  const yeux = rang(YEUX_LUS, l.yeux), forme = rang(FORMES_LUES, l.forme), monture = rang(MONTURES_LUES, l.monture), voile = rang(VOILES_LUS, l.voile)
  return {
    // l'anniversaire en sait plus que la photo : Papi André, né en 1948, recevait un jeune (les 20 familles, 22 déc.)
    genre: avant.genre ?? l.style, age: avant.age ?? l.age, cheveux: l.cheveux, teint: l.teint, lunettes: l.lunettes,
    longueur: l.longueur, texture: l.texture, coiffure: l.coiffure, nuance: l.nuance,
    // une barbe ne se propose qu'à quelqu'un qui en a une, et jamais à une femme ni à un enfant
    barbe: (avant.genre ?? l.style) === 'femme' || (avant.age ?? l.age) === 'enfant' ? undefined : l.barbe,
    // les yeux très foncés d'une figurine vont déjà avec des yeux marron ou noirs
    yeux: yeux >= 1 && yeux <= 4 ? yeux + 1 : undefined,
    rousseur: l.rousseur, grain: l.grain,
    monture: l.lunettes ? [Math.max(0, forme) + 1, Math.max(0, monture)] : undefined,
    voile: voile >= 0 ? voile + 1 : undefined,
    vue: true,
  }
}

// Les mots de src/lib/lecture/visage.ts, dans l'ordre de nos palettes (YEUX, FORMES_LUNETTES, MONTURES et VOILES de personnalise.ts)
export const YEUX_LUS = ['marron', 'noisette', 'vert', 'bleu', 'gris', 'noir'] as const
export const FORMES_LUES = ['rondes', 'carrees', 'papillon'] as const
export const MONTURES_LUES = ['noire', 'ecaille', 'doree', 'rouge', 'bleue', 'rose'] as const
export const VOILES_LUS = ['rose', 'marine', 'beige', 'lilas', 'sauge', 'bordeaux', 'noir', 'blanc', 'moutarde', 'ciel'] as const

/** Ce que dit Panda quand la photo n'a pas pu servir. */
export function raisonPhoto(e: unknown, autre = false): string {
  const m = e instanceof Error ? e.message : ''
  if (m === 'visage') return autre ? 'Je ne vois pas bien son visage. Essaie une photo de face, sans personne d’autre.' : 'Je ne vois pas bien ton visage. Essaie une photo de face, où l’on ne voit que toi.'
  if (m === 'photo') return 'Cette photo ne s’ouvre pas. Essaie avec une autre.'
  if (m === 'reseau') return 'Il me faut un peu de réseau la première fois. Réessaie dans un instant.'
  return 'Je n’arrive pas à regarder la photo pour l’instant. Choisis plutôt ci-dessous.'
}
