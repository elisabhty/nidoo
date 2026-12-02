import { ETAPES_1 } from './partie1'
import { ETAPES_2 } from './partie2'
import { ETAPES_3 } from './partie3'
import { ETAPES_4 } from './partie4'
import { ETAPES_5 } from './partie5'

/** La préparation d'une recette (Elisa, 2 déc. : « il n'y a pas les étapes des recettes ») : le temps (préparation
 *  et cuisson), la difficulté, le repos éventuel (au frais, une nuit de trempage) et les étapes, au tutoiement. */
export type Preparation = { minutes: number; difficulte: 'facile' | 'moyen'; repos: string | null; etapes: string[] }

const PREPARATIONS = new Map<string, Preparation>()
for (const bloc of [ETAPES_1, ETAPES_2, ETAPES_3, ETAPES_4, ETAPES_5].join('\n').split(/^# /m).slice(1)) {
  const [tete, ...lignes] = bloc.trim().split('\n')
  const [id, minutes, difficulte, repos] = tete.split('|').map((x) => x.trim())
  PREPARATIONS.set(id, {
    minutes: Number(minutes),
    difficulte: difficulte === 'moyen' ? 'moyen' : 'facile',
    repos: repos || null,
    etapes: lignes.map((l) => l.trim()).filter(Boolean),
  })
}

export const preparationDe = (id: string): Preparation | null => PREPARATIONS.get(id) ?? null
export const idsAvecEtapes = () => [...PREPARATIONS.keys()]

/** « 45 min », « 1 h », « 1 h 30 » */
export function duree(min: number): string {
  if (min < 60) return `${min} min`
  const h = Math.floor(min / 60)
  const m = min % 60
  return m ? `${h} h ${String(m).padStart(2, '0')}` : `${h} h`
}
