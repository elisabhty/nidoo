// Les suggestions d'adresse quand on tape le lieu d'un événement (Elisa, 21 novembre : « une liste ? gratuite ? »).
// Deux services gratuits, sans clé :
// • le géocodage de la Géoplateforme (IGN), qui a repris l'API Adresse de la Base Adresse Nationale : les adresses en
//   France, et ses lieux (écoles, lycées, hôpitaux, gares…) ;
// • Photon (Komoot, données OpenStreetMap) : les lieux qui ont un nom (restaurants, gares, parcs, écoles…), et les rues
//   hors de France.
// Seul ce qu'on tape part vers ces services (pas de nom, pas de compte), et seulement à partir de 3 lettres ; avec, pour
// chercher d'abord près de chez nous, le coin où l'on est, à une dizaine de kilomètres près (voir chercherAutour).

import { langue } from '../langues/parole'
import { paysParDefaut } from './pays'

/** lat, lon : le point de l'adresse, quand le service le donne (pour « Nos adresses », qui en a besoin). */
export type Suggestion = { texte: string; titre: string; detail: string; genre: 'adresse' | 'lieu' | 'ville'; cp?: string; ville?: string; lat?: number; lon?: number; /** la rue est connue, pas ce numéro : le point est au milieu de la rue */ approche?: boolean }

/** Les deux services répondent en GeoJSON : le point est rangé longitude d'abord. */
type Geo = { geometry?: { coordinates?: unknown } | null }
type FeatureBan = Geo & { properties: { label?: string; name?: string; city?: string; postcode?: string; context?: string; type?: string; score?: number; housenumber?: string; _type?: string } }
/** Un lieu de l'IGN : chaque renseignement est une liste. */
type FeaturePoi = Geo & { properties: { _type: 'poi'; toponym?: string; category?: string[]; city?: string[]; postcode?: string[]; score?: number } }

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

// ───────── Près de chez nous ─────────
// « Il ne retrouve pas les adresses » (Elisa, 17 déc.) : « 15 rue Victor Hugo » donnait Lyon et Marseille, jamais la rue
// d'à côté. Les deux services savent chercher autour d'un point : on leur donne notre coin, arrondi (0,1° : une dizaine de
// kilomètres), jamais la maison.
type Repere = { lat: number; lon: number }
let autour: Repere | null = null
const arrondi = (x: number) => Math.round(x * 10) / 10
export function chercherAutour(p: Repere | null | undefined) {
  autour = p && Number.isFinite(p.lat) && Number.isFinite(p.lon) ? { lat: arrondi(p.lat), lon: arrondi(p.lon) } : null
}
/** D'où chercher : la maison, sinon un de nos lieux. */
export function repereDe(s: { endroits: readonly { nom: string; lat: number; lon: number }[] } | null): Repere | null {
  if (!s) return null
  return s.endroits.find((e) => /^(maison|chez nous|appart)/i.test(e.nom.trim())) ?? s.endroits[0] ?? null
}
const pres = () => (autour ? `&lat=${autour.lat}&lon=${autour.lon}` : '')
/** Photon cherche d'abord près d'un point : notre coin ; sans maison connue, la France pour qui y vit, et rien ailleurs (28 déc. : un
 *  resto de Rome ou de Montréal se cherchait autour de Montluçon). */
export const presDici = () => pres() || (paysParDefaut().code === 'FR' ? '&lat=46.6&lon=2.4' : '')
/** Les langues que Photon parle ; pour les autres, les noms tels qu'on les écrit sur place. */
export const langueCarte = () => ({ fr: 'fr', de: 'de', en: 'en' } as Record<string, string>)[langue()] ?? 'default'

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
type FeaturePhoton = Geo & { properties: { name?: string; housenumber?: string; street?: string; postcode?: string; city?: string; country?: string; countrycode?: string; osm_key?: string; osm_value?: string; type?: string } }

// ───────── Ce qui colle à ce qu'on tape ─────────

const ABREGES: Record<string, string> = { av: 'avenue', ave: 'avenue', bd: 'boulevard', bld: 'boulevard', blvd: 'boulevard', pl: 'place', ch: 'chemin', all: 'allee', imp: 'impasse', rte: 'route', sq: 'square', st: 'saint', ste: 'sainte', dr: 'docteur', gal: 'general', mal: 'marechal' }
const VIDES = new Set(['de', 'du', 'des', 'la', 'le', 'les', 'l', 'd', 'et', 'a', 'au', 'aux', 'en', 'cedex', 'france'])
/** (toutes les écritures : deux adresses en grec ou en arabe ne sont pas « la même » parce qu'il n'y reste pas une lettre à nous) */
const mots = (x: string) => sansAccents(x).split(/[^\p{L}\p{N}]+/u).filter(Boolean).map((m) => ABREGES[m] ?? m)
/** Une faute de frappe (« barragant ») ne cache pas la rue. */
function presque(a: string, b: string): boolean {
  const max = a.length >= 8 ? 2 : a.length >= 5 ? 1 : 0
  if (!max || Math.abs(a.length - b.length) > max) return false
  let avant = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const ligne = [i]
    for (let j = 1; j <= b.length; j++) ligne.push(Math.min(avant[j] + 1, ligne[j - 1] + 1, avant[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)))
    avant = ligne
  }
  return avant[b.length] <= max
}
const trouve = (m: string, dans: readonly string[]) =>
  /^\d+$/.test(m) ? dans.some((x) => x === m || (m.length >= 2 && x.length === 5 && /^\d+$/.test(x) && x.startsWith(m))) : dans.some((x) => x === m || (m.length >= 2 && x.startsWith(m)) || presque(m, x))
/** Combien de ce qu'on a tapé se retrouve dans la suggestion : 1, tout y est. */
export function colle(q: string, s: Pick<Suggestion, 'titre' | 'texte' | 'detail'>): number {
  const dits = mots(q).filter((m) => !VIDES.has(m))
  if (!dits.length) return 1
  const dans = mots(`${s.titre} ${s.texte} ${s.detail}`)
  return dits.filter((m) => trouve(m, dans)).length / dits.length
}
/** Les meilleures d'abord, et rien qui n'a presque rien à voir. À égalité, l'ordre des services (le plus près d'abord). */
function classer(q: string, liste: readonly Suggestion[]): Suggestion[] {
  const rue = ressembleAdresse(q)
  const notes = liste.map((s) => ({ s, c: colle(q, s) }))
  const mieux = Math.max(0, ...notes.map((x) => x.c))
  const note = (x: { s: Suggestion; c: number }) => x.c + (rue ? (x.s.genre === 'adresse' ? 0.1 : 0) : x.s.genre === 'ville' ? 0.1 : x.s.genre === 'lieu' ? 0.05 : 0)
  return notes.filter((x) => x.c >= Math.max(0.4, mieux - 0.4)).sort((a, b) => note(b) - note(a)).map((x) => x.s)
}
/** Celle qu'on voulait, quand il n'y en a qu'une possible (la touche « OK » du clavier la prend) ; sinon null : on choisit. */
export function laSeule(q: string, liste: readonly Suggestion[]): Suggestion | null {
  const l = liste.filter((s) => s.genre !== 'ville' && colle(q, s) === 1)
  return l.length === 1 ? l[0] : null
}
/** Le numéro tapé au début (« 12 bis rue… »). */
const numeroTape = (q: string) => /^\s*(\d{1,4}(?:\s?(?:bis|ter|quater|[a-d])(?=[\s,]))?)[\s,]+(?=\D*[a-zà-ÿ]{2})/i.exec(q)?.[1]?.replace(/\s+/g, ' ').toLowerCase() ?? null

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
    .slice(0, 6)
    .map((f) => {
      const p = f.properties
      const rue = [p.housenumber, p.street].filter(Boolean).join(' ')
      const ville = [p.postcode, p.city].filter(Boolean).join(' ')
      const detail = [rue, ville].filter(Boolean).join(', ') || p.country || ''
      // le code postal reste dans l'adresse : deux villes peuvent avoir le même nom de rue
      return { titre: p.name!, detail, texte: [p.name, rue, ville].filter(Boolean).join(', '), genre: 'lieu' as const, cp: p.postcode, ville: p.city, ...pointDe(f) }
    })
}

/** Ce que la Base Adresse n'a pas : une maison à son numéro (la rue est neuve), et les rues hors de France. */
function ruesPhoton(features: FeaturePhoton[], cp: string | null): Suggestion[] {
  return features.flatMap((f): Suggestion[] => {
    const p = f.properties
    const ailleurs = !!p.countrycode && p.countrycode !== 'FR'
    if (cp && p.postcode !== cp) return []
    const pt = pointDe(f)
    if (!pt) return []
    const lieu = [[p.postcode, p.city].filter(Boolean).join(' '), ailleurs ? p.country : ''].filter(Boolean).join(', ')
    const detail = [p.city, ailleurs ? p.country : ''].filter(Boolean).join(' · ')
    if (p.housenumber && p.street) return [{ titre: `${p.housenumber} ${p.street}`, detail, texte: [`${p.housenumber} ${p.street}`, lieu].filter(Boolean).join(', '), genre: 'adresse' as const, cp: p.postcode, ville: p.city, ...pt }]
    if (!ailleurs || !p.name) return []
    if (p.osm_key === 'highway') return [{ titre: p.name, detail, texte: [p.name, lieu].filter(Boolean).join(', '), genre: 'adresse' as const, cp: p.postcode, ville: p.city, ...pt }]
    if (p.osm_key === 'place' && /^(city|town|village)$/.test(p.osm_value ?? '')) return [{ titre: p.name, detail: p.country ?? '', texte: [p.name, p.country].filter(Boolean).join(', '), genre: 'ville' as const, ville: p.name, ...pt }]
    return []
  })
}

function ruesEtVilles(features: FeatureBan[], q: string): Suggestion[] {
  const numero = numeroTape(q)
  return features
    .filter((f) => f.properties.label && f.properties._type !== 'poi')
    .map((f) => {
      const p = f.properties
      const ville = p.type === 'municipality'
      // la rue est connue, pas ce numéro (une rue neuve : la rue Luis Barragan) : on garde celui qu'on a tapé, au lieu de
      // l'effacer en choisissant la rue (Elisa, 17 déc. : « on dirait qu'il y a le minimum »)
      const seule = !!numero && (p.type === 'street' || p.type === 'locality') && !!p.name
      const nom = seule ? `${numero} ${p.name}` : p.name
      return {
        titre: ville ? (p.city ?? p.label!) : (nom ?? p.label!),
        detail: ville ? (p.context ?? '') : [...new Set([p.city, departement(p.context)].filter(Boolean))].join(' · '),
        texte: ville ? p.label! : [nom, [p.postcode, p.city].filter(Boolean).join(' ')].filter(Boolean).join(', ') || p.label!,
        genre: ville ? ('ville' as const) : ('adresse' as const),
        cp: p.postcode,
        ville: p.city,
        ...pointDe(f),
        ...(seule ? { approche: true } : {}),
      }
    })
}

/** Les lieux de l'IGN : les écoles, les hôpitaux, les gares… (pas les ponts, ni les communes, déjà dans les adresses), et
 *  seulement quand c'est leur nom qu'on a tapé, pas juste leur ville. */
const PAS_UN_LIEU = /administratif|construction|lieu-dit|habitation|commune|hydrographi|parking|carrefour|routier/
function lieuxIgn(features: FeaturePoi[], q: string, cp: string | null): Suggestion[] {
  const dits = mots(q).filter((m) => !VIDES.has(m))
  return features.flatMap((f) => {
    const p = f.properties
    if (p._type !== 'poi' || !p.toponym || (p.category ?? []).some((c) => PAS_UN_LIEU.test(c))) return []
    const ville = p.city?.[0]
    const aLui = mots(p.toponym).filter((m) => !mots(ville ?? '').includes(m))
    if (!dits.some((m) => trouve(m, aLui))) return []
    const code = cp && p.postcode?.includes(cp) ? cp : p.postcode?.length === 1 ? p.postcode[0] : undefined
    const genre = (p.category ?? []).find((c) => !/zone d.activité/.test(c))
    const lieu = [code, ville].filter(Boolean).join(' ')
    return [{ titre: p.toponym, detail: [genre && genre.charAt(0).toUpperCase() + genre.slice(1), ville].filter(Boolean).join(' · '), texte: [p.toponym, lieu].filter(Boolean).join(', '), genre: 'lieu' as const, cp: code, ville, ...pointDe(f) }]
  })
}

/** Le même endroit, dit par les deux services (« École Jules Ferry » deux fois) : une seule fois. */
const memeEndroit = (a: Suggestion, b: Suggestion) =>
  a.texte.toLowerCase() === b.texte.toLowerCase() ||
  (mots(a.titre).join(' ') === mots(b.titre).join(' ') && (a.ville && b.ville ? sansAccents(a.ville) === sansAccents(b.ville) : a.cp === b.cp))

const UN_LIEU = /(?:^|\s)(ecole|college|lycee|creche|gare|hopital|clinique|mairie|stade|piscine|gymnase|campus|universite)/
const MAX = 7
function listeUnique(liste: readonly Suggestion[]) {
  const l: Suggestion[] = []
  for (const s of liste) {
    const i = l.findIndex((x) => memeEndroit(x, s))
    if (i < 0) l.push(s)
    // son numéro est connu de l'autre service : son vrai point remplace le milieu de la rue, à la même place
    else if (l[i].approche && !s.approche && s.lat != null) l[i] = { ...l[i], lat: s.lat, lon: s.lon, approche: undefined }
  }
  return l.slice(0, MAX)
}

/** Le premier service a répondu, et bien : on attend l'autre juste assez pour les montrer ensemble, pas plus. */
const ENSEMBLE = 160

/** `premieres` : les premières réponses, sans attendre le second service ; les suivantes s'ajoutent dessous, pour ne pas
 *  déplacer une suggestion sous le doigt. */
export async function chercherAdresses(q: string, signal: AbortSignal, premieres?: (liste: Suggestion[]) => void): Promise<Suggestion[]> {
  const t = q.trim()
  if (t.length < 3 || signal.aborted) return []
  const enc = encodeURIComponent(t)
  const cp = codePostal(t)
  const requete = new AbortController()
  const annuler = () => requete.abort()
  signal.addEventListener('abort', annuler, { once: true })
  const limite = setTimeout(annuler, 7000)
  let montrees: Suggestion[] | null = null
  let bientot: ReturnType<typeof setTimeout> | undefined
  const recues: Suggestion[] = []
  const arrivent = (liste: Suggestion[]) => {
    recues.push(...liste)
    if (!premieres || montrees || bientot || signal.aborted) return
    const l = classer(t, recues)
    if (!l.length || colle(t, l[0]) < 0.75) return
    bientot = setTimeout(() => {
      if (signal.aborted || montrees) return
      montrees = listeUnique(classer(t, recues))
      premieres(montrees)
    }, ENSEMBLE)
  }
  try {
    // une rue : les adresses seulement ; sinon (« école Jules Ferry »), les lieux de l'IGN aussi, à part : ensemble, les
    // rues Jules Ferry prenaient toutes les places
    const rueSeule = ressembleAdresse(t) && !UN_LIEU.test(sansAccents(t))
    const ign = `https://data.geopf.fr/geocodage/search?q=${enc}&autocomplete=1&limit=10${cp ? `&postcode=${cp}` : ''}${pres()}`
    const [adresses, places, lieux] = await Promise.all([
      json<{ features?: FeatureBan[] }>(ign, requete.signal).then((ban) => {
        if (!Array.isArray(ban?.features)) return null
        const liste = ruesEtVilles(ban.features, t)
        arrivent(liste)
        return liste
      }),
      rueSeule ? null : json<{ features?: FeaturePoi[] }>(`${ign}&index=poi`, requete.signal).then((poi) => {
        if (!Array.isArray(poi?.features)) return null
        const liste = lieuxIgn(poi.features, t, cp)
        arrivent(liste)
        return liste
      }),
      json<{ features?: FeaturePhoton[] }>(`https://photon.komoot.io/api/?q=${enc}&lang=${langueCarte()}&limit=10${presDici()}`, requete.signal).then((photon) => {
        if (!Array.isArray(photon?.features)) return null
        const liste = [...lieuxPhoton(photon.features, cp), ...ruesPhoton(photon.features, cp)]
        arrivent(liste)
        return liste
      }),
    ])
    if (signal.aborted) return []
    if (!adresses && !lieux && !places) throw new Error('Recherche indisponible')
    const toutes = classer(t, [...(adresses ?? []), ...(places ?? []), ...(lieux ?? [])])
    // déjà montrées : elles gardent leur place, les autres viennent dessous
    return listeUnique(montrees ? [...(montrees as Suggestion[]), ...toutes] : toutes)
  } finally {
    clearTimeout(limite)
    clearTimeout(bientot)
    signal.removeEventListener('abort', annuler)
  }
}

/** Le point d'une adresse écrite à la main, sans l'avoir choisie dans la liste (« Nos adresses ») : le meilleur
 *  résultat s'il est sûr, et jamais une ville entière (son centre n'est pas « chez Mamie »). null : rien de sûr. */
export async function trouverPoint(q: string, signal?: AbortSignal): Promise<{ lat: number; lon: number; texte: string; approche?: true } | null> {
  const t = q.trim()
  if (t.length < 5) return null
  const s = signal ?? new AbortController().signal
  const cp = codePostal(t)
  const ban = await json<{ features?: FeatureBan[] }>(`https://data.geopf.fr/geocodage/search?q=${encodeURIComponent(t)}&limit=1${cp ? `&postcode=${cp}` : ''}${pres()}`, s)
  const f = ban?.features?.[0]
  const p = f?.properties
  const pt = f ? pointDe(f) : null
  if (p && pt && p.type !== 'municipality' && (p.score ?? 0) >= 0.6) {
    const [x] = ruesEtVilles([f!], t)
    return { ...pt, texte: x?.texte ?? p.label ?? t, ...(x?.approche ? { approche: true as const } : {}) }
  }
  // pas sûr, ou pas une adresse de France (« École Vaugelas, Annecy », « 12 rue Neuve, Bruxelles ») : la meilleure des
  // suggestions, si tout ce qu'on a écrit s'y retrouve, sa ville comprise
  const dits = mots(t)
  const autre = (await chercherAdresses(t, s).catch(() => [])).find((x) => x.genre !== 'ville' && x.lat != null && x.lon != null && colle(t, x) === 1 && (!!cp || mots(x.ville ?? '').some((m) => m.length > 2 && dits.includes(m))))
  return autre ? { lat: autre.lat!, lon: autre.lon!, texte: autre.texte, ...(autre.approche ? { approche: true as const } : {}) } : null
}

/** Une adresse tapée sans code postal : on cherche à quoi elle correspond. Une seule ville possible : l'adresse complète
 *  (avec son code postal) ; plusieurs : les villes, pour choisir ; rien de sûr : null. */
export async function verifierAdresse(q: string, signal?: AbortSignal): Promise<{ sure: Suggestion | null; choix: Suggestion[] } | null> {
  const t = q.trim()
  if (t.length < 5 || codePostal(t) || !ressembleAdresse(t)) return null
  const ban = await json<{ features?: FeatureBan[] }>(`https://data.geopf.fr/geocodage/search?q=${encodeURIComponent(t)}&limit=6${pres()}`, signal ?? new AbortController().signal)
  const bons = (ban?.features ?? []).filter(({ properties: p }) => p.label && p.postcode && p.type !== 'municipality' && (p.score ?? 0) >= 0.45)
  if (!bons.length) return null
  const parCp = new Map<string, FeatureBan>()
  for (const f of bons) if (!parCp.has(`${f.properties.postcode} ${f.properties.city}`)) parCp.set(`${f.properties.postcode} ${f.properties.city}`, f)
  const vers = (f: FeatureBan): Suggestion => { const p = f.properties; return {
    titre: p.name ?? p.label!,
    detail: [p.city, departement(p.context)].filter(Boolean).join(' · '),
    texte: [p.name, [p.postcode, p.city].filter(Boolean).join(' ')].filter(Boolean).join(', '),
    genre: 'adresse',
    cp: p.postcode,
    ville: p.city,
    ...pointDe(f),
  } }
  const liste = [...parCp.values()]
  const note = (f: FeatureBan) => f.properties.score ?? 0
  // les villes vraiment possibles (à 0,15 près de la meilleure)
  const proches = liste.filter((f) => note(f) >= note(liste[0]) - 0.15).slice(0, 4)
  // une seule, et bien reconnue : on complète
  if (proches.length === 1) return note(proches[0]) >= 0.6 ? { sure: vers(proches[0]), choix: [] } : null
  // plusieurs villes : on demande laquelle
  return { sure: null, choix: proches.map(vers) }
}
