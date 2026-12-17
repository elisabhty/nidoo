// « Synchroniser mon agenda » (Elisa, 17 déc. : « est-ce que vous voulez synchroniser votre agenda ? Google Agenda… ») :
// les rendez-vous des calendriers de l'iPhone que je choisis (iCloud, Google, Outlook… tout ce qui est dans l'appli
// Calendrier) arrivent dans l'agenda de la famille, et suivent : un rendez-vous déplacé ou supprimé là-bas l'est ici.
// Dans un seul sens : Nidoo n'écrit rien dans le calendrier de l'iPhone. Relu à l'ouverture de l'appli ; la liste de ce
// qui a été apporté reste sur ce téléphone (rien à ajouter dans la base).
//
// Ce qu'on a supprimé ou changé dans Nidoo reste comme on l'a laissé, tant que l'original ne bouge pas.
import { pont, pontSait } from './pont'
import { comparer, trace, versEvenement, type Suivi } from './agendaRegles'
import type { Backend, FamEvent } from './types'

export type Calendrier = { id: string; nom: string; compte: string; couleur: string }
type Garde = { calendriers: string[]; suivis: Record<string, Suivi>; lu: number }

/** Jusqu'où on regarde : trois mois (un rendez-vous plus lointain arrive quand il approche). */
const JOURS = 92

// ───────── Sur ce téléphone ─────────

const cle = (fid: string) => `nidoo.agenda.telephone.${fid}`
export function lireSync(fid: string): Garde | null {
  try {
    const v = JSON.parse(localStorage.getItem(cle(fid)) ?? 'null') as Garde | null
    return v && Array.isArray(v.calendriers) && v.calendriers.length ? { calendriers: v.calendriers, suivis: v.suivis ?? {}, lu: v.lu ?? 0 } : null
  } catch {
    return null
  }
}
function garder(fid: string, g: Garde | null) {
  try {
    if (g) localStorage.setItem(cle(fid), JSON.stringify(g))
    else localStorage.removeItem(cle(fid))
  } catch {
    /* tant pis */
  }
}

/** L'appli installée sait-elle lire les calendriers ? (Pas le web, ni une appli construite avant le 17 déc.) */
export const agendaPossible = () => pontSait('agendas')

export async function mesCalendriers(): Promise<{ refuse: boolean; liste: Calendrier[] }> {
  if (!pont) return { refuse: false, liste: [] }
  const r = await pont.agendas()
  return { refuse: r.etat === 'refuse', liste: r.liste ?? [] }
}

/** Ne plus suivre : ce qui est déjà dans l'agenda de la famille y reste. */
export const arreterSync = (fid: string) => garder(fid, null)

let enCours = false
/** Lire les calendriers choisis et mettre l'agenda à jour. Rend combien de rendez-vous sont arrivés. */
export async function synchroniser(api: Backend, fid: string, moi: string, events: readonly FamEvent[], calendriers?: string[]): Promise<{ ajoutes: number; change: boolean }> {
  const g = lireSync(fid) ?? (calendriers ? { calendriers, suivis: {}, lu: 0 } : null)
  if (!pont || !g || enCours) return { ajoutes: 0, change: false }
  enCours = true
  const choix = calendriers ?? g.calendriers
  try {
    const { evenements } = await pont.agendaEvenements({ ids: choix, jours: JOURS })
    // un calendrier soudain vide (compte en cours de reconnexion) ne vide pas l'agenda de la famille
    if (!evenements.length && Object.keys(g.suivis).length) return { ajoutes: 0, change: false }
    const { ajouter, changer, retirer, suite } = comparer(evenements, g.suivis, events)
    // gardé au fur et à mesure : coupé en route (réseau, appli fermée), rien n'est ajouté deux fois
    const suivis = { ...g.suivis, ...suite }
    const noter = () => garder(fid, { calendriers: choix, suivis, lu: Date.now() })
    for (const r of ajouter) {
      const id = await api.addEvent(fid, moi, versEvenement(r))
      suivis[r.cle] = { id: id || null, trace: trace(r) }
      noter()
    }
    for (const c of changer) await api.updateEvent(c.id, versEvenement(c.r))
    for (const id of retirer) await api.deleteEvent(id)
    for (const k of Object.keys(suivis)) if (retirer.includes(suivis[k].id ?? '')) delete suivis[k]
    noter()
    return { ajoutes: ajouter.length, change: ajouter.length + changer.length + retirer.length > 0 }
  } finally {
    enCours = false
  }
}
