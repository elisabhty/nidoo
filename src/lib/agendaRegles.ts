// Ce qui relie le calendrier de l'iPhone à l'agenda de la famille (lib/agendaTelephone.ts), sans le téléphone : testé à part.
import type { Acces } from './accesTaches'
import { familial } from './accesAgenda'
import type { FamEvent, NewEvent, Repete } from './types'

/** Un rendez-vous lu dans le calendrier de l'iPhone. `cle` : le même d'une lecture à l'autre (une fois précise, pour
 *  ceux qui reviennent sans rythme que Nidoo connaît). */
export type RendezVousLu = { cle: string; titre: string; debut: number; fin: number; journee: boolean; lieu?: string; repete?: string }
/** Ce qu'un rendez-vous est devenu ici : son événement (null : supprimé dans Nidoo, on ne le remet pas) et son empreinte. */
export type Suivi = { id: string | null; trace: string }

/** Pas plus de deux cents rendez-vous d'un coup. */
const MAX = 200

const REPETES: readonly string[] = ['jour', 'semaine', '2semaines', 'mois', 'annee']
export const trace = (r: RendezVousLu) => [r.titre, r.debut, r.fin, r.journee ? 1 : 0, r.lieu ?? '', r.repete ?? ''].join('|')

const jourLocal = (ms: number) => {
  const d = new Date(ms)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const DECALAGE_MAX = 14 * 3600_000
/** Le même rendez-vous, au même jour : en voyage, l'iPhone relit une journée entière à minuit d'ici ; ce n'est pas un changement.
 *  (Il partait dans l'agenda de toute la famille, et la journée reculait d'un jour chez ceux restés à la maison.) */
export function inchange(avant: string, r: RendezVousLu): boolean {
  const t = trace(r)
  if (avant === t) return true
  if (!r.journee) return false
  const lire = (x: string) => /^([\s\S]*)\|(\d+)\|(\d+)\|1\|([^|]*)\|([^|]*)$/.exec(x)
  const a = lire(avant), b = lire(t)
  if (!a || !b || a[1] !== b[1] || a[4] !== b[4] || a[5] !== b[5]) return false
  const debut = Number(b[2]) - Number(a[2]), fin = Number(b[3]) - Number(a[3])
  return Math.abs(debut) <= DECALAGE_MAX && Math.abs(fin) <= DECALAGE_MAX && Math.abs(debut - fin) <= 2 * 3600_000
}

/** Le rendez-vous, comme Nidoo range un événement. */
export function versEvenement(r: RendezVousLu): NewEvent {
  const repete = r.repete && REPETES.includes(r.repete) ? (r.repete as Repete) : null
  const dernier = jourLocal(Math.max(r.debut, r.fin - 1))
  const titre = r.titre.trim().slice(0, 60) || 'Rendez-vous'
  // une journée entière : à 9 h, comme celles notées dans Nidoo (à minuit, elle tombait la veille un peu plus à l'ouest)
  const debut = new Date(r.debut)
  if (r.journee) debut.setHours(9, 0, 0, 0)
  return {
    title: titre, kind: /anniv/i.test(titre) ? 'anniversaire' : 'rdv', starts_at: debut.toISOString(), all_day: r.journee,
    yearly: repete === 'annee', weekly: repete === 'semaine', repete,
    ends_on: dernier > jourLocal(r.debut) ? dernier : null, lieu: r.lieu?.trim().slice(0, 200) || null,
  }
}

/** Un rendez-vous importé ne doit pas écraser celui d'un proche ni être associé à une
 *  date plus largement partagée. Les dates déjà suivies gardent leur accès d'origine. */
export function datesSynchronisables(events: FamEvent[], suivis: Record<string, Suivi>, moi: string, acces: Acces) {
  const connus = new Set(Object.values(suivis).map(s => s.id))
  return events.filter(e => e.created_by === moi && (connus.has(e.id) || (
    (e.visibilite ?? 'famille') === acces.visibilite &&
    (e.visible_par ?? []).length === acces.visible_par.length &&
    acces.visible_par.every(id => e.visible_par?.includes(id))
  )))
}

export function nouvelImport(r: RendezVousLu, moi: string, acces: Acces): NewEvent {
  return { ...versEvenement(r), ...acces, ...(familial(acces) ? {} : { members: [moi] }) }
}

/** Ce qu'il y a à faire pour que Nidoo suive le calendrier : à ajouter, à changer, à retirer. */
export function comparer(lus: readonly RendezVousLu[], suivis: Record<string, Suivi>, events: readonly (Pick<FamEvent, 'id' | 'title' | 'starts_at' | 'repete'> & { all_day?: boolean })[], maintenant = Date.now()) {
  const ici = new Map(events.map((e) => [e.id, e]))
  const pris = new Set(Object.values(suivis).map((s) => s.id))
  const ajouter: RendezVousLu[] = []
  const changer: { id: string; r: RendezVousLu }[] = []
  const suite: Record<string, Suivi> = {}
  // tout ce qui existe encore là-bas, même au-delà du plafond : rien de présent n'est retiré
  const vus = new Set(lus.map((r) => r.cle))
  const uniques = [...new Map(lus.map((r) => [r.cle, r])).values()]
  for (const r of uniques.slice(0, MAX)) {
    const avant = suivis[r.cle]
    const t = trace(r)
    if (!avant) {
      // déjà dans Nidoo (ajouté des deux côtés, ou envoyé au calendrier depuis Nidoo) : on le relie, sans le doubler
      const meme = events.find((e) => !pris.has(e.id) && e.title.trim().toLowerCase() === r.titre.trim().toLowerCase() &&
        // (une journée entière : le même jour ; ici elle est rangée à 9 h, là-bas à minuit)
        (Math.abs(Date.parse(e.starts_at) - r.debut) < 60000 || (r.journee && e.all_day !== false && jourLocal(Date.parse(e.starts_at)) === jourLocal(r.debut))))
      if (meme) {
        pris.add(meme.id)
        suite[r.cle] = { id: meme.id, trace: t }
      } else ajouter.push(r)
      continue
    }
    if (avant.id && !ici.has(avant.id)) suite[r.cle] = { id: null, trace: t } // supprimé dans Nidoo : il le reste
    else {
      if (avant.id && !inchange(avant.trace, r)) changer.push({ id: avant.id, r })
      suite[r.cle] = { id: avant.id, trace: t }
    }
  }
  // disparus du calendrier : retirés d'ici, sauf ceux qui sont simplement passés (un souvenir ne s'efface pas)
  const retirer: string[] = []
  for (const [cle, s] of Object.entries(suivis)) {
    if (vus.has(cle) || !s.id) continue
    const e = ici.get(s.id)
    if (e && (e.repete || Date.parse(e.starts_at) > maintenant)) retirer.push(s.id)
  }
  return { ajouter, changer, retirer, suite }
}
