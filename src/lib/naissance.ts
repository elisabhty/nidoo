import { familial } from './accesAgenda'
import type { Backend, FamEvent, Member } from './types'
import { joursAvantDate, libelleCompteAReboursAnniversaire } from './util'

// L'anniversaire qu'on donne à l'accueil (Elisa, 21 novembre) : il attend sur le téléphone (« MM-JJ »),
// puis s'ajoute tout seul à l'agenda de la maison, comme un anniversaire « chaque année », dès qu'on y entre.
// (Quand on rejoint une maison, on n'y est qu'après l'accord de la famille : d'où l'attente.)

const CLE = 'nidoo.naissance'

export function retenirNaissance(mmjj: string | null) {
  try {
    if (mmjj) localStorage.setItem(CLE, mmjj)
    else localStorage.removeItem(CLE)
  } catch {
    /* tant pis : on pourra l'ajouter depuis l'agenda */
  }
}

export function naissanceEnAttente(): string | null {
  try {
    const v = localStorage.getItem(CLE)
    return v && /^\d{2}-\d{2}$/.test(v) ? v : null
  } catch {
    return null
  }
}

const plat = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase().replace(/^anniversaire\s+(de\s+|d['’]\s*)/, '')

/** L'anniversaire d'un membre déjà dans l'agenda (lié à lui, ou à son prénom). */
export const anniversaireDe = (m: Pick<Member, 'id' | 'display_name'>, events: FamEvent[]) =>
  events.find((e) => familial(e) && e.kind === 'anniversaire' && (((e.members ?? []).length === 1 && e.members![0] === m.id) || plat(e.title) === plat(m.display_name)))

/** Les anniversaires à venir, rangés par jour civil (le même calcul que le badge), puis par prénom.
 *  On conserve l’occurrence affichée par l’agenda, y compris celle du 29 février. */
export function groupesAnniversaires(occurrences: { e: FamEvent; at: Date }[], reference: Date) {
  const tries = occurrences
    .filter(({ e, at }) => e.kind === 'anniversaire' && joursAvantDate(at, reference) >= 0)
    .sort((a, b) => joursAvantDate(a.at, reference) - joursAvantDate(b.at, reference) || plat(a.e.title).localeCompare(plat(b.e.title), 'fr'))
  const proches = tries.filter(({ at }) => libelleCompteAReboursAnniversaire(at, reference) !== null)
  const plusTard = tries.filter(({ at }) => libelleCompteAReboursAnniversaire(at, reference) === null)
  return { proches, plusTard }
}

let enCours = false
/** Ajoute l'anniversaire en attente à la maison ouverte (une seule fois). Renvoie vrai s'il a été ajouté. */
export async function ajouterNaissance(api: Backend, familyId: string, me: Member, events: FamEvent[]): Promise<boolean> {
  const mmjj = naissanceEnAttente()
  if (!mmjj || enCours) return false
  if (anniversaireDe(me, events)) {
    retenirNaissance(null)
    return false
  }
  enCours = true
  try {
    const d = dateAnniv(mmjj)
    await api.addEvent(familyId, me.id, { title: me.display_name, kind: 'anniversaire', starts_at: d.toISOString(), all_day: true, yearly: true, members: [me.id] })
    retenirNaissance(null)
    retenirProfil(mmjj)
    return true
  } catch {
    return false // on réessaiera au prochain lancement
  } finally {
    enCours = false
  }
}

/** L'anniversaire de l'accueil, retrouvé partout (Elisa, 3 déc. : « à récupérer de l'onboarding ») : la date ne
 *  restait que sur l'appareil où on l'avait donnée (l'appli, ou Safari), et les autres demandaient « Ajouter ». Elle
 *  est aussi gardée avec mon compte, que moi seul lis : un autre appareil la reprend. Ce qu'on vient de donner à
 *  l'accueil passe devant ; sinon le compte fait foi ; une date d'avant, restée sur ce téléphone, y monte.
 *  Renvoie vrai si la date de ce téléphone a changé (de quoi redessiner « Mon anniversaire »). */
export async function synchroniserNaissance(api: Pick<Backend, 'naissanceGardee' | 'garderNaissance'>): Promise<boolean> {
  const attente = naissanceEnAttente()
  const ici = naissanceProfil()
  let compte: string | null
  try {
    compte = await api.naissanceGardee()
  } catch {
    return false // hors ligne : on réessaiera au prochain lancement
  }
  const monter = (mmjj: string) => api.garderNaissance(mmjj).catch(() => undefined)
  if (attente) {
    if (attente !== compte) await monter(attente)
    return false
  }
  if (compte) {
    if (compte === ici) return false
    retenirProfil(compte)
    return true
  }
  if (ici) await monter(ici)
  return false
}

// ───────── Mon anniversaire, dans mon profil (Elisa, 29 novembre) ─────────
// La date se donne une seule fois, dans Famille › Réglages › Mon anniversaire, avec mon accord pour la montrer :
// « Dans l'agenda de la famille ». Partagée, elle EST l'anniversaire de l'agenda (lié à moi, chaque année) ;
// gardée pour moi, elle reste sur ce téléphone, et l'agenda me propose de la reprendre d'un toucher.

const PROFIL = 'nidoo.naissance.profil'

/** La date de mon profil (« MM-JJ »), gardée sur ce téléphone. */
export function naissanceProfil(): string | null {
  try {
    const v = localStorage.getItem(PROFIL)
    return v && /^\d{2}-\d{2}$/.test(v) ? v : null
  } catch {
    return null
  }
}
export function retenirProfil(mmjj: string | null) {
  try {
    if (mmjj) localStorage.setItem(PROFIL, mmjj)
    else localStorage.removeItem(PROFIL)
  } catch {
    /* tant pis : elle reste dans l'agenda si elle y est */
  }
}

const pad = (n: number) => String(n).padStart(2, '0')
/** « 03-12 » d'une date (l'heure locale). */
export const mmjjDe = (d: Date) => `${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
/** Date d’ancrage de l’anniversaire annuel, à 9 h ; le 29 février reste dans une année bissextile. */
export const dateAnniv = (mmjj: string, annee = new Date().getFullYear()) => {
  const [mm, jj] = mmjj.split('-').map(Number)
  // Garder le 29 février dans l’événement annuel même si l’année de saisie n’est pas bissextile.
  if (mm === 2 && jj === 29 && new Date(annee, 2, 0).getDate() !== 29) annee = 2024
  return new Date(annee, mm - 1, jj, 9)
}
/** « 12 mars » */
export const jourMois = (mmjj: string) => dateAnniv(mmjj, 2024).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })

/** Mon anniversaire : celui de l'agenda (partagé), sinon celui de mon profil (gardé pour moi). */
export function monAnniversaire(me: Pick<Member, 'id' | 'display_name'>, events: FamEvent[]): { mmjj: string; e?: FamEvent } | null {
  const e = anniversaireDe(me, events)
  if (e) return { mmjj: mmjjDe(new Date(e.starts_at)), e }
  const p = naissanceProfil()
  return p ? { mmjj: p } : null
}

/** L'anniversaire à mettre dans l'agenda, lié à moi. */
export const anniversaireAAjouter = (me: Pick<Member, 'id' | 'display_name'>, mmjj: string) => ({
  title: me.display_name,
  kind: 'anniversaire' as const,
  starts_at: dateAnniv(mmjj).toISOString(),
  all_day: true,
  yearly: true,
  members: [me.id],
})
