// « Laisser un petit mot » (Elisa, 25 déc. : « relier les widgets avec un mot à une attention […] mettre le max de
// caractères que le widget peut contenir, pour pas que ça fasse chelou ») : la limite, et la taille de l'écriture sur la
// lettre. Les mêmes mesures que `lettre` (ios/App/NidooWidgets/VuesGestes.swift) : ce qu'on écrit ici se lit en entier dans le
// petit widget, le moyen, l'île dynamique et l'écran verrouillé.

/** Au-delà, le petit widget couperait la fin. */
export const MOT_MAX = 60

const lettres = (t: string) => Array.from(t)
export const longueurDuMot = (t: string) => lettres(t).length

/** Un mot tient en une phrase : pas de retour à la ligne, pas d'espaces en trop, jamais plus long que la lettre. */
export const motPropre = (t: string) => lettres(t.replace(/\s+/g, ' ').replace(/^ /, '')).slice(0, MOT_MAX).join('')

/** Comment il s'écrit sur la lettre du widget moyen (et dans l'appli) : la taille des lettres, le nombre de lignes et la
 *  largeur de la feuille, en points de toile. Court, en grand et au milieu ; long, plus petit et sur une feuille plus large. */
export function ecritureDuMot(texte: string): { taille: number; lignes: number; large: number; court: boolean } {
  const n = longueurDuMot(texte)
  if (n <= 18) return { taille: 18, lignes: 2, large: 142, court: true }
  if (n <= 28) return { taille: 15, lignes: 3, large: 142, court: true }
  if (n <= 44) return { taille: 13, lignes: 3, large: 150, court: false }
  return { taille: 10.8, lignes: 4, large: 150, court: false }
}

/** Quelques mots tout prêts, d'un toucher. */
export const MOTS_PRETS = ['Bonne journée !', 'Tu me manques', 'Je t’aime fort', 'Bien dormi ?', 'À ce soir !', 'Fier de toi']
