// « Depuis mon calendrier » (Elisa, 28 déc. : Apple, Google ou Outlook) : l'emploi du temps est déjà dans l'appli Calendrier du téléphone
// (l'école l'y a mis, ou on s'y est abonné). Nidoo lit le calendrier choisi, et range ses cours comme ceux d'un fichier de l'école ; relu à
// chaque visite sur ce téléphone. Rien n'est écrit dans le calendrier.
import { icsDuTelephone, JOURS } from './calendrierEcoleIcs'
import { pont } from './pont'
import type { Backend } from './types'

export type Choisi = { id: string; nom: string; lu: number }
const cle = (fid: string, membre: string) => `nidoo.cours.calendrier.${fid}.${membre}`
export function calendrierDe(fid: string, membre: string): Choisi | null {
  try {
    const v = JSON.parse(localStorage.getItem(cle(fid, membre)) ?? 'null') as Choisi | null
    return v?.id ? v : null
  } catch {
    return null
  }
}
export function garderCalendrier(fid: string, membre: string, c: Choisi | null) {
  try {
    if (c) localStorage.setItem(cle(fid, membre), JSON.stringify(c))
    else localStorage.removeItem(cle(fid, membre))
  } catch {
    /* tant pis : à choisir de nouveau */
  }
}

/** Lire le calendrier choisi et ranger ses cours. Une erreur « vide » : rien à venir dans ce calendrier. */
export async function lireCalendrierEcole(api: Backend, fid: string, membre: string, c: { id: string; nom: string }): Promise<void> {
  if (!pont) throw new Error('indisponible')
  const { evenements } = await pont.agendaEvenements({ ids: [c.id], jours: JOURS })
  if (!evenements.length) throw new Error('vide')
  await api.synchroniserCours(fid, membre, { ics: icsDuTelephone(evenements, c.nom, Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'), nom: c.nom })
  garderCalendrier(fid, membre, { id: c.id, nom: c.nom, lu: Date.now() })
}
