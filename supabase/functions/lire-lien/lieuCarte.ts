// Un lieu partagé depuis Google Maps ou Plans (Elisa, 16 déc. : « j'ai testé un lien Maps, ça n'a pas récupéré les
// infos »). La page de Google Maps est vide pour qui n'est pas un navigateur : son titre est « Google Maps » et son image,
// le logo. Mais un lien court (maps.app.goo.gl) mène à une adresse web qui, elle, dit tout : le nom du lieu, parfois son
// adresse, et le point exact. C'est elle qu'on lit ici.
// Certains liens n'ont aucun nom dans leur adresse, juste l'identifiant du lieu (Elisa, 17 déc. : « ça ne fonctionne
// toujours pas », un café de Corbeil : « maps?ftid=0x47e5…:0x147b… »). Son nom se lit alors sur la carte que Google
// propose aux autres sites (« Intégrer une carte »), et l'identifiant dit à lui seul à peu près où est le lieu.

export type LieuCarte = { titre: string; adresse: string; lat: number | null; lon: number | null }

const GOOGLE = /^(?:www\.|maps\.)?google\.(?:com|[a-z]{2}|com?\.[a-z]{2})$/
const PLANS = /^(?:maps\.apple\.com|maps\.apple)$/
const hoteDe = (u: URL) => u.hostname.toLowerCase()

/** Un lien de Google Maps ou de Plans, court ou long ? */
export function estCarte(u: URL): boolean {
  const h = hoteDe(u)
  return h === 'maps.app.goo.gl' || (h === 'goo.gl' && u.pathname.startsWith('/maps')) || PLANS.test(h)
    || (GOOGLE.test(h) && (h.startsWith('maps.') || /^\/maps(?:\/|$)/.test(u.pathname)))
}

const clair = (s: string) => {
  const t = s.replace(/\+/g, ' ')
  try {
    return decodeURIComponent(t).replace(/\s+/g, ' ').trim()
  } catch {
    return t.replace(/\s+/g, ' ').trim()
  }
}
const point = (a: string | undefined, b: string | undefined) => {
  const lat = Number(a), lon = Number(b)
  return a && b && Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && (lat !== 0 || lon !== 0) ? { lat, lon } : null
}
const COORDS = /^(?:loc:)?\s*(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)$/
// 48°52'24.8"N 2°21'53.4"E : un point posé à la main, sans nom
const DEGRES = /^\d{1,3}°\d/

/** « Le Petit Cambodge, 20 Rue Alibert, 75010 Paris, France » : le nom, puis l'adresse. Une adresse seule n'a pas de nom. */
export function nomEtAdresse(texte: string): { titre: string; adresse: string } {
  const bouts = texte.split(/\s*,\s*/).map((x) => x.trim()).filter(Boolean)
  if (bouts.length > 1 && /^france$/i.test(bouts[bouts.length - 1])) bouts.pop()
  if (!bouts.length || DEGRES.test(texte)) return { titre: '', adresse: '' }
  // « 18 Rue Paul Bert, 75011 Paris » : un numéro de rue ou un code postal en tête, c'est une adresse (sauf si la rue vient
  // après : « 52 Martinis, 25 Rue Notre-Dame »)
  if (bouts.length > 1 && /^\d+\s*(?:bis|ter|[a-d])?\s+\S/i.test(bouts[0]) && !/^\d{1,4}\s+\D/.test(bouts[1])) return { titre: '', adresse: bouts.join(', ').slice(0, 160) }
  return { titre: bouts[0].slice(0, 80), adresse: bouts.slice(1).join(', ').slice(0, 160) }
}

/** Ce que dit l'adresse web d'un lieu ; null si elle n'en dit rien (un lien encore court, une carte sans lieu). */
export function lieuDeLaCarte(u: URL, prof = 0): LieuCarte | null {
  const h = hoteDe(u)
  const p = u.searchParams
  // la page de consentement de Google (ou « êtes-vous un robot ? ») garde la vraie adresse dans « continue »
  if (prof < 2 && /(?:^|\.)google\.[a-z.]+$/.test(h)) {
    const suite = p.get('continue') ?? (u.pathname === '/url' ? p.get('q') ?? p.get('url') : null)
    if (suite && /^https?:\/\//.test(suite)) {
      try {
        return lieuDeLaCarte(new URL(suite), prof + 1)
      } catch {
        return null
      }
    }
  }
  if (!estCarte(u)) return null
  let texte = ''
  let adresse = ''
  let ou: { lat: number; lon: number } | null = null
  if (PLANS.test(h)) {
    texte = p.get('name') ?? p.get('q') ?? ''
    adresse = p.get('address') ?? p.get('daddr') ?? ''
    const c = (p.get('coordinate') ?? p.get('ll') ?? '').match(COORDS)
    ou = point(c?.[1], c?.[2])
  } else {
    const morceaux = u.pathname.split('/')
    const i = morceaux.findIndex((x) => ['place', 'search', 'dir'].includes(x))
    if (i > 0) {
      // un itinéraire : sa destination
      const suite = morceaux.slice(i + 1).filter((x) => x && !x.startsWith('@') && !x.startsWith('data='))
      texte = clair((morceaux[i] === 'dir' ? suite[suite.length - 1] : suite[0]) ?? '')
    }
    texte ||= p.get('q') ?? p.get('query') ?? p.get('destination') ?? p.get('daddr') ?? ''
    // l'épingle du lieu (!3d…!4d…) plutôt que le centre de la carte (@…)
    const epingle = [...u.href.matchAll(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/g)].pop()
    const centre = u.pathname.match(/\/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/)
    const ll = (p.get('ll') ?? '').match(COORDS)
    ou = point(epingle?.[1], epingle?.[2]) ?? point(ll?.[1], ll?.[2]) ?? (texte ? point(centre?.[1], centre?.[2]) : null)
  }
  texte = texte.replace(/\s+/g, ' ').trim()
  const c = texte.match(COORDS)
  if (c) {
    ou ??= point(c[1], c[2])
    texte = ''
  }
  const lu = nomEtAdresse(texte)
  const l = { titre: lu.titre, adresse: (adresse ? nomEtAdresse('x, ' + adresse).adresse : lu.adresse), lat: ou?.lat ?? null, lon: ou?.lon ?? null }
  return l.titre || l.adresse || l.lat !== null ? l : null
}

/** Une page qui relaie vers l'appli Maps au lieu de rediriger : l'adresse du lieu y est écrite. */
export function lieuDansLaPage(html: string): LieuCarte | null {
  const t = html.replace(/\\u003d/gi, '=').replace(/\\u0026|&amp;/gi, '&').replace(/\\\//g, '/')
  for (const m of t.matchAll(/https?:\/\/(?:www\.|maps\.)?google\.[a-z.]{2,6}\/maps\/(?:place|search|dir)\/[^"'\s<>\\]+/g)) {
    try {
      const l = lieuDeLaCarte(new URL(m[0]))
      if (l?.titre || l?.adresse) return l
    } catch {
      /* pas une adresse */
    }
  }
  return null
}

/** L'identifiant d'un lieu chez Google : « 0x47e5e7301e4ac8bd:0x147b0a7b945247b » (où il est, puis qui il est). */
export function repereGoogle(u: URL): string | null {
  return u.href.replace(/%25/g, '%').replace(/%3A/gi, ':').match(/0x[0-9a-f]{1,16}:0x[0-9a-f]{1,16}/i)?.[0].toLowerCase() ?? null
}
const numero = (repere: string) => BigInt(repere.split(':')[1]).toString()
/** Sa carte, celle que Google laisse afficher sur les autres sites. */
export const carteIntegree = (repere: string) => new URL(`https://www.google.com/maps?cid=${numero(repere)}&output=embed&hl=fr`)

const texteJs = (s: string) => {
  try {
    return (JSON.parse(`"${s}"`) as string).replace(/\s+/g, ' ').trim()
  } catch {
    return s.trim()
  }
}
const NB = '(-?\\d{1,3}(?:\\.\\d+)?)'
/** Le nom, l'adresse et le point écrits à côté de l'identifiant, dans les données d'une page de Google. */
export function lieuDuRepere(html: string, repere: string): LieuCarte | null {
  const t = html.replace(/\\x22/gi, '"').replace(/\\+"/g, '"')
  const ou = `\\s*,\\s*\\[(?:null\\s*,\\s*null\\s*,\\s*)?${NB}\\s*,\\s*${NB}\\]`
  const m = t.match(new RegExp(`0x[0-9a-f]+:${repere.split(':')[1]}"\\s*,\\s*"([^"]{2,240})"(?:${ou})?`, 'i')) ?? t.match(new RegExp(`"([^"]{2,240})"${ou}\\s*,\\s*"${numero(repere)}"`))
  const texte = m ? texteJs(m[1]) : ''
  if (!m || /^(?:https?:|\/)|^0x/.test(texte) || !/\p{L}/u.test(texte)) return null
  // juste après, parfois : le nom seul, puis les lignes de l'adresse (un nom qui contient une virgule reste entier)
  const suite = t.slice(m.index! + m[0].length).match(/^[^[\]]*\]\s*,\s*"([^"]{2,120})"\s*,\s*\[((?:\s*"[^"]*"\s*,?)+)\]/)
  const nom = suite ? texteJs(suite[1]) : ''
  const lu = nom && texte.startsWith(nom)
    ? { titre: nom.slice(0, 80), adresse: nomEtAdresse('x, ' + [...suite![2].matchAll(/"([^"]*)"/g)].map((x) => texteJs(x[1])).filter(Boolean).join(', ')).adresse }
    : nomEtAdresse(texte)
  const ici = point(m[2], m[3])
  return lu.titre || lu.adresse ? { ...lu, lat: ici?.lat ?? null, lon: ici?.lon ?? null } : null
}

/** Où est le lieu, d'après son seul identifiant : la première moitié est une case de la grille « S2 » qui découpe la Terre.
 *  Juste pour un commerce ; à 2 ou 3 km près pour quelques lieux anciens (la Tour Eiffel) : bon pour la ville, pas pour la
 *  rue. */
export function pointDuRepere(repere: string): { lat: number; lon: number } | null {
  const id = BigInt(repere.split(':')[0])
  const face = Number(id >> 61n)
  if (!id || face > 5) return null
  const CASES = [[[0, 0], [0, 1], [1, 1], [1, 0]], [[0, 0], [1, 0], [1, 1], [0, 1]], [[1, 1], [1, 0], [0, 0], [0, 1]], [[1, 1], [0, 1], [0, 0], [1, 0]]]
  let sens = face & 1, x = 0, y = 0
  for (let k = 0n; k < 30n; k++) {
    const q = Number((id >> (59n - 2n * k)) & 3n)
    const [a, b] = CASES[sens][q]
    x = x * 2 + a
    y = y * 2 + b
    sens ^= [1, 0, 0, 3][q]
  }
  const droit = (n: number) => { const v = (n + 0.5) / 2 ** 30; return v >= 0.5 ? (4 * v * v - 1) / 3 : (1 - 4 * (1 - v) ** 2) / 3 }
  const u = droit(x), v = droit(y)
  const [X, Y, Z] = [[1, u, v], [-u, 1, v], [-u, -v, 1], [-1, -v, -u], [v, -1, -u], [v, u, -1]][face]
  return { lat: (Math.atan2(Z, Math.hypot(X, Y)) * 180) / Math.PI, lon: (Math.atan2(Y, X) * 180) / Math.PI }
}

const MANGER = /^(?:restaurant|cafe|bar|pub|fast_food|ice_cream|biergarten|food_court|bakery|pastry|confectionery|deli|chocolate|tea|coffee|wine|cheese)$/
// (« \b » ne voit pas la fin de « Café » : pour lui, é n'est pas une lettre)
const MOTS_MANGER = /(?<![\p{L}\p{N}])(?:restaurants?|resto|caf[ée]s?|coffee|bistrots?|bistros?|brasseries?|pizz\p{L}*|trattoria|osteria|ristorante|boulangeries?|p[âa]tisseries?|cr[êe]peries?|glaciers?|burgers?|sushis?|ramen|tacos?|kebab|grill|brunch|salon de th[ée]|traiteur|cantine|bouillon|bar [àa] \p{L}+|tapas|food)(?![\p{L}\p{N}])/iu
const MOTS_LIEU = /(?<![\p{L}\p{N}])(?:mus[ée]es?|museum|parcs?|jardins?|ch[âa]teaux?|th[ée][âa]tres?|cin[ée]mas?|zoo|aquarium|plages?|piscines?|h[ôo]tels?|stades?|galeries?|exposition|cath[ée]drale|[ée]glise|basilique|monument|spa|bowling|patinoire|escape|accrobranche|for[êe]t|lac|biblioth[èe]que|m[ée]diath[èe]que)(?![\p{L}\p{N}])/iu

/** Où manger, ou à faire : d'après la carte (OpenStreetMap), sinon d'après son nom ; null quand rien ne le dit. */
export function genreDuLieu(textes: string[], cle = '', valeur = ''): 'resto' | 'lieu' | null {
  if ((cle === 'amenity' || cle === 'shop') && MANGER.test(valeur)) return 'resto'
  if (['tourism', 'leisure', 'historic', 'natural'].includes(cle) || /^(?:theatre|cinema|arts_centre|library|nightclub|place_of_worship|community_centre)$/.test(valeur)) return 'lieu'
  const t = textes.join(' · ')
  return MOTS_MANGER.test(t) ? 'resto' : MOTS_LIEU.test(t) ? 'lieu' : null
}

const simple = (s: string) => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '')
const metres = (a: { lat: number; lon: number }, b: { lat: number; lon: number }) => {
  const r = Math.PI / 180
  return 6371000 * Math.hypot((b.lat - a.lat) * r, (b.lon - a.lon) * r * Math.cos(a.lat * r))
}
type Trait = { properties?: Record<string, string | undefined>; geometry?: { coordinates?: [number, number] } }
export type SurCarte = { adresse: string; lat: number; lon: number; cle: string; valeur: string }
const enClair = (f: Trait, sansRue = false): SurCarte | null => {
  const p = f.properties ?? {}
  const [lon, lat] = f.geometry?.coordinates ?? []
  if (typeof lat !== 'number' || typeof lon !== 'number') return null
  const rue = [p.housenumber, p.street ?? (p.osm_key === 'highway' ? p.name : undefined)].filter(Boolean).join(' ')
  const ville = [p.postcode, p.city ?? p.town ?? p.village ?? (p.osm_key === 'place' ? p.name : undefined)].filter(Boolean).join(' ')
  return { adresse: [sansRue ? '' : rue, ville].filter(Boolean).join(', ').slice(0, 160), lat, lon, cle: p.osm_key ?? '', valeur: p.osm_value ?? '' }
}
/** Le même lieu sur OpenStreetMap : il porte ce nom, et il est à deux pas du point de Google (300 m). Sans point, il faut
 *  au moins le même code postal que `adresse` : il y a un « Café de la Place » dans chaque ville. */
export function memeLieu(traits: Trait[], titre: string, ou: { lat: number; lon: number } | null, rayon = 300, adresse = ''): SurCarte | null {
  const cp = adresse.match(/\b\d{5}\b/)?.[0]
  const nom = simple(titre)
  if (nom.length < 3) return null
  for (const f of traits) {
    const n = simple(f.properties?.name ?? '')
    if (n.length < 3 || !(n.includes(nom) || nom.includes(n)) || ['highway', 'place', 'boundary', 'railway'].includes(f.properties?.osm_key ?? '')) continue
    const s = enClair(f)
    if (s && cp && f.properties?.postcode && f.properties.postcode !== cp) continue
    if (s && (!ou || metres(ou, s) < rayon)) return s
  }
  return null
}
/** La ville autour d'un point : « 91100 Corbeil-Essonnes ». */
export const villeDuPoint = (traits: Trait[]): string => traits.map((f) => enClair(f, true)?.adresse ?? '').find((a) => /\D{3}/.test(a)) ?? ''
/** L'adresse la plus proche d'un point. */
export const adresseDuPoint = (traits: Trait[]): string => traits.map((f) => enClair(f)?.adresse ?? '').find((a) => /\D{3}/.test(a)) ?? ''
