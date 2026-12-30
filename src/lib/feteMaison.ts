// Un anniversaire aujourd'hui dans la famille : la maison fait la fête (Elisa, 4 déc. : « quand il y a un anniversaire,
// il y a comme une fête autour de la maison »).

import type { FamEvent } from './types'
import { nextOccurrence, todayKey } from './util'

/** Un anniversaire de l'agenda tombe aujourd'hui, ou le mien (retenu sur ce téléphone, « mm-jj »). */
export function anniversaireAujourdhui(events: FamEvent[], monMmjj: string | null = null, maintenant = new Date()): boolean {
  const jour = todayKey(maintenant)
  if (monMmjj && monMmjj === jour.slice(5)) return true
  // un anniversaire revient chaque année, même rangé sans « chaque année »
  return events.some((e) => e.kind === 'anniversaire' && todayKey(nextOccurrence({ ...e, yearly: true }, true, maintenant)) === jour)
}

/** Les jours de fête qui viennent, aujourd'hui compris (« AAAA-MM-JJ »), pour le widget. */
export function joursDeFete(events: FamEvent[], monMmjj: string | null = null, maintenant = new Date(), apres = 60): string[] {
  return Array.from({ length: apres + 1 }, (_, k) => new Date(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate() + k, 12))
    .filter((d) => anniversaireAujourdhui(events, monMmjj, d)).map((d) => todayKey(d))
}

/** Les fanions sur le fil à photos : un tous les 6 % de la largeur, sauf là où pend une photo (ou sa place libre). */
export function fanions(photos: number[], ecart = 6, garde = 7.5): number[] {
  const xs: number[] = []
  for (let x = 3; x <= 97; x += ecart) if (!photos.some((p) => Math.abs(p - x) < garde)) xs.push(Math.round(x * 10) / 10)
  return xs
}
