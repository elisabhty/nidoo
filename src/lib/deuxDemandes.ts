// Les demandes d'un planning de garde, les unes par rapport aux autres : sans rien d'autre, pour que la démo et les documents
// s'en servent aussi.
import type { Demande } from './deuxMaisons'

/** L'historique : tout, sauf ce qui a été retiré avant que l'autre l'ait vu (Elisa, 24 déc.). */
export const aGarder = (l: Demande[]) => l.filter((d) => d.etat !== 'annule' || !!d.vu_at)

/** Deux gestes faits d'un coup : « proposer autre chose » répond à la demande et en crée une, à la même heure. */
const memeInstant = (a: string | null, b: string) => !!a && Math.abs(Date.parse(a) - Date.parse(b)) < 3000
/** La demande qui a remplacé celle-ci : une autre date proposée par l'autre, ou la mienne que j'ai changée. */
export const remplaceePar = (l: Demande[], d: Demande) => (d.etat === 'non' || d.etat === 'annule' ? l.find((z) => z.id !== d.id && z.genre === d.genre && memeInstant(d.repondu_at, z.created_at) && (z.par === d.par) === (d.etat === 'annule')) : undefined)
/** Celle à laquelle celle-ci répond. */
export const enReponseA = (l: Demande[], d: Demande) => l.find((z) => z.etat === 'non' && remplaceePar(l, z)?.id === d.id)
