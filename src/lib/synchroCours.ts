import type { Backend } from './types'
import type { DonneesCours } from './cours'
import { agendaPossible } from './agendaTelephone'
import { calendrierDe, lireCalendrierEcole } from './calendrierEcole'

const enCours = new Map<string, Promise<void>>()
const dernierEssai = new Map<string, number>()

/** Plusieurs écrans peuvent être ouverts. La base arbitre également entre les téléphones. */
export function synchroniserPlanning(api: Backend, fid: string, membre: string, fichier: boolean, auto = false) {
  const cle = fid + ':' + membre
  const attente = enCours.get(cle)
  if (attente) return attente
  const local = fichier && agendaPossible() ? calendrierDe(fid, membre) : null
  if (fichier && !local) return Promise.resolve()
  dernierEssai.set(cle, Date.now())
  const lecture = (local ? lireCalendrierEcole(api, fid, membre, local) : api.synchroniserCours(fid, membre, { auto }))
    .finally(() => enCours.delete(cle))
  enCours.set(cle, lecture)
  return lecture
}

export async function verifierPlannings(api: Backend, fid: string, d: Pick<DonneesCours, 'enfants'>) {
  const maintenant = Date.now()
  const lectures: Promise<void>[] = []
  for (const e of d.enfants) {
    if (!e.ical_nom) continue
    const local = e.ical_fichier && agendaPossible() ? calendrierDe(fid, e.member_id) : null
    if (e.ical_fichier && !local) continue
    if (maintenant - (local?.lu ?? Date.parse(e.ical_sync ?? '')) < 900000) continue
    if (maintenant - (dernierEssai.get(fid + ':' + e.member_id) ?? 0) < 60000) continue
    lectures.push(synchroniserPlanning(api, fid, e.member_id, !!e.ical_fichier, true))
  }
  await Promise.allSettled(lectures)
  return lectures.length > 0
}
