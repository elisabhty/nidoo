// Le temps qui reste, dans la bulle de l'accueil (Elisa, 25 déc. : « une bulle avec le nombre de jours restants, ou le
// nombre d'heures ») : la même que le widget « Prochaines dates » (« 5 jours », « C'est auj. »), avec les heures et les
// minutes en plus, l'appli étant ouverte pour les compter.
import { joursEnPlus, timeLabel } from './util'
import type { FamEvent } from './types'

export type Compte = {
  /** la petite ligne : au-dessus (« C’est », « En »), ou dessous (« jours », « min ») */
  petit: string
  /** ce qui se lit en grand */
  grand: string
  /** où va la petite ligne */
  place: 'dessus' | 'dessous'
  /** le chemin déjà fait, de 0 (dans deux semaines) à 1 (c'est l'heure) : le trait autour */
  part: number
  /** `retard` : en pêche ; `fini` : passé, une coche ; `presse` : moins d'une heure, ou en cours : la bulle respire */
  etat?: 'retard' | 'fini' | 'presse'
  /** pour VoiceOver */
  dit: string
}

const HEURE = 3600_000, JOUR = 24 * HEURE
const minuit = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate())
/** jours de calendrier entre deux moments (un changement d'heure ne compte pas) */
export const joursEntre = (de: Date, a: Date) => Math.round((minuit(a).getTime() - minuit(de).getTime()) / JOUR)
/** Le trait avance vite à la fin : cinq jours et trois heures ne se ressemblent pas. */
const part = (reste: number) => Math.min(1, Math.max(0.08, 1 - Math.sqrt(Math.max(0, reste) / (14 * JOUR))))
const enJours = (n: number, reste: number): Compte => ({ petit: n === 1 ? 'jour' : 'jours', grand: String(n), place: 'dessous', part: part(reste), dit: n === 1 ? 'demain' : `dans ${n} jours` })
/** « Dans 3 h », « Reste 9 h » (« 9 heures » tout court se lirait comme une heure de rendez-vous), puis « 25 min ». Jamais plus
 *  qu'il n'en reste vraiment : 2 h 50 se lit 2 h. */
function enHeures(reste: number, mot: 'Dans' | 'Reste'): Compte {
  const min = Math.max(1, Math.floor(reste / 60_000)), h = Math.floor(min / 60)
  const dit = `${mot === 'Dans' ? 'dans' : 'il reste'} ${h || min} ${h ? 'heure' : 'minute'}${(h || min) > 1 ? 's' : ''}`
  return h ? { petit: mot, grand: `${h} h`, place: 'dessus', part: part(reste), dit } : { petit: 'min', grand: String(min), place: 'dessous', part: part(reste), dit }
}

type Rdv = Pick<FamEvent, 'all_day' | 'starts_at' | 'ends_on'>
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

/** « aujourd'hui », « demain », « mercredi », « le 7 janv. » */
function jourDit(d: Date, now: Date) {
  const n = joursEntre(now, d)
  return n <= 0 ? 'aujourd’hui' : n === 1 ? 'demain' : n < 7 ? d.toLocaleDateString('fr-FR', { weekday: 'long' }) : `le ${d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}`
}
/** Le jour au-dessus de sa carte : [« Demain », « sam. 26 déc. »], [« Lundi », « 28 déc. »]. */
export function jourTitre(d: Date, now: Date): [string, string] {
  const n = joursEntre(now, d), court = d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })
  if (n <= 1) return [n <= 0 ? 'Aujourd’hui' : 'Demain', `${d.toLocaleDateString('fr-FR', { weekday: 'short' })} ${court}`]
  return [d.toLocaleDateString('fr-FR', { weekday: 'long' }).replace(/^./, (x) => x.toUpperCase()), court]
}
/** Quand, dans sa journée : « 15h00 », « Toute la journée », « 18h00 · jusqu'au 2 janv. » pour un séjour. */
export function heureDite(e: Rdv, at: Date, now: Date): string {
  const plus = surPlusieursJours(e) ? joursEnPlus({ yearly: false, ...e }) : 0
  const fin = plus ? `jusqu’au ${new Date(at.getFullYear(), at.getMonth(), at.getDate() + plus).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })}` : ''
  if (e.all_day || joursEntre(now, at) < 0) return fin ? fin.replace('j', 'J') : 'Toute la journée'
  return fin ? `${timeLabel(at)} · ${fin}` : timeLabel(at)
}

/** Ce que l'accueil ne montre pas : « + 2 autres à venir ». S'il en reste le jour de la dernière carte, il le dit (« + 2 autres,
 *  dont 1 aujourd'hui ») : le quatrième rendez-vous de la journée ne passe pas pour un rendez-vous lointain. */
export function autresDits(vus: { jour: Date; passe: boolean }[], caches: { jour: Date; passe: boolean }[], now: Date): string {
  const t = caches.length
  if (!t) return ''
  const debut = `+ ${t} ${t > 1 ? 'autres' : 'autre'}`, dernier = vus.filter((x) => !x.passe).pop()
  const meme = dernier ? caches.filter((x) => !x.passe && joursEntre(dernier.jour, x.jour) === 0).length : 0
  if (meme) return meme === t ? `${debut} ${jourDit(dernier!.jour, now)}` : `${debut}, dont\u00a0${meme}\u00a0${jourDit(dernier!.jour, now)}`
  return caches.some((x) => x.passe) ? debut : `${debut} à venir`
}

/** La bulle d'un rendez-vous. */
export function compteEvenement(e: Rdv, at: Date, now: Date): Compte {
  const n = joursEntre(now, at), reste = at.getTime() - now.getTime()
  if (e.all_day) return n > 0 ? enJours(n, minuit(at).getTime() - now.getTime()) : { petit: 'C’est', grand: 'auj.', place: 'dessus', part: 1, dit: 'c’est aujourd’hui' }
  const m = moment(e, at, now)
  if (m === 'passe') return { petit: '', grand: '', place: 'dessus', part: 1, etat: 'fini', dit: 'passé' }
  if (m === 'encours') return { petit: 'En', grand: 'cours', place: 'dessus', part: 1, etat: surPlusieursJours(e) ? undefined : 'presse', dit: 'en cours' }
  // le jour même, ou la nuit qui vient : en heures
  if (n === 0 || reste < 12 * HEURE) return { ...enHeures(reste, 'Dans'), ...(reste < HEURE ? { etat: 'presse' as const } : {}) }
  return enJours(n, reste)
}

/** La bulle d'une tâche, qui a un jour mais pas d'heure : le jour même, ce qu'il reste de la journée. */
export function compteTache(jour: Date, now: Date): Compte {
  const n = joursEntre(now, jour)
  if (n < 0) return { petit: 'Retard', grand: `${-n} j`, place: 'dessus', part: 1, etat: 'retard', dit: `en retard de ${-n} ${n === -1 ? 'jour' : 'jours'}` }
  const fin = new Date(jour.getFullYear(), jour.getMonth(), jour.getDate() + 1).getTime() - now.getTime()
  if (n === 0) return enHeures(fin, 'Reste')
  return enJours(n, fin - JOUR)
}
