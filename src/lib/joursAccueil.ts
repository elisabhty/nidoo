// Les jours de l'accueil (Elisa, 25 déc.) : « aujourd'hui », « demain », « dans 3 jours », dit une seule fois, au-dessus de la
// carte du jour. Pas d'heures ni de minutes qui défilent, pas de rond : « ça fait stresser ». L'heure du rendez-vous reste
// écrite, en petit.
import { aussiMaison } from './fuseau'
import { finDe, joursEnPlus, timeLabel } from './util'
import type { FamEvent } from './types'

const HEURE = 3600_000, JOUR = 24 * HEURE
const minuit = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate())
/** jours de calendrier entre deux moments (un changement d'heure ne compte pas) */
export const joursEntre = (de: Date, a: Date) => Math.round((minuit(a).getTime() - minuit(de).getTime()) / JOUR)

type Rdv = Pick<FamEvent, 'all_day' | 'starts_at' | 'ends_on' | 'fuseau'>
const surPlusieursJours = (e: Rdv) => joursEnPlus({ yearly: false, ...e }) > 0

/** Combien de temps après son heure un rendez-vous compte encore (comme le widget) : on ne connaît pas sa fin. */
export const DUREE = 3 * HEURE

/** Où en est un rendez-vous : à venir, en cours, ou passé (il a une heure, et elle est loin). */
export function moment(e: Rdv, at: Date, now: Date): 'avenir' | 'encours' | 'passe' {
  if (e.all_day || surPlusieursJours(e)) return joursEntre(now, at) > 0 ? 'avenir' : 'encours'
  const d = now.getTime() - at.getTime()
  return d < 0 ? 'avenir' : d <= DUREE ? 'encours' : 'passe'
}

/** Sa place sur l'accueil : ce qui a une heure aujourd'hui, puis ce qui dure toute la journée (l'anniversaire du jour ne cache pas
 *  le judo dans 25 min), puis les jours suivants ; ce qui est passé, en dernier. */
export function placeDe(e: Rdv, at: Date, now: Date): number {
  const m = moment(e, at, now)
  if (m === 'passe') return at.getTime() + 1e14
  if (m === 'encours' && (e.all_day || surPlusieursJours(e))) return minuit(now).getTime() + JOUR - 1
  return at.getTime()
}

/** Le jour où on le vit : un séjour commencé avant-hier, c'est aujourd'hui. */
export const jourVu = (e: Rdv, at: Date, now: Date) => (moment(e, at, now) === 'encours' ? now : at)

/** « Aujourd'hui », « Demain », « Dans 3 jours » */
export function dansJours(d: Date, now: Date): string {
  const n = joursEntre(now, d)
  return n <= 0 ? 'Aujourd’hui' : n === 1 ? 'Demain' : `Dans ${n} jours`
}
/** Le jour au-dessus de sa carte : [« Demain », « samedi 26 déc. »], [« Dans 3 jours », « lundi 28 déc. »]. */
export const jourTitre = (d: Date, now: Date): [string, string] => [dansJours(d, now), d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'short' })]

/** Quand, dans sa journée : « 15h00 », « 13h30 · en cours », « Toute la journée », « Jusqu'au sam. 2 janv. » pour un séjour. */
export function heureDite(e: Rdv, at: Date, now: Date): string {
  const m = moment(e, at, now)
  if (surPlusieursJours(e)) {
    const fin = `usqu’au ${new Date(at.getFullYear(), at.getMonth(), at.getDate() + joursEnPlus({ yearly: false, ...e })).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })}`
    return e.all_day || m === 'encours' ? `J${fin}` : `${timeLabel(at)}${aussiMaison(at, e.fuseau)} · j${fin}`
  }
  return e.all_day ? 'Toute la journée' : `${timeLabel(at)}${m === 'avenir' ? aussiMaison(at, e.fuseau) : ''}${m === 'encours' ? ' · en cours' : m === 'passe' ? ' · passé' : ''}`
}

const DIT_LE_REPAS = /repas|d[iî]ner|d[ée]jeuner|brunch|p[' -]?tit.?d[ée]j|go[uû]ter|ap[ée]ro|resto|restaurant|pique.?nique|barbecue|raclette|cr[eê]pe|pizza|fondue|souper|buffet|r[ée]veillon|cuisine|manger/i
/** Un repas dont le nom ne le dit pas (« Suis-je » à 20h00 : Elisa, 25 déc.) : « Dîner », « Déjeuner », à côté de l'heure. */
export function motDuRepas(e: Rdv & Pick<FamEvent, 'kind' | 'title'>, at: Date): string {
  if (e.kind !== 'repas' || DIT_LE_REPAS.test(e.title)) return ''
  const h = at.getHours()
  return e.all_day || surPlusieursJours(e) ? 'Repas' : h >= 18 || h < 4 ? 'Dîner' : h >= 11 && h < 15 ? 'Déjeuner' : 'Repas'
}

type Rang<T> = { e: Rdv | null; at: Date; /** il s'en va : il garde sa place, le temps de se replier */ part: boolean } & T
export type Journee<T> = { cle: string; jour: Date; lignes: (Rang<T> & { passe: boolean })[] }
const cleJour = (d: Date) => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-')
/** Une journée, une carte (Elisa, 25 déc. : « mettre les mêmes jours dans la même carte »), dans l'ordre où on les vit ; ce qui
 *  est déjà passé, en dernier de la sienne. */
export function rangerJours<T extends object>(liste: Rang<T>[], now: Date): Journee<T>[] {
  const place = (y: Rang<T>) => (y.e ? placeDe(y.e, y.at, now) : y.at.getTime())
  const jours = new Map<string, Journee<T>>()
  for (const y of [...liste].sort((a, b) => place(a) - place(b))) {
    // À minuit, on quitte seulement la carte d’accueil ; le calendrier conserve l’événement.
    if (y.e && joursEntre(now, finDe({ yearly: false, ...y.e }, y.at)) < 0) continue
    if (!y.e && joursEntre(now, y.at) < 0) continue
    const jour = y.e ? jourVu(y.e, y.at, now) : y.at, cle = cleJour(jour)
    if (!jours.has(cle)) jours.set(cle, { cle, jour, lignes: [] })
    jours.get(cle)!.lignes.push({ ...y, passe: !!y.e && moment(y.e, y.at, now) === 'passe' })
  }
  // Une journée déjà passée ne cache pas celle qu’on va vivre (demain, par exemple).
  return [...jours.values()].sort((a, b) => Number(journeePassee(a)) - Number(journeePassee(b)) || a.cle.localeCompare(b.cle))
}
/** Une journée visible dont tous les rendez-vous ont leur horaire passé. Une ligne en cours de retrait ne compte pas. */
export const journeePassee = <T extends object>(d: Journee<T>): boolean => d.lignes.some((y) => !y.part) && d.lignes.every((y) => y.part || y.passe)

/** Celle qui s'ouvre : la journée touchée ; sinon la première où il reste quelque chose à vivre (le soir, quand tout est passé,
 *  c'est demain). */
export function jourOuvert<T extends object>(jours: Journee<T>[], choisi: string | null): Journee<T> | undefined {
  const la = jours.filter((d) => d.lignes.some((y) => !y.part))
  return la.find((d) => d.cle === choisi) ?? la.find((d) => d.lignes.some((y) => !y.part && !y.passe)) ?? la[0]
}
/** Ce que la carte « À venir » montre d'elle-même : trois lignes en tout, jamais plus (Elisa, 28 déc. : « à venir, il y a max 3
 *  événements »). La journée ouverte d'abord, ses rendez-vous un par un ; puis les suivantes, une ligne chacune, s'il reste de la
 *  place. Le reste est dans « Voir tout ». Rend, par journée, son nombre de lignes. Déplier une autre journée n'en enlève aucune. */
export function lignesDeLaCarte<T extends object>(jours: Journee<T>[], combien: (d: Journee<T>) => number, max = 3): Map<string, number> {
  const ouverte = jourOuvert(jours, null), carte = new Map<string, number>()
  let reste = max
  const passees = jours.filter(journeePassee)
  const prochaines = jours.filter((d) => !journeePassee(d) && d.lignes.some((y) => !y.part))
  // Garder une ligne de la journée passée jusqu’à minuit, même avec plusieurs journées à venir.
  const reserve = prochaines.length && passees.length && max > 1 ? 1 : 0
  for (const d of [...prochaines, ...passees]) {
    const disponible = reste - (journeePassee(d) ? 0 : reserve)
    if (disponible <= 0) continue
    const n = d === ouverte ? Math.min(Math.max(1, combien(d)), disponible) : 1
    carte.set(d.cle, n)
    reste -= n
  }
  return carte
}
