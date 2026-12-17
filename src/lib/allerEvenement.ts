// Aller à un événement d'un toucher, depuis la liste comme depuis sa fiche (Elisa, 17 déc.) : la même règle partout.
import { endroitNomme, lieuAffiche, lieuPourItineraire } from './endroits'
import { lireLieu } from './lieuEvenement'
import { lienDuLieu, lireNotes, type LienNote } from './liensNotes'
import type { Endroit, FamEvent } from './types'

export type Route =
  /** une adresse : « Y aller avec… », et la fiche du lieu quand son lien est dans les notes */
  | { lieu: string; vers?: { lat: number; lon: number }; fiche?: LienNote }
  /** pas d'adresse, mais un lien : il s'ouvre tout de suite */
  | { lien: LienNote }

export function routeEvenement(ev: Pick<FamEvent, 'lieu' | 'description'>, endroits: readonly Endroit[]): Route | null {
  const carte = lireNotes(ev.description).carte
  const colle = lienDuLieu(ev.lieu)
  if (colle) return { lien: colle.lien }
  if (ev.lieu) {
    const vu = lieuAffiche(ev.lieu, endroits)
    if (vu.itineraire) {
      // une de nos adresses : son point exact, sauf si une autre adresse a été écrite à côté de son nom
      const { adresse } = lireLieu(ev.lieu)
      const e = vu.endroit && (!adresse || endroitNomme(adresse, endroits)?.id === vu.endroit.id) ? vu.endroit : null
      return { lieu: lieuPourItineraire(ev.lieu, endroits), ...(e ? { vers: { lat: e.lat, lon: e.lon } } : {}), ...(carte ? { fiche: carte } : {}) }
    }
  }
  return carte ? { lien: carte } : null
}
