// Les nuits d'un bébé, à deux (Elisa, 9 déc.) : la nuit coupée en deux gardes, pour que chacun ait un vrai bloc de
// sommeil d'affilée plutôt que des réveils partagés à 50/50. Qui commence alterne chaque soir. Celui qui est de garde
// note les réveils d'un toucher ; celui qui prend le relais voit où on en est, sans réveiller l'autre.
// (Pur : pas d'import, pour les tests.)

export type Repas = 'sein' | 'biberon' | 'mixte'
export type GenreReveil = 'tetee' | 'biberon' | 'couche' | 'calin'
export type Cote = 'g' | 'd'

/** Les réglages des nuits d'un bébé (une ligne par bébé). Les heures sont en minutes depuis minuit. */
export type ReglageNuits = {
  bebe_id: string
  family_id: string
  /** les deux qui se partagent les nuits */
  parents: string[]
  /** le début de la nuit (le soir), la relève (après minuit) et la fin (le matin) */
  debut: number
  releve: number
  fin: number
  /** qui prend la première garde la nuit `ref` ; les nuits suivantes, on alterne */
  premier: string
  /** la nuit de référence : la date du soir où elle commence (AAAA-MM-JJ) */
  ref: string
  repas: Repas
  /** qui allaite (au sein ou les deux) */
  allaite: string | null
}

export type Reveil = {
  id: string
  family_id: string
  bebe_id: string
  member_id: string
  kind: GenreReveil
  cote: Cote | null
  at: string
}

export type Nuits = { reglages: ReglageNuits[]; reveils: Reveil[] }

/** Une garde dure au moins 3 h ; en dessous de 4 h d'affilée, le sommeil répare mal. */
export const GARDE_MIN = 180
export const BLOC_CONSEILLE = 240
const PAS = 30
const JOUR = 1440

export const DEBUTS = Array.from({ length: 10 }, (_, i) => 19 * 60 + i * PAS) // 19 h → 23 h 30
export const FINS = Array.from({ length: 9 }, (_, i) => 5 * 60 + i * PAS) // 5 h → 9 h

const deux = (n: number) => String(n).padStart(2, '0')
/** La date d'un jour (heure locale), « AAAA-MM-JJ ». */
export const cleDuJour = (d: Date) => `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}`
const veille = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1, 12)
const enJours = (cle: string) => {
  const [a, m, j] = cle.split('-').map(Number)
  return Math.round(Date.UTC(a, m - 1, j) / 86400000)
}
export const joursEntre = (de: string, a: string) => enJours(a) - enJours(de)

const decalage = (m: number, debut: number) => (((m - debut) % JOUR) + JOUR) % JOUR
const minutesDe = (d: Date) => d.getHours() * 60 + d.getMinutes()
/** La longueur de la nuit (du début à la fin), en minutes. */
export const longueur = (r: Pick<ReglageNuits, 'debut' | 'fin'>) => decalage(r.fin, r.debut) || JOUR
/** La première garde : du début à la relève. */
export const premiereGarde = (r: Pick<ReglageNuits, 'debut' | 'releve'>) => decalage(r.releve, r.debut)

/** Le moment `minutes` (depuis minuit) de la nuit qui commence le soir `cle`. */
function aLaNuit(cle: string, debut: number, apres: number): Date {
  const [a, m, j] = cle.split('-').map(Number)
  return new Date(a, m - 1, j, 0, debut + apres)
}

/** La nuit dont on parle maintenant : celle en cours, sinon celle de ce soir. */
export function nuitConcernee(r: Pick<ReglageNuits, 'debut' | 'fin'>, now: Date): { cle: string; enCours: boolean } {
  const t = minutesDe(now)
  if (decalage(t, r.debut) < longueur(r)) return { cle: t >= r.debut ? cleDuJour(now) : cleDuJour(veille(now)), enCours: true }
  return { cle: cleDuJour(now), enCours: false }
}

/** La dernière nuit finie (celle d'avant la nuit en cours, ou d'avant ce soir). */
export const nuitDerniere = (r: Pick<ReglageNuits, 'debut' | 'fin'>, now: Date) => {
  const { cle } = nuitConcernee(r, now)
  const [a, m, j] = cle.split('-').map(Number)
  return cleDuJour(new Date(a, m - 1, j - 1, 12))
}

const autre = (r: Pick<ReglageNuits, 'parents'>, id: string) => r.parents.find((p) => p !== id) ?? id

/** Qui prend la première garde la nuit `cle` (on alterne chaque soir à partir de la nuit de référence). */
export function quiCommence(r: Pick<ReglageNuits, 'parents' | 'premier' | 'ref'>, cle: string): string {
  return Math.abs(joursEntre(r.ref, cle)) % 2 === 0 ? r.premier : autre(r, r.premier)
}

export type Gardes = { cle: string; premier: string; second: string; debut: Date; releve: Date; fin: Date }
export function gardesDe(r: ReglageNuits, cle: string): Gardes {
  const premier = quiCommence(r, cle)
  return {
    cle,
    premier,
    second: autre(r, premier),
    debut: aLaNuit(cle, r.debut, 0),
    releve: aLaNuit(cle, r.debut, premiereGarde(r)),
    fin: aLaNuit(cle, r.debut, longueur(r)),
  }
}

export type EtatNuit = Gardes & {
  enCours: boolean
  /** qui est de garde en ce moment (pendant la nuit) */
  garde: string | null
  /** jusqu'à quand */
  jusqua: Date | null
  /** la garde en cours est la première (avant la relève) */
  avantReleve: boolean
}
export function etatNuit(r: ReglageNuits, now: Date): EtatNuit {
  const { cle, enCours } = nuitConcernee(r, now)
  const g = gardesDe(r, cle)
  const avantReleve = enCours && now < g.releve
  return {
    ...g,
    enCours,
    avantReleve,
    garde: enCours ? (avantReleve ? g.premier : g.second) : null,
    jusqua: enCours ? (avantReleve ? g.releve : g.fin) : null,
  }
}

/** Le sommeil d'affilée de chacun : celui de la première garde dort après la relève, l'autre avant. */
export const blocs = (r: ReglageNuits) => ({ premier: longueur(r) - premiereGarde(r), second: premiereGarde(r) })

/** Les heures de relève possibles : chaque garde dure au moins 3 h. */
export function relevesPossibles(r: Pick<ReglageNuits, 'debut' | 'fin'>): number[] {
  const l = longueur(r)
  const out: number[] = []
  for (let a = GARDE_MIN; a <= l - GARDE_MIN; a += PAS) out.push((r.debut + a) % JOUR)
  return out
}
/** La relève au milieu de la nuit (à la demi-heure). */
export const releveAuMilieu = (r: Pick<ReglageNuits, 'debut' | 'fin'>) => (r.debut + Math.round(longueur(r) / 2 / PAS) * PAS) % JOUR

/** Après un changement de début ou de fin : la relève reste possible, sinon elle revient au milieu. */
export function ajuster<T extends Pick<ReglageNuits, 'debut' | 'fin' | 'releve'>>(r: T): T {
  return relevesPossibles(r).includes(r.releve) ? r : { ...r, releve: releveAuMilieu(r) }
}

/** Les réglages de départ : 21 h – 7 h, relève à 2 h (5 h chacun). Au sein, l'autre parent prend la première
 *  garde : celle qui allaite dort la première, après la tétée du soir. */
export function reglageDeDepart(i: { family_id: string; bebe_id: string; parents: string[]; repas: Repas; allaite: string | null; now: Date }): ReglageNuits {
  const base = { debut: 21 * 60, fin: 7 * 60 }
  const premier = i.repas !== 'biberon' && i.allaite && i.parents.includes(i.allaite) ? autre(i, i.allaite) : i.parents[0]
  return { family_id: i.family_id, bebe_id: i.bebe_id, parents: i.parents, ...base, releve: releveAuMilieu(base), premier, ref: nuitConcernee(base, i.now).cle, repas: i.repas, allaite: i.repas === 'biberon' ? null : i.allaite }
}

/** Échanger cette nuit : l'autre commence, et on alterne de nouveau à partir d'elle. */
export const echanger = (r: ReglageNuits, cle: string): ReglageNuits => ({ ...r, premier: autre(r, quiCommence(r, cle)), ref: cle })

// ───── Les réveils ─────

const parDate = (a: Reveil, b: Reveil) => b.at.localeCompare(a.at)
/** Les réveils notés pour ce bébé entre deux moments, du plus récent au plus ancien. */
export function reveilsEntre(liste: Reveil[], bebe: string, de: Date, a: Date): Reveil[] {
  const d = de.getTime(), f = a.getTime()
  return liste.filter((x) => x.bebe_id === bebe && Date.parse(x.at) >= d && Date.parse(x.at) <= f).sort(parDate)
}
/** Le journal d'une nuit : de 1 h avant son début à 1 h après sa fin (une tétée juste avant d'aller au lit compte). */
export function journalDe(liste: Reveil[], r: ReglageNuits, cle: string, now: Date): Reveil[] {
  const g = gardesDe(r, cle)
  const fin = new Date(Math.min(g.fin.getTime() + 3600000, now.getTime() + 60000))
  return reveilsEntre(liste, r.bebe_id, new Date(g.debut.getTime() - 3600000), fin)
}

/** Combien de fois le bébé s'est réveillé : ce qui se suit à moins de 30 min près est un seul réveil. */
export function compterReveils(liste: Reveil[]): number {
  const t = liste.map((x) => Date.parse(x.at)).sort((a, b) => a - b)
  let n = 0
  for (let i = 0; i < t.length; i++) if (i === 0 || t[i] - t[i - 1] > 30 * 60000) n++
  return n
}

export type Releve = {
  /** la dernière tétée ou le dernier biberon (sur les 12 dernières heures) */
  repas: Reveil | null
  /** au sein : le côté de la prochaine tétée (l'autre que la dernière) */
  coteSuivant: Cote | null
  couche: Reveil | null
}
/** Ce que celui qui prend le relais a besoin de savoir. */
export function pourLaReleve(liste: Reveil[], bebe: string, now: Date): Releve {
  const recents = reveilsEntre(liste, bebe, new Date(now.getTime() - 12 * 3600000), new Date(now.getTime() + 60000))
  const repas = recents.find((x) => x.kind === 'tetee' || x.kind === 'biberon') ?? null
  const tetee = recents.find((x) => x.kind === 'tetee' && x.cote)
  return { repas, coteSuivant: tetee?.cote ? (tetee.cote === 'g' ? 'd' : 'g') : null, couche: recents.find((x) => x.kind === 'couche') ?? null }
}

/** Les boutons du journal, selon ce que boit le bébé. */
export const genresPour = (repas: Repas): GenreReveil[] =>
  repas === 'sein' ? ['tetee', 'couche', 'calin'] : repas === 'biberon' ? ['biberon', 'couche', 'calin'] : ['tetee', 'biberon', 'couche', 'calin']

// ───── Les mots ─────

/** « 21 h », « 2 h 30 », « minuit » (minutes depuis minuit). */
export function heure(m: number): string {
  const n = ((Math.round(m) % JOUR) + JOUR) % JOUR
  const h = Math.floor(n / 60), mn = n % 60
  if (!h && !mn) return 'minuit'
  return mn ? `${h} h ${deux(mn)}` : `${h} h`
}
export const heureDe = (d: Date) => heure(minutesDe(d))
/** « 5 h », « 4 h 30 », « 45 min ». */
export function duree(min: number): string {
  const m = Math.max(0, Math.round(min))
  const h = Math.floor(m / 60), mn = m % 60
  if (!h) return `${mn} min`
  return mn ? `${h} h ${deux(mn)}` : `${h} h`
}
/** « à l'instant », « il y a 25 min », « il y a 1 h 20 ». */
export function ilYA(at: string, now: Date): string {
  const min = Math.floor((now.getTime() - Date.parse(at)) / 60000)
  if (min < 2) return 'à l’instant'
  return `il y a ${duree(min)}`
}
export const nomCote = (c: Cote) => (c === 'g' ? 'gauche' : 'droit')
