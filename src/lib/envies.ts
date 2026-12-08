export type Envie = {
  id: string
  family_id: string
  owner_id: string
  occasion: string
  title: string
  price: string
  link: string
  photo: string | null
  favorite: boolean
  received: boolean
  created_at: string
}
export type NouvelleEnvie = Pick<Envie, 'owner_id' | 'occasion' | 'title' | 'price' | 'link' | 'photo' | 'favorite'>
export type ReservationEnvie = { wish_id: string; family_id: string; member_id: string }
export type Envies = { wishes: Envie[]; reservations: ReservationEnvie[] }
export const OCCASIONS = [
  { key: 'noel', label: 'Noël', art: 'avent-sapin-mini', color: '#E8F1E7', ink: '#325D49' },
  { key: 'anniversaire', label: 'Anniversaire', art: 'picto-gateau', color: '#F0E6FA', ink: '#65449A' },
  { key: 'quotidien', label: 'Toute l’année', art: 'picto-cadeau', color: '#FCEFD9', ink: '#855B29' },
] as const
export function lienEnvie(raw: string): string {
  const text = raw.trim()
  if (!text) return ''
  try {
    const url = new URL(/^https?:\/\//i.test(text) ? text : 'https://' + text)
    if (!['http:', 'https:'].includes(url.protocol) || !url.hostname.includes('.') || url.username || url.password) return ''
    return url.href
  } catch { return '' }
}
export const occasionPersonnalisee = (s: string) => 'autre:' + s.trim().slice(0, 40)
export const labelOccasion = (s: string) => OCCASIONS.find(o => o.key === s)?.label ?? s.replace(/^autre:/, '')
export function prochainNoel(now = new Date()): Date {
  const date = new Date(now.getFullYear(), 11, 25)
  if (new Date(now.getFullYear(), now.getMonth(), now.getDate()) > date) date.setFullYear(date.getFullYear() + 1)
  return date
}
export function enviesVisibles(data: Envies, me: string): Envies {
  return { wishes: data.wishes, reservations: data.reservations.filter(r => data.wishes.some(w => w.id === r.wish_id && w.owner_id !== me)) }
}
