// Les nuits d'un bébé, à deux (Elisa, 9 déc.) : la nuit coupée en deux gardes, pour que chacun ait un vrai bloc de
// sommeil d'affilée plutôt que des réveils partagés à 50/50. Qui commence alterne chaque soir. Celui qui est de garde
// note les réveils d'un toucher ; celui qui prend le relais voit où on en est, sans réveiller l'autre.
// (Pur : pas d'import, pour les tests.)
import { heureLocale } from '../langues/dates'

export type Repas = 'sein' | 'biberon' | 'mixte'
export type GenreReveil = 'tetee' | 'biberon' | 'couche' | 'calin' | 'rendormi' | 'reveil'
export type Cote = 'g' | 'd'

/** Les réglages des nuits d'un bébé (une ligne par bébé). Les heures sont en minutes depuis minuit. */
export type ReglageNuits = {
  bebe_id: string
  family_id: string
  /** les deux qui se partagent les nuits ; un seul quand l'autre parent n'est pas dans Nidoo (Elisa, 26 déc.) */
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
  /** où dort le bébé : ses heures se lisent dans ce fuseau, même quand un parent est loin (absent : celui du téléphone) */
  fuseau?: string | null
  /** les nuits à part (Elisa, 31 déc. : « si mamie est à la maison ») : le soir « AAAA-MM-JJ » → qui veille avant et après le relais.
   *  Deux fois la même personne : toute la nuit. Un membre de la maison (son id), ou un prénom : « nom:Mamie ». Le lendemain, le
   *  planning habituel reprend tout seul. (Absent : la base ne le connaît pas encore.) */
  apart?: Record<string, [string, string]> | null
}

export type Reveil = {
  id: string
  family_id: string
  bebe_id: string
  member_id: string
  kind: GenreReveil
  commentaire?: string | null
  ml?: number | null
  cote: Cote | null
  at: string
}

/** Un changement des gardes : qui, quand, avant et après. C'est la base qui l'écrit, pas l'appli. */
type Reglables = Pick<ReglageNuits, 'parents' | 'debut' | 'releve' | 'fin' | 'premier' | 'ref' | 'repas' | 'allaite'>
export type Changement = { id: string; bebe_id: string; par: string | null; at: string; avant: Reglables; apres: Reglables }
export type Nuits = {
  reglages: ReglageNuits[]
  reveils: Reveil[]
  changements?: Changement[]
  /** les bébés dont les nuits sont déjà partagées, même par d'autres que moi (on sait que c'est réglé, rien de plus) */
  prises?: string[]
  /** la base garde la trace des changements (supabase/migrations/20261224010000_nuits_parents.sql) */
  trace?: boolean
}

/** Ce qui me regarde : les nuits que je partage. L'allaitement, le journal et les heures d'un bébé ne sont que pour ses
 *  deux parents : ni un enfant avec son téléphone, ni un grand-parent, ni un invité ne les voit (la relecture de Muse, 24 déc.). */
export function pourMoi(n: Nuits, moi: string): Nuits {
  const reglages = n.reglages.filter((r) => r.parents.includes(moi))
  const ici = new Set(reglages.map((r) => r.bebe_id))
  return {
    ...n,
    reglages,
    reveils: n.reveils.filter((x) => ici.has(x.bebe_id)),
    changements: (n.changements ?? []).filter((x) => ici.has(x.bebe_id)),
    prises: [...new Set([...(n.prises ?? []), ...n.reglages.map((r) => r.bebe_id)])],
  }
}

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

/** Un parent seul sur ces nuits : ni tour, ni relais, seulement ce qu'on note. « Il faut être deux » l'empêchait de noter une
 *  tétée à 3 h du matin (Elisa, 26 déc. : « comment peut-on faire »). */
export const enSolo = (r: Pick<ReglageNuits, 'parents'>) => r.parents.length < 2

/** Qui prend la première garde la nuit `cle` (on alterne chaque soir à partir de la nuit de référence). */
export function quiCommence(r: Pick<ReglageNuits, 'parents' | 'premier' | 'ref'>, cle: string): string {
  return Math.abs(joursEntre(r.ref, cle)) % 2 === 0 ? r.premier : autre(r, r.premier)
}

/** Quelqu'un qui n'est pas dans la maison : on ne garde que son prénom. */
const NOM = 'nom:'
export const cleDuNom = (nom: string) => NOM + nom.replace(/\s+/g, ' ').trim().slice(0, 24)
export const nomLibre = (id: string) => (id.startsWith(NOM) ? id.slice(NOM.length) : null)
/** La nuit `cle` a-t-elle été arrangée à part ? */
export const nuitApart = (r: Pick<ReglageNuits, 'apart'>, cle: string) => r.apart?.[cle] ?? null
/** Les deux tours de la nuit `cle` : ceux qu'on a choisis pour elle seule, sinon ceux du planning. */
export function toursDe(r: Pick<ReglageNuits, 'parents' | 'premier' | 'ref' | 'apart'>, cle: string): [string, string] {
  const x = nuitApart(r, cle)
  if (x) return x
  const premier = quiCommence(r, cle)
  return [premier, autre(r, premier)]
}
/** Personne à qui passer le relais cette nuit : ni tour, ni frise (un parent seul, sans nuit à part). */
export const sansTour = (r: Pick<ReglageNuits, 'parents' | 'apart'>, cle: string) => enSolo(r) && !nuitApart(r, cle)
/** Choisir qui veille la nuit `cle`, et elle seule ; comme d'habitude (ou `null`) : plus rien à part. Les vieilles nuits s'oublient. */
export function arranger(r: ReglageNuits, cle: string, tours: [string, string] | null): ReglageNuits {
  const apart = Object.fromEntries(Object.entries(r.apart ?? {}).filter(([k]) => k !== cle && joursEntre(k, cle) <= 7))
  const habituel = toursDe({ ...r, apart: null }, cle)
  if (tours && (tours[0] !== habituel[0] || tours[1] !== habituel[1])) apart[cle] = tours
  return { ...r, apart }
}
/** Ceux qu'on a déjà appelés à la rescousse, les plus récents d'abord. */
export const prenomsDejaVenus = (r: Pick<ReglageNuits, 'apart'>) => [...new Set(Object.entries(r.apart ?? {}).sort(([a], [b]) => b.localeCompare(a)).flatMap(([, t]) => t).flatMap((id) => nomLibre(id) ?? []))]
/** Quelqu'un ne partage plus ces nuits : les nuits à part où il veillait s'en vont. */
const sansApart = (r: ReglageNuits, parti: readonly string[]): ReglageNuits => (r.apart ? { ...r, apart: Object.fromEntries(Object.entries(r.apart).filter(([, t]) => !t.some((id) => parti.includes(id)))) } : r)

export type Gardes = { cle: string; premier: string; second: string; debut: Date; releve: Date; fin: Date }
export function gardesDe(r: ReglageNuits, cle: string): Gardes {
  const [premier, second] = toursDe(r, cle)
  return {
    cle,
    premier,
    second,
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
  /** la même personne du soir au matin : pas de relais */
  entiere: boolean
}
export function etatNuit(r: ReglageNuits, now: Date): EtatNuit {
  const { cle, enCours } = nuitConcernee(r, now)
  const g = gardesDe(r, cle)
  const entiere = g.premier === g.second && !!nuitApart(r, cle)
  const avantReleve = enCours && !entiere && now < g.releve
  return {
    ...g,
    enCours,
    avantReleve,
    entiere,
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

/** Une nuit assez longue pour deux gardes de 3 h : 23 h 30 – 5 h ne l'est pas. */
export const nuitPossible = (r: Pick<ReglageNuits, 'debut' | 'fin'>) => longueur(r) >= 2 * GARDE_MIN

/** Après un changement de début ou de fin : la relève reste possible, sinon elle revient au milieu. */
export function ajuster<T extends Pick<ReglageNuits, 'debut' | 'fin' | 'releve'>>(r: T): T {
  if (!nuitPossible(r)) r = { ...r, fin: (r.debut + 2 * GARDE_MIN) % JOUR }
  return relevesPossibles(r).includes(r.releve) ? r : { ...r, releve: releveAuMilieu(r) }
}

// ───── Un changement ne réécrit pas le passé ─────

/** Les heures de la nuit `cle` : celles qui valaient quand elle a commencé. Changées à 3 h du matin, elles ne bougent pas
 *  la garde de celui qui dort : elles valent à partir du soir suivant ; et la nuit dernière garde les siennes. */
export function reglageDeLaNuit(r: ReglageNuits, changements: readonly Changement[], cle: string): ReglageNuits {
  let v = r
  for (const c of changements.filter((x) => x.bebe_id === r.bebe_id).sort((a, b) => b.at.localeCompare(a.at))) {
    if (Date.parse(c.at) <= aLaNuit(cle, c.avant.debut, 0).getTime()) break
    v = { ...v, debut: c.avant.debut, releve: c.avant.releve, fin: c.avant.fin }
  }
  return v
}
/** Les réglages de maintenant : si une nuit est en cours, les heures avec lesquelles elle a commencé. */
export function reglageDuMoment(r: ReglageNuits, changements: readonly Changement[], now: Date): ReglageNuits {
  for (const jours of [0, 1]) {
    const cle = cleDuJour(new Date(now.getFullYear(), now.getMonth(), now.getDate() - jours, 12))
    const v = reglageDeLaNuit(r, changements, cle)
    const n = nuitConcernee(v, now)
    if (n.enCours && n.cle === cle) return v
  }
  return r
}

// ───── Loin l'un de l'autre ─────

export const fuseauDici = () => {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone || null } catch { return null }
}
/** Le même instant, écrit à l'heure de là où dort le bébé : un parent en voyage voit les gardes à l'heure de la maison. */
export function aLHeureDe(d: Date, fuseau: string | null | undefined): Date {
  if (!fuseau || fuseau === fuseauDici()) return d
  try {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: fuseau, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }).formatToParts(d).map((x) => [x.type, Number(x.value)]))
    return new Date(p.year, p.month - 1, p.day, p.hour, p.minute, p.second, d.getMilliseconds())
  } catch {
    return d
  }
}

// ───── Un parent est parti ─────

/** Ceux qui partageaient ces nuits et ne sont plus dans la maison. */
export const parentsPartis = (r: Pick<ReglageNuits, 'parents'>, membres: readonly { id: string }[]) => r.parents.filter((p) => !membres.some((m) => m.id === p))

/** L'autre parent change : le nouveau prend sa place partout (qui commence, qui allaite). */
export function remplacer(r: ReglageNuits, ancien: string, nouveau: string): ReglageNuits {
  if (ancien === nouveau) return r
  const m = (id: string) => (id === ancien ? nouveau : id)
  // (qui allaitait n'est plus là : on le redemande, on ne le devine pas)
  return { ...sansApart(r, [ancien]), parents: r.parents.map(m), premier: m(r.premier), allaite: r.allaite === ancien ? null : r.allaite }
}

/** Les réglages de départ : 21 h – 7 h, relève à 2 h (5 h chacun). Au sein, l'autre parent prend la première
 *  garde : celle qui allaite dort la première, après la tétée du soir. */
export function reglageDeDepart(i: { family_id: string; bebe_id: string; parents: string[]; repas: Repas; allaite: string | null; now: Date }): ReglageNuits {
  const base = { debut: 21 * 60, fin: 7 * 60 }
  const premier = i.repas !== 'biberon' && i.allaite && i.parents.includes(i.allaite) ? autre(i, i.allaite) : i.parents[0]
  return { family_id: i.family_id, bebe_id: i.bebe_id, parents: i.parents, ...base, releve: releveAuMilieu(base), premier, ref: nuitConcernee(base, i.now).cle, repas: i.repas, allaite: i.repas === 'biberon' ? null : i.allaite }
}

/** On était seul, l'autre arrive : les heures et le journal restent, et la nuit se coupe en deux. */
export function partager(r: ReglageNuits, moi: string, avec: string, now: Date): ReglageNuits {
  const d = reglageDeDepart({ family_id: r.family_id, bebe_id: r.bebe_id, parents: [moi, avec], repas: r.repas, allaite: r.allaite, now })
  return ajuster({ ...r, parents: d.parents, premier: d.premier, ref: d.ref, allaite: d.allaite })
}
/** Juste moi : plus de tour ni de relais. */
export const veillerSeul = (r: ReglageNuits, moi: string): ReglageNuits => ({ ...sansApart(r, r.parents.filter((p) => p !== moi)), parents: [moi], premier: moi, allaite: r.repas === 'biberon' ? null : moi })

/** Échanger cette nuit : l'autre commence, et on alterne de nouveau à partir d'elle. */
export function echanger(r: ReglageNuits, cle: string): ReglageNuits {
  // une nuit à part : on inverse celle-là, le planning ne bouge pas
  const x = nuitApart(r, cle)
  return x ? arranger(r, cle, [x[1], x[0]]) : { ...r, premier: autre(r, quiCommence(r, cle)), ref: cle }
}

/** Ce qui a changé, en mots : « le relais à 3 h (avant : 2 h) ». */
export function direChangement(c: Pick<Changement, 'avant' | 'apres'>, nom: (id: string) => string): string[] {
  const { avant: a, apres: b } = c
  const out: string[] = []
  const de = (id: string) => (/^[aeiouyhàâéèêëîïôöûü]/i.test(id) ? `d’${id}` : `de ${id}`)
  const partis = a.parents.filter((p) => !b.parents.includes(p)), venus = b.parents.filter((p) => !a.parents.includes(p))
  // (parti de la maison : on ne sait plus son prénom)
  if (partis.length && !venus.length) out.push(nom(partis[0]) === 'l’autre' ? 'sans l’autre parent' : `sans ${nom(partis[0])}`)
  if (venus.length) out.push(partis.length ? `${nom(venus[0])} à la place ${de(nom(partis[0]))}` : `avec ${nom(venus[0])}`)
  if (a.debut !== b.debut) out.push(`début à ${heure(b.debut)} (avant : ${heure(a.debut)})`)
  if (a.releve !== b.releve) out.push(`relais à ${heure(b.releve)} (avant : ${heure(a.releve)})`)
  if (a.fin !== b.fin) out.push(`fin à ${heure(b.fin)} (avant : ${heure(a.fin)})`)
  if (a.repas !== b.repas) out.push(b.repas === 'sein' ? 'au sein' : b.repas === 'biberon' ? 'au biberon' : 'sein et biberon')
  if (!out.length && (a.premier !== b.premier || a.ref !== b.ref)) out.push('le tour échangé')
  if (!out.length && a.allaite !== b.allaite) out.push('qui allaite')
  return out
}

// ───── Les réveils ─────

/** Noté en retard : on recule l'heure, de 12 h au plus, et jamais dans le futur. */
export function decaler(at: string, minutes: number, now: Date): string {
  const t = Date.parse(at) + minutes * 60000
  return new Date(Math.min(now.getTime(), Math.max(now.getTime() - 12 * 3600000, t))).toISOString()
}

const parDate = (a: Reveil, b: Reveil) => b.at.localeCompare(a.at)
/** Les réveils notés pour ce bébé entre deux moments, du plus récent au plus ancien. */
export function reveilsEntre(liste: Reveil[], bebe: string, de: Date, a: Date): Reveil[] {
  const d = de.getTime(), f = a.getTime()
  return liste.filter((x) => x.bebe_id === bebe && Date.parse(x.at) >= d && Date.parse(x.at) <= f).sort(parDate)
}
/** Une prise en charge ouverte dans le journal doit pouvoir se terminer après l'heure tampon.
 *  Elle ne peut pas absorber la nuit suivante si le parent a oublié de noter Rendormi. */
function finJournal(liste: Reveil[], r: ReglageNuits, cle: string, now: Date): number {
  const g = gardesDe(r, cle)
  const tampon = g.fin.getTime() + 3600000
  const maintenant = now.getTime() + 60000
  if (maintenant <= tampon) return maintenant
  const debut = new Date(g.debut.getTime() - 3600000)
  const active = bilanNuit(reveilsEntre(liste, r.bebe_id, debut, new Date(tampon))).enCours
  if (!active) return tampon
  const lendemain = new Date(g.debut.getFullYear(), g.debut.getMonth(), g.debut.getDate() + 1, 0, r.debut)
  const limite = Math.max(tampon, Math.min(maintenant, lendemain.getTime() - 3600000 - 1))
  const fin = reveilsEntre(liste, r.bebe_id, new Date(tampon + 1), new Date(limite))
    .filter(x => x.kind === 'rendormi').pop()
  return fin ? Date.parse(fin.at) : limite
}

/** Le journal d'une nuit : de 1 h avant son début à 1 h après sa fin, ou jusqu'au Rendormi d'un réveil déjà ouvert. */
export function journalDe(liste: Reveil[], r: ReglageNuits, cle: string, now: Date): Reveil[] {
  const g = gardesDe(r, cle)
  return reveilsEntre(liste, r.bebe_id, new Date(g.debut.getTime() - 3600000), new Date(finJournal(liste, r, cle, now)))
}

/** La journée : les activités qui suivent le journal de la nuit dernière. Une tétée à 14 h doit rester consultable. */
export function journeeDe(liste: Reveil[], r: ReglageNuits, now: Date, precedente: ReglageNuits = r): Reveil[] {
  const n = nuitConcernee(r, now)
  const fin = finJournal(liste, precedente, nuitDerniere(r, now), now)
  // Une fois la nuit ouverte, son journal reprend ce qui a été noté dans l'heure avant son début.
  const jusqua = n.enCours ? Math.min(now.getTime() + 60000, gardesDe(r, n.cle).debut.getTime() - 3600000 - 1) : now.getTime() + 60000
  return reveilsEntre(liste, r.bebe_id, new Date(fin + 1), new Date(jusqua))
}
/** « 3 tétées », « 2 biberons », « 4 repas » (les deux). */
export function compterRepas(liste: readonly Reveil[]): string | null {
  const t = liste.filter((x) => x.kind === 'tetee').length, b = liste.filter((x) => x.kind === 'biberon').length
  const n = t + b
  if (!n) return null
  return t && b ? `${n} repas` : t ? `${n} tétée${n > 1 ? 's' : ''}` : `${n} biberon${n > 1 ? 's' : ''}`
}

/** Les heures explicites servent au chronométrage. Les anciens journaux
 * sans début de réveil conservent le regroupement à 30 minutes. */
export function bilanNuit(liste: readonly Reveil[]) {
  // L’affichage peut être décalé dans le fuseau de la maison.
  const instantDe = (x: Reveil & { atReel?: string }) => Date.parse(x.atReel ?? x.at)
  const ordre = (x: Reveil) => x.kind === 'reveil' ? 0 : x.kind === 'rendormi' ? 2 : 1
  const gestes = [...liste].sort((a, b) => instantDe(a) - instantDe(b) || ordre(a) - ordre(b))
  let dernier: number | null = null
  let enCours: Reveil | null = null
  let nombre = 0, mesurees = 0, temps = 0
  for (const x of gestes) {
    const instant = instantDe(x)
    if (x.kind === 'rendormi') {
      if (enCours) {
        temps += instant - instantDe(enCours)
        mesurees++
      }
      dernier = null
      enCours = null
      continue
    }
    if (enCours) continue
    if (dernier === null || instant - dernier > 30 * 60000) nombre++
    if (x.kind === 'reveil') enCours = x
    dernier = instant
  }
  return { nombre, mesurees, temps, enCours }
}

export function compterReveils(liste: Reveil[]): number {
  return bilanNuit(liste).nombre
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
  repas === 'sein' ? ['tetee', 'couche', 'rendormi'] : repas === 'biberon' ? ['biberon', 'couche', 'rendormi'] : ['tetee', 'biberon', 'couche', 'rendormi']

// ───── Les mots ─────

/** « 21 h », « 2 h 30 », « minuit » (minutes depuis minuit). */
export function heure(m: number): string {
  const n = ((Math.round(m) % JOUR) + JOUR) % JOUR
  const h = Math.floor(n / 60), mn = n % 60
  const ailleurs = heureLocale(h, mn)
  if (ailleurs) return ailleurs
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

export type Rythme = 'actuel' | 'fixe' | 'entiere'

export function preparerSemaine(b: ReglageNuits, now: Date, rythme: Rythme) {
  const ce = etatNuit(b, now)
  const debut = enJours(ce.cle) + (ce.enCours ? 1 : 0)
  const dates = Array.from({ length: 7 }, (_, i) => new Date((debut + i) * 86400000).toISOString().slice(0, 10))
  const [premier, second] = toursDe({ ...b, apart: null }, dates[0])
  const apart = { ...b.apart }
  for (const [i, date] of dates.entries()) {
    if (enSolo(b) || rythme === 'actuel' || apart[date]) continue
    const parent = i % 2 ? second : premier
    const tours: [string, string] = rythme === 'fixe' ? [premier, second] : [parent, parent]
    const normal = toursDe(b, date)
    if (tours[0] !== normal[0] || tours[1] !== normal[1]) apart[date] = tours
  }
  // Ne jamais écraser une date choisie ni retirer la nuit en cours.
  const planning = rythme === 'actuel' ? b : { ...b, apart }
  return { planning, dates, plein: Object.keys(apart).length > 10, preserves: dates.filter(date => b.apart?.[date]) }
}
