import { ETAPES_1 } from './partie1'
import { ETAPES_2 } from './partie2'
import { ETAPES_3 } from './partie3'
import { ETAPES_4 } from './partie4'
import { ETAPES_5 } from './partie5'

/** La préparation d'une recette (Elisa, 2 déc. : « il n'y a pas les étapes des recettes »), recoupée avec des
 *  recettes de référence en ligne (750g, sites de cuisine du Maghreb et d'Afrique, Santé publique France pour bébé) :
 *  le temps (préparation et cuisson), la difficulté, le repos à part (au frais, marinade, trempage, pousse, repos de
 *  pâte ; « ~ » devant = facultatif ou conseillé) et les étapes, au tutoiement. */
export type Preparation = { minutes: number; difficulte: 'facile' | 'moyen'; repos: string | null; reposFacultatif: boolean; etapes: string[]; ensemble: boolean[] }

// des espaces insécables : « : », « ; », « 20 min » ne partent jamais seuls à la ligne
const net = (t: string) =>
  t
    .replace(/ ([:;!?»])/g, '\u00a0$1')
    .replace(/« /g, '«\u00a0')
    // les heures sans espace (Elisa, 2 déc. : « 2h30 plutôt ») : « 2h30 », « 1h », « 3 à 6h »
    .replace(/(\d) h (\d{2})\b/g, '$1h$2')
    .replace(/(\d) h\b/g, '$1h')
    .replace(/(\d) (min|°C|cl|l|g|ml)\b/g, '$1\u00a0$2')

const PREPARATIONS = new Map<string, Preparation>()
for (const bloc of [ETAPES_1, ETAPES_2, ETAPES_3, ETAPES_4, ETAPES_5].join('\n').split(/^# /m).slice(1)) {
  const [tete, ...lignes] = bloc.trim().split('\n')
  const [id, minutes, difficulte, repos = ''] = tete.split('|').map((x) => x.trim())
  PREPARATIONS.set(id, {
    minutes: Number(minutes),
    difficulte: difficulte === 'moyen' ? 'moyen' : 'facile',
    repos: repos ? net(repos.replace(/^~/, '')) : null,
    reposFacultatif: repos.startsWith('~'),
    etapes: lignes.map((l) => net(l.trim().replace(/^& /, ''))).filter(Boolean),
    // « & » devant une étape : elle se fait en même temps que la précédente
    ensemble: lignes.map((l) => l.trim()).filter(Boolean).map((l) => l.startsWith('& ')),
  })
}

export const preparationDe = (id: string): Preparation | null => PREPARATIONS.get(id) ?? null

/** Pas pour tout le monde (le rapport du 2 déc. : œufs crus, poisson cru, huîtres, foie gras, mayonnaise maison) :
 *  une ligne discrète dans la fiche. */
const GROSSESSE = 'pas pour les tout-petits ni pendant la grossesse'
const ATTENTION: Record<string, string> = {
  D08: `Œufs crus : ${GROSSESSE}.`,
  D09: `Œufs crus : ${GROSSESSE}.`,
  SG01: `Poisson cru : ${GROSSESSE}.`,
  SG02: `Poisson cru : ${GROSSESSE}.`,
  E02: `Huîtres crues : ${GROSSESSE}.`,
  E01: `Foie gras : ${GROSSESSE}.`,
}
const MAYO = `Mayonnaise maison (œufs crus) : ${GROSSESSE} ; celle du commerce convient.`
export const attentionDe = (r: { id: string; ingredients: { nom: string }[] }): string | null =>
  net(ATTENTION[r.id] ?? (r.ingredients.some((i) => i.nom === 'Mayonnaise') ? MAYO : '')) || null
export const idsAvecEtapes = () => [...PREPARATIONS.keys()]

/** « 45 min », « 1h », « 1h30 » */
export function duree(min: number): string {
  if (min < 60) return `${min}\u00a0min`
  const h = Math.floor(min / 60)
  const m = min % 60
  return m ? `${h}h${String(m).padStart(2, '0')}` : `${h}h`
}
