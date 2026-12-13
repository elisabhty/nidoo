// Les suggestions d'adresse quand on tape le lieu d'un événement (Elisa, 21 novembre : « une liste ? gratuite ? »).
// Deux services gratuits, sans clé :
// • le géocodage de la Géoplateforme (IGN), qui a repris l'API Adresse de la Base Adresse Nationale : les adresses en France ;
// • Photon (Komoot, données OpenStreetMap) : les lieux qui ont un nom (restaurants, gares, parcs, écoles…).
// Seul ce qu'on tape part vers ces services (pas de nom, pas de compte), et seulement à partir de 3 lettres.

/** lat, lon : le point de l'adresse, quand le service le donne (pour « Nos adresses », qui en a besoin). */
export type Suggestion = { texte: string; titre: string; detail: string; genre: 'adresse' | 'lieu' | 'ville'; cp?: string; ville?: string; lat?: number; lon?: number }

/** Les deux services répondent en GeoJSON : le point est rangé longitude d'abord. */
type Geo = { geometry?: { coordinates?: unknown } | null }
type FeatureBan = Geo & { properties: { label?: string; name?: string; city?: string; postcode?: string; context?: string; type?: string; score?: number } }

/** Le point d'un résultat, s'il est donné et plausible. */
export function pointDe(f: Geo): { lat: number; lon: number } | null {
  const c = f.geometry?.coordinates
  if (!Array.isArray(c)) return null
  const [lon, lat] = c as unknown[]
  return typeof lat === 'number' && typeof lon === 'number' && Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? { lat, lon } : null
}

/** Un code postal tapé (5 chiffres) : les suggestions s'y limitent (Elisa, 21 novembre : « détecter les codes postaux,
 *  pour ne pas se tromper avec la même adresse dans deux villes différentes »). */
export const codePostal = (q: string) => /(?:^|\D)(\d{5})(?:\D|$)/.exec(q)?.[1] ?? null
/** Le département, pris dans le contexte de la Géoplateforme (« 91, Essonne, Île-de-France » → « Essonne »). */
const departement = (context?: string) => context?.split(',')[1]?.trim() ?? ''
/** Ça ressemble à une adresse (un numéro, ou un mot de rue), pas juste à « chez Mamie ». */
export const ressembleAdresse = (q: string) => /\d/.test(q) || /(?:^|[\s,])(rue|avenue|av|bd|boulevard|chemin|allée|allee|place|impasse|route|quai|cours|square|résidence|residence|lotissement|lieu-dit|voie|sentier|passage)(?=$|[\s,.])/i.test(q)

const sansAccents = (x: string) => x.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
/** Ajoute le code postal à une adresse tapée, sans rien perdre de ce qu'on a écrit (résidence, appartement…) :
 *  « 15 rue André Lalande, Evry » → « 15 rue André Lalande, 91000 Evry » ; sans la ville : « …, 91000 Évry-Courcouronnes ». */
export function avecCodePostal(texte: string, cp: string, ville: string): string {
  const base = texte.trim().replace(/[,\s]+$/, '')
  const mot = sansAccents(ville).split(/[\s-]/)[0]
  let norm = ''
  const pos: number[] = []
  for (let i = 0; i < base.length; i++) for (const c of sansAccents(base[i])) {
    norm += c
    pos.push(i)
  }
  const m = mot.length >= 3 ? new RegExp(`(^|[\\s,])${mot.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?=$|[\\s,-])`).exec(norm) : null
  if (m) {
    const debut = pos[m.index + m[1].length]
    return `${base.slice(0, debut).replace(/[,\s]+$/, '')}, ${cp} ${base.slice(debut)}`
  }
  return `${base}, ${cp} ${ville}`
}
type FeaturePhoton = Geo & { properties: { name?: string; housenumber?: string; street?: string; postcode?: string; city?: string; country?: string; osm_key?: string; osm_value?: string; type?: string } }

const LIEUX = new Set(['amenity', 'shop', 'tourism', 'leisure', 'railway', 'aeroway', 'historic', 'office', 'healthcare', 'craft', 'public_transport', 'sport'])

async function json<T>(url: string, signal: AbortSignal): Promise<T | null> {
  try {
    const r = await fetch(url, { signal, headers: { Accept: 'application/json' }, credentials: 'omit', referrerPolicy: 'no-referrer' })
    return r.ok ? ((await r.json()) as T) : null
  } catch {
    return null
  }
}

function lieuxPhoton(features: FeaturePhoton[], cp: string | null): Suggestion[] {
  return features
    .filter(({ properties: p }) => p.name && p.osm_key && LIEUX.has(p.osm_key) && (!cp || p.postcode === cp))
    .slice(0, 3)
    .map((f) => {
      const p = f.properties
      const rue = [p.housenumber, p.street].filter(Boolean).join(' ')
      const ville = [p.postcode, p.city].filter(Boolean).join(' ')
      const detail = [rue, ville].filter(Boolean).join(', ') || p.country || ''
      // le code postal reste dans l'adresse : deux villes peuvent avoir le même nom de rue
      return { titre: p.name!, detail, texte: [p.name, rue, ville].filter(Boolean).join(', '), genre: 'lieu' as const, cp: p.postcode, ville: p.city, ...pointDe(f) }
    })
}

function ruesEtVilles(features: FeatureBan[]): Suggestion[] {
  return features
    .filter((f) => f.properties.label)
    .map((f) => {
      const p = f.properties
      const ville = p.type === 'municipality'
      return {
        titre: ville ? (p.city ?? p.label!) : (p.name ?? p.label!),
        detail: ville ? (p.context ?? '') : [...new Set([p.city, departement(p.context)].filter(Boolean))].join(' · '),
        texte: ville ? p.label! : [p.name, [p.postcode, p.city].filter(Boolean).join(' ')].filter(Boolean).join(', ') || p.label!,
        genre: ville ? ('ville' as const) : ('adresse' as const),
        cp: p.postcode,
        ville: p.city,
        ...pointDe(f),
      }
    })
}

function listeUnique(liste: Suggestion[]) {
  const vus = new Set<string>()
  return liste.filter((s) => {
    const k = s.texte.toLowerCase()
    if (vus.has(k)) return false
    vus.add(k)
    return true
  }).slice(0, 6)
}

export async function chercherAdresses(q: string, signal: AbortSignal, premieres?: (liste: Suggestion[]) => void): Promise<Suggestion[]> {
  const t = q.trim()
  if (t.length < 3 || signal.aborted) return []
  const enc = encodeURIComponent(t)
  const cp = codePostal(t)
  const requete = new AbortController()
  const annuler = () => requete.abort()
  signal.addEventListener('abort', annuler, { once: true })
  const limite = setTimeout(annuler, 10000)
  // Afficher les réponses pertinentes sans attendre le second service. Conserver ensuite leur
  // position pour ne pas déplacer une suggestion sous le doigt.
  let ruesEnTete = !!premieres && ressembleAdresse(t)
  let affiche = false
  const proposer = (liste: Suggestion[], rues: boolean) => {
    if (!premieres || affiche || signal.aborted || !liste.length) return
    if (ruesEnTete !== rues && liste[0].genre !== 'ville') return
    ruesEnTete = rues
    affiche = true
    premieres(listeUnique(liste))
  }
  try {
    const [adresses, lieux] = await Promise.all([
      json<{ features?: FeatureBan[] }>(`https://data.geopf.fr/geocodage/search?q=${enc}&autocomplete=1&limit=5${cp ? `&postcode=${cp}` : ''}`, requete.signal).then((ban) => {
        if (!Array.isArray(ban?.features)) return null
        const liste = ruesEtVilles(ban.features)
        proposer(liste, true)
        return liste
      }),
      json<{ features?: FeaturePhoton[] }>(`https://photon.komoot.io/api/?q=${enc}&lang=fr&limit=6&lat=46.6&lon=2.4`, requete.signal).then((photon) => {
        if (!Array.isArray(photon?.features)) return null
        const liste = lieuxPhoton(photon.features, cp)
        proposer(liste, false)
        return liste
      }),
    ])
    if (signal.aborted) return []
    if (!adresses && !lieux) throw new Error('Recherche indisponible')
    return listeUnique(ruesEnTete ? (adresses ?? []).concat(lieux ?? []) : (lieux ?? []).concat(adresses ?? []))
  } finally {
    clearTimeout(limite)
    signal.removeEventListener('abort', annuler)
  }
}

/** Le point d'une adresse écrite à la main, sans l'avoir choisie dans la liste (« Nos adresses ») : le meilleur
 *  résultat s'il est sûr, et jamais une ville entière (son centre n'est pas « chez Mamie »). null : rien de sûr. */
export async function trouverPoint(q: string, signal?: AbortSignal): Promise<{ lat: number; lon: number; texte: string } | null> {
  const t = q.trim()
  if (t.length < 5) return null
  const s = signal ?? new AbortController().signal
  const cp = codePostal(t)
  const ban = await json<{ features?: FeatureBan[] }>(`https://data.geopf.fr/geocodage/search?q=${encodeURIComponent(t)}&limit=1${cp ? `&postcode=${cp}` : ''}`, s)
  const f = ban?.features?.[0]
  const p = f?.properties
  const pt = f ? pointDe(f) : null
  if (!p || !pt || p.type === 'municipality' || (p.score ?? 0) < 0.6) return null
  return { ...pt, texte: [p.name, [p.postcode, p.city].filter(Boolean).join(' ')].filter(Boolean).join(', ') || p.label || t }
}

/** Une adresse tapée sans code postal : on cherche à quoi elle correspond. Une seule ville possible : l'adresse complète
 *  (avec son code postal) ; plusieurs : les villes, pour choisir ; rien de sûr : null. */
export async function verifierAdresse(q: string, signal?: AbortSignal): Promise<{ sure: Suggestion | null; choix: Suggestion[] } | null> {
  const t = q.trim()
  if (t.length < 5 || codePostal(t) || !ressembleAdresse(t)) return null
  const ban = await json<{ features?: FeatureBan[] }>(`https://data.geopf.fr/geocodage/search?q=${encodeURIComponent(t)}&limit=6`, signal ?? new AbortController().signal)
  const bons = (ban?.features ?? []).map((f) => f.properties).filter((p) => p.label && p.postcode && p.type !== 'municipality' && (p.score ?? 0) >= 0.45)
  if (!bons.length) return null
  const parCp = new Map<string, FeatureBan['properties']>()
  for (const p of bons) if (!parCp.has(`${p.postcode} ${p.city}`)) parCp.set(`${p.postcode} ${p.city}`, p)
  const vers = (p: FeatureBan['properties']): Suggestion => ({
    titre: p.name ?? p.label!,
    detail: [p.city, departement(p.context)].filter(Boolean).join(' · '),
    texte: [p.name, [p.postcode, p.city].filter(Boolean).join(' ')].filter(Boolean).join(', '),
    genre: 'adresse',
    cp: p.postcode,
    ville: p.city,
  })
  const liste = [...parCp.values()]
  // les villes vraiment possibles (à 0,15 près de la meilleure)
  const proches = liste.filter((p) => (p.score ?? 0) >= (liste[0].score ?? 0) - 0.15).slice(0, 4)
  // une seule, et bien reconnue : on complète
  if (proches.length === 1) return (proches[0].score ?? 0) >= 0.6 ? { sure: vers(proches[0]), choix: [] } : null
  // plusieurs villes : on demande laquelle
  return { sure: null, choix: proches.map(vers) }
}
