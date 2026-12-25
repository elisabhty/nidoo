// L'historique d'un partage (Elisa, 25 déc. : « Consulter l'historique des accès ») : quand la fiche a été ouverte et relue, et ce
// que le parent a changé. La base le tient elle-même (private.fiche_journal_noter, 20261225213000_partages_suite.sql) ; ici, la
// même règle pour la démo, et les mots.
import type { PartageDemo } from './partages'

export type Evenement = 'cree' | 'ouverte' | 'lue' | 'code' | 'lien' | 'prolonge' | 'modifie' | 'pause' | 'reprise' | 'bloque' | 'suggestion'
export type LigneJournal = { quoi: Evenement; le: string }
export const MAX_JOURNAL = 100
/** Une visite : la page se relit toute seule, on n'écrit donc qu'une ligne par demi-heure. */
const VISITE = 30 * 60e3

type P = Omit<PartageDemo, 'journal'>
export function evenements(avant: P | null, apres: P, journal: LigneJournal[], maintenant = Date.now()): Evenement[] {
  if (!avant) return ['cree']
  const l: Evenement[] = []
  if (avant.jeton !== apres.jeton) l.push('lien')
  else if (avant.code !== apres.code) l.push('code')
  if (Date.parse(apres.fin) > Date.parse(avant.fin)) l.push('prolonge')
  if ([...avant.quoi].sort().join() !== [...apres.quoi].sort().join() || [...avant.contacts].sort().join() !== [...apres.contacts].sort().join() || Date.parse(apres.fin) < Date.parse(avant.fin)) l.push('modifie')
  if (!avant.pause && apres.pause) l.push('pause')
  if (avant.pause && !apres.pause) l.push('reprise')
  if (avant.essais < 5 && apres.essais >= 5) l.push('bloque')
  if (apres.signale && avant.signale_le !== apres.signale_le) l.push('suggestion')
  if (!avant.appareil && apres.appareil) l.push('ouverte')
  else if (apres.vu_le && avant.vu_le !== apres.vu_le && !journal.some((x) => (x.quoi === 'lue' || x.quoi === 'ouverte') && Date.parse(x.le) > maintenant - VISITE)) l.push('lue')
  return l
}
/** La démo : le même objet, avec les lignes ajoutées à son journal. */
export function noter(avant: PartageDemo | null, apres: PartageDemo): PartageDemo {
  const journal = apres.journal ?? [], le = new Date().toISOString()
  return { ...apres, journal: [...journal, ...evenements(avant, apres, journal).map((quoi) => ({ quoi, le }))].slice(-MAX_JOURNAL) }
}
export const MOTS_JOURNAL: Record<Evenement, string> = {
  cree: 'Partage créé', ouverte: 'Fiche ouverte pour la première fois', lue: 'Fiche consultée', code: 'Nouveau code', lien: 'Nouveau lien', prolonge: 'Partage prolongé',
  modifie: 'Informations modifiées', pause: 'Accès suspendu', reprise: 'Accès rétabli', bloque: 'Accès bloqué après 5 codes faux', suggestion: 'Modification proposée',
}
