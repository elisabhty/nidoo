// La position de ce téléphone, seulement quand on la demande : l'adresse à dire aux secours (« Urgences »), ou celle d'un
// lieu où l'on se trouve. Dans l'appli iPhone, elle vient du téléphone (CoreLocation), la rue et la ville du géocodage
// d'Apple ; sur le web, du navigateur et de la Géoplateforme (IGN). Elle ne part jamais vers la maison (« Où sont mes
// proches ? » et le suivi des proches sont partis le 25 déc., à la demande d'Elisa).
import { langueCarte } from './adresses'
import { NATIF_IOS, pont } from './pont'

/** Ce que le téléphone donne : où, à quelle précision, la rue et la ville, la batterie. */
export type PositionLue = { lat: number; lon: number; precision?: number | null; lieu?: string | null; ville?: string | null; batterie?: number | null }

/** L'autorisation de l'iPhone : jamais demandée, refusée, quand l'appli est ouverte, toujours. */
export type Autorisation = 'inconnue' | 'refusee' | 'active' | 'toujours'

export class PositionErreur extends Error {
  constructor(public raison: 'refusee' | 'indisponible' | 'delai') {
    super(raison === 'refusee' ? 'POSITION_REFUSEE' : raison === 'delai' ? 'POSITION_DELAI' : 'POSITION_INDISPONIBLE')
  }
}

/** Le texte à montrer quand la position n'a pas pu être lue. */
export function messagePosition(e: unknown): string {
  const r = e instanceof PositionErreur ? e.raison : /REFUS|DENIED|denied/i.test(String((e as Error)?.message ?? e)) ? 'refusee' : 'indisponible'
  if (r === 'refusee') return NATIF_IOS ? 'Autorise la localisation dans les réglages de Nidoo sur ton iPhone.' : 'Autorise la localisation dans les réglages de ton navigateur.'
  if (r === 'delai') return 'La localisation prend trop de temps. Réessaie dehors ou près d’une fenêtre.'
  return 'Impossible de trouver ta position pour le moment.'
}

export async function autorisation(): Promise<Autorisation> {
  if (pont) {
    try {
      return (await pont.positionAutorisation()).etat
    } catch {
      return 'inconnue'
    }
  }
  try {
    const p = await navigator.permissions?.query({ name: 'geolocation' as PermissionName })
    return p?.state === 'granted' ? 'active' : p?.state === 'denied' ? 'refusee' : 'inconnue'
  } catch {
    return 'inconnue'
  }
}

/** Lire la position maintenant (demande l'autorisation la première fois). */
export async function lirePosition({ maximumAge = 60000 }: { maximumAge?: number } = {}): Promise<PositionLue> {
  if (pont) {
    try {
      return await pont.positionMaintenant()
    } catch (e) {
      const m = String((e as Error)?.message ?? e)
      throw new PositionErreur(/REFUS/i.test(m) ? 'refusee' : /DELAI/i.test(m) ? 'delai' : 'indisponible')
    }
  }
  if (!navigator.geolocation) throw new PositionErreur('indisponible')
  const p = await new Promise<GeolocationPosition>((ok, ko) =>
    navigator.geolocation.getCurrentPosition(ok, (e) => ko(new PositionErreur(e.code === 1 ? 'refusee' : e.code === 3 ? 'delai' : 'indisponible')), {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge,
    }),
  )
  const { latitude: lat, longitude: lon, accuracy } = p.coords
  const [adresse, batterie] = await Promise.all([rueEtVille(lat, lon), batterieNavigateur()])
  return { lat, lon, precision: Math.round(accuracy), ...adresse, batterie }
}

/** L'iPhone suivait les déplacements en arrière-plan, pour la carte des proches : on l'arrête (finDuPartage.tsx). */
export async function arreterLeSuivi(): Promise<void> {
  await pont?.positionSuivre({ oui: false }).catch(() => undefined)
}

/** La rue et la ville d'un point (Géoplateforme, puis Photon hors de France). */
async function rueEtVille(lat: number, lon: number): Promise<{ lieu: string | null; ville: string | null }> {
  const lire = async <T,>(url: string): Promise<T | null> => {
    try {
      const r = await fetch(url, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout?.(6000) })
      return r.ok ? ((await r.json()) as T) : null
    } catch {
      return null
    }
  }
  type Ban = { features?: { properties: { name?: string; street?: string; city?: string; type?: string } }[] }
  const ban = await lire<Ban>(`https://data.geopf.fr/geocodage/reverse?lat=${lat}&lon=${lon}&limit=1`)
  const b = ban?.features?.[0]?.properties
  if (b?.city) return { lieu: b.street ?? (b.type === 'municipality' ? null : (b.name ?? null)), ville: b.city }
  type Photon = { features?: { properties: { name?: string; street?: string; city?: string; town?: string; village?: string } }[] }
  const ph = (await lire<Photon>(`https://photon.komoot.io/reverse?lat=${lat}&lon=${lon}&lang=${langueCarte()}`))?.features?.[0]?.properties
  return { lieu: ph?.street ?? ph?.name ?? null, ville: ph?.city ?? ph?.town ?? ph?.village ?? null }
}

async function batterieNavigateur(): Promise<number | null> {
  try {
    const b = await (navigator as Navigator & { getBattery?: () => Promise<{ level: number }> }).getBattery?.()
    return b ? Math.round(b.level * 100) : null
  } catch {
    return null
  }
}

// ce qu'on affiche (sans rien de natif : testé à part)
export { distance, ilYA, libelle, POSITION_DEMO } from './positions'
