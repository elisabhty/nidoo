// Retrouver un resto ou un lieu sur la carte (Elisa, 9 déc. : « le TikTok dit seulement MAMAZINI RESTAURANT PARIS,
// sans la rue ») : on le cherche par son nom sur OpenStreetMap, avec Photon (le même service que les lieux de l'agenda),
// et on ne garde la réponse que si elle porte bien ce nom, et que c'est un endroit où manger pour un resto (pas une
// rue, une station ou un magasin du même nom). Sans réponse sûre : rien, l'adresse écrite reste telle quelle.
import type { GenreLieu } from './envies'
import { langueCarte, presDici, type Suggestion } from './adresses'

export type Situe = { adresse: string; lat: number; lon: number }

/** Une enseigne peut renseigner les deux champs. Le centre d'une ville ne situe pas le restaurant. */
export function adresseEnvie(s: Suggestion) {
  const nom = s.genre === 'lieu' ? s.titre.slice(0, 80) : ''
  const adresse = (nom && s.texte.startsWith(s.titre + ', ') ? s.texte.slice(s.titre.length + 2) : s.texte).trim().slice(0, 160)
  const point = s.genre !== 'ville' && s.lat != null && s.lon != null ? { adresse, lat: s.lat, lon: s.lon } : null
  return { nom, adresse, point }
}

const MANGER = /^(restaurant|cafe|bar|pub|fast_food|ice_cream|biergarten|food_court|bakery|pastry|confectionery|deli|chocolate|tea|coffee|wine|cheese)$/
const PAS_UN_LIEU = ['highway', 'railway', 'place', 'boundary', 'landuse', 'building']
const motsDe = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\b(le|la|les|l|chez|restaurant|resto|cafe|bar|the|paris)\b/g, ' ')
    .replace(/[^\p{L}\p{N}]+/gu, '')

type Photon = { features?: { properties: Record<string, string | undefined>; geometry?: { coordinates?: [number, number] } }[] }

/** Le point à garder quand on modifie un lieu. `undefined` : on ne touche pas à celui qu'il a. Corriger son nom sans réseau, ou en un nom
 *  que la carte ne connaît pas, l'effaçait de la carte (28 déc.) ; une autre adresse, elle, ne va plus avec l'ancien point. */
export const pointApres = (trouve: Situe | null, autreAdresse: boolean): Situe | null | undefined => trouve ?? (autreAdresse ? null : undefined)

export async function situerEnvie(titre: string, adresse: string, genre: GenreLieu, attente = 6000): Promise<Situe | null> {
  const nom = motsDe(titre)
  if (nom.length < (/[^a-z0-9]/.test(nom) ? 2 : 3)) return null
  const ctrl = new AbortController()
  const minuterie = window.setTimeout(() => ctrl.abort(), attente)
  try {
    const q = encodeURIComponent([titre, adresse].filter(Boolean).join(', '))
    const r = await fetch(`https://photon.komoot.io/api/?q=${q}&lang=${langueCarte()}&limit=6${presDici()}`, { signal: ctrl.signal, credentials: 'omit', referrerPolicy: 'no-referrer' })
    if (!r.ok) return null
    const d = (await r.json()) as Photon
    for (const f of d.features ?? []) {
      const p = f.properties
      const n = motsDe(p.name ?? '')
      if (!n || !(n.includes(nom) || nom.includes(n))) continue
      const cle = p.osm_key ?? ''
      if (genre === 'resto' ? !((cle === 'amenity' || cle === 'shop') && MANGER.test(p.osm_value ?? '')) : PAS_UN_LIEU.includes(cle)) continue
      const [lon, lat] = f.geometry?.coordinates ?? []
      if (typeof lat !== 'number' || typeof lon !== 'number' || !Number.isFinite(lat) || !Number.isFinite(lon)) continue
      const rue = [p.housenumber, p.street].filter(Boolean).join(' ')
      const ville = [p.postcode, p.city ?? p.town ?? p.village].filter(Boolean).join(' ')
      return { adresse: [rue, ville].filter(Boolean).join(', ').slice(0, 160), lat, lon }
    }
    return null
  } catch {
    return null
  } finally {
    window.clearTimeout(minuterie)
  }
}
