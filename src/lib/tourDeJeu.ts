import { PANDA } from './parties'
import { elideDe } from './elision'
import { COLS, type GameKind } from './jeux'

// Les mots des jeux à deux (audit du 25 déc.) : le bouton du bas est une action, le tour se dit une seule fois (dans le
// bandeau), et la ligne au-dessus du plateau raconte le dernier coup.

/** « Jouer avec Moka », « Inviter Papa », « Inviter Papa et Léa », « Inviter 3 proches ». */
export function boutonJeu(ids: string[], nomDe: (id: string) => string): string {
  const proches = ids.filter((x) => x !== PANDA)
  if (!proches.length) return ids.length ? `Jouer avec ${nomDe(PANDA)}` : 'Jouer'
  if (proches.length === 1) return `Inviter ${nomDe(proches[0])}`
  if (proches.length === 2) return `Inviter ${nomDe(proches[0])} et ${nomDe(proches[1])}`
  return `Inviter ${proches.length} proches`
}

const CASES = ['en haut à gauche', 'en haut', 'en haut à droite', 'à gauche', 'au centre', 'à droite', 'en bas à gauche', 'en bas', 'en bas à droite']
/** Où est tombé le dernier coup : « colonne 4 », « au centre ». */
export const lieuDuCoup = (kind: GameKind, cell: number) => (kind === 'puissance4' ? `colonne ${(cell % COLS) + 1}` : CASES[cell])

/** La ligne au-dessus du plateau. Avant le premier coup : qui commence et comment jouer ; ensuite, le dernier coup.
 *  Jamais à qui est le tour : le bandeau du haut le dit. */
export function ligneDuPlateau(kind: GameKind, x: { dernier?: number | null; aMoi: boolean; joue: boolean; /** celui qui joue maintenant */ nomTour: string; /** celui qui vient de jouer */ nomAvant: string }): string {
  const vide = x.dernier === undefined || x.dernier === null
  if (vide) {
    const comment = kind === 'puissance4' ? 'Glisse le doigt sur une colonne, puis lâche ton jeton.' : 'Touche une case pour y poser ton symbole.'
    return x.aMoi ? `Tu commences. ${comment}` : `${x.nomTour} commence.`
  }
  const ou = lieuDuCoup(kind, x.dernier!)
  return x.joue && !x.aMoi ? `Tu as joué ${ou}.` : `${x.nomAvant} a joué ${ou}.`
}

/** Le bandeau de la bataille navale : quelle flotte est visée, nommée. */
export const bandeauBataille = (aMoi: boolean, nomAutre: string) => (aMoi ? `Tire sur la flotte ${elideDe(nomAutre)}` : `${nomAutre} vise ta flotte…`)

/** Le bandeau de Dessine et devine : ce que celui qui tient le téléphone peut faire maintenant. */
export function bandeauDessin(x: { phase: 'dessin' | 'devine'; moiDessine: boolean; /** les premiers traits sont arrivés : on peut répondre */ ouvert: boolean; joue: boolean; dessinateur: string; devineur: string }): string {
  if (!x.joue) return x.phase === 'devine' ? `${x.devineur} cherche le mot` : `${x.dessinateur} dessine pour ${x.devineur}`
  if (x.moiDessine) return x.phase === 'devine' ? `${x.devineur} cherche ton mot` : x.ouvert ? `Continue ton dessin pour ${x.devineur}` : `Dessine pour ${x.devineur}`
  if (x.phase === 'devine') return `Devine le dessin ${elideDe(x.dessinateur)}`
  return x.ouvert ? `${x.dessinateur} dessine · Devine maintenant` : `Regarde ${x.dessinateur} dessiner`
}

/** Le bandeau de Moitié-moitié. */
export function bandeauMoitie(x: { /** un dessin recollé est à l'écran */ reunies: boolean; aDessiner: boolean; joue: boolean; autre: string }): string {
  if (x.reunies) return 'Vos deux moitiés sont réunies'
  if (!x.joue) return 'Chacun dessine sa moitié'
  return x.aDessiner ? 'Dessine ta moitié' : `${x.autre} finit sa moitié`
}
