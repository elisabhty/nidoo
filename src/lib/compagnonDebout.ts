// Le compagnon de la famille, debout (Elisa, 29 déc. : « est-ce que notre compagnon peut être debout, comme dans le jeu de
// l'équilibre ? »). Partout ailleurs il est assis (public/art/pet-<espèce>.webp) ; debout, il porte la planche dans « On porte ! »
// et tend l'étoile à la fin des jeux. Ses dessins (public/art/debout-<espèce>.webp, ElevenLabs) sont faits d'après son dessin assis,
// les pattes en avant, le nez au milieu et les pieds tout en bas. Il n'y porte pas encore ses habits.
import { compagnonJeu } from './compagnonJeu'

/** large : sa largeur pour une hauteur de 1 ; mains : la hauteur de ses pattes ; haut : sa taille (les oreilles du lapin dépassent). */
type Debout = { large: number; mains: number; haut: number }
export const DEBOUT: Record<string, Debout> = {
  panda: { large: 0.7, mains: 0.35, haut: 1 },
  chat: { large: 0.752, mains: 0.4, haut: 1 },
  chien: { large: 0.785, mains: 0.45, haut: 0.98 },
  lapin: { large: 0.521, mains: 0.35, haut: 1.14 },
  renard: { large: 0.837, mains: 0.4, haut: 1 },
  koala: { large: 0.919, mains: 0.36, haut: 0.98 },
  pingouin: { large: 0.592, mains: 0.36, haut: 0.98 },
  hibou: { large: 0.706, mains: 0.34, haut: 0.98 },
}
export function debout(species = compagnonJeu().species) {
  const qui = species in DEBOUT ? species : 'panda'
  return { ...DEBOUT[qui], dessin: `./art/debout-${qui}.webp` }
}

/** L'animal assis sur le chemin n'est pas celui qui porte la planche avec moi : le chat y laisse sa place au lapin, etc. */
export function passant<T extends string>(qui: T, seul: boolean): T | 'chat' | 'chien' | 'lapin' {
  if (!seul || compagnonJeu().species !== qui) return qui
  return qui === 'lapin' ? 'chat' : qui === 'chat' ? 'chien' : 'lapin'
}
