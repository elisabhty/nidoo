// Les gestes des personnages, membre par membre (Elisa, 25 déc. 2026 : « faire bouger les animaux, les personnages »).
// Que des nombres : chaque geste dit où est chaque membre, à chaque instant ; components/PersoVivant.tsx les joue sur la
// marionnette (marionnettes.ts). Chacun part de la pose de repos et y revient : on peut les enchaîner sans à-coup.

import type { Cle, Pistes } from './animer'

export type Partie = 'tout' | 'tronc' | 'tete' | 'brasG' | 'brasD' | 'jambeG' | 'jambeD' | 'ombre'
/** L'angle d'un bras ou d'une jambe s'ouvre vers le dehors : 0 le long du corps, 90 à l'horizontale, 150 levé ; négatif, vers
 *  le milieu du corps. Celui de la tête et du tronc penche vers la droite de l'image. */
export type Mouvement = {
  duree: number
  pistes: Pistes<Partie>
  /** ses yeux : de t0 à t1, fermés (`dort`) ou plissés de joie (`rit`) */
  yeux?: [t0: number, t1: number, oeil: 'dort' | 'rit'][]
  /** les bras passent devant la tête (levés, ou la main au visage) */
  devant?: boolean
  /** il recommence sans fin, tant qu'on ne l'arrête pas (la marche) */
  boucle?: boolean
}

export type NomGeste =
  | 'coucou' | 'joie' | 'danse' | 'rire' | 'applaudit' | 'courage' | 'regarde' | 'etire' | 'soupire' | 'essuie' | 'impatient' | 'gazouille'
  | 'saute' | 'calin' | 'bisou' | 'coeur' | 'marche' | 'reflechit'

const R: Cle = [0, 0]
const F: Cle = [1, 0]
/** Une suite de clés régulières : `n` temps de t0 à t1, la valeur de chacun donnée par `f`. */
const temps = (t0: number, t1: number, n: number, f: (i: number) => [number, number?, number?, number?, number?]): Cle[] =>
  Array.from({ length: n }, (_, i): Cle => [t0 + ((t1 - t0) * i) / (n - 1), ...f(i)])

/** Un geste, fait du côté `c` (1 : le bras de droite de l'image, ou vers quelqu'un à droite ; -1 : à gauche). */
export function gesteDe(nom: NomGeste, c: 1 | -1 = 1): Mouvement {
  const b: Partie = c > 0 ? 'brasD' : 'brasG', o: Partie = c > 0 ? 'brasG' : 'brasD'
  switch (nom) {
    // la main levée loin du visage, trois signes, la tête qui penche du même côté
    case 'coucou':
      return {
        duree: 2500,
        devant: true,
        yeux: [[0.32, 0.64, 'rit']],
        pistes: {
          tout: [R, [0.09, 0, 0, 0, 1.025, 0.97], [0.21, 0, 0, -2, 0.985, 1.02], [0.31, 0, 0, 0, 1.012, 0.988], [0.4, 0], F],
          tronc: [R, [0.24, -2.5 * c], [0.78, -2 * c], F],
          tete: [R, [0.09, -2 * c], [0.27, 6 * c], [0.5, 3.5 * c], [0.7, 6 * c], [0.92, -1 * c], F],
          [b]: [R, [0.09, -10], [0.25, 140], [0.33, 116], [0.42, 144], [0.51, 115], [0.6, 144], [0.69, 116], [0.78, 136], [0.92, -6], F],
          [o]: [R, [0.25, 12], [0.78, 9], F],
        },
      }
    // deux sauts, les bras en l'air
    case 'joie':
      return {
        duree: 2000,
        devant: true,
        yeux: [[0.15, 0.88, 'rit']],
        pistes: {
          tout: [R, [0.1, 0, 0, 0, 1.05, 0.94], [0.25, 0, 0, -12, 0.97, 1.035], [0.4, 0, 0, 0, 1.05, 0.95], [0.55, 0, 0, -9, 0.98, 1.03], [0.7, 0, 0, 0, 1.04, 0.96], [0.82, 0, 0, 0, 0.99, 1.01], F],
          brasG: [R, [0.1, -14], [0.24, 152], [0.4, 128], [0.55, 154], [0.7, 126], [0.86, 24], [0.95, -4], F],
          brasD: [R, [0.1, -14], [0.24, 152], [0.4, 128], [0.55, 154], [0.7, 126], [0.86, 24], [0.95, -4], F],
          jambeG: [R, [0.12, 0], [0.25, 12], [0.4, 0], [0.55, 10], [0.7, 0], F],
          jambeD: [R, [0.12, 0], [0.25, 12], [0.4, 0], [0.55, 10], [0.7, 0], F],
          tete: [R, [0.1, 0, 0, 0.9], [0.25, -4 * c], [0.4, 0, 0, 0.8], [0.55, 4 * c], [0.7, 0, 0, 0.8], F],
          ombre: [R, [0.1, 0, 0, 0, 1.05, 1.05], [0.25, 0, 0, 0, 0.68, 0.68], [0.4, 0, 0, 0, 1.05, 1.05], [0.55, 0, 0, 0, 0.75, 0.75], [0.7, 0, 0, 0, 1.04, 1.04], F],
        },
      }
    // huit temps : un bras, l'autre, et les pieds qui suivent
    case 'danse': {
      const cote = (i: number) => (i % 2 ? 1 : -1) * c
      return {
        duree: 3600,
        devant: true,
        yeux: [[0.1, 0.42, 'rit'], [0.56, 0.9, 'rit']],
        pistes: {
          tout: [R, ...temps(0.05, 0.95, 17, (i): [number, number, number, number, number] => (i % 2 ? [0, 0, -2.4, 0.99, 1.012] : [0, cote(i / 2) * 1.8, 0, 1.025, 0.975])), F],
          tronc: [R, ...temps(0.05, 0.95, 9, (i): [number] => [cote(i) * 4.5]), F],
          tete: [R, ...temps(0.05, 0.95, 9, (i): [number] => [cote(i) * -7]), F],
          brasG: [R, ...temps(0.05, 0.95, 9, (i): [number] => [cote(i) > 0 ? 132 : 38]), F],
          brasD: [R, ...temps(0.05, 0.95, 9, (i): [number] => [cote(i) > 0 ? 38 : 132]), F],
          jambeG: [R, ...temps(0.05, 0.95, 9, (i): [number, number, number] => (cote(i) > 0 ? [7, 0, -2.2] : [0, 0, 0])), F],
          jambeD: [R, ...temps(0.05, 0.95, 9, (i): [number, number, number] => (cote(i) > 0 ? [0, 0, 0] : [7, 0, -2.2])), F],
        },
      }
    }
    // les mains sur le ventre, les épaules qui sautent
    case 'rire':
      return {
        duree: 2000,
        yeux: [[0.1, 0.9, 'rit']],
        pistes: {
          tout: [R, ...temps(0.12, 0.84, 11, (i): [number, number, number, number, number] => (i % 2 ? [0, 0, -1.5, 0.992, 1.01] : [0, 0, 0, 1.012, 0.985])), F],
          tronc: [R, [0.14, -3 * c], [0.5, 2 * c], [0.84, -2 * c], F],
          tete: [R, [0.14, -5 * c, 0, -0.4], [0.5, 4 * c, 0, -0.3], [0.84, -4 * c], F],
          brasG: [R, [0.14, -64, 0, 0, 1, 0.66], [0.84, -62, 0, 0, 1, 0.66], F],
          brasD: [R, [0.14, -58, 0, 0, 1, 0.68], [0.84, -56, 0, 0, 1, 0.68], F],
        },
      }
    case 'applaudit':
      return {
        duree: 2300,
        yeux: [[0.18, 0.86, 'rit']],
        pistes: {
          tout: [R, ...temps(0.12, 0.88, 13, (i): [number, number, number, number, number] => (i % 2 ? [0, 0, -1.3, 0.995, 1.008] : [0, 0, 0, 1.01, 0.988])), F],
          tete: [R, [0.14, 4 * c], [0.5, -4 * c], [0.86, 3 * c], F],
          brasG: [R, ...temps(0.14, 0.86, 13, (i): [number, number, number, number, number] => [i % 2 ? -46 : -76, 0, 0, 1, 0.7]), F],
          brasD: [R, ...temps(0.14, 0.86, 13, (i): [number, number, number, number, number] => [i % 2 ? -46 : -76, 0, 0, 1, 0.7]), F],
        },
      }
    // le poing en l'air, trois fois
    case 'courage':
      return {
        duree: 2300,
        devant: true,
        yeux: [[0.5, 0.86, 'rit']],
        pistes: {
          tout: [R, [0.1, 0, 0, 0, 1.03, 0.96], ...temps(0.22, 0.74, 7, (i): [number, number, number, number, number] => (i % 2 ? [0, 0, 0, 1.02, 0.975] : [0, 0, -2.6, 0.985, 1.02])), F],
          tronc: [R, [0.22, -3 * c], [0.76, -3 * c], F],
          tete: [R, [0.22, 4 * c], [0.76, 3 * c], F],
          [b]: [R, [0.1, -12], ...temps(0.22, 0.74, 7, (i): [number, number, number, number, number] => (i % 2 ? [146, 0, 1.2, 1, 0.8] : [156, 0, -0.6, 1, 1.04])), [0.92, -5], F],
          [o]: [R, [0.2, 32, 0, 0, 1, 0.84], [0.8, 32, 0, 0, 1, 0.84], F],
        },
      }
    case 'regarde':
      return {
        duree: 3000,
        pistes: {
          tronc: [R, [0.16, -1.5], [0.4, -1.5], [0.58, 1.5], [0.84, 1.5], F],
          tete: [R, [0.16, -5, -1.6], [0.4, -5, -1.6], [0.58, 5, 1.6], [0.84, 5, 1.6], F],
          brasG: [R, [0.16, 5], [0.4, 4], [0.58, -2], F],
          brasD: [R, [0.16, -2], [0.4, -2], [0.58, 5], [0.84, 4], F],
        },
      }
    // un doigt au menton, la tête penchée
    case 'reflechit':
      return {
        duree: 3200,
        devant: true,
        pistes: {
          tronc: [R, [0.18, 1.5 * c], [0.84, 1.5 * c], F],
          tete: [R, [0.18, 6 * c, 0, -0.3], [0.5, 7 * c, 0, -0.3], [0.84, 6 * c, 0, -0.3], F],
          [b]: [R, [0.18, -146, 0, 0, 1, 0.52], [0.34, -141, 0, 0, 1, 0.52], [0.5, -147, 0, 0, 1, 0.52], [0.66, -141, 0, 0, 1, 0.52], [0.84, -146, 0, 0, 1, 0.52], F],
          [o]: [R, [0.18, -66, 0, 0, 1, 0.64], [0.84, -66, 0, 0, 1, 0.64], F],
        },
      }
    // il bâille, les bras tendus vers le ciel
    case 'etire':
      return {
        duree: 3400,
        devant: true,
        yeux: [[0.13, 0.76, 'dort']],
        pistes: {
          tout: [R, [0.12, 0, 0, 0, 1.012, 0.985], [0.4, 0, 0, 0, 0.985, 1.028], [0.62, 0, 0, 0, 0.985, 1.028], [0.8, 0, 0, 0, 1.02, 0.975], F],
          tete: [R, [0.12, 0, 0, 0.6], [0.4, -5 * c, 0, -0.6], [0.62, -6 * c, 0, -0.6], [0.8, 2 * c, 0, 1], F],
          brasG: [R, [0.12, 8], [0.4, 160], [0.5, 154], [0.62, 162], [0.8, 10], [0.9, -4], F],
          brasD: [R, [0.12, 8], [0.42, 158], [0.52, 163], [0.62, 156], [0.82, 10], [0.91, -4], F],
        },
      }
    case 'soupire':
      return {
        duree: 3200,
        yeux: [[0.34, 0.66, 'dort']],
        pistes: {
          tout: [R, [0.22, 0, 0, 0, 0.99, 1.014], [0.44, 0, 0, 0, 1.014, 0.974], [0.74, 0, 0, 0, 1.01, 0.98], F],
          tete: [R, [0.22, -2 * c, 0, -0.5], [0.46, 7 * c, 0, 1.6], [0.74, 6 * c, 0, 1.4], F],
          brasG: [R, [0.22, 5], [0.46, -5], [0.74, -4], F],
          brasD: [R, [0.22, 5], [0.46, -5], [0.74, -4], F],
        },
      }
    // il se frotte l'oeil
    case 'essuie':
      return {
        duree: 3000,
        devant: true,
        yeux: [[0.16, 0.76, 'dort']],
        pistes: {
          tronc: [R, [0.2, 2 * c], [0.78, 2 * c], F],
          tete: [R, [0.2, 7 * c, 0, 1], [0.78, 6 * c, 0, 1], F],
          [b]: [R, [0.2, -160, 0, 0, 1, 0.66], ...temps(0.3, 0.7, 5, (i): [number, number, number, number, number] => [i % 2 ? -160 : -169, 0, 0, 1, 0.66]), [0.78, -160, 0, 0, 1, 0.66], F],
          [o]: [R, [0.2, -4], [0.78, -4], F],
        },
      }
    // les poings sur les hanches, le pied qui tape
    case 'impatient':
      return {
        duree: 2600,
        pistes: {
          tronc: [R, [0.14, -1.5 * c], [0.86, -1.5 * c], F],
          tete: [R, [0.14, -5 * c], [0.5, -3 * c], [0.86, -5 * c], F],
          brasG: [R, [0.14, 34, 0, 0, 1, 0.8], [0.86, 34, 0, 0, 1, 0.8], F],
          brasD: [R, [0.14, 34, 0, 0, 1, 0.8], [0.86, 34, 0, 0, 1, 0.8], F],
          [c > 0 ? 'jambeD' : 'jambeG']: [R, ...temps(0.18, 0.82, 11, (i): [number, number, number] => (i % 2 ? [5, 0, -1.9] : [3, 0, 0])), F],
        },
      }
    // un bébé content : ses bras battent, il se balance
    case 'gazouille':
      return {
        duree: 2200,
        devant: true,
        yeux: [[0.12, 0.5, 'rit'], [0.62, 0.9, 'rit']],
        pistes: {
          tout: [R, ...temps(0.1, 0.9, 11, (i): [number, number, number, number, number] => (i % 2 ? [0, 0, -2.2, 0.985, 1.02] : [0, 0, 0, 1.025, 0.97])), F],
          tronc: [R, [0.2, 4], [0.4, -4], [0.6, 4], [0.8, -4], F],
          tete: [R, [0.2, -6], [0.4, 6], [0.6, -6], [0.8, 6], F],
          brasG: [R, ...temps(0.1, 0.9, 11, (i): [number] => [i % 2 ? 142 : 96]), F],
          brasD: [R, ...temps(0.1, 0.9, 11, (i): [number] => [i % 2 ? 142 : 96]), F],
          jambeG: [R, [0.2, 0], [0.4, 6, 0, -1.8], [0.6, 0], [0.8, 6, 0, -1.8], F],
          jambeD: [R, [0.2, 6, 0, -1.8], [0.4, 0], [0.6, 6, 0, -1.8], [0.8, 0], F],
        },
      }
    // on l'a touché : un petit bond, les bras qui s'ouvrent
    case 'saute':
      return {
        duree: 950,
        yeux: [[0.18, 0.86, 'rit']],
        pistes: {
          tout: [R, [0.18, 0, 0, 0, 1.06, 0.92], [0.44, 0, 0, -8, 0.97, 1.04], [0.7, 0, 0, 0, 1.05, 0.95], [0.86, 0, 0, 0, 0.99, 1.01], F],
          brasG: [R, [0.18, -10], [0.44, 84], [0.72, 30], F],
          brasD: [R, [0.18, -10], [0.44, 84], [0.72, 30], F],
          jambeG: [R, [0.2, 0], [0.44, 10], [0.7, 0], F],
          jambeD: [R, [0.2, 0], [0.44, 10], [0.7, 0], F],
          tete: [R, [0.18, 0, 0, 1], [0.44, 4 * c], [0.7, 0, 0, 0.8], F],
          ombre: [R, [0.44, 0, 0, 0, 0.75, 0.75], [0.7, 0], F],
        },
      }
    // les bras grands ouverts, puis serrés contre l'autre, joue contre joue
    case 'calin':
      return {
        duree: 2600,
        yeux: [[0.2, 0.92, 'rit']],
        pistes: {
          tout: [R, [0.12, 0, -1 * c, 0, 1.02, 0.98], [0.3, 0, 4 * c], ...temps(0.42, 0.84, 5, (i): [number, number, number, number, number] => (i % 2 ? [0, 5 * c, 0, 0.985, 1.012] : [0, 4 * c, 0, 1.008, 0.99])), F],
          tronc: [R, [0.12, -3 * c], [0.3, 6 * c], [0.84, 6 * c], F],
          tete: [R, [0.12, -3 * c], [0.32, 9 * c], [0.84, 8 * c], F],
          [b]: [R, [0.12, 104], [0.3, 72], ...temps(0.42, 0.84, 5, (i): [number] => [i % 2 ? 66 : 74]), F],
          [o]: [R, [0.12, 104], [0.3, -52, 0, 0, 1, 0.84], ...temps(0.42, 0.84, 5, (i): [number, number, number, number, number] => [i % 2 ? -58 : -50, 0, 0, 1, 0.84]), F],
        },
      }
    case 'bisou':
      return {
        duree: 2600,
        yeux: [[0.2, 0.46, 'dort'], [0.54, 0.86, 'rit']],
        pistes: {
          tout: [R, [0.22, 0, 3 * c], [0.3, 0, 5.5 * c], [0.38, 0, 3 * c], [0.46, 0, 5.5 * c], [0.56, 0, 1 * c], F],
          tronc: [R, [0.22, 7 * c], [0.3, 9 * c], [0.38, 7 * c], [0.46, 9 * c], [0.6, 1 * c], F],
          tete: [R, [0.22, 6 * c], [0.3, 10 * c], [0.38, 6 * c], [0.46, 10 * c], [0.6, -3 * c], [0.86, 2 * c], F],
          brasG: [R, [0.22, c > 0 ? -12 : 24], [0.46, c > 0 ? -12 : 24], [0.62, 12], F],
          brasD: [R, [0.22, c > 0 ? 24 : -12], [0.46, c > 0 ? 24 : -12], [0.62, 12], F],
          jambeG: [R, [0.24, c > 0 ? 9 : 0, 0, c > 0 ? -1.6 : 0], [0.48, c > 0 ? 9 : 0, 0, c > 0 ? -1.6 : 0], [0.6, 0], F],
          jambeD: [R, [0.24, c > 0 ? 0 : 9, 0, c > 0 ? 0 : -1.6], [0.48, c > 0 ? 0 : 9, 0, c > 0 ? 0 : -1.6], [0.6, 0], F],
        },
      }
    // les mains sur le coeur, puis tendues
    case 'coeur':
      return {
        duree: 2600,
        yeux: [[0.16, 0.42, 'dort'], [0.46, 0.88, 'rit']],
        pistes: {
          tout: [R, [0.3, 0, 0, 0, 0.99, 1.01], [0.44, 0, 0, 0, 1.015, 0.985], [0.54, 0, 0, -1.4], [0.64, 0], F],
          tete: [R, [0.18, 5 * c, 0, 0.6], [0.4, 5 * c, 0, 0.6], [0.54, -4 * c], [0.86, -3 * c], F],
          brasG: [R, [0.18, -72, 0, 0, 1, 0.72], [0.4, -74, 0, 0, 1, 0.72], [0.54, 92], [0.7, 82], [0.86, 86], F],
          brasD: [R, [0.18, -72, 0, 0, 1, 0.72], [0.4, -74, 0, 0, 1, 0.72], [0.54, 92], [0.7, 82], [0.86, 86], F],
        },
      }
    // un pas après l'autre : le pied se lève, les bras balancent
    case 'marche':
      return {
        duree: 620,
        boucle: true,
        pistes: {
          tout: [[0, 1.4], [0.25, 0, 0, -1.7], [0.5, -1.4], [0.75, 0, 0, -1.7], [1, 1.4]],
          jambeG: [[0, 0], [0.25, 5, 0, -3.4], [0.5, 0], [1, 0]],
          jambeD: [[0, 0], [0.5, 0], [0.75, 5, 0, -3.4], [1, 0]],
          brasG: [[0, -8], [0.5, 20], [1, -8]],
          brasD: [[0, 20], [0.5, -8], [1, 20]],
          tete: [[0, -1.4], [0.5, 1.4], [1, -1.4]],
        },
      }
  }
}

/** Ce qu'il fait tout seul, selon son humeur du jour (null : pas encore donnée). */
export const HUMEURS: Record<string, NomGeste[]> = {
  heureux: ['coucou', 'joie', 'rire', 'regarde'],
  fete: ['danse', 'joie', 'applaudit', 'danse'],
  motive: ['courage', 'joie', 'coucou', 'applaudit'],
  serein: ['regarde', 'coucou', 'etire', 'reflechit'],
  nostalgique: ['reflechit', 'regarde', 'soupire', 'coeur'],
  bof: ['regarde', 'soupire', 'reflechit'],
  fatigue: ['etire', 'soupire', 'essuie'],
  malade: ['soupire', 'essuie', 'regarde'],
  stresse: ['impatient', 'regarde', 'soupire'],
  agace: ['impatient', 'soupire', 'regarde'],
  triste: ['soupire', 'essuie', 'regarde'],
  chagrin: ['essuie', 'soupire', 'regarde'],
}
const NEUTRE: NomGeste[] = ['regarde', 'coucou', 'reflechit', 'rire']
/** Les humeurs où même un bébé n'a pas envie de gazouiller. */
const PAS_GAI = ['fatigue', 'malade', 'stresse', 'agace', 'triste', 'chagrin', 'bof']

/** Les gestes d'une personne : selon son humeur, son âge (3 : un bébé), et la nuit (on bâille). */
export function gestesDe(mood: string | null | undefined, age: number, nuit: boolean): NomGeste[] {
  const base = (mood && HUMEURS[mood]) || NEUTRE
  if (age === 3) return mood && PAS_GAI.includes(mood) ? ['essuie', 'regarde', 'etire'] : ['gazouille', 'coucou', 'regarde', 'applaudit']
  return nuit && !(mood && ['fete', 'heureux', 'motive'].includes(mood)) ? ['etire', ...base.filter((g) => g !== 'joie'), 'etire'] : base
}
