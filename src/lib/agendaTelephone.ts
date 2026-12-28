// « Synchroniser mon agenda » (Elisa, 17 déc. : « est-ce que vous voulez synchroniser votre agenda ? Google Agenda… ») :
// les rendez-vous des calendriers de l'iPhone que je choisis (iCloud, Google, Outlook… tout ce qui est dans l'appli
// Calendrier) arrivent dans l'agenda de la famille, et suivent : un rendez-vous déplacé ou supprimé là-bas l'est ici.
// Dans un seul sens : Nidoo n'écrit rien dans le calendrier de l'iPhone. Relu à l'ouverture de l'appli ; la liste de ce
// qui a été apporté reste sur ce téléphone (rien à ajouter dans la base).
//
// Ce qu'on a supprimé ou changé dans Nidoo reste comme on l'a laissé, tant que l'original ne bouge pas.
import { useEffect, useState } from 'react'
import { pont, pontSait } from './pont'
import type { Acces } from './accesTaches'
import { accesCreation } from './accesAgenda'
import { comparer, datesDesProches, datesSynchronisables, nouvelImport, trace, versEvenement, type Suivi } from './agendaRegles'
import type { Backend } from './types'

export type Calendrier = { id: string; nom: string; compte: string; couleur: string }
type Garde = { acces: Acces; calendriers: string[]; suivis: Record<string, Suivi>; lu: number }

/** Jusqu'où on regarde : trois mois (un rendez-vous plus lointain arrive quand il approche). */
const JOURS = 92

// ───────── Sur ce téléphone ─────────

const cle = (fid: string, moi: string) => `nidoo.agenda.telephone.${fid}.${moi}`
const ancienneCle = (fid: string) => `nidoo.agenda.telephone.${fid}`
export function lireSync(fid: string, moi: string): Garde | null {
  try {
    const v = JSON.parse(localStorage.getItem(cle(fid, moi)) ?? localStorage.getItem(ancienneCle(fid)) ?? 'null') as Garde | null
    return v && Array.isArray(v.calendriers) && v.calendriers.length ? { acces: v.acces ?? { visibilite: 'famille', visible_par: [] }, calendriers: v.calendriers, suivis: v.suivis ?? {}, lu: v.lu ?? 0 } : null
  } catch {
    return null
  }
}
function garder(fid: string, moi: string, g: Garde | null) {
  try {
    if (g) localStorage.setItem(cle(fid, moi), JSON.stringify(g))
    else localStorage.removeItem(cle(fid, moi))
    localStorage.removeItem(ancienneCle(fid))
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

/** L'accès au calendrier a été retiré dans les Réglages de l'iPhone. Ne demande rien : la question d'Apple ne s'ouvre pas. */
export async function agendaCoupe(): Promise<boolean> {
  if (!pont) return false
  try {
    await pont.agendaEvenements({ ids: [], jours: 1 })
    return false
  } catch (e) {
    return /AGENDA_REFUSE/.test(String((e as Error)?.message ?? e))
  }
}

/** « Activé », « Désactivé » (l'accès retiré depuis), ou rien : mon agenda n'est pas synchronisé. */
export function useEtatAgenda(fid: string, moi: string): 'Activé' | 'Désactivé' | undefined {
  const suivi = !!lireSync(fid, moi)
  const [coupe, setCoupe] = useState(false)
  useEffect(() => {
    if (!suivi) return
    let la = true
    void agendaCoupe().then((x) => la && setCoupe(x))
    return () => void (la = false)
  }, [suivi])
  return suivi ? (coupe ? 'Désactivé' : 'Activé') : undefined
}

/** Ne plus suivre : ce qui est déjà dans l'agenda de la famille y reste. */
export const arreterSync = (fid: string, moi: string) => garder(fid, moi, null)

let file: Promise<unknown> = Promise.resolve()
/** Lire les calendriers choisis et mettre l'agenda à jour. Rend combien de rendez-vous sont arrivés. Une lecture à la
 *  fois : celle de l'ouverture et celle qu'on demande ne se croisent pas (tout arriverait en double). */
export function synchroniser(api: Backend, fid: string, moi: string, calendriers?: string[], choixAcces?: Acces): Promise<{ ajoutes: number; change: boolean }> {
  const suite = file.then(() => lireEtRanger(api, fid, moi, calendriers, choixAcces))
  file = suite.catch(() => undefined)
  return suite
}

async function lireEtRanger(api: Backend, fid: string, moi: string, calendriers?: string[], choixAcces?: Acces) {
  const rien = { ajoutes: 0, change: false }
  const g = lireSync(fid, moi) ?? (calendriers && choixAcces ? { calendriers, suivis: {}, lu: 0, acces: choixAcces } : null)
  if (!pont || !g) return rien
  const acces = accesCreation(choixAcces ?? g.acces, moi)
  const choix = calendriers ?? g.calendriers
  const { evenements } = await pont.agendaEvenements({ ids: choix, jours: JOURS })
  // un calendrier soudain vide (compte en cours de reconnexion) ne vide pas l'agenda de la famille
  if (!evenements.length && Object.keys(g.suivis).length) {
    if (calendriers) garder(fid, moi, { ...g, calendriers: choix, acces })
    return rien
  }
  // l'agenda tel qu'il est vraiment, pas celui de l'écran : un événement ajouté à l'instant y manquerait, et passerait
  // pour supprimé
  const etat = await api.load(fid)
  if (etat.me.id !== moi) return rien
  const events = datesSynchronisables(etat.events, g.suivis, moi, acces)
  const { ajouter, changer, retirer, suite } = comparer(evenements, g.suivis, events, Date.now(), datesDesProches(etat.events, moi))
  const suivis: Record<string, Suivi> = { ...g.suivis, ...suite }
  // gardé au fur et à mesure : coupé en route (réseau, appli fermée), rien n'est ajouté deux fois
  const noter = (lu = g.lu) => garder(fid, moi, { acces, calendriers: choix, suivis, lu })
  for (const r of ajouter) {
    const id = await api.addEvent(fid, moi, nouvelImport(r, moi, acces))
    suivis[r.cle] = { id: id || null, trace: trace(r) }
    noter()
  }
  // un changement refusé (l'événement d'un proche) ou coupé : on garde l'ancienne empreinte, il sera retenté
  for (const c of changer) await api.updateEvent(c.id, versEvenement(c.r)).catch(() => { suivis[c.r.cle] = g.suivis[c.r.cle] })
  for (const id of retirer) {
    const cleDe = Object.keys(suivis).find((k) => suivis[k].id === id)
    await api.deleteEvent(id).then(() => { if (cleDe) delete suivis[cleDe] }, () => undefined)
  }
  noter(Date.now())
  return { ajoutes: ajouter.length, change: ajouter.length + changer.length + retirer.length > 0 }
}
