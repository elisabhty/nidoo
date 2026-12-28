// Confier la fiche d'un enfant à quelqu'un qui n'est pas sur Nidoo (Elisa, 25 déc. : « même sans planning de garde ») :
// l'autre parent, une nounou, l'école. Une page web en lecture seule (partage.html), à part de la garde alternée.
//
// Ce qui la protège (supabase/migrations/20261225193000_partages_fiche.sql) :
//  · le lien ne montre rien sans un code à six chiffres, donné autrement (la CNIL demande un canal différent) ;
//  · cinq essais, puis il se bloque ; le premier téléphone qui réussit est le seul à pouvoir l'ouvrir ;
//  · une fin obligatoire, un an au plus ; suspendu, il ne montre plus rien ; arrêté, il n'en reste rien dans la base (ni son
//    historique) ; fini, trente jours pour le prolonger ;
//  · tout cela est décidé par la base, jamais par la page : elle ne fait qu'afficher la réponse ;
//  · la base ne garde que l'empreinte du lien et du code : on ne peut pas les relire, seulement en refaire.
import { heureLocale } from '../langues/dates'
import { SUPABASE_KEY, SUPABASE_URL } from '../config'
import { cleContact, ficheVisible, type AllergieNotee, type FicheAllergies, type StatutAllergies } from './allergies'
import type { FicheHabitudes, Habitude } from './habitudes'
import { noter, type LigneJournal } from './journalPartage'

export type GenrePartage = 'parent' | 'proche' | 'garde' | 'ecole' | 'autre'
export type Rubrique = 'allergies' | 'savoir' | 'habitudes'
/** `contacts` : ceux qu'on montre, un par un (cleContact). */
export type SaisiePartage = { nom: string; genre: GenrePartage; quoi: Rubrique[]; contacts: string[]; fin: string; /** un nouveau code (le lien déjà envoyé reste le même), ou un nouveau lien avec son code */ nouveau?: 'code' | 'lien' }
export type Partage = { id: string; membre: string; par: string; nom: string; genre: GenrePartage; quoi: Rubrique[]; contacts: string[]; fin: string; cree: string; ouvert_le: string | null; vu_le: string | null; /** cinq codes faux */ bloque: boolean; /** suspendu : le lien reste le même, mais ne montre plus rien */ pause?: boolean; /** ouverte, et pas encore dit au parent */ annonce?: boolean; /** ce que la personne propose de corriger : une suggestion, à vérifier avant de toucher à la fiche */ signale?: string | null; signale_le?: string | null }
export type ClesPartage = { id: string; jeton?: string; code?: string }
export type PartageDemo = Partage & { jeton: string; code: string; essais: number; appareil: string | null; journal?: LigneJournal[] }

/** Ce que voit la personne : seulement ce qu'on a coché. */
export type Lecture = {
  enfant: { prenom: string; avatar: string; color: string }
  de: string; fin: string; maj_le: string
  allergies: { statut: StatutAllergies; liste: AllergieNotee[] } | null
  savoir: string; habitudes: Habitude[]
  contacts: { nom: string; numero: string | null }[]
}
export type VuePartage = { etat: 'ferme' } | { etat: 'fini' } | { etat: 'pris' } | { etat: 'bloque' } | { etat: 'pause' } | { etat: 'code' } | { etat: 'faux'; reste: number } | ({ etat: 'oui' } & Lecture)
export const ESSAIS = 5

type M = { id: string; display_name: string; avatar: string; color: string; telephone?: string | null }
/** Quelque chose de « En cas d'urgence » y est coché (et pas seulement ses petites habitudes). */
export const aSante = (s: Pick<SaisiePartage, 'quoi' | 'contacts'>) => s.contacts.length > 0 || s.quoi.some((k) => k !== 'habitudes')
/** La même chose que la base, pour l'aperçu et la démo. */
export function lectureDe(membre: string, fiche: FicheAllergies | undefined, habitudes: FicheHabitudes | undefined, s: Pick<SaisiePartage, 'quoi' | 'contacts' | 'fin'>, membres: M[], par: string): Lecture | null {
  const e = membres.find((m) => m.id === membre), avecHabitudes = s.quoi.includes('habitudes') ? habitudes : undefined
  if (!e) return null
  return {
    enfant: { prenom: e.display_name, avatar: e.avatar, color: e.color },
    de: membres.find((m) => m.id === par)?.display_name ?? '', fin: s.fin,
    maj_le: [aSante(s) ? fiche?.maj_le : undefined, avecHabitudes?.maj_le].filter((x): x is string => !!x).sort().pop() ?? new Date().toISOString(),
    allergies: fiche && s.quoi.includes('allergies') ? { statut: fiche.statut, liste: fiche.liste } : null,
    savoir: s.quoi.includes('savoir') ? (fiche?.consigne ?? '') : '',
    habitudes: avecHabitudes?.liste ?? [],
    contacts: (fiche?.prevenir ?? []).filter((c) => s.contacts.includes(cleContact(c))).flatMap((c) => {
      if (!('m' in c)) return [{ nom: c.nom, numero: c.numero as string | null }]
      const m = membres.find((x) => x.id === c.m)
      return m ? [{ nom: m.display_name, numero: m.telephone ?? null }] : []
    }),
  }
}

// ───── Pendant combien de temps ─────
export type Duree = 'heures' | 'soir' | 'jour' | 'weekend' | 'semaine' | 'mois' | 'date'
export const DUREES: { k: Duree; label: string }[] = [
  { k: 'heures', label: 'Quelques heures' }, { k: 'soir', label: 'Jusqu’à ce soir' }, { k: 'jour', label: '24 heures' }, { k: 'weekend', label: 'Ce week-end' }, { k: 'semaine', label: 'Une semaine' }, { k: 'mois', label: 'Un mois' }, { k: 'date', label: 'Choisir une date' },
]
/** « Jusqu'à ce soir » n'a plus de sens après 22 h ; « Ce week-end », le dimanche, c'est ce soir. */
export const dureesPossibles = (d = new Date()) => DUREES.filter((x) => (x.k === 'soir' ? d.getHours() < 22 : x.k === 'weekend' ? d.getDay() !== 0 : true))
const deux = (n: number) => String(n).padStart(2, '0')
/** Dans quatre heures environ, à l'heure ou à la demie : « 22:30 ». */
export function heureProposee(d = new Date()): string {
  const x = new Date(d.getTime() + 4 * 3600e3)
  const m = x.getMinutes()
  x.setMinutes(m < 15 ? 0 : m < 45 ? 30 : 60, 0, 0)
  return `${deux(x.getHours())}:${deux(x.getMinutes())}`
}
/** La fin de l'accès. `heure` : « 22:00 » (déjà passée : celle de demain) ; `date` : « 2027-01-31 », jusqu'au soir. */
export function finDe(k: Duree, x: { heure: string; date: string }, d = new Date()): Date | null {
  const f = new Date(d)
  if (k === 'heures') {
    const [h, m] = x.heure.split(':').map(Number)
    if (!Number.isFinite(h) || !Number.isFinite(m)) return null
    f.setHours(h, m, 0, 0)
    if (f.getTime() < d.getTime() + 10 * 60e3) f.setDate(f.getDate() + 1)
    return f
  }
  if (k === 'date') {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(x.date)) return null
    const [a, m, j] = x.date.split('-').map(Number)
    const soir = new Date(a, m - 1, j, 23, 59, 0, 0)
    return soir.getTime() > d.getTime() ? soir : null
  }
  if (k === 'soir' || k === 'weekend') {
    // le week-end : jusqu'au dimanche soir
    if (k === 'weekend') f.setDate(f.getDate() + ((7 - f.getDay()) % 7))
    f.setHours(23, 59, 0, 0)
    return f
  }
  if (k === 'mois') {
    const j = f.getDate()
    f.setMonth(f.getMonth() + 1)
    // le 31 janvier plus un mois : le dernier jour de février
    if (f.getDate() !== j) f.setDate(0)
    return f
  }
  f.setDate(f.getDate() + (k === 'jour' ? 1 : 7))
  return f
}
export const direHeure = (d: Date) => heureLocale(d.getHours(), d.getMinutes()) ?? `${d.getHours()} h${d.getMinutes() ? ` ${deux(d.getMinutes())}` : ''}`
const jour0 = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5
const leJour = (d: Date, ref: Date) => `${d.getDate() === 1 ? '1er' : d.getDate()} ${d.toLocaleDateString('fr-FR', d.getFullYear() === ref.getFullYear() || jour0(d) - jour0(ref) < 180 ? { month: 'long' } : { month: 'long', year: 'numeric' })}`
/** Une fin de journée se dit « ce soir », « dimanche soir », pas « 23 h 59 ». */
const duSoir = (f: Date, n: number) => (f.getHours() !== 23 || f.getMinutes() !== 59 || n > 6 ? null : n <= 0 ? 'ce soir' : n === 1 ? 'demain soir' : `${f.toLocaleDateString('fr-FR', { weekday: 'long' })} soir`)
/** « L'accès prendra fin automatiquement… » : « à 22 h », « demain à 18 h 42 », « le 31 janvier ». */
export function prendFin(fin: string | Date, d = new Date()): string {
  const f = new Date(fin)
  const n = jour0(f) - jour0(d)
  return duSoir(f, n) ?? (n <= 0 ? `à ${direHeure(f)}` : n === 1 ? `demain à ${direHeure(f)}` : `le ${leJour(f, d)}`)
}
/** « jusqu'à 22 h », « jusqu'à demain, 18 h 42 », « jusqu'au 31 janvier ». */
export function jusqua(fin: string | Date, d = new Date()): string {
  const f = new Date(fin)
  const n = jour0(f) - jour0(d)
  const soir = duSoir(f, n)
  return soir ? `jusqu’à ${soir}` : n <= 0 ? `jusqu’à ${direHeure(f)}` : n === 1 ? `jusqu’à demain, ${direHeure(f)}` : `jusqu’au ${leJour(f, d)}`
}
/** Dans la liste des accès : en jours dès qu'il en reste plusieurs (« Encore 3 jours »). */
export function resteDit(fin: string, d = new Date()): string {
  const n = jour0(new Date(fin)) - jour0(d)
  const t = n > 1 && n < 7 && !duSoir(new Date(fin), n) ? `encore ${n} jours` : jusqua(fin, d)
  return t.charAt(0).toUpperCase() + t.slice(1)
}
/** « aujourd'hui », « hier », « il y a 3 jours », « le 12 décembre » : des jours, jamais des heures. */
export function jourDit(iso: string, d = new Date()): string {
  const f = new Date(iso), n = jour0(d) - jour0(f)
  return n <= 0 ? 'aujourd’hui' : n === 1 ? 'hier' : n < 7 ? `il y a ${n} jours` : `le ${leJour(f, d)}`
}
/** « le 25 décembre à 18 h 42 » */
export const direMaj = (iso: string) => { const x = new Date(iso); return `le ${leJour(x, new Date())} à ${direHeure(x)}` }

// ───── Le lien, et la page ─────
const BASE = () => (SUPABASE_URL ? 'https://elisabhty.github.io/nidoo/' : `${location.origin}${location.pathname.replace(/[^/]*$/, '')}`)
/** Le jeton est après le # : il n'est jamais envoyé au serveur du site, ni gardé dans ses journaux. */
export const lienPartage = (jeton: string) => `${BASE()}partage.html#${jeton}`
/** Ni le prénom de l'enfant, ni le code : un message se transfère. */
export const messagePartage = (jeton: string) => `Je partage une fiche avec toi sur Nidoo. Pas besoin de télécharger l’appli : ouvre ce lien, puis saisis le code que je te donne à part.\n${lienPartage(jeton)}`
export const jetonPartage = (t: string) => /^#?([0-9a-f]{64})$/.exec(t.trim())?.[1] ?? null

export async function lireFichePartagee(jeton: string, appareil: string, code: string | null): Promise<VuePartage> {
  if (!SUPABASE_URL) return pageDemo(jeton, appareil, code)
  const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/fiche_partagee`, {
    method: 'POST', cache: 'no-store', referrerPolicy: 'no-referrer',
    headers: { apikey: SUPABASE_KEY, 'content-type': 'application/json' },
    body: JSON.stringify({ p_jeton: jeton, p_appareil: appareil, p_code: code }),
  })
  const d = (await r.json().catch(() => null)) as VuePartage | null
  if (!r.ok || !d?.etat) throw new Error('reseau')
  return d
}
/** « Suggérer une correction » ; faux : pas parti (déjà un mot il y a moins d'une minute, ou l'accès est fini). */
export async function signalerFiche(jeton: string, appareil: string, texte: string): Promise<boolean> {
  if (!SUPABASE_URL) {
    const db = JSON.parse(localStorage.getItem('nidoo.demo.v2') ?? '{}') as { families?: Record<string, { partages?: PartageDemo[] }> }
    const p = Object.values(db.families ?? {}).flatMap((x) => x.partages ?? []).find((x) => x.jeton === jeton && x.appareil === appareil)
    if (!p || p.pause) return false
    const t = texte.trim().slice(0, 300)
    // (deux de suite avant que le parent ait regardé : les deux restent, comme dans la base)
    Object.assign(p, noter(p, { ...p, signale: p.signale && p.signale !== t ? `${p.signale}\n${t}` : t, signale_le: new Date().toISOString() }))
    localStorage.setItem('nidoo.demo.v2', JSON.stringify(db))
    return true
  }
  const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/signaler_fiche`, {
    method: 'POST', cache: 'no-store', referrerPolicy: 'no-referrer', headers: { apikey: SUPABASE_KEY, 'content-type': 'application/json' },
    body: JSON.stringify({ p_jeton: jeton, p_appareil: appareil, p_texte: texte }),
  })
  if (!r.ok) throw new Error('reseau')
  return (await r.json()) === true
}
function pageDemo(jeton: string, appareil: string, code: string | null): VuePartage {
  const db = JSON.parse(localStorage.getItem('nidoo.demo.v2') ?? '{}') as { families?: Record<string, { members: M[]; allergies?: FicheAllergies[]; habitudes?: FicheHabitudes[]; partages?: PartageDemo[] }> }
  const f = Object.values(db.families ?? {}).find((x) => x.partages?.some((p) => p.jeton === jeton))
  const p = f?.partages?.find((x) => x.jeton === jeton)
  const fiche = f?.allergies?.find((x) => x.membre === p?.membre)
  if (!f || !p || (!fiche && aSante(p))) return { etat: 'ferme' }
  if (Date.parse(p.fin) <= Date.now()) return { etat: 'fini' }
  if (p.pause) return { etat: 'pause' }
  const avant = { ...p }
  const garder = () => { Object.assign(p, noter(avant, p)); localStorage.setItem('nidoo.demo.v2', JSON.stringify(db)) }
  if (p.appareil && p.appareil !== appareil) return { etat: 'pris' }
  if (!p.appareil) {
    if (p.essais >= ESSAIS) return { etat: 'bloque' }
    if (!code) return { etat: 'code' }
    if (code !== p.code) {
      p.essais++
      p.bloque = p.essais >= ESSAIS
      garder()
      return p.bloque ? { etat: 'bloque' } : { etat: 'faux', reste: ESSAIS - p.essais }
    }
    p.appareil = appareil
    p.ouvert_le = new Date().toISOString()
    p.annonce = true
  }
  p.vu_le = new Date().toISOString()
  garder()
  const l = lectureDe(p.membre, fiche, f.habitudes?.find((x) => x.membre === p.membre && ficheVisible(x, p.par)), p, f.members, p.par)
  return l && (aSante(p) || l.habitudes.length) ? { etat: 'oui', ...l } : { etat: 'ferme' }
}
