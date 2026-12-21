import { familial } from './accesAgenda'
import { occasionPersonnalisee, labelOccasion } from './envies'
import { quandCourt } from './quandEvenement'
import type { FamEvent, Folder, Member } from './types'
import { finDe, joursEnPlus, nextOccurrence, repeteDe } from './util'

// Un événement de l'agenda, sa wishlist et son album (Elisa, 15 déc. : « faire un lien avec un événement dans agenda =>
// wishlist ? faire lien album -> événement ? »). L'anniversaire d'un proche et Noël ont déjà leur liste : rien à relier.
// Pour les autres, une liste et un album gardent l'événement choisi (colonne event_id de gift_lists et de folders,
// 20261215220655_liens_evenements.sql). Tant que la base ne connaît pas ces colonnes, l'appli n'en parle pas.

const plat = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/** Noël, fêté en famille : « Noël », « Réveillon de Noël », « Noël chez Mamie ». Pas le marché ni le spectacle. */
export const estNoel = (e: Pick<FamEvent, 'kind' | 'title'>) =>
  ['evenement', 'repas', 'autre'].includes(e.kind) && /\bnoel\b/.test(plat(e.title)) && !/\b(marche|spectacle|gouter|vacances|arbre)\b/.test(plat(e.title))

const CADEAUX = /\b(naissance|baby ?shower|bapteme|communion|mariage|fiancailles|noces|cremaillere|pot de depart|retraite|fete des (meres|peres|grands?-meres|grands?-peres)|saint-valentin)\b/

/** Un événement pour lequel on fait des cadeaux : une fête, « Autre », ou n'importe lequel dont le titre le dit. */
export const aDesCadeaux = (e: Pick<FamEvent, 'kind' | 'title'>) =>
  e.kind !== 'anniversaire' && (e.kind === 'evenement' || e.kind === 'autre' || CADEAUX.test(plat(e.title)))

/** Un événement dont on garde des photos : tous, sauf un rendez-vous. */
export const aDesPhotos = (e: Pick<FamEvent, 'kind'>) => e.kind !== 'rdv'

/** La liste d'un événement qui n'a rien à relier : celle de l'anniversaire d'un proche de la maison, ou Noël. */
export function listeDOffice(e: FamEvent, fete: Pick<Member, 'id'> | undefined, moi: string): { membre: string; occasion: string } | null {
  if (e.kind === 'anniversaire') return fete ? { membre: fete.id, occasion: 'anniversaire' } : null
  return estNoel(e) ? { membre: moi, occasion: 'noel' } : null
}

/** La liste qu'on créerait pour un événement : son nom, et une image selon sa catégorie. */
export const listePourEvenement = (e: Pick<FamEvent, 'kind' | 'title'>) =>
  occasionPersonnalisee(e.title, ({ evenement: 'c', vacances: 'e', activite: 'i', sortie: 'j' } as Record<string, string>)[e.kind])

/** Une liste qu'on a déjà et qui porte le nom de l'événement (une autre image, des majuscules) : c'est elle. */
export const memeListe = (a: string, b: string) => plat(labelOccasion(a)).trim() === plat(labelOccasion(b)).trim()

/** À qui serait la wishlist d'un événement : au seul proche concerné, sinon à moi. null : un proche qui a son compte,
 *  c'est à lui de la faire. */
export function aQuiLaListe(e: Pick<FamEvent, 'members'>, members: readonly Pick<Member, 'id' | 'user_id'>[], moi: string): string | null {
  const seul = e.members?.length === 1 ? members.find((m) => m.id === e.members![0]) : undefined
  if (!seul || seul.id === moi) return moi
  return seul.user_id ? null : seul.id
}

/** « Samedi 19 déc. à 19h30 », « Du 12 au 26 août 2026 » : la date d'un événement, sa prochaine fois s'il revient. */
export function dateDeLEvenement(e: FamEvent, reference = new Date()): string {
  const at = nextOccurrence(e, false, reference)
  return quandCourt(at, finDe(e, at), { plusieurs: joursEnPlus(e) > 0, journee: true, maintenant: reference })
}

/** Les événements à proposer pour un album : d'abord ceux qui portent son nom, puis les passés (le plus récent en tête :
 *  un album se fait après), puis ceux à venir. Pas les rendez-vous, sauf celui déjà relié. */
export function evenementsPourAlbum(events: FamEvent[], album: Pick<Folder, 'name' | 'event_id'>, reference = new Date()) {
  const jour = new Date(reference)
  jour.setHours(0, 0, 0, 0)
  const nom = plat(album.name).trim()
  const tous = events
    .filter((e) => familial(e) && (aDesPhotos(e) || e.id === album.event_id))
    .map((e) => ({ e, at: nextOccurrence(e, false, jour) }))
    .map((x) => ({ ...x, passe: !repeteDe(x.e) && finDe(x.e, x.at) < jour }))
  const proche = ({ e }: { e: FamEvent }) => nom.length > 2 && (plat(e.title).includes(nom) || (plat(e.title).length > 2 && nom.includes(plat(e.title))))
  return {
    memeNom: tous.filter(proche),
    passes: tous.filter((x) => x.passe && !proche(x)).sort((a, b) => b.at.getTime() - a.at.getTime()),
    aVenir: tous.filter((x) => !x.passe && !proche(x)).sort((a, b) => a.at.getTime() - b.at.getTime()),
  }
}

// ───────── Un resto ou une sortie de la wishlist (Elisa, 20 déc. : « on peut relier à un resto / sortie ») ─────────
// La colonne event_id d'envies_lieux (20261220234500_lieu_evenement.sql) garde l'événement où l'on y va.

/** Un événement où l'on va quelque part : un repas, une sortie, une fête, une activité… Pas un rendez-vous, l'école ni
 *  des vacances (on y va pour plusieurs jours, pas à une adresse). */
export const aUnLieuEnvie = (e: Pick<FamEvent, 'kind'>) => !['rdv', 'ecole', 'vacances'].includes(e.kind)

/** Ce qu'on propose de relier : les restos pour un repas, les sorties pour une sortie, les deux sinon. */
export const genresPourEvenement = (e: Pick<FamEvent, 'kind'>): ('resto' | 'lieu')[] =>
  e.kind === 'repas' ? ['resto'] : e.kind === 'sortie' ? ['lieu'] : ['resto', 'lieu']

type LieuRelie = { id: string; genre: string; titre: string; event_id?: string | null; fait_at?: string | null; created_at: string }

/** Les adresses à proposer pour un événement : celles de son genre pas encore testées (les plus récentes en tête), puis
 *  les déjà testées ; pas celles déjà reliées à un autre événement à venir. */
export function lieuxPourEvenement<T extends LieuRelie>(lieux: readonly T[], e: Pick<FamEvent, 'id' | 'kind'>, events: readonly FamEvent[], reference = new Date()): T[] {
  const genres = genresPourEvenement(e) as string[]
  const pris = (x: T) => !!x.event_id && x.event_id !== e.id && !!evenementAVenir(events.find((v) => v.id === x.event_id), reference)
  const recents = (a: T, b: T) => b.created_at.localeCompare(a.created_at)
  const bons = lieux.filter((x) => genres.includes(x.genre) && x.event_id !== e.id && !pris(x))
  return [...bons.filter((x) => !x.fait_at).sort(recents), ...bons.filter((x) => x.fait_at).sort(recents)]
}

/** L'événement, s'il n'est pas encore passé (en cours compris) : sa prochaine fois. */
export function evenementAVenir(e: FamEvent | undefined, reference = new Date()): Date | null {
  if (!e) return null
  const jour = new Date(reference)
  jour.setHours(0, 0, 0, 0)
  const at = nextOccurrence(e, false, jour)
  return finDe(e, at) >= jour ? at : null
}

/** « Prévu sam. 27 déc. », « Prévu aujourd'hui », « Prévu demain » : sur la carte d'un resto relié à un événement à venir. */
export function prevuLe(e: FamEvent | undefined, reference = new Date()): string | null {
  const at = evenementAVenir(e, reference)
  if (!at) return null
  const jour = new Date(reference)
  jour.setHours(0, 0, 0, 0)
  const debut = new Date(at)
  debut.setHours(0, 0, 0, 0)
  const ecart = Math.round((debut.getTime() - jour.getTime()) / 86400000)
  if (ecart <= 0) return 'Prévu aujourd’hui'
  if (ecart === 1) return 'Prévu demain'
  const j = at.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', ...(at.getFullYear() !== jour.getFullYear() ? { year: 'numeric' } : {}) })
  return `Prévu ${j}`
}

/** Une sortie ou un resto relié à un événement qui a eu lieu, pas encore marqué fait (Elisa, 21 déc. : « sois plus
 *  réfléchi pour le Fait ») : le moment de demander « Vous y êtes allés ? ». Deux heures après le début (le temps d'y
 *  être), ou le soir (18 h) de son dernier jour quand il dure la journée. Un événement qui revient : jamais (on ne
 *  saurait pas quelle fois). Rend le début de l'événement, ou null. */
export function aConfirmer(e: FamEvent | undefined, reference = new Date()): Date | null {
  if (!e || repeteDe(e)) return null
  const debut = new Date(e.starts_at)
  if (Number.isNaN(debut.getTime())) return null
  const fin = new Date(debut)
  fin.setDate(fin.getDate() + joursEnPlus(e))
  if (e.all_day) fin.setHours(18, 0, 0, 0)
  else if (joursEnPlus(e) > 0) fin.setHours(18, 0, 0, 0)
  else fin.setTime(debut.getTime() + 2 * 3600000)
  return fin <= reference ? debut : null
}

/** « aujourd'hui », « hier », « samedi 26 déc. » : quand c'était. */
export function jourPasse(d: Date, reference = new Date()): string {
  const jour = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime()
  const ecart = Math.round((jour(reference) - jour(d)) / 86400000)
  if (ecart <= 0) return 'aujourd’hui'
  if (ecart === 1) return 'hier'
  return d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'short', ...(d.getFullYear() !== reference.getFullYear() ? { year: 'numeric' } : {}) })
}
