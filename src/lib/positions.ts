// Ce qu'on affiche d'une position (depuis quand, où, à quelle distance), sans rien de natif : l'adresse des urgences, et
// celle d'un de nos lieux.
/** En démo, rien ne quitte l'appareil : une position d'exemple, à Annecy. */
export const POSITION_DEMO = { lat: 45.9029, lon: 6.1269, precision: 12, lieu: 'Place de l’Hôtel de Ville', ville: 'Annecy', batterie: 71 }

/** « à l'instant », « il y a 5 min », « il y a 2 h », « hier à 18:30 », « le 12 nov. ». */
export function ilYA(quand: string, maintenant = Date.now()): string {
  const t = new Date(quand).getTime()
  const min = Math.max(0, Math.round((maintenant - t) / 60000))
  if (min < 2) return 'à l’instant'
  if (min < 60) return `il y a ${min} min`
  const h = Math.round(min / 60)
  const d = new Date(t)
  const auj = new Date(maintenant)
  const memeJour = (a: Date, b: Date) => a.toDateString() === b.toDateString()
  if (min < 6 * 60 || memeJour(d, auj)) return `il y a ${h} h`
  const hier = new Date(auj.getFullYear(), auj.getMonth(), auj.getDate() - 1)
  const heure = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
  if (memeJour(d, hier)) return `hier à ${heure}`
  return `le ${d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}`
}

/** « Rue André Lalande, Évry » ; sans rue : la ville ; sans rien : « Position trouvée ». */
export function libelle(p: { lieu: string | null; ville: string | null }): string {
  const l = p.lieu?.trim()
  const v = p.ville?.trim()
  if (l && v && !l.toLowerCase().includes(v.toLowerCase())) return `${l}, ${v}`
  return l || v || 'Position trouvée'
}

/** La distance en mètres entre deux points (formule de haversine). */
export function distance(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const r = 6371000
  const rad = (x: number) => (x * Math.PI) / 180
  const dLat = rad(b.lat - a.lat)
  const dLon = rad(b.lon - a.lon)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2
  return 2 * r * Math.asin(Math.min(1, Math.sqrt(h)))
}
