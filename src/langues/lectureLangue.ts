// Une recette étrangère, lue dans la langue de ce téléphone (Elisa, 27 déc. : « on peut traduire dans la langue de l'user ? ») : ce que
// src/lib/lecture/etranger.ts a besoin de savoir d'ici. Les produits des cinq langues ne se chargent que pour une vidéo qui en a besoin.
import { langueLue, reglerLecture, type LangueLue } from '../lib/lecture/etranger'
import { lexiqueDe } from './lexique'
import { exact, langue } from './parole'

const COLONNES: LangueLue[] = ['en', 'es', 'pt', 'it', 'de']
const prets = new Set<LangueLue>()
/** À appeler avant de lire un texte : sa langue, et celle du téléphone. */
export async function preparerLecture(texte: string): Promise<void> {
  const ici = langue(), l = langueLue(texte)
  reglerLecture({ langue: ici, dit: ici === 'fr' ? (x) => x : exact })
  if (l === 'fr' || l === 'en' || prets.has(l)) return
  // (hors ligne, sans les mots : les ingrédients restent écrits comme dans la vidéo)
  const table = await import('virtual:aliments').then((m) => m.default, () => null)
  if (!table) return
  const i = COLONNES.indexOf(l)
  reglerLecture({ mots: { [l]: lexiqueDe(l, (fr) => table[fr.charAt(0).toUpperCase() + fr.slice(1)]?.[i] || null).vers } })
  prets.add(l)
}
