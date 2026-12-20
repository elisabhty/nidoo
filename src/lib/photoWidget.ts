import type { Moment } from './types'

// Comparer des jours civils, y compris les dimanches de changement d'heure.
// Même ordre que private.widget_photo_de, parmi les moments chargés dans l'app.
const paris = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' })
const jour = (d: Date) => Date.parse(paris.format(d) + 'T00:00:00Z') / 86400000

export function photoDuJour(moments: Moment[], maison: string, maintenant = new Date()): Moment | undefined {
  const photos = moments.filter(m => m.family_id === maison && m.widget && m.image_path && !m.deleted_at && !m.reply_to)
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at) || b.id.localeCompare(a.id))
  if (!photos.length) return undefined
  const distance = Math.max(0, jour(maintenant) - jour(new Date(photos[0].created_at)))
  return photos[distance % photos.length]
}

export function legendePhoto(m: Pick<Moment, 'body' | 'challenge'>) {
  return m.body?.trim() || m.challenge?.trim() || 'En famille'
}
