import { useEffect, useState } from 'react'
import type { Backend, FamEvent, ListItem } from './types'
import { tachesAFaire, uneParSerie } from './tachesRepetees'
import { nextOccurrence } from './util'

// Une chose à faire peut être liée à un événement (Elisa, 21 novembre). Tant que la base ne connaît pas
// encore ce lien (la colonne event_id), l'appli n'en parle pas : rien ne se perd.

let connu: boolean | null = null
/** Lu d'avance (voir ficheEvenement.ts). */
export const sonderLienTaches = async (api: Backend) => { if (connu === null) await api.lienTaches().then((v) => { connu = v }, () => undefined) }
export function useLienTaches(api: Backend, items: ListItem[]): boolean {
  const vu = items.some((i) => 'event_id' in i)
  const [ok, setOk] = useState(connu ?? vu)
  useEffect(() => {
    if (ok || vu) {
      connu = true
      return
    }
    let vivant = true
    api
      .lienTaches()
      .then((v) => {
        connu = v
        if (vivant) setOk(v)
      })
      .catch(() => undefined)
    return () => {
      vivant = false
    }
  }, [api, ok, vu])
  return ok || vu
}

/** Les événements à venir (les 60 prochains jours), du plus proche au plus lointain. */
export function evenementsAVenir(events: FamEvent[], max = 8): { e: FamEvent; at: Date }[] {
  const maintenant = new Date()
  maintenant.setHours(0, 0, 0, 0)
  const limite = maintenant.getTime() + 60 * 86400000
  return events
    .map((e) => ({ e, at: nextOccurrence(e) }))
    .filter(({ at }) => at.getTime() >= maintenant.getTime() && at.getTime() <= limite)
    .sort((a, b) => a.at.getTime() - b.at.getTime())
    .slice(0, max)
}

export const jourCourt = (d: Date) => d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' }).replace(/^./, (c) => c.toUpperCase())

export function preparationsParEvenement(items: ListItem[]) {
  const compte = new Map<string, number>()
  for (const tache of tachesAFaire(items)) {
    if (tache.event_id) compte.set(tache.event_id, (compte.get(tache.event_id) ?? 0) + 1)
  }
  return compte
}

export const actionsAPreparer = (n: number) => n === 1 ? '1 chose à préparer' : `${n} choses à préparer`

/** Les préparatifs de chaque événement : combien sont faits, sur combien. */
export function progressionParEvenement(items: ListItem[]) {
  const p = new Map<string, { faites: number; total: number }>()
  for (const t of uneParSerie(items)) {
    if (t.kind !== 'tache' || !t.event_id) continue
    const x = p.get(t.event_id) ?? { faites: 0, total: 0 }
    p.set(t.event_id, { faites: x.faites + (t.done ? 1 : 0), total: x.total + 1 })
  }
  return p
}

/** Ce qu'il reste (Elisa, 25 déc. : « 1 préparatif restant » au lieu de « 0/1 préparatif ») ; tout fait : « Tout est prêt ». */
export const resteAPreparer = (x: { faites: number; total: number }) => Math.max(0, x.total - x.faites)
/** « préparatif restant », « préparatifs restants » (le nombre se compte à part, il saute quand un proche en coche un) */
export const motsPreparatifs = (n: number) => (n > 1 ? 'préparatifs restants' : 'préparatif restant')
export const textePreparatifs = (x: { faites: number; total: number }) => (resteAPreparer(x) ? `${resteAPreparer(x)} ${motsPreparatifs(resteAPreparer(x))}` : 'Tout est prêt')
