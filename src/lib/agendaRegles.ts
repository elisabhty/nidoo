// Ce qui relie le calendrier de l'iPhone à l'agenda de la famille (lib/agendaTelephone.ts), sans le téléphone : testé à part.
import type { Acces } from './accesTaches'
import { familial } from './accesAgenda'
import type { FamEvent, NewEvent, Repete } from './types'

/** Un rendez-vous lu dans le calendrier de l'iPhone. `cle` : le même d'une lecture à l'autre (une fois précise, pour
 *  ceux qui reviennent sans rythme que Nidoo connaît). */
export type RendezVousLu = { cle: string; titre: string; debut: number; fin: number; journee: boolean; lieu?: string; repete?: string }
/** Ce qu'un rendez-vous est devenu ici : son événement (null : supprimé dans Nidoo, on ne le remet pas) et son empreinte. `chez` : un
 *  proche suit le même calendrier et l'a déjà apporté, c'est son événement à lui ; `depuis` : changé là-bas, on attend qu'il suive. */
export type Suivi = { id: string | null; trace: string; chez?: string; depuis?: number }

/** Pas plus de deux cents rendez-vous d'un coup. */
const MAX = 200

/** L'iPhone d'un proche suit le changement à sa prochaine ouverture. Deux jours après, c'est qu'il ne suit plus ce calendrier. */
const ATTENTE = 2 * 864e5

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

/** Son nom dans Nidoo : soixante lettres au plus. */
const titreDe = (r: RendezVousLu) => r.titre.trim().slice(0, 60).trim() || 'Rendez-vous'

/** Le rendez-vous, comme Nidoo range un événement. */
export function versEvenement(r: RendezVousLu): NewEvent {
  const repete = r.repete && REPETES.includes(r.repete) ? (r.repete as Repete) : null
  const dernier = jourLocal(Math.max(r.debut, r.fin - 1))
  const titre = titreDe(r)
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

/** Ce que les proches montrent à toute la maison : si l'un d'eux suit le même calendrier (celui de la famille, les jours fériés), son
 *  rendez-vous est déjà là (l'audit du 28 déc. : il arrivait une fois par parent). */
export const datesDesProches = (events: FamEvent[], moi: string) => events.filter((e) => e.created_by !== moi && familial(e))

export function nouvelImport(r: RendezVousLu, moi: string, acces: Acces): NewEvent {
  return { ...versEvenement(r), ...acces, ...(familial(acces) ? {} : { members: [moi] }) }
}

type DateVue = Pick<FamEvent, 'id' | 'title' | 'starts_at' | 'repete'> & { all_day?: boolean; lieu?: string | null }
/** Ce qu'il y a à faire pour que Nidoo suive le calendrier : à ajouter, à changer, à retirer. `proches` : voir `datesDesProches`. */
export function comparer(lus: readonly RendezVousLu[], suivis: Record<string, Suivi>, events: readonly DateVue[], maintenant = Date.now(), proches: readonly DateVue[] = []) {
  const nu = (t: string | null | undefined) => (t ?? '').trim().toLowerCase()
  // (un nom de plus de soixante lettres est coupé en arrivant ici : il se reconnaît quand même)
  const pareil = (e: DateVue, r: RendezVousLu) => (nu(e.title) === nu(r.titre) || nu(e.title) === nu(titreDe(r))) &&
    // (une journée entière : le même jour ; ici elle est rangée à 9 h, là-bas à minuit)
    (Math.abs(Date.parse(e.starts_at) - r.debut) < 60000 || (r.journee && e.all_day !== false && jourLocal(Date.parse(e.starts_at)) === jourLocal(r.debut)))
  /** Le même, apporté par un proche : là, tout doit être pareil, l'endroit et le rythme aussi. */
  const chezUnProche = (r: RendezVousLu) => {
    const v = versEvenement(r)
    return proches.find((e) => pareil(e, r) && !!e.all_day === r.journee && nu(e.lieu) === nu(v.lieu) && (e.repete ?? null) === (v.repete ?? null))
  }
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
      const meme = events.find((e) => !pris.has(e.id) && pareil(e, r)), sien = meme ? null : chezUnProche(r)
      if (meme) {
        pris.add(meme.id)
        suite[r.cle] = { id: meme.id, trace: t }
      } else if (sien) suite[r.cle] = { id: null, trace: t, chez: sien.id }
      else ajouter.push(r)
      continue
    }
    if (avant.chez) {
      const sien = inchange(avant.trace, r) ? null : chezUnProche(r)
      if (inchange(avant.trace, r)) suite[r.cle] = { id: null, trace: avant.trace, chez: avant.chez }
      else if (sien) suite[r.cle] = { id: null, trace: t, chez: sien.id }
      // retiré de Nidoo entre-temps : il le reste
      else if (!proches.some((e) => e.id === avant.chez)) suite[r.cle] = { id: null, trace: t }
      else if (maintenant - (avant.depuis ?? maintenant) < ATTENTE) suite[r.cle] = { ...avant, depuis: avant.depuis ?? maintenant }
      // il ne suit plus ce calendrier : la nouvelle heure ne se perd pas
      else ajouter.push(r)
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
