// L'adresse à dire aux secours (Elisa, 3 déc. : le bouton « Urgences » de la Carte) : avec le numéro de la rue et le
// code postal, ce que demandent le 15 ou le 18 en premier. Ailleurs dans l'appli, on montre la rue sans le numéro
// (c'est ce qui part à la famille) ; ici, l'adresse reste sur le téléphone. Les coordonnées, en plus : dans un champ
// ou en montagne, il n'y a pas d'adresse.
import { langueCarte } from './adresses'

type PropsBan = { name?: string; housenumber?: string; street?: string; postcode?: string; city?: string; type?: string }
type PropsPhoton = { name?: string; housenumber?: string; street?: string; postcode?: string; city?: string; town?: string; village?: string }
export type AdresseExacte = { rue: string | null; ville: string | null }

const joindre = (...x: (string | undefined | null)[]) => x.filter((s) => s && s.trim()).join(' ').trim() || null

/** Géoplateforme (la France) : « 3 Rue des Lilas » et « 74000 Annecy » ; une commune seule n'a pas de rue. */
export function texteBan(p: PropsBan | undefined): AdresseExacte | null {
  if (!p?.city) return null
  const rue = p.type === 'municipality' ? null : p.housenumber && p.street ? joindre(p.housenumber, p.street) : (p.name ?? p.street ?? null)
  return { rue, ville: joindre(p.postcode, p.city) }
}

/** Photon (hors de France) : même chose, avec ce qu'il connaît. */
export function textePhoton(p: PropsPhoton | undefined): AdresseExacte | null {
  if (!p) return null
  const ville = p.city ?? p.town ?? p.village
  const rue = p.street ? joindre(p.housenumber, p.street) : (p.name ?? null)
  if (!rue && !ville) return null
  return { rue, ville: joindre(p.postcode, ville) }
}

/** « 45,90290° N · 6,12690° E » : à lire au téléphone s'il n'y a pas d'adresse. */
export function coordonnees(lat: number, lon: number): string {
  const f = (x: number) => Math.abs(x).toFixed(5).replace('.', ',')
  return `${f(lat)}° ${lat >= 0 ? 'N' : 'S'} · ${f(lon)}° ${lon >= 0 ? 'E' : 'O'}`
}

/** Le début du SMS au 114, déjà écrit (avec une espace au bout) : on n'a plus qu'à dire ce qui se passe. */
export function phraseSms(a: AdresseExacte | null): string | null {
  if (!a) return null
  const ou = [a.rue, a.ville].filter(Boolean).join(', ')
  return ou ? `Mon adresse : ${ou}. ` : null
}

export async function adresseExacte(lat: number, lon: number): Promise<AdresseExacte | null> {
  const lire = async <T,>(url: string): Promise<T | null> => {
    try {
      const r = await fetch(url, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout?.(6000) })
      return r.ok ? ((await r.json()) as T) : null
    } catch {
      return null
    }
  }
  const ban = await lire<{ features?: { properties: PropsBan }[] }>(`https://data.geopf.fr/geocodage/reverse?lat=${lat}&lon=${lon}&limit=1`)
  const b = texteBan(ban?.features?.[0]?.properties)
  if (b) return b
  const ph = await lire<{ features?: { properties: PropsPhoton }[] }>(`https://photon.komoot.io/reverse?lat=${lat}&lon=${lon}&lang=${langueCarte()}`)
  return textePhoton(ph?.features?.[0]?.properties)
}
