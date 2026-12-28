// Un enfant relié à ses deux maisons (Elisa, 24 déc.) : ce que la base en dit (supabase/migrations/…_deux_maisons.sql), et
// ce que l'appli et la page de l'autre parent (enfant.html) en font. Le calcul des nuits est dans garde.ts.
import { PUBLIC_URL, SUPABASE_KEY, SUPABASE_URL } from '../config'
import type { Cote, Echange, Garde, Passe, Vacance } from './garde'
import type { FicheEcole } from './calendrierScolaire'
import { gardeAvec, type Planning } from './gardeDates'
import { horlogeLa } from './heureLa'

export type FicheEnfant = { prenom: string; avatar: string; color: string }
export type Demande = { id: string; par: Cote; etat: 'attend' | 'oui' | 'non' | 'annule'; created_at: string; repondu_at: string | null; /** l'autre parent l'a eue sous les yeux (absent : la base ne le sait pas encore) */ vu_at?: string | null; /** ce que chacun a voulu expliquer, gardé mot pour mot (celui qui propose, puis celui qui répond) */ motif?: string | null; motif_reponse?: string | null } & ({ genre: 'rythme'; contenu: Planning } | { genre: 'echange'; contenu: Echange })
export type AppareilLien = { id: string; etat: 'attend' | 'oui' | 'non'; cree: string; vu: string; nidoo: boolean; /** tant qu'il attend : les trois chiffres affichés aussi sur son téléphone */ code?: string | null }
export type Deux = {
  id: string
  /** ses deux parents : le même pour ses frères et sœurs (un seul lien privé pour tous) */
  lien: string
  /** de quel côté on regarde */
  cote: Cote
  /** ce parent-là décide ; il est aussi le seul à voir ce planning, tant qu'il ne le montre pas à sa maison */
  decide: boolean
  /** dans la maison d'où l'on regarde : le parent uniquement (par défaut), ou toute la maison (absent : la base ne le sait
   *  pas encore, le planning reste privé) */
  partage?: 'prive' | 'maison'
  /** la base garde les motifs, et donne à chaque document une référence qu'on peut vérifier (absent : pas encore) */
  piece?: boolean
  /** la base compte aussi les nuits choisies une par une dans un planning (absent : pas encore, le crayon reste caché) */
  dates?: boolean
  cree: string
  /** l'enfant, dans la maison d'où l'on regarde */
  enfant: string | null
  /** « chez … » : moi, et l'autre */
  moi: string
  autre: string
  fiche: FicheEnfant
  rythme: Planning | null
  /** celles que les deux parents ont acceptées avec le planning : l'école peut changer les siennes, pas celles-là */
  vacances: Vacance[]
  /** les plannings remplacés : une nuit passée reste celle d'alors (absent : la base ne les garde pas encore) */
  passes?: Passe[]
  /** l'heure du relais est celle de ce pays ; celle de chaque maison, quand on la sait */
  fuseau?: string | null
  fuseaux?: Partial<Record<Cote, string>>
  /** le calendrier scolaire de l'enfant aujourd'hui (sans le nom de son école) ; une ancienne zone n'a pas ses dates */
  calendrier?: Partial<Omit<FicheEcole, 'etablissement' | 'ecartes' | 'lu_at'>> | null
  echanges: Echange[]
  /** l'autre est là (il a ouvert le lien, et c'est confirmé) */
  relie: boolean
  demandes: Demande[]
  agenda: string | null
  /** seulement pour celui qui a créé le lien */
  jeton?: string | null
  jeton_fin?: string | null
  /** il est aussi dans la maison Nidoo de l'autre */
  maison?: boolean
  appareils?: AppareilLien[]
}
/** Un accès donné, retiré, ou un lien changé. */
export type Acces = { quoi: 'autorise' | 'retire' | 'lien'; quand: string }
/** Tout ce qui s'est passé pour un enfant, depuis le début (l'écran n'en garde que les dernières demandes). */
export type Historique = { demandes: Demande[]; acces: Acces[] }
/** Ce qu'un document contient : écrit par la base au moment du téléchargement, et relu tel quel par la page de vérification.
 *  Les prénoms et les noms que le parent ajoute n'y sont pas : ils restent dans son fichier. */
export type Numerotee = Demande & { n: number }
export type Piece = {
  /** la référence du document, et qui l'a téléchargé (absents : la base ne les donne pas encore) */
  ref?: string; par?: Cote
  prenom: string; a: string; b: string
  cree: string; du: string | null; au: string | null; quand: string
  rythme: Planning | null
  /** le fuseau du planning : les heures du document sont celles-là (absent : un document d'avant, à l'heure de Paris) */
  fuseau?: string | null
  /** combien de demandes en tout, même hors de la période */
  total: number
  /** la proposition acceptée qui fait le planning d'aujourd'hui, la toute première, et celle d'avant la période */
  actuel: Numerotee | null; initial: Numerotee | null; avant: Numerotee | null
  demandes: Numerotee[]; acces: Acces[]
}
/** L'historique gardé quand l'autre parent (ou moi) a supprimé le planning partagé. */
export type CopieDeux = { id: string; fini: string; cote: Cote; prenom: string; moi: string; autre: string; piece: Piece }
export type EnfantDuLien = FicheEnfant & { id: string }
export type ApercuDeux = { enfants: EnfantDuLien[]; de: string; moi: string; ma_maison: boolean; deja: boolean }
export type ActionDeux = 'proposer' | 'repondre' | 'vacances' | 'couper' | 'changer' | 'fermer' | 'confirmer' | 'vu' | 'montrer'
/** Ce que voit la page du lien : fermé, pas encore ouvert par cet appareil, en attente, refusé, ou tout. */
type Court = { enfants: EnfantDuLien[]; autre: string; moi: string }
export type VuePage = { etat: 'ferme' } | ({ etat: 'nouveau'; /** un accès a déjà été validé avec ce lien (peut-être le sien, que l'iPhone a oublié) */ deja?: boolean } & Court) | ({ etat: 'attend' } & Court) | ({ etat: 'non' } & Court) | { etat: 'oui'; autre: string; moi: string; enfants: Deux[]; historique?: Historique; document?: Piece | null; copies?: CopieDeux[] } | { etat: 'fini'; copies: CopieDeux[]; document?: Piece | null }

/** Le planning de garde est privé (Elisa, 24 déc. : « personne d'autre ne le voit… à part si on le rend public ») : ni Papy, ni
 *  ceux qui arriveront dans la maison ne voient qu'il existe, sauf si le parent l'a montré à toute la maison. */
export const pourMesYeux = (l: Deux[]) => l.filter((x) => x.decide || x.partage === 'maison')
export const estPrive = (x: Pick<Deux, 'partage'>) => x.partage !== 'maison'
export const gardeDe = (x: Pick<Deux, 'rythme' | 'vacances' | 'echanges' | 'passes'>): Garde | null => (x.rythme ? gardeAvec(x.rythme, x.vacances, x.echanges, x.passes) : null)
/** Le fuseau où se fait le relais : celui du planning, sinon celui de la maison qui a relié l'enfant (null : on ne sait pas, l'heure d'ici). */
export const fuseauDeux = (x: Pick<Deux, 'rythme' | 'fuseau'>): string | null => x.rythme?.fuseau ?? x.fuseau ?? null
/** Maintenant, à l'horloge du relais : « 18 h » se compte là où l'enfant change de maison, même vu d'un autre pays. */
export const heureDeux = (x: Pick<Deux, 'rythme' | 'fuseau'>, m: Date): Date => horlogeLa(m, fuseauDeux(x))
export const enAttente = <G extends Demande['genre']>(x: Pick<Deux, 'demandes'>, genre: G) => x.demandes.find((d) => d.genre === genre && d.etat === 'attend') as Extract<Demande, { genre: G }> | undefined
/** Ce qui m'attend : quelqu'un a ouvert le lien, une proposition de l'autre. */
/** Le premier téléphone qui attend : si un autre ouvre le lien entre-temps, le code affiché ne change pas sous les yeux. */
export const aConfirmer = (x: Deux) => (x.decide ? x.appareils?.filter((a) => a.etat === 'attend').sort((a, b) => Date.parse(a.cree) - Date.parse(b.cree))[0] : undefined)
export const aRepondre = (x: Deux) => aRepondreTout(x)[0]
/** Deux au plus : un nouveau planning, et un changement de date. */
export const aRepondreTout = (x: Deux) => (x.decide ? x.demandes.filter((d) => d.etat === 'attend' && d.par !== x.cote) : [])
/** Ce qui m'attend, pour la pastille « 1 » ou « 2 » : la même demande pour deux frères et sœurs ne compte qu'une fois. */
export function compterDeux(liste: Deux[]): number {
  const vues = new Set<string>()
  for (const x of liste) {
    if (aConfirmer(x)) vues.add(`acces ${x.lien}`)
    for (const d of aRepondreTout(x)) vues.add(`${x.lien} ${d.genre} ${trier(d.contenu)}`)
  }
  return vues.size
}
export { aGarder, enReponseA, remplaceePar } from './deuxDemandes'

// ───── Les adresses ─────
/** Le jeton est après le # : il ne part jamais au site qui héberge la page. */
const BASE = SUPABASE_URL || typeof location === 'undefined' ? PUBLIC_URL : new URL('.', location.href).href
export const lienPage = (jeton: string, base = BASE) => `${base}enfant.html#${jeton}`
export const jetonValable = (j: string | null | undefined): j is string => !!j && /^[0-9a-f]{64}$/.test(j)
/** Un lien collé, ou « enfant/JETON » reçu par l'appli. */
export function jetonDuLien(t: string): string | null {
  const m = /(?:^|[^0-9a-f])([0-9a-f]{64})(?![0-9a-f])/.exec(t)
  return m ? m[1] : null
}
/** Là où l'on vérifie un document : la référence est après le #. */
export const lienVerifier = (ref: string, base = BASE) => `${base}verifier.html#${ref}`
export const adresseAgenda = (agenda: string) => `${SUPABASE_URL || 'https://demo.nidoo'}/functions/v1/agenda-enfant?a=${agenda}`
export const adresseIphone = (agenda: string) => adresseAgenda(agenda).replace(/^https:/, 'webcal:')
export const adresseGoogle = (agenda: string) => `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(adresseIphone(agenda))}`
/** Un seul passage, à ajouter à Google Agenda depuis un téléphone. */
export const passageGoogle = (titre: string, debut: Date, lieu: string) => {
  const z = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, '')
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(titre)}&dates=${z(debut)}/${z(new Date(debut.getTime() + 1800000))}${lieu ? `&location=${encodeURIComponent(lieu)}` : ''}`
}

/** « Noé », « Noé et Lou », « Noé, Lou et Léa » */
export const nomsDe = (l: { prenom: string }[]) => (l.length < 2 ? (l[0]?.prenom ?? '') : `${l.slice(0, -1).map((x) => x.prenom).join(', ')} et ${l[l.length - 1].prenom}`)
/** La même demande, pour un frère ou une sœur : on y répond d'un seul geste. */
export const memeDemande = (y: Pick<Deux, 'demandes'>, d: Demande) => y.demandes.find((z) => z.etat === 'attend' && z.par === d.par && z.genre === d.genre && memeContenu(z.contenu, d.contenu))
const trier = (o: object) => JSON.stringify(Object.entries(o).filter(([, v]) => v !== undefined).sort(([a], [b]) => a.localeCompare(b)))
/** (la base range les clés à sa façon) */
export const memeContenu = (a: object, b: object) => trier(a) === trier(b)

// ───── « Chez Papa » ─────
export const NOMS_PROPOSES = ['Papa', 'Maman']
/** Un personnage pour l'autre parent tant qu'on ne connaît pas le sien : la page n'a pas à le demander. */
export const persoDe = (nom: string) => (/^(papa|papounet|p[eè]re|papi|tonton)/i.test(nom.trim()) ? { avatar: 'perso:f0.l0.a0.v0.k26', color: 'mousse' } : /^(maman|m[eè]re|mamie|tata)/i.test(nom.trim()) ? { avatar: 'perso:f0.l0.a0.v0.k3', color: 'mousse' } : null)

// ───── La page de l'autre parent : ni compte ni appli, un appel direct à la base ─────
export class LienCoupe extends Error {}
/** Un document retrouvé par sa référence (page de vérification) ; null : inconnu, ou trop ancien. */
export async function verifierDocument(ref: string): Promise<Piece | null> {
  if (!SUPABASE_URL) return (await import('./deuxDemo')).demoVerifier(ref)
  let r: Response
  try { r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/verifier_document`, { method: 'POST', cache: 'no-store', referrerPolicy: 'no-referrer', headers: { apikey: SUPABASE_KEY, 'content-type': 'application/json' }, body: JSON.stringify({ p_ref: ref }) }) } catch { throw new Error('hors') }
  // 404 : la base ne sait pas encore vérifier. Ce n'est ni la connexion de la personne, ni sa référence.
  if (!r.ok) throw new Error(r.status === 404 ? 'ferme' : 'reseau')
  return (await r.json()) as Piece | null
}
export async function appelerPage(jeton: string, cle: string, action = 'voir', x: Record<string, unknown> = {}): Promise<VuePage> {
  if (!SUPABASE_URL) return (await import('./deuxDemo')).pageDemo(jeton, cle, action, x)
  const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/page_enfant`, {
    method: 'POST', cache: 'no-store', referrerPolicy: 'no-referrer',
    headers: { apikey: SUPABASE_KEY, 'content-type': 'application/json' },
    body: JSON.stringify({ p_jeton: jeton, p_cle: cle, p_action: action, p_x: x }),
  })
  const d = (await r.json().catch(() => null)) as (VuePage & { message?: string }) | null
  if (!r.ok || !d) throw new Error(d?.message ?? 'reseau')
  return d
}
/** Ce qu'une erreur de la base veut dire, en une phrase. */
export function direErreur(e: unknown): string {
  const m = e instanceof Error ? e.message : ''
  if (/DEJA/.test(m)) return 'Il y a déjà eu une réponse. On remet la page à jour.'
  if (/TROP/.test(m)) return 'Trop de demandes aujourd’hui. Réessaie demain.'
  if (/LIEN/.test(m)) return 'Ce lien ne fonctionne plus. Demande une nouvelle invitation.'
  if (/MEME_MAISON/.test(m)) return 'Cette invitation vient de ta propre maison : elle est destinée à l’autre parent.'
  if (/PAS_AUTORISE|PAS_MEMBRE/.test(m)) return 'Seul le parent qui a envoyé l’invitation peut faire ça.'
  return 'Ça n’a pas marché. Vérifie ta connexion et réessaie.'
}
