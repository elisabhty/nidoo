import { devise, DEVISES, lirePrix, prix, signe } from './devise'
import { lienDurable } from './lienImport'
export { nomsEnsemble } from './personnes'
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
/** Un resto à tester, un lieu à faire : pour toute la famille (Elisa, 9 déc. : « la boîte à envies commune »). */
export type GenreLieu = 'resto' | 'lieu'
export type EnvieLieu = {
  id: string; family_id: string; genre: GenreLieu; titre: string; adresse: string; note: string; lien: string
  photo: string | null; added_by: string | null; moment_id: string | null; fait_at: string | null; created_at: string
  /** Le point sur la carte (retrouvé sur OpenStreetMap), le verdict après y être allé, et les proches qui en ont envie aussi */
  lat?: number | null; lon?: number | null; verdict?: Verdict | null; avis?: string; aussi?: string[]
  /** qui l'a mis dans « Déjà testés » (noté par la base elle-même ; absent pour les plus anciens) */
  fait_par?: string | null
  /** l'événement de l'agenda où on y va (Elisa, 20 déc.) */
  event_id?: string | null
  /** les réactions des proches, une chacun : { membre → réaction du Fil } (Elisa, 21 déc.) */
  reactions?: Record<string, string>
}

/** Les réactions d'une adresse, une fois la mienne changée (null : retirée). */
export function avecReaction(reactions: Record<string, string> | undefined, moi: string, cle: string | null): Record<string, string> {
  const r = { ...(reactions ?? {}) }
  if (cle) r[moi] = cle
  else delete r[moi]
  return r
}
export type Verdict = 'pepite' | 'sympa' | 'bof'
export type NouvelleEnvieLieu = Pick<EnvieLieu, 'genre' | 'titre' | 'adresse' | 'note' | 'lien' | 'photo' | 'added_by' | 'moment_id'> & { lat?: number | null; lon?: number | null }
/** Ce que dit un lien partagé : un resto, un lieu à faire, un cadeau (ou rien de précis). */
export type EnvieLue = { genre: GenreLieu | 'cadeau' | 'rien'; titre: string; adresse: string; prix: string; image: string | null; lien: string; site: string
  /** une vidéo « top 3 » : chacune des adresses (la première comprise), sinon [] */
  liste?: { genre: GenreLieu; titre: string; adresse: string }[]
  /** le point exact, quand le lien le donne (Google Maps, Plans) */
  lat?: number | null; lon?: number | null
  /** ce n'est pas une envie, mais une recette : on propose de l'ajouter aux recettes */
  recette?: boolean }
export type NouvelleEnvie = Pick<Envie, 'owner_id' | 'occasion' | 'title' | 'price' | 'link' | 'photo' | 'favorite'>
/** Qui offre un cadeau. `a_plusieurs` : ouvert aux autres proches, qui peuvent s'y joindre (Elisa, 15 déc.). */
export type ReservationEnvie = { wish_id: string; family_id: string; member_id: string; a_plusieurs?: boolean }
/** Réserver pour l'offrir seul, l'offrir à plusieurs (l'ouvrir aux autres, ou s'y joindre), ou se retirer. */
export type GesteReservation = 'seul' | 'plusieurs' | 'retirer'
/** Les réservations d'un cadeau après mon geste (la même règle que la base : supabase/migrations, cadeaux_a_plusieurs) ;
 *  null : il est déjà pris. */
export function apresGeste(l: ReservationEnvie[], w: Pick<Envie, 'id' | 'family_id'>, moi: string, g: GesteReservation): ReservationEnvie[] | null {
  const reste = l.filter((r) => r.wish_id !== w.id || r.member_id !== moi)
  if (g === 'retirer') return reste
  if (reste.some((r) => r.wish_id === w.id && !(r.a_plusieurs && g === 'plusieurs'))) return null
  return [...reste, { wish_id: w.id, family_id: w.family_id, member_id: moi, a_plusieurs: g === 'plusieurs' }]
}
/** Ce qu'il faut de la base pour enregistrer un cadeau modifié. */
type BaseEnvies = {
  envies(fid: string): Promise<Pick<Envies, 'wishes'>>
  ajouterEnvie(fid: string, wish: NouvelleEnvie): Promise<string>
  modifierEnvie(fid: string, id: string, patch: Partial<Omit<NouvelleEnvie, 'owner_id'> & Pick<Envie, 'received'>>): Promise<void>
  retirerEnvie(fid: string, id: string): Promise<void>
}
/** Un cadeau modifié, même de liste ou de personne (Elisa, 16 déc. : « on peut pas modifier Pour ni la liste »). Rend
 *  l'identifiant du cadeau, là où il est maintenant.
 *  Pour quelqu'un d'autre : la base ne laisse pas un cadeau changer de personne (en le prêtant un instant à un enfant, on
 *  verrait qui l'avait réservé pour soi) ; il est donc ajouté chez l'autre, puis retiré d'ici, et une réservation ne suit
 *  pas. Si le retrait échoue, on regarde ce qu'il en est vraiment avant de défaire : jamais deux, jamais aucun. */
export async function enregistrerEnvie(api: BaseEnvies, fid: string, avant: Envie, wish: NouvelleEnvie): Promise<string> {
  const { owner_id, ...reste } = wish
  if (owner_id === avant.owner_id) {
    await api.modifierEnvie(fid, avant.id, reste)
    return avant.id
  }
  const id = await api.ajouterEnvie(fid, wish)
  try {
    if (avant.received) await api.modifierEnvie(fid, id, { received: true })
    await api.retirerEnvie(fid, avant.id)
  } catch (e) {
    const la = await api.envies(fid).catch(() => null)
    if (la && !la.wishes.some((w) => w.id === avant.id)) return id
    if (la) await api.retirerEnvie(fid, id).catch(() => undefined)
    throw e
  }
  return id
}
/** La monnaie d'un prix écrit : son signe, sinon celle de la maison ; null : il en dit deux, ou autre chose. */
function devisePrix(texte: string): string | null {
  const mots = texte.replace(/[\d\s\u00a0\u202f.,]+/g, ' ').trim()
  if (!mots || mots === signe()) return devise()
  // (un lien lu écrit « 34,90 £GB », « 34,90 $US »)
  const enFrancais = (d: string) => { try { return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: d }).formatToParts(1).find((x) => x.type === 'currency')?.value } catch { return '' } }
  const l = Object.entries(DEVISES)
  return (l.find(([d, x]) => x.s === mots || d === mots.toUpperCase()) ?? l.find(([d]) => enFrancais(d) === mots))?.[0] ?? null
}
/** La part de chacun, arrondie au-dessus, « 40 € », quand le prix est un seul montant ; sinon null. */
export function partDeChacun(texte: string, n: number): string | null {
  const d = devisePrix(texte), montants = texte.replace(/(\d)[\s\u00A0\u202F](?=\d{3}(?!\d))/g, '$1').match(/\d+(?:[.,]\d+)?/g)
  if (n < 2 || !d || montants?.length !== 1) return null
  const m = Number(montants[0].replace(',', '.'))
  return m > 0 ? prix(Math.ceil(m / n) * 100, true, d) : null
}
/** Une liste de cadeaux d'une personne, gardée pour elle-même (table gift_lists) : créée et encore vide, ou Noël et
 *  Anniversaire masquées (Elisa, 15 déc. : « on ne peut modifier qu'une liste »). */
export type ListeEnvie = { owner_id: string; cle: string; masquee: boolean
  /** l'événement de l'agenda pour lequel elle est faite (absent : la base ne le garde pas encore) */
  event_id?: string | null }
export type Envies = { wishes: Envie[]; reservations: ReservationEnvie[]; listes?: ListeEnvie[] }
export const OCCASIONS = [
  { key: 'noel', label: 'Noël', art: 'avent-sapin-mini', color: '#E8F1E7', ink: '#325D49' },
  { key: 'anniversaire', label: 'Anniversaire', art: 'mochi/anniversaire', color: '#F0E6FA', ink: '#65449A' },
  { key: 'quotidien', label: 'Toute l’année', art: 'mochi/cadeaux', color: '#FCEFD9', ink: '#855B29' },
] as const
export function lienEnvie(raw: string): string {
  const text = raw.trim()
  if (!text || /\s/.test(text) || (/^[a-z][a-z\d+.-]*:/i.test(text) && !/^https?:\/\//i.test(text))) return ''
  try {
    const url = new URL(/^https?:\/\//i.test(text) ? text : 'https://' + text)
    if (!['http:', 'https:'].includes(url.protocol) || !url.hostname.includes('.') || url.username || url.password) return ''
    return url.href
  } catch { return '' }
}
/** Les listes proposées d'office. « Toute l'année » ne l'est plus (Elisa, 14 déc. : « ne pas mettre toute l'année
 *  mais un + ajouter une wishlist ») : elle reste dans OCCASIONS pour que les envies déjà rangées là gardent leur nom. */
export const OCCASIONS_PROPOSEES = OCCASIONS.filter((o) => o.key !== 'quotidien')
/** Les listes en plus de Noël et Anniversaire : celles qu'on a créées, et « Toute l'année » s'il y reste des envies. */
export const autresListes = (wishes: Pick<Envie, 'occasion'>[]): string[] =>
  [...new Set(wishes.map((w) => w.occasion).filter((o) => !OCCASIONS_PROPOSEES.some((p) => p.key === o)))]
/** Les listes d'une personne en plus de Noël et Anniversaire : celles qu'elle a créées (même vides), et celles où elle a
 *  des envies (dont « Toute l'année »). */
export const listesDe = (data: Pick<Envies, 'wishes' | 'listes'> | null, ownerId: string): string[] => autresListes([
  ...(data?.listes ?? []).filter((l) => l.owner_id === ownerId && !l.masquee).map((l) => ({ occasion: l.cle })),
  ...(data?.wishes ?? []).filter((w) => w.owner_id === ownerId),
])
/** Noël et Anniversaire qu'une personne a masquées : elles ne sont plus proposées, leurs envies restent. */
export const listesMasquees = (data: Pick<Envies, 'listes'> | null, ownerId: string): string[] =>
  (data?.listes ?? []).filter((l) => l.owner_id === ownerId && l.masquee).map((l) => l.cle)
/** Noël et Anniversaire : elles reviennent chaque année ; on les masque ou on les vide, sans les renommer. */
export const listeFixe = (cle: string) => cle === 'noel' || cle === 'anniversaire'
/** Les images qu'on peut donner à une liste qu'on a créée (Elisa, 14 déc. : « pouvoir changer l'icône de la liste »).
 *  La lettre est gardée au bout de la clé de la liste (« autre:Crémaillère|c ») : la base la contrôle déjà, aucune
 *  table de plus ; sans lettre, l'image du cadeau, comme avant. */
export const ICONES_LISTE: { k: string; art: string; label: string; /** plus proposée, mais toujours lue */ cache?: boolean }[] = [
  { k: 'a', art: 'mochi/cadeaux', label: 'Cadeau' },
  { k: 'b', art: 'avent-cadeau', label: 'Paquet', cache: true },
  { k: 'c', art: 'mochi/fetes', label: 'Fête' },
  { k: 'd', art: 'mochi/anniversaire', label: 'Gâteau' },
  { k: 'e', art: 'mochi/vacances', label: 'Voyage' },
  { k: 'f', art: 'mochi/bijoux', label: 'Bijoux' },
  { k: 'g', art: 'mochi/champion', label: 'Champion' },
  { k: 'h', art: 'accueil/mochi-confettis', label: 'Bravo' },
  { k: 'i', art: 'mochi/sport', label: 'Sport' },
  { k: 'j', art: 'mochi/sorties', label: 'Sortie' },
  { k: 'k', art: 'mochi/photo', label: 'Photo' },
  { k: 'l', art: 'mochi/noel', label: 'Noël' },
  // (2 janv. : « il en faudrait beaucoup plus, pareil ailleurs » ; la base accepte déjà toutes les lettres)
  { k: 'm', art: 'mochi/shopping', label: 'Shopping' }, { k: 'n', art: 'mochi/livres', label: 'Livres' }, { k: 'o', art: 'mochi/loisirs', label: 'Jeux' }, { k: 'p', art: 'mochi/hightech', label: 'High-tech' },
  { k: 'q', art: 'mochi/beaute', label: 'Beauté' }, { k: 'r', art: 'mochi/deco', label: 'Déco' }, { k: 's', art: 'mochi/bebe', label: 'Bébé' }, { k: 't', art: 'mochi/enfants', label: 'Enfants' },
  { k: 'u', art: 'mochi/animaux', label: 'Animaux' }, { k: 'v', art: 'mochi/jardin', label: 'Jardin' }, { k: 'w', art: 'mochi/cuisine', label: 'Cuisine' }, { k: 'x', art: 'mochi/mariage', label: 'Mariage' },
  { k: 'y', art: 'mochi/musique', label: 'Musique' }, { k: 'z', art: 'mochi/velo', label: 'Vélo' },
]
const SUFFIXE = /\|([a-z])$/
/** L'image choisie pour une liste (sa lettre), s'il y en a une. */
export const iconeListe = (cle: string): (typeof ICONES_LISTE)[number] | null => {
  const k = cle.startsWith('autre:') ? SUFFIXE.exec(cle)?.[1] : undefined
  return ICONES_LISTE.find((x) => x.k === k) ?? null
}
/** La clé d'une liste qu'on crée : son nom (40 caractères, 38 avec une image : la base en garde 46 en tout). */
export const occasionPersonnalisee = (s: string, icone?: string | null) => {
  const nom = s.replace(/\|/g, ' ').trim().slice(0, icone ? 38 : 40).trim()
  return 'autre:' + nom + (icone && icone !== 'a' ? '|' + icone : '')
}
export const labelOccasion = (s: string) => OCCASIONS.find(o => o.key === s)?.label ?? s.replace(/^autre:/, '').replace(SUFFIXE, '')
export function prochainNoel(now = new Date()): Date {
  const date = new Date(now.getFullYear(), 11, 25)
  if (new Date(now.getFullYear(), now.getMonth(), now.getDate()) > date) date.setFullYear(date.getFullYear() + 1)
  return date
}
/** La liste ouverte d'office : Noël dans les 45 jours qui le précèdent, sinon l'anniversaire. */
export const occasionDuMoment = (now = new Date()): string =>
  prochainNoel(now).getTime() - now.getTime() < 45 * 86400000 ? 'noel' : 'anniversaire'
/** La liste à montrer quand celle qu'on regardait est masquée ou supprimée : celle du moment si elle se voit, sinon
 *  l'autre grande, sinon la première qu'on a créée, sinon « Toute l'année ». */
export function listeVisible(masquees: string[], autres: string[], now = new Date()): string {
  const moment = occasionDuMoment(now)
  return [moment, moment === 'noel' ? 'anniversaire' : 'noel'].find((o) => !masquees.includes(o)) ?? autres.find((o) => !masquees.includes(o)) ?? 'quotidien'
}
export function enviesVisibles(data: Envies, me: string): Envies {
  return { wishes: data.wishes, reservations: data.reservations.filter(r => data.wishes.some(w => w.id === r.wish_id && w.owner_id !== me)), listes: data.listes ?? [] }
}

/** Identité d'un lien, sans les paramètres publicitaires usuels. */
export function cleLienEnvie(raw: string): string {
  const lien = lienDurable(lienEnvie(raw))
  if (!lien) return ''
  const u = new URL(lien)
  // la même vidéo, partagée deux fois : « @/video/12 » et « @lou/video/12 »
  const video = u.hostname === 'www.tiktok.com' && u.pathname.match(/\/(?:video|photo)\/(\d{15,})$/)
  if (video) return `tiktok.com/${video[1]}`
  for (const key of [...u.searchParams.keys()]) if (/^utm_|^(gclid|fbclid|msclkid)$/i.test(key)) u.searchParams.delete(key)
  u.searchParams.sort()
  return u.hostname.replace(/^www\./, '') + u.pathname.replace(/\/$/, '') + u.search
}
/** Le titre de la carte sociale (« Vidéo de @… ») est la source, pas le nom d'un cadeau. */
export function lienSocialEnvie(raw: string): boolean {
  const lien = lienEnvie(raw)
  if (!lien) return false
  try { return /(?:^|\.)(?:tiktok\.com|instagram\.com|youtube\.com|youtu\.be|facebook\.com|fb\.watch|pinterest\.com|pin\.it)$/i.test(new URL(lien).hostname) } catch { return false }
}
export function titreDepuisLienEnvie(raw: string): string {
  if (lienSocialEnvie(raw)) return ''
  const lien = lienEnvie(raw)
  if (!lien) return ''
  try {
    const u = new URL(lien)
    const parts = u.pathname.split('/').filter(Boolean).map(decodeURIComponent).filter(x => !/^(fr|en|de|es|it|fr-fr|pd|p|product|products|item|dp|shop|buy)$/i.test(x))
    if (/^(www\.)?newbalance\.[a-z.]+$/i.test(u.hostname) && /^\d{2,4}$/.test(parts[0] ?? '')) return 'New Balance ' + parts[0]
    const slug = [...parts].reverse().find(x => /[a-z]{3}/i.test(x) && /[-_ ]/.test(x))
    if (!slug) return ''
    const t = slug.replace(/\.(html?|php)$/i, '').replace(/[-_]+/g, ' ').trim()
    return (t[0]?.toUpperCase() + t.slice(1)).slice(0, 100)
  } catch { return '' }
}
/** Les anciens prix libres restent lisibles ; les nouvelles saisies sont des montants, dans la monnaie de la maison, ou celle qui est écrite
 *  (« £34.90 »). Gardé à la française, « 34,90 £ » : chacun le lit ensuite dans sa langue. */
export function formaterPrixEnvie(raw: string): string | null {
  const t = raw.trim()
  if (!t) return ''
  const d = devisePrix(t), chiffre = t.replace(/[^\d.,]/g, '')
  if (!d) return null
  if (/^0+(?:[.,]0*)?$/.test(chiffre)) return prix(0, false, d, 'fr')
  const c = lirePrix(chiffre, d)
  return c === null ? null : prix(c, false, d, 'fr')
}

/** Les trois univers de la boîte à envies (Elisa, 9 déc.). */
export const UNIVERS = {
  cadeau: { label: 'Cadeaux', court: 'Cadeau', art: 'mochi/cadeaux', fond: '#FCEFD9', encre: '#855B29' },
  resto: { label: 'Restos', court: 'Resto', art: 'mochi/resto', fond: '#FDE6DC', encre: '#8A3F22' },
  lieu: { label: 'Sorties', court: 'Sortie', art: 'mochi/sorties', fond: '#E2F1E4', encre: '#2F6B3F' },
} as const
export type Univers = keyof typeof UNIVERS

const MOTS_RESTO = /\b(resto|restau|restaurant|brunch|café|cafe|coffee|boulangerie|pâtisserie|patisserie|pizz|burger|ramen|sushi|bistro|brasserie|bar à|cocktail|glacier|crêperie|creperie|food|street ?food|cantine|déjeuner|dîner|diner|gastro|tapas|bouchon|où manger|ou manger|miam|foodie|healthy|bao|kebab|tacos|trattoria|terrasse|matcha|bubble tea|italien|japonais|coréen|coreen|libanais|goûter|gouter|dim sum|pho)/i
const MOTS_LIEU = /\b(musée|musee|expo|exposition|parc|jardin|plage|balade|randonnée|rando|visite|château|chateau|week-?end|road ?trip|voyage|hôtel|hotel|spa|piscine|zoo|aquarium|cinéma|spectacle|concert|escape game|atelier|activité|activite|sortie|à faire|a faire|lieux? secrets?|pépite|pepite|vue|rooftop|marché|marche|village|île|ile|cascade|lac|visiter|promenade|galerie|thermes|escapade|monument|céramique|ceramique|spot|parc d'attractions)/i
const MOTS_CADEAU = /\b(cadeau|offrir|idée cadeau|wishlist|ikea|amazon|fnac|lego|decathlon|zara|etsy|sephora|nike|adidas|promo|achat|haul|unboxing|produit|€)/i

/**
 * Une première idée, sans rien demander au serveur, de ce qu'est un lien du Fil (son titre, le message autour) : sert à
 * dire « + Restos », « + Sorties » ou « + Cadeaux » sous la carte (Elisa, 9 déc. : « la pastille intelligente »). La
 * vraie lecture (lire-lien, mode « envie ») se fait au toucher.
 */
export function devinerUnivers(...textes: (string | null | undefined)[]): Univers | null {
  const t = textes.filter(Boolean).join(' ')
  if (!t) return null
  if (/(^|\.)(amazon|ikea|fnac|etsy|zara|decathlon|darty|boulanger|cultura|sephora)\./i.test(t) || MOTS_CADEAU.test(t) && !MOTS_RESTO.test(t)) return 'cadeau'
  if (MOTS_RESTO.test(t)) return 'resto'
  if (MOTS_LIEU.test(t)) return 'lieu'
  return null
}

/** Les verdicts et leurs couleurs (Elisa, 15 déc. : un badge lisible d'un coup d'œil, ambre pour une pépite, lavande
 *  pour sympa, gris pour bof) : en pastille claire sur une carte (fond, bord, encre), en pastille pleine sur une photo. */
export const VERDICTS: { cle: Verdict; emoji: string; label: string; fond: string; encre: string; bord: string; plein: string; surPlein: string }[] = [
  { cle: 'pepite', emoji: '😍', label: 'Pépite', fond: '#FFF3D6', encre: '#7F5200', bord: '#F2D58E', plein: '#F6C54A', surPlein: '#3F2A00' },
  { cle: 'sympa', emoji: '👍', label: 'Sympa', fond: '#EEE9FB', encre: '#5B3FB8', bord: '#D8CDF5', plein: '#6840cc', surPlein: '#FFFFFF' },
  { cle: 'bof', emoji: '😐', label: 'Bof', fond: '#F1EFF4', encre: '#5F5A6E', bord: '#E1DEE7', plein: 'rgba(38,36,48,0.82)', surPlein: '#FFFFFF' },
]
/** Qui en a envie : celui qui l'a ajouté, et ceux qui ont dit « Moi aussi » */
export const enviesDe = (x: Pick<EnvieLieu, 'added_by' | 'aussi'>): string[] => [...new Set([x.added_by, ...(x.aussi ?? [])].filter((v): v is string => !!v))]
/** Le même endroit (pour ne pas l'ajouter deux fois) : le nom sans « le », « chez », « restaurant »… */
export const memeNom = (a: string, b: string) => {
  const n = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\b(le|la|les|l|chez|restaurant|resto|cafe|bar|paris)\b/g, ' ').replace(/[^\p{L}\p{N}]+/gu, '')
  const x = n(a), y = n(b)
  // (« 寿司大 » dit déjà tout en trois signes)
  return x.length >= (/[^a-z0-9]/.test(x) ? 2 : 4) && x === y
}

/** Complète le nom de l’occasion, sans afficher de décompte si la date est inconnue. */
export function delaiEnvie(jours: number | null): string {
  if (jours === null || !Number.isFinite(jours) || jours < 0) return ''
  return jours === 0 ? 'aujourd’hui' : jours === 1 ? 'demain' : `dans ${jours} jours`
}
