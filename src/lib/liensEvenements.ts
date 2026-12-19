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
