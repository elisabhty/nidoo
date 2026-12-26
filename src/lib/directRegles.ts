// L'activité en direct « prochain rendez-vous » (Elisa, 25 novembre : « l'île dynamique, l'activité de l'écran ») :
// les règles, sans rien de natif (testées à part). Le reste : src/lib/direct.ts et ios/App/App/NidooPlugin.swift.
import type { FamEvent, Member } from './types'
import { familial } from './accesAgenda'
import type { PieceCarte } from './piecesAgenda'
import { minuit, nextOccurrence, plusJours, repeteDe } from './util'

/** iOS garde une activité en direct 8 heures au plus : on ne la propose que pour un rendez-vous dans la journée. */
export const HEURES_MAX = 8
/** Lancée toute seule (à l'ouverture de l'appli) quand le rendez-vous commence dans moins de deux heures. */
export const HEURES_AUTO = 2

/** L'heure de ce rendez-vous s'il peut être suivi sur l'écran verrouillé : il a une heure, il commence
 *  dans plus d'une minute et dans moins de 8 heures. Sinon null. */
export function suivable(e: Pick<FamEvent, 'starts_at' | 'all_day' | 'yearly' | 'weekly' | 'repete' | 'ends_on'>, maintenant = new Date()): Date | null {
  if (e.all_day) return null
  const at = nextOccurrence(e as FamEvent, false, maintenant)
  const dans = at.getTime() - maintenant.getTime()
  return dans > 60_000 && dans <= HEURES_MAX * 3_600_000 ? at : null
}

/** « Toute la maison », « Avec Léa », « Avec Léa et Papa », « Avec Léa, Papa et Noé » (sans moi). */
export function avecQui(e: Pick<FamEvent, 'members'>, members: Pick<Member, 'id' | 'display_name'>[], moi: string): string | null {
  const ids = e.members ?? []
  if (!ids.length) return 'Toute la maison'
  const noms = members.filter((m) => ids.includes(m.id) && m.id !== moi).map((m) => m.display_name)
  if (!noms.length) return null
  return `Avec ${noms.length === 1 ? noms[0] : `${noms.slice(0, -1).join(', ')} et ${noms[noms.length - 1]}`}`
}

/** Me concerne-t-il ? Toute la famille, ou je suis parmi les proches choisis. */
export const meConcerne = (e: Pick<FamEvent, 'members'>, moi: string) => !(e.members ?? []).length || e.members!.includes(moi)

/** Le bouton de la carte. Un vrai billet passe devant tout. Un autre fichier (une ordonnance, une photo) laisse la place à la visio ou à
 *  l'itinéraire ; l'heure venue, on est arrivé : l'iPhone montre le fichier à la place de « Y aller » (Rdv.geste, VuesDirect.swift).
 *  Sans visio ni adresse, le fichier tout de suite. `apres` reste « billet » pour tout fichier : les iPhone d'avant ne connaissent que lui. */
export type Propose = { apres?: 'billet' | 'visio' | 'route'; piece?: PieceCarte }
export function proposer(piece: PieceCarte | null, visio: boolean, route: boolean): Propose {
  const apres = piece === 'billet' ? 'billet' : visio ? 'visio' : route ? 'route' : piece ? 'billet' : undefined
  return { ...(apres ? { apres } : {}), ...(piece ? { piece } : {}) }
}

/** Le prochain rendez-vous à lancer tout seul : il me concerne, il commence dans moins de deux heures,
 *  et on ne l'a pas déjà lancé (ou retiré) pour cette fois-là. */
export function prochainASuivre<E extends FamEvent>(events: E[], moi: string, deja: string[], maintenant = new Date()): { e: E; at: Date } | null {
  let mieux: { e: E; at: Date } | null = null
  for (const e of events) {
    if (!familial(e) || e.kind === 'anniversaire' || !meConcerne(e, moi)) continue
    const at = suivable(e, maintenant)
    if (!at || at.getTime() - maintenant.getTime() > HEURES_AUTO * 3_600_000) continue
    if (deja.includes(cleFois(e.id, at))) continue
    if (!mieux || at < mieux.at) mieux = { e, at }
  }
  return mieux
}

/** Ceux que l'iPhone (iOS 26) lancera tout seul, même Nidoo fermé (Elisa, 26 déc. : plus de notification pour un événement, il lui
 *  faut donc son compte à rebours) : mes prochains rendez-vous, chacun deux heures avant. Trois au plus : iOS compte ceux qui
 *  attendent parmi ses activités en direct, il en faut pour un câlin ou une nuit ; chaque ouverture en prévoit d'autres. */
export const PREVUS_MAX = 3
const JOURS_PREVUS = 14
export function aPrevoir<E extends FamEvent>(events: E[], moi: string, deja: string[], maintenant = new Date()): { e: E; at: Date; montrer: Date }[] {
  const fois: { e: E; at: Date }[] = [], fin = plusJours(maintenant, JOURS_PREVUS)
  for (const e of events) {
    if (!familial(e) || e.kind === 'anniversaire' || e.all_day || !meConcerne(e, moi)) continue
    let de = maintenant
    for (let i = 0, n = 0; i < 40 && n < PREVUS_MAX && de < fin; i++) {
      const at = nextOccurrence(e, false, de)
      if (at > fin) break
      if (at > maintenant && !fois.some((x) => x.e === e && +x.at === +at)) (fois.push({ e, at }), n++)
      if (!repeteDe(e)) break
      de = plusJours(minuit(at > de ? at : de), 1)
    }
  }
  fois.sort((a, b) => +a.at - +b.at)
  return fois
    .map(({ e, at }, i) => {
      // un seul compte à rebours à la fois : celui d'après attend que le précédent soit commencé, sauf s'il lui restait alors moins
      // d'une demi-heure (deux rendez-vous presque à la même heure se montrent tous les deux)
      const avant = fois[i - 1]?.at, tot = new Date(+at - HEURES_AUTO * 3_600_000)
      const montrer = avant && avant > tot && +at - +avant >= 30 * 60_000 ? avant : tot
      // déjà dans les deux heures, mais un autre est à l'écran (l'appli n'en lance qu'un, prochainASuivre) : dans une minute
      return { e, at, montrer: new Date(Math.max(+montrer, +maintenant + 60_000)) }
    })
    .filter((x) => +x.at > +x.montrer + 60_000 && !deja.includes(cleFois(x.e.id, x.at)))
    .sort((a, b) => +a.montrer - +b.montrer)
    .slice(0, PREVUS_MAX)
}

/** Ce que lit l'Apple Watch quand il apparaît (sur l'iPhone, on voit le compte à rebours) : « Dans 2 h, à 14 h · Cabinet ». */
export function annonceDuCompte(at: Date, montrer: Date, lieu?: string): string {
  const m = Math.round((+at - +montrer) / 60_000), h = Math.floor(m / 60), r = m % 60, mn = (n: number) => String(n).padStart(2, '0')
  return `Dans ${h ? `${h}\u00a0h${r ? `\u00a0${mn(r)}` : ''}` : `${r}\u00a0min`}, à ${at.getHours()}\u00a0h${at.getMinutes() ? `\u00a0${mn(at.getMinutes())}` : ''}${lieu ? ` · ${lieu}` : ''}`
}

/** Une fois d'un rendez-vous (il peut revenir chaque semaine) : « id@2026-11-27T14:00 ». */
export const cleFois = (id: string, at: Date) => `${id}@${at.toISOString().slice(0, 16)}`
