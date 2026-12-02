// « Où sont mes proches ? » : ce qu'on affiche d'une position (depuis quand, où, à quelle distance, jusqu'à quand),
// sans rien de natif.
import { texteHeure } from './enRoute'
import type { Position } from './types'

/** En démo, rien ne quitte l'appareil : une position d'exemple, à Annecy comme le reste de la famille. */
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
  const hier = new Date(maintenant - 86400000)
  const heure = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
  if (memeJour(d, hier)) return `hier à ${heure}`
  return `le ${d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}`
}

/** Une position qui a plus de 12 h : on la montre plus pâle, elle n'est peut-être plus vraie. */
export const ancienne = (p: Pick<Position, 'updated_at'>, maintenant = Date.now()) => maintenant - new Date(p.updated_at).getTime() > 12 * 3600000

/** « Rue André Lalande, Évry » ; sans rue : la ville ; sans rien : « Position partagée » ; approximative : « ≈ Évry ». */
export function libelle(p: Pick<Position, 'lieu' | 'ville'> & { approx?: boolean }): string {
  const l = p.lieu?.trim()
  const v = p.ville?.trim()
  if (p.approx) return `≈ ${v || 'Position approximative'}`
  if (l && v && !l.toLowerCase().includes(v.toLowerCase())) return `${l}, ${v}`
  return l || v || 'Position partagée'
}

// ───── Partager pour un temps (Elisa, 26 novembre : « la partie géo ») ─────

/** Partagée en ce moment : pas pour un temps déjà fini. */
export const enCours = (p: Pick<Position, 'jusqua'>, maintenant = Date.now()) => !p.jusqua || new Date(p.jusqua).getTime() > maintenant

/** Le prochain partage qui finit (en ms), pour redessiner la carte à ce moment-là. */
export function prochaineFin(positions: readonly Pick<Position, 'jusqua'>[], maintenant = Date.now()): number | null {
  let fin: number | null = null
  for (const p of positions) {
    const t = p.jusqua ? new Date(p.jusqua).getTime() : NaN
    if (t > maintenant && (fin == null || t < fin)) fin = t
  }
  return fin
}

/** « jusqu'à 18 h 30 » ; rien pour un partage sans fin. */
export const texteJusqua = (p: Pick<Position, 'jusqua'>) => (p.jusqua ? `jusqu’à ${texteHeure(new Date(p.jusqua))}` : '')

export type Duree = 'heure' | 'soir' | 'toujours'
export const DUREES: readonly { cle: Duree; libelle: string }[] = [
  { cle: 'heure', libelle: '1 heure' },
  { cle: 'soir', libelle: 'Ce soir' },
  { cle: 'toujours', libelle: 'Toujours' },
]

/** La fin d'un partage : dans une heure, ce soir à 23 h 59 (une demi-heure au moins), ou jamais (null). */
export function finDuree(d: Duree, maintenant = Date.now()): string | null {
  if (d === 'toujours') return null
  if (d === 'heure') return new Date(maintenant + 3600000).toISOString()
  const soir = new Date(maintenant)
  soir.setHours(23, 59, 0, 0)
  return new Date(Math.max(soir.getTime(), maintenant + 30 * 60000)).toISOString()
}

/** Pour combien de temps est-elle partagée ? (le bouton allumé) */
export function dureeDe(p: Pick<Position, 'jusqua'>): Duree {
  if (!p.jusqua) return 'toujours'
  const d = new Date(p.jusqua)
  return d.getHours() === 23 && d.getMinutes() === 59 ? 'soir' : 'heure'
}

/** Où en est mon partage, en une ligne (« Ma position », sur la page « Où sont mes proches ? » ; Elisa, 2 déc.) :
 *  « Actif, même appli fermée », « Actif jusqu'à 18:30 », « Dernière position hier à 18:30 », « Désactivé ».
 *  frais : la pastille est verte (sinon grise : en pause, ou une position de plus de 12 h, peut-être plus vraie).
 *  Seul l'iPhone sait suivre appli fermée, et seulement si on l'y a autorisé (« Toujours ») ; un partage pour un
 *  temps dit d'abord jusqu'à quand. */
export function etatPartage(
  moi: Pick<Position, 'updated_at' | 'jusqua'> | null | undefined,
  o: { natif?: boolean; autorisation?: 'inconnue' | 'refusee' | 'active' | 'toujours' | null } = {},
  maintenant = Date.now(),
): { actif: boolean; frais: boolean; texte: string } {
  if (!moi) return { actif: false, frais: false, texte: 'Désactivé' }
  // l'iPhone ne donne plus la position (retirée dans ses Réglages) : mes proches voient la dernière, qui vieillit
  if (o.natif && o.autorisation === 'refusee') return { actif: true, frais: false, texte: 'NIDOO n’a plus accès à ta position' }
  if (ancienne(moi, maintenant)) return { actif: true, frais: false, texte: `Dernière position ${ilYA(moi.updated_at, maintenant)}` }
  if (moi.jusqua) return { actif: true, frais: true, texte: `Actif ${texteJusqua(moi)}` }
  if (o.natif && o.autorisation === 'toujours') return { actif: true, frais: true, texte: 'Actif, même appli fermée' }
  if (o.natif && o.autorisation === 'active') return { actif: true, frais: true, texte: 'Actif quand l’appli est ouverte' }
  return { actif: true, frais: true, texte: 'Actif' }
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

/** « à 300 m », « à 2,4 km », « à 35 km ». */
export function texteDistance(m: number): string {
  if (m < 100) return 'tout près'
  if (m < 1000) return `à ${Math.round(m / 50) * 50} m`
  if (m < 10000) return `à ${(Math.round(m / 100) / 10).toLocaleString('fr-FR')} km`
  return `à ${Math.round(m / 1000)} km`
}

/** Le cadre qui montre tout le monde sur la carte (au moins ~1 km de côté). */
export function cadre(points: { lat: number; lon: number }[]): [[number, number], [number, number]] | null {
  if (!points.length) return null
  let s = 90, w = 180, n = -90, e = -180
  for (const p of points) {
    s = Math.min(s, p.lat); n = Math.max(n, p.lat)
    w = Math.min(w, p.lon); e = Math.max(e, p.lon)
  }
  const marge = 0.005
  if (n - s < marge * 2) { const c = (n + s) / 2; s = c - marge; n = c + marge }
  if (e - w < marge * 2) { const c = (e + w) / 2; w = c - marge; e = c + marge }
  return [[w, s], [e, n]]
}
