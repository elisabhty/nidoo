// Les sons des boutons (Elisa, 27 déc. : « mettre du son quand on clique sur le bouton violet, et il n'y a pas énormément de
// sons finalement dans l'appli », puis « tu peux pas utiliser ElevenLabs ? »). Huit prises ElevenLabs, du bois, un marimba,
// un kalimba, un bouchon, une bulle : la matière des jouets, comme la maison. Coupées, accordées et mises au bon volume par
// scripts/sons_boutons.py, dans public/sons/boutons/ (50 Ko en tout).
// Ici, quel son pour quoi ; sons.ts les joue, haptic.ts dit quand.
//
// Ce qui avance monte, ce qui revient descend, et plus un bouton compte, plus il s'entend : le violet, puis un choix, puis
// un bouton simple (à peine).

export type Prise = 'violet' | 'reussi' | 'note' | 'bouton' | 'choisi' | 'pris' | 'refus' | 'declic'
export const PRISES: Prise[] = ['violet', 'bouton', 'choisi', 'reussi', 'pris', 'note', 'declic', 'refus']

export type Touche =
  | 'violet' | 'bouton' | 'retour' | 'choisi' | 'retire'
  | 'reussi' | 'pris' | 'refus'
  | 'declic' | 'compte' | 'souriez'
  | 'onglet1' | 'onglet2' | 'onglet3' | 'onglet4' | 'onglet5'

/** De la note enregistrée (un la) à une autre : tant de demi-tons. */
const demiTons = (n: number) => 2 ** (n / 12)

/** Les sons les plus présents descendent ensemble d'un ton et demi : plus ronds, toujours accordés (Elisa, 29 déc. : « pas très doux »). */
const PLUS_GRAVE = demiTons(-3)

/** Chaque son : la prise, sa hauteur, son volume (1 : celui de la prise). */
export const SONS: Record<Touche, { prise: Prise; hauteur: number; volume: number }> = {
  // le bouton violet : trois notes de marimba qui montent. On y va.
  violet: { prise: 'violet', hauteur: PLUS_GRAVE, volume: 0.85 },
  // un bouton simple : un petit coup sur du bois ; pour revenir, le même, plus grave
  bouton: { prise: 'bouton', hauteur: 1, volume: 1 },
  retour: { prise: 'bouton', hauteur: demiTons(-5), volume: 1.2 },
  // un choix : un petit bouchon ; retiré, plus grave
  choisi: { prise: 'choisi', hauteur: 1, volume: 1 },
  retire: { prise: 'choisi', hauteur: demiTons(-5), volume: 0.85 },
  reussi: { prise: 'reussi', hauteur: PLUS_GRAVE, volume: 0.85 },
  // une tâche cochée, un article qui part : une bulle
  pris: { prise: 'pris', hauteur: PLUS_GRAVE, volume: 0.9 },
  // pas possible, ou « tu es sûre ? » : deux notes qui descendent
  refus: { prise: 'refus', hauteur: 1, volume: 1 },
  declic: { prise: 'declic', hauteur: 1, volume: 1 },
  compte: { prise: 'note', hauteur: demiTons(3), volume: 1.2 },
  souriez: { prise: 'note', hauteur: demiTons(8), volume: 1.4 },
  // la barre du bas : chaque onglet a sa note, de gauche à droite (la, do, ré, fa, sol)
  onglet1: { prise: 'note', hauteur: 1, volume: 1 },
  onglet2: { prise: 'note', hauteur: demiTons(3), volume: 1 },
  onglet3: { prise: 'note', hauteur: demiTons(5), volume: 0.95 },
  onglet4: { prise: 'note', hauteur: demiTons(8), volume: 0.9 },
  onglet5: { prise: 'note', hauteur: demiTons(10), volume: 0.85 },
}

/** Qui passe devant quand un même geste en demande deux : le bouton violet qui enregistre dit « réussi », pas les deux. */
export const RANG: Record<Touche, number> = {
  bouton: 1, retour: 1, onglet1: 1, onglet2: 1, onglet3: 1, onglet4: 1, onglet5: 1, choisi: 2, retire: 2, violet: 3,
  pris: 4, compte: 4, souriez: 4, refus: 5, reussi: 6, declic: 7,
}

/** Où le son commence vraiment : le MP3 ajoute un petit silence au début, et le doigt ne l'attend pas. En échantillons. */
export function attaque(s: Float32Array): number {
  let c = 0
  for (const v of s) c = Math.max(c, Math.abs(v))
  const i = s.findIndex((v) => Math.abs(v) > c * 0.03)
  return Math.max(0, i - 32)
}

/** Plusieurs choses cochées d'affilée (les courses, les tâches) : chaque son monte d'un cran dans la gamme, puis repart. */
const CRANS = [0, 2, 4, 7, 9, 12].map(demiTons)
export const SUITE_MS = 4000
export const cranDeSuite = (n: number) => CRANS[Math.min(n, CRANS.length - 1)]
