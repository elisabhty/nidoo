import type { FamilyState } from './types'
import { lireEnvieFil } from './envieFil'

export function housePhotoSources(state: Pick<FamilyState, 'moments' | 'drawings'>) {
  return [
    // (un défi gardé hors du fil ne s'accroche pas tout seul à la maison, ni la photo d'un cadeau ou d'un resto partagé
    // depuis la Wishlist : ce n'est pas un souvenir)
    ...state.moments.filter(m => m.image_url && !m.reply_to && (!m.hors_fil || !m.challenge)).map(m => ({id:`m:${m.id}`,url:m.image_url!,at:m.created_at,maisonSeulement:!!m.hors_fil,envie:!!lireEnvieFil(m.body)})),
    ...state.drawings.filter(d => !d.to_member && d.photo_url).map(d => ({id:`d:${d.id}`,url:d.photo_url!,at:d.created_at,maisonSeulement:false,envie:false})),
  ].sort((a,b) => b.at.localeCompare(a.at))
}

/** Une sélection vide reste vide ; seuls les profils sans choix utilisent les cinq dernières photos. */
export function selectedHousePhotos(sources: ReturnType<typeof housePhotoSources>, ids?: string[] | null) {
  return ids == null ? sources.filter(p => !p.maisonSeulement && !p.envie).slice(0,5) : [...new Set(ids)].flatMap(id => sources.find(p => p.id === id) ?? []).slice(0,5)
}

/** Les places de la corde, dans l'ordre : une photo, ou une place libre (null) là où on en a décroché une
 *  (un identifiant vide ''), ou là où la photo n'existe plus. Sans choix : les cinq dernières photos. */
export function housePhotoSlots(sources: ReturnType<typeof housePhotoSources>, ids?: string[] | null) {
  if (ids == null) return sources.filter(p => !p.maisonSeulement && !p.envie).slice(0, 5) as (ReturnType<typeof housePhotoSources>[number] | null)[]
  const vues = new Set<string>()
  return ids.slice(0, 5).map((id) => {
    if (!id || vues.has(id)) return null
    vues.add(id)
    return sources.find((p) => p.id === id) ?? null
  })
}

/** Aucun remplacement implicite : une corde pleine reste intacte. */
export function accrocherPhoto(ids: string[], id: string, index?: number) {
  if (ids.includes(id)) return ids
  const out = [...ids]
  if (index != null && index >= 0 && index < out.length) out[index] = id
  else if (out.includes('')) out[out.indexOf('')] = id
  else if (out.length < 5) out.push(id)
  else throw new Error('La corde est pleine.')
  return out
}
