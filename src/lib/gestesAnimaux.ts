// Les gestes des huit compagnons, membre par membre (Elisa, 25 déc. 2026 : « faire bouger les animaux ») : la tête qui
// penche, les oreilles qui frémissent, la queue qui bat, les ailes. components/petVivant.tsx les joue. Les bonds de tout son
// corps, eux, restent dans gestes.ts : les deux se superposent.
import type { Cle, Pistes } from './animer'

export type PartieAnimal = 'corps' | 'tete' | 'oreilleG' | 'oreilleD' | 'queue' | 'aileG' | 'aileD'
export type NomGesteAnimal = 'penche' | 'regarde' | 'oreilles' | 'remue' | 'ondule' | 'renifle' | 'ailes' | 'mange' | 'content'
export type MouvementAnimal = { duree: number; pistes: Pistes<PartieAnimal>; /** ses yeux : de t0 à t1, fermés (`dort`) ou plissés de joie (`rit`) */ yeux?: [t0: number, t1: number, oeil: 'dort' | 'rit'][] }

const R: Cle = [0, 0]
const F: Cle = [1, 0]
const temps = (t0: number, t1: number, n: number, f: (i: number) => [number, number?, number?, number?, number?]): Cle[] =>
  Array.from({ length: n }, (_, i): Cle => [t0 + ((t1 - t0) * i) / (n - 1), ...f(i)])

/** L'angle d'une oreille s'ouvre vers le dehors (elle se couche), celui d'une aile aussi (elle se lève) ; la tête et la queue
 *  penchent vers la droite. `c` : de quel côté (1 : à droite de l'image). */
export function gesteAnimal(nom: NomGesteAnimal, c: 1 | -1 = 1, espece = ''): MouvementAnimal {
  // les ailes d'un hibou, larges et courtes, s'ouvrent moins que celles d'un pingouin
  const o = espece === 'hibou' ? 0.5 : 1
  const pres = c > 0 ? 'oreilleD' : 'oreilleG', loin = c > 0 ? 'oreilleG' : 'oreilleD'
  switch (nom) {
    // la tête penchée, comme s'il écoutait
    case 'penche':
      return {
        duree: 2600,
        pistes: {
          tete: [R, [0.16, 9 * c], [0.24, 7.5 * c], [0.56, 8 * c], [0.7, -3 * c], [0.84, 1 * c], F],
          [loin]: [R, [0.16, -7], [0.24, 2], [0.56, -4], [0.7, 6], F],
          [pres]: [R, [0.18, 10], [0.28, 5], [0.56, 7], [0.72, -4], F],
          queue: [R, [0.2, 7], [0.4, -5], [0.6, 7], [0.8, -4], F],
          aileG: [R, [0.2, 8], [0.6, 5], F],
          aileD: [R, [0.2, 8], [0.6, 5], F],
        },
      }
    case 'regarde':
      return {
        duree: 3000,
        pistes: {
          tete: [R, [0.14, -4 * c, -2 * c], [0.4, -4 * c, -2 * c], [0.56, 4 * c, 2 * c], [0.84, 4 * c, 2 * c], F],
          [pres]: [R, [0.14, -5], [0.4, -2], [0.56, 7], [0.84, 4], F],
          [loin]: [R, [0.14, 7], [0.4, 4], [0.56, -5], [0.84, -2], F],
          queue: [R, [0.14, 6], [0.4, -4], [0.56, -7], [0.84, 4], F],
        },
      }
    // une oreille frémit, puis l'autre
    case 'oreilles':
      return {
        duree: 1700,
        pistes: {
          [pres]: [R, [0.1, 15], [0.2, -3], [0.3, 12], [0.42, 0], [0.7, 0], F],
          [loin]: [R, [0.44, 0], [0.55, 14], [0.66, -3], [0.76, 9], [0.88, 0], F],
          tete: [R, [0.12, 2 * c], [0.44, 0], [0.56, -2 * c], [0.88, 0], F],
        },
      }
    // la queue bat vite, tout l'animal s'en réjouit
    case 'remue':
      return {
        duree: 2600,
        pistes: {
          queue: [R, ...temps(0.05, 0.92, 15, (i): [number] => [i % 2 ? -17 : 20]), F],
          corps: [R, ...temps(0.05, 0.92, 15, (i): [number] => [i % 2 ? -0.9 : 0.9]), F],
          tete: [R, [0.12, 5 * c], [0.5, 4 * c], [0.7, -4 * c], [0.92, -2 * c], F],
          oreilleG: [R, ...temps(0.08, 0.92, 9, (i): [number] => [i % 2 ? 6 : -2]), F],
          oreilleD: [R, ...temps(0.08, 0.92, 9, (i): [number] => [i % 2 ? -2 : 6]), F],
        },
      }
    // la queue ondule lentement (le chat, le renard)
    case 'ondule':
      return {
        duree: 3200,
        pistes: {
          queue: [R, [0.16, 14], [0.36, -8], [0.56, 16], [0.78, -6], F],
          tete: [R, [0.3, 3 * c], [0.7, -2 * c], F],
          [pres]: [R, [0.5, 0], [0.56, 11], [0.63, 0], F],
        },
      }
    // le museau en l'air, trois petits coups
    case 'renifle':
      return {
        duree: 1900,
        pistes: {
          tete: [R, [0.12, 3 * c, 0, -1.2], ...temps(0.2, 0.74, 7, (i): [number, number, number] => [3 * c, 0, i % 2 ? -2.3 : -1]), [0.86, 0, 0, 0.4], F],
          oreilleG: [R, [0.12, -5], [0.74, -4], [0.86, 5], F],
          oreilleD: [R, [0.12, -5], [0.74, -4], [0.86, 5], F],
          queue: [R, ...temps(0.2, 0.74, 5, (i): [number] => [i % 2 ? 6 : -6]), F],
        },
      }
    case 'ailes':
      return {
        duree: 2100,
        pistes: {
          aileG: [R, [0.08, -4 * o], ...temps(0.16, 0.82, 9, (i): [number] => [(i % 2 ? 14 : 46) * o]), F],
          aileD: [R, [0.08, -4 * o], ...temps(0.16, 0.82, 9, (i): [number] => [(i % 2 ? 14 : 46) * o]), F],
          corps: [R, [0.08, 0, 0, 0, 1.03, 0.97], ...temps(0.16, 0.82, 9, (i): [number, number, number, number, number] => (i % 2 ? [0, 0, 0, 1.015, 0.985] : [0, 0, -2.2, 0.99, 1.015])), F],
          tete: [R, [0.3, 4 * c], [0.7, -4 * c], F],
        },
      }
    // le nez dans la gamelle
    case 'mange':
      return {
        duree: 2600,
        yeux: [[0.18, 0.4, 'dort'], [0.5, 0.78, 'rit']],
        pistes: {
          tete: [R, [0.14, 4 * c, 0, 5], ...temps(0.22, 0.8, 9, (i): [number, number, number] => [4 * c, 0, i % 2 ? 6.4 : 4]), [0.92, -2 * c, 0, -0.8], F],
          queue: [R, ...temps(0.14, 0.92, 9, (i): [number] => [i % 2 ? -11 : 12]), F],
          oreilleG: [R, [0.14, 6], [0.8, 5], F],
          oreilleD: [R, [0.14, 6], [0.8, 5], F],
        },
      }
    // caressé : les yeux fermés, la tête qui roule sous la main
    case 'content':
      return {
        duree: 2600,
        yeux: [[0.1, 0.9, 'rit']],
        pistes: {
          corps: [R, [0.2, 0, 0, 0, 1.015, 0.985], [0.5, 0, 0, 0, 0.99, 1.012], [0.8, 0, 0, 0, 1.012, 0.988], F],
          tete: [R, [0.18, 7 * c, 1], [0.42, -6 * c, -1], [0.66, 7 * c, 1], [0.86, -2 * c], F],
          oreilleG: [R, [0.18, 11], [0.42, 6], [0.66, 12], [0.86, 2], F],
          oreilleD: [R, [0.18, 11], [0.42, 6], [0.66, 12], [0.86, 2], F],
          queue: [R, ...temps(0.1, 0.9, 11, (i): [number] => [i % 2 ? -13 : 15]), F],
          aileG: [R, [0.2, 16], [0.5, 6], [0.8, 14], F],
          aileD: [R, [0.2, 16], [0.5, 6], [0.8, 14], F],
        },
      }
  }
}

/** Ce que chacun fait tout seul. */
export const HABITUDES: Record<string, NomGesteAnimal[]> = {
  chat: ['ondule', 'oreilles', 'penche', 'regarde'],
  chien: ['remue', 'penche', 'renifle', 'remue', 'regarde'],
  lapin: ['oreilles', 'renifle', 'penche', 'regarde'],
  renard: ['ondule', 'oreilles', 'penche', 'renifle'],
  panda: ['penche', 'regarde', 'oreilles'],
  koala: ['oreilles', 'penche', 'regarde'],
  pingouin: ['ailes', 'penche', 'regarde'],
  hibou: ['penche', 'ailes', 'regarde'],
}

/** Ce qu'il fait en dormant : rien qui ouvre les yeux. */
export const REVES: Record<string, NomGesteAnimal[]> = {
  chat: ['oreilles', 'ondule'], chien: ['oreilles', 'remue', 'renifle'], lapin: ['oreilles', 'renifle'], renard: ['ondule', 'oreilles'],
  panda: ['oreilles', 'penche'], koala: ['oreilles', 'penche'], pingouin: ['penche', 'ailes'], hibou: ['penche', 'ailes'],
}
