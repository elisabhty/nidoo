// Les plannings scolaires (Elisa, 10 déc. : sa maquette « Organiser · Plannings scolaires ») : l'emploi du temps de
// chaque enfant, qu'on retrouve dans l'agenda (« Emplois du temps ») et dans « À venir » (sa journée, ce qu'il faut glisser
// dans le sac). Ici, rien que le calcul : les semaines A et B, la journée d'un enfant (les cours de la semaine et les
// séances lues dans Pronote, cours annulés compris), son résumé, l'emoji et la couleur d'une matière.
// Sans notification (Elisa, 10 déc.) : un cours annulé se voit dans l'appli, rien n'est envoyé.
import type { CalendrierEcole } from './calendrierScolaire'
import { heureLocale } from '../langues/dates'
import { ailleurs, lireA } from './fuseau'

export type SemaineCours = 'toutes' | 'A' | 'B'
export type Zone = 'A' | 'B' | 'C'

/** Un cours qui revient chaque semaine (ou une semaine sur deux). Les heures : « 08:30 ». jour : 1 lundi … 6 samedi. */
export type Cours = {
  id: string
  family_id: string
  member_id: string
  jour: number
  debut: string
  fin: string
  titre: string
  salle: string | null
  semaine: SemaineCours
  preparatifs: string[]
}
export type CoursNouveau = Omit<Cours, 'id' | 'family_id'>

/** Ce que l'école a noté (supabase/functions/sync-ical/genres.ts) : un cours, un examen, une sortie, l'école fermée… */
export type Genre = 'cours' | 'examen' | 'devoir' | 'reunion' | 'sortie' | 'sport' | 'vacances' | 'ferme' | 'evenement'
/** Une séance datée, lue dans le calendrier de l'école (annulée ou non). `journee` : toute la journée, `debut` et `fin` disent le premier et le
 *  dernier jour (à midi, temps universel) ; `fuseau` : l'heure de l'école. Absents avant la migration 20261228210000. */
export type Seance = {
  id: string; member_id: string; uid: string; debut: string; fin: string; titre: string; salle: string | null; annule: boolean; motif: string | null
  genre?: Genre; journee?: boolean; fuseau?: string | null
}
/** L'école est à son heure : 8 h 30 à Paris se lit 8 h 30, même de Bangkok (comme les cours notés à la main). */
const aLEcole = (s: Pick<Seance, 'fuseau'>, quand: string) => lireA(new Date(quand), s.fuseau ?? ailleurs()?.maison)
const jourUtc = (quand: string) => { const d = new Date(quand); return Number.isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 10) }
/** Le nom de chaque genre, à côté du texte de l'école (qui, lui, ne change pas). */
export const GENRES: Record<Exclude<Genre, 'cours'>, { nom: string; emoji: string }> = {
  examen: { nom: 'Examen', emoji: '📝' }, devoir: { nom: 'À rendre', emoji: '📌' }, reunion: { nom: 'Réunion', emoji: '👥' }, sortie: { nom: 'Sortie', emoji: '🚌' },
  sport: { nom: 'Journée sportive', emoji: '🏅' }, vacances: { nom: 'Vacances', emoji: '🏖️' }, ferme: { nom: 'École fermée', emoji: '🏡' }, evenement: { nom: 'Toute la journée', emoji: '📅' },
}

/** Pour un enfant : le lundi d'une semaine A, et l'état de son lien. */
export type CoursEnfant = {
  member_id: string; semaine_a: string | null; ical_nom: string | null; ical_sync: string | null; ical_erreur: string | null
  /** importé d'un fichier .ics : il ne se relit pas tout seul (absent avant la migration 20261211000000) */
  ical_fichier?: boolean
}

/** Un cours de la semaine changé pour un seul jour (Elisa, 19 déc. : « quand je modifie, ça se répercute partout, dans
 *  toutes les semaines »). annule : pas ce jour-là ; sinon, ce qui est donné remplace le cours ce jour-là (null : comme
 *  d'habitude). Migration 20261219180308_cours_exceptions.sql. */
export type ExceptionCours = {
  cours_id: string
  member_id: string
  jour: string
  annule: boolean
  debut: string | null
  fin: string | null
  titre: string | null
  salle: string | null
  preparatifs: string[] | null
}

/** « À glisser dans le sac » : coché pour un jour. */
export type Pret = { member_id: string; jour: string; libelle: string; par: string | null }

/** Qui voit l'emploi du temps d'un élève qui a son compte NIDOO (migration 20261211120000_cours_partage.sql) :
 *  rien que lui (au départ), les personnes qu'il choisit, ou toute la maison. */
export type ModePartage = 'prive' | 'selection' | 'famille'
export type PartageCours = { member_id: string; mode: ModePartage; avec: string[] }

/** partage : le réglage de mon emploi du temps (personne d'autre ne le lit) ; absent avant la migration. */
export type DonneesCours = { cours: Cours[]; seances: Seance[]; enfants: CoursEnfant[]; prets: Pret[]; /** l'ancienne zone de la maison, pour ses enfants qui n'ont pas encore leur calendrier */ zone: Zone | null; partage?: PartageCours | null; exceptions?: ExceptionCours[]; /** le calendrier scolaire de chaque enfant (absent : la base ne le connaît pas encore) */ calendriers?: CalendrierEcole[] }

type Qui = { id: string; user_id: string | null }

/** L'emploi du temps d'un élève qui a son compte est à lui : lui seul le modifie. Celui d'un enfant sans téléphone, toute
 *  la maison. (La même règle que private.cours_modifiables, et que sync-ical.) */
export const peutModifierCours = (enfant: Qui, moi: Pick<Qui, 'id'>) => enfant.user_id === null || enfant.id === moi.id

/** Le mien, celui d'un enfant sans téléphone, ou un emploi du temps qu'on m'a montré (private.cours_visibles). */
export function peutVoirCours(enfant: Qui, moi: Pick<Qui, 'id'>, partage: Pick<PartageCours, 'mode' | 'avec'> | null | undefined): boolean {
  if (peutModifierCours(enfant, moi)) return true
  return partage?.mode === 'famille' || (partage?.mode === 'selection' && partage.avec.includes(moi.id))
}

/** « Léa », « Léa et Tom », « Léa, Tom et Mamie Jo » */
export const listeDeNoms = (noms: string[]) => (noms.length < 2 ? noms.join('') : `${noms.slice(0, -1).join(', ')} et ${noms[noms.length - 1]}`)

/** Pour la pastille : « Privé », « Avec Papa », « Avec Maman et Papa », « Avec 3 personnes », « Toute la maison ».
 *  nom : le prénom d'un membre de la maison (undefined s'il n'y est plus : il ne compte pas). */
export function partageDit(p: Pick<PartageCours, 'mode' | 'avec'> | null | undefined, nom: (id: string) => string | undefined): string {
  if (p?.mode === 'famille') return 'Toute la maison'
  const noms = p?.mode === 'selection' ? p.avec.map(nom).filter((x): x is string => !!x) : []
  if (!noms.length) return 'Privé'
  return noms.length <= 2 ? `Avec ${listeDeNoms(noms)}` : `Avec ${noms.length} personnes`
}

/** Ce qu'on lit d'une photo d'emploi du temps (src/lib/lecture/emploi.ts), à vérifier avant de garder. */
export type CoursLu = { jour: number; debut: string; fin: string; titre: string; salle: string; semaine: SemaineCours }

/** Une ligne de la journée d'un enfant. */
export type Creneau = {
  cle: string
  member_id: string
  debut: string
  fin: string
  titre: string
  salle: string | null
  annule: boolean
  motif: string | null
  preparatifs: string[]
  /** le cours de la semaine (modifiable) ; absent pour une séance lue dans Pronote */
  cours?: Cours
  /** ce jour-là, le cours est changé (ou retiré) rien que pour lui */
  exception?: ExceptionCours
  pronote: boolean
  /** un examen, une réunion… (lu dans le calendrier de l'école) */
  genre?: Genre
}

export const JOURS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'] as const
export const JOURS_COURTS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'] as const
/** Les jours où quelque chose tombe (1 lundi … 7 dimanche) : l'emploi du temps montre ceux de l'école, et ceux-là (joursAffiches, semainePays.ts). */
export const joursOccupes = (d: DonneesCours, memberId: string): Set<number> =>
  new Set([...d.cours.filter((c) => c.member_id === memberId).map((c) => c.jour), ...d.seances.filter((s) => s.member_id === memberId && !s.journee).map((s) => jourSemaine(aLEcole(s, s.debut)))])

const deux = (n: number) => String(n).padStart(2, '0')
/** « 2026-12-10 », à l'heure de l'appareil. */
export const isoJour = (d: Date) => `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}`
export const depuisIso = (s: string) => {
  const [y, m, j] = s.split('-').map(Number)
  return new Date(y, m - 1, j)
}
/** « 08:30:00 » (la base) ou « 8:30 » : « 08:30 ». */
export const hm = (s: string) => {
  const [h, m] = s.split(':')
  return `${deux(Number(h) || 0)}:${deux(Number(m) || 0)}`
}
/** « 8h30 », « 16h » */
export const heureDite = (s: string) => {
  const [h, m] = hm(s).split(':')
  return heureLocale(+h, +m) ?? `${Number(h)}h${m === '00' ? '' : m}`
}
const minutes = (s: string) => {
  const [h, m] = hm(s).split(':').map(Number)
  return h * 60 + m
}
/** 1 lundi … 7 dimanche */
export const jourSemaine = (d: Date) => ((d.getDay() + 6) % 7) + 1

export function lundi(d: Date): Date {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  x.setDate(x.getDate() - (jourSemaine(x) - 1))
  return x
}
export function plusJours(d: Date, n: number): Date {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  x.setDate(x.getDate() + n)
  return x
}

/** Le lundi de la semaine de la rentrée (1er septembre) de l'année scolaire de ce jour : par défaut, une semaine A. */
export function lundiRentree(d: Date): Date {
  const an = d.getMonth() >= 7 ? d.getFullYear() : d.getFullYear() - 1
  return lundi(new Date(an, 8, 1))
}

/** Semaine A ou B : on compte les semaines depuis un lundi de semaine A (la rentrée, sauf si la famille a inversé). */
export function semaineDe(d: Date, semaineA?: string | null): 'A' | 'B' {
  const ref = semaineA ? lundi(depuisIso(semaineA)) : lundiRentree(d)
  const n = Math.round((lundi(d).getTime() - ref.getTime()) / (7 * 86400000))
  return ((n % 2) + 2) % 2 === 0 ? 'A' : 'B'
}

/** Pour « Inverser A et B » : un lundi de semaine A qui fait de cette semaine l'autre. */
export function inverserSemaines(d: Date, semaineA?: string | null): string {
  const cette = lundi(d)
  return isoJour(semaineDe(d, semaineA) === 'A' ? plusJours(cette, 7) : cette)
}

// (recomposé ensuite : sans quoi « 수학 » se lit lettre par lettre)
const plat = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').normalize('NFC').toLowerCase()

/** L'emoji et la couleur d'une matière (la palette de la maquette d'Elisa : violet, bleu, vert, miel, corail). */
export type Couleur = 'violet' | 'bleu' | 'vert' | 'miel' | 'corail'
export const COULEURS: Record<Couleur, { fond: string; texte: string; trait: string; plein: string }> = {
  violet: { fond: '#EAE3FA', texte: '#4C28A8', trait: 'rgba(108, 66, 214, 0.25)', plein: '#6C42D6' },
  bleu: { fond: '#E3F1FD', texte: '#1E5C9E', trait: 'rgba(47, 127, 208, 0.25)', plein: '#2F7FD0' },
  vert: { fond: '#E3F6EC', texte: '#146941', trait: 'rgba(30, 142, 90, 0.25)', plein: '#1E8E5A' },
  miel: { fond: '#FDF0D5', texte: '#8A4B0E', trait: 'rgba(217, 130, 43, 0.25)', plein: '#D9822B' },
  corail: { fond: '#FDE9E1', texte: '#A63D1C', trait: 'rgba(217, 96, 58, 0.25)', plein: '#D9603A' },
}

const MATIERES: [RegExp, string, Couleur][] = [
  [/piscine|natation|swim|natacion|natacao|nuoto|schwimm|水泳|수영|游泳|سباحة/, '🏊', 'bleu'],
  [/badminton/, '🏸', 'vert'],
  [/\beps\b|sport|gym|education physique|athletisme|\bhand|basket|foot|judo|escalade|\bp\.?e\.?\b|physical education|educacion fisica|educacao fisica|educazione fisica|motoria|体育|체육|رياضة|بدنية/, '👟', 'vert'],
  [/danse|\bdance|danza|\btanz/, '🩰', 'corail'],
  // les horaires d'un adulte (Elisa, 19 déc. : l'emploi du temps n'est plus seulement celui de l'école)
  [/travail|bureau|boulot|reunion|\bwork\b|meeting|trabajo|trabalho|lavoro|arbeit\b/, '💼', 'bleu'],
  [/formation|alternance/, '🎓', 'violet'],
  [/cantine|dejeuner|repas|refectoire|lunch|almuerzo|comedor|almoco|pranzo|mensa|mittagessen|給食|昼食|급식|점심|午餐|غداء/, '🍽️', 'miel'],
  [/garderie|periscolaire|etude|accueil|recess|playtime|recreo|intervalo|ricreazione|\bpause\b|hort\b/, '🧩', 'bleu'],
  [/math|calcul|geometrie|algebra|geometry|calculus|matemat|数学|算数|수학|數學|رياضيات|गणित/, '📐', 'violet'],
  [/anglais|english|ingles|inglese|englisch|英語|영어|英语|انجليزي|إنجليزي|अंग्रेज/, '🇬🇧', 'violet'],
  [/espagnol|spanish|spagnolo|spanisch/, '🇪🇸', 'miel'],
  [/allemand|german|aleman|alemao|tedesco/, '🇩🇪', 'miel'],
  [/italien|\bitalian/, '🇮🇹', 'miel'],
  [/chinois|chinese|mandarin|语文|語文/, '🇨🇳', 'miel'],
  [/arabe|arabic|عربي|عربية/, '🌙', 'miel'],
  [/latin|grec/, '🏺', 'miel'],
  [/svt|biologie|sciences de la vie|biolog|生物|생물|أحياء/, '🧬', 'vert'],
  [/physique|chimie|physic|chemi|fisica|quimica|chimica|物理|化学|化學|물리|화학|فيزياء|كيمياء/, '⚗️', 'bleu'],
  [/techno|informati|snt|nsi|numerique|comput|coding|programaci|情報|技術|컴퓨터|정보|حاسب/, '💻', 'bleu'],
  [/scien|ciencia|scienz|naturwissen|sachkunde|sachunterricht|理科|科学|科學|과학|علوم|विज्ञान/, '🔬', 'bleu'],
  [/histoire|geo|emc|civique|histor|storia|geschichte|erdkunde|social stud|humanit|歴史|地理|社会|社會|역사|지리|사회|历史|تاريخ|جغرافيا|اجتماعيات/, '🌍', 'corail'],
  [/musique|chorale|\bchant|music|musik|orchest|choir|音楽|음악|音乐|音樂|موسيقى/, '🎵', 'miel'],
  [/arts? plastiques?|dessin|\barts?\b|\barte\b|plastica|kunst|drawing|図工|美術|図画|미술|美术|فنية|رسم/, '🎨', 'corail'],
  [/philo|filosof/, '💭', 'violet'],
  [/\bses\b|economi|wirtschaft|business stud/, '📊', 'bleu'],
  [/vie de classe|heure de vie|homeroom|tutor|advisory|assembly|学活|조회|班会/, '💬', 'miel'],
  [/francais|french|frances|francese|franzosisch|lecture|dictee|litterature|ecriture|grammaire|reading|writing|spelling|literature|language arts|phonics|lengua|lectura|portugues|italiano|deutsch|国語|국어|독서|لغتي/, '📚', 'corail'],
  [/classe|ecole|matin|apres-midi/, '📖', 'violet'],
]
export function apparence(titre: string, genre?: Genre): { emoji: string; couleur: Couleur } {
  if (genre && genre !== 'cours') return { emoji: GENRES[genre].emoji, couleur: genre === 'examen' || genre === 'devoir' ? 'miel' : genre === 'sport' ? 'vert' : genre === 'sortie' ? 'corail' : 'bleu' }
  const t = plat(titre)
  for (const [re, emoji, couleur] of MATIERES) if (re.test(t)) return { emoji, couleur }
  return { emoji: '📘', couleur: 'violet' }
}

/** Ce qu'on met d'habitude dans le sac pour ce cours (proposé à l'ajout, modifiable). */
export function preparatifsSuggeres(titre: string): string[] {
  const t = plat(titre)
  if (/piscine|natation/.test(t)) return ['Maillot de bain', 'Bonnet', 'Serviette']
  if (/badminton/.test(t)) return ['Raquette', 'Baskets']
  if (/\beps\b|sport|education physique|gym|athletisme/.test(t)) return ['Baskets', 'Gourde']
  if (/danse/.test(t)) return ['Tenue de danse']
  if (/\btp\b|labo/.test(t)) return ['Blouse']
  if (/arts? plastiques?|dessin/.test(t)) return ['Pochette à dessin']
  if (/bibliotheque|bcd/.test(t)) return ['Livre de bibliothèque']
  return []
}

const estRepas = (titre: string) => /cantine|dejeuner|repas|refectoire/.test(plat(titre))
const estAutour = (titre: string) => /garderie|periscolaire|accueil|etude/.test(plat(titre))

/** Ce qui prend toute la journée dans le calendrier de l'école : une sortie, les vacances, « School closed ». */
export function journeesDuJour(d: DonneesCours, memberId: string, jour: Date): Seance[] {
  const iso = isoJour(jour)
  return d.seances.filter((s) => s.member_id === memberId && !!s.journee && jourUtc(s.debut) <= iso && iso <= jourUtc(s.fin))
}
/** L'école est fermée ce jour-là, d'après son calendrier. */
export const ecoleFermee = (d: DonneesCours, memberId: string, jour: Date): Seance | null =>
  journeesDuJour(d, memberId, jour).find((s) => !s.annule && (s.genre === 'ferme' || s.genre === 'vacances')) ?? null

/** La journée d'un enfant : les séances lues dans Pronote, et les cours de la semaine (A ou B) qu'elles ne couvrent pas. */
export function creneauxDuJour(d: DonneesCours, memberId: string, jour: Date): Creneau[] {
  const iso = isoJour(jour)
  const enfant = d.enfants.find((e) => e.member_id === memberId)
  const seances = d.seances.filter((s) => s.member_id === memberId && !s.journee && isoJour(aLEcole(s, s.debut)) === iso)
  const res: Creneau[] = seances.map((s) => {
    const debut = aLEcole(s, s.debut)
    const fin = aLEcole(s, s.fin)
    const h = (x: Date) => `${deux(x.getHours())}:${deux(x.getMinutes())}`
    return { cle: `s-${s.id}`, member_id: memberId, debut: h(debut), fin: h(fin), titre: s.titre, salle: s.salle, annule: s.annule, motif: s.motif, preparatifs: s.annule ? [] : preparatifsSuggeres(s.titre), pronote: true, ...(s.genre && s.genre !== 'cours' ? { genre: s.genre } : {}) }
  })
  const sem = semaineDe(jour, enfant?.semaine_a)
  const j = jourSemaine(jour)
  // avec Pronote, un cours ajouté à la main qui tombe à la même heure qu'une séance n'est pas répété
  const pris = new Set(res.map((c) => c.debut))
  const aPronote = !!enfant?.ical_sync && d.seances.some((s) => s.member_id === memberId && !s.journee)
  // l'école est fermée : les cours de la semaine n'ont pas lieu (un agenda qui les répète ne le sait pas) ; une réunion ou un examen, si
  if (ecoleFermee(d, memberId, jour)) return res.filter((c) => c.genre).sort((a, b) => minutes(a.debut) - minutes(b.debut))
  for (const c of d.cours) {
    if (c.member_id !== memberId || c.jour !== j || (c.semaine !== 'toutes' && c.semaine !== sem)) continue
    const debut = hm(c.debut)
    if (aPronote && pris.has(debut)) {
      // ses préparatifs vont à la séance du même créneau
      const s = res.find((x) => x.debut === debut)
      if (s && !s.annule && c.preparatifs.length) s.preparatifs = [...new Set([...s.preparatifs, ...c.preparatifs])]
      continue
    }
    const ex = d.exceptions?.find((x) => x.cours_id === c.id && x.jour === iso)
    if (ex) {
      // changé (ou retiré) rien que ce jour-là
      res.push({
        cle: `c-${c.id}`, member_id: memberId, debut: hm(ex.debut ?? c.debut), fin: hm(ex.fin ?? c.fin), titre: ex.titre ?? c.titre, salle: ex.salle !== null ? ex.salle || null : c.salle,
        annule: ex.annule, motif: ex.annule ? 'Pas ce jour-là' : null, preparatifs: ex.annule ? [] : (ex.preparatifs ?? c.preparatifs), cours: c, exception: ex, pronote: false,
      })
      continue
    }
    res.push({ cle: `c-${c.id}`, member_id: memberId, debut, fin: hm(c.fin), titre: c.titre, salle: c.salle, annule: false, motif: null, preparatifs: c.preparatifs, cours: c, pronote: false })
  }
  return res.sort((a, b) => minutes(a.debut) - minutes(b.debut) || a.titre.localeCompare(b.titre))
}

/** « 8h30 – 16h30 · Cantine », et ce qui sort de l'ordinaire (piscine, sport, cours annulés). */
export function resume(creneaux: Creneau[]) {
  const vrais = creneaux.filter((c) => !c.annule && !estAutour(c.titre))
  const tous = vrais.length ? vrais : creneaux.filter((c) => !c.annule)
  const debut = tous.length ? tous.reduce((a, c) => (minutes(c.debut) < minutes(a) ? c.debut : a), tous[0].debut) : null
  const fin = tous.length ? tous.reduce((a, c) => (minutes(c.fin) > minutes(a) ? c.fin : a), tous[0].fin) : null
  const phares = creneaux.filter((c) => !c.annule && (c.genre === 'examen' || c.genre === 'sortie' || /piscine|natation|\beps\b|sport|badminton|danse|sortie|\btp\b|evaluation|controle|devoir/.test(plat(c.titre))))
  const preparatifs = [...new Set(creneaux.filter((c) => !c.annule).flatMap((c) => c.preparatifs))]
  return {
    debut,
    fin,
    cantine: creneaux.some((c) => !c.annule && estRepas(c.titre)),
    phares: phares.filter((c, i) => phares.findIndex((x) => x.titre === c.titre) === i).slice(0, 2),
    annules: creneaux.filter((c) => c.annule),
    preparatifs,
  }
}

/** Ce qui prend la journée ? Alors ses heures habituelles ne veulent plus rien dire. */
export const ailleursCeJour = (l: Seance[]) => l.some((s) => !s.annule && ['ferme', 'vacances', 'sortie', 'sport'].includes(s.genre ?? ''))
export const fermee = (l: Seance[]) => l.some((s) => !s.annule && (s.genre === 'ferme' || s.genre === 'vacances'))

/** Ce qui sort de l'ordinaire ce jour-là, en un signe (le plus important d'abord) ; sans emoji : une croix, un cours annulé. */
export function signeDuJour(l: Creneau[], j: Seance[]): { emoji?: string; dit: string } | null {
  const genre = (['ferme', 'vacances', 'examen', 'sortie'] as const).find((g) => j.some((s) => !s.annule && s.genre === g) || l.some((c) => !c.annule && c.genre === g))
  return genre ? { emoji: GENRES[genre].emoji, dit: GENRES[genre].nom } : l.some((c) => c.annule) ? { dit: 'un cours annulé' } : null
}

/** De quand à quand, et l'heure d'avant si un cours annulé la change. */
export function bornes(l: Creneau[]) {
  const r = resume(l), prevu = resume(l.map((c) => ({ ...c, annule: false })))
  if (!r.debut || !r.fin) return null
  const tot = prevu.debut !== r.debut, tard = prevu.fin !== r.fin
  return { heures: `${heureDite(r.debut)} – ${heureDite(r.fin)}`, avant: tot && tard ? `${heureDite(prevu.debut!)} – ${heureDite(prevu.fin!)}` : tot ? heureDite(prevu.debut!) : tard ? heureDite(prevu.fin!) : null }
}

/** Les vacances scolaires : du premier jour (samedi) au jour de la reprise (exclu). */
export type Vacances = { nom: string; debut: string; fin: string; /** « ferme » : un jour sans école, pas des vacances */ genre?: 'vacances' | 'ferme' }
export const vacancesDu = (jour: Date, liste: Vacances[]) => {
  const iso = isoJour(jour)
  return liste.find((v) => v.debut <= iso && iso < v.fin) ?? null
}

/** La durée d'un cours, en plus discret que ses heures : « 3h », « 1h30 », « 45 min ». */
export function dureeDite(debut: string, fin: string): string {
  const n = Math.max(0, minutes(fin) - minutes(debut))
  const h = Math.floor(n / 60)
  const m = n % 60
  if (!h) return `${m} min`
  return m ? `${h}h${deux(m)}` : `${h}h`
}

/** Le cours a lieu en ce moment (ce jour-là, entre son début et sa fin) ; un cours annulé, jamais. */
export function enCeMoment(c: Pick<Creneau, 'debut' | 'fin' | 'annule'>, jour: Date, maintenant: Date): boolean {
  if (c.annule || isoJour(jour) !== isoJour(maintenant)) return false
  const t = maintenant.getHours() * 60 + maintenant.getMinutes()
  return minutes(c.debut) <= t && t < minutes(c.fin)
}

/** Le nom court d'une semaine, pour tenir à côté des boutons sur un petit iPhone : « Cette semaine », « 14–18 déc. »,
 *  « 28 déc.–1 janv. » (du lundi au dernier jour affiché). */
export function semaineDite(lundiDeLaSemaine: Date, jours: number, aujourdhui = new Date(), cette = isoJour(lundiDeLaSemaine) === isoJour(lundi(aujourdhui))): string {
  if (cette) return 'Cette semaine'
  const fin = plusJours(lundiDeLaSemaine, jours - 1)
  const mois = (d: Date) => d.toLocaleDateString('fr-FR', { month: 'short' })
  return lundiDeLaSemaine.getMonth() === fin.getMonth()
    ? `${lundiDeLaSemaine.getDate()}–${fin.getDate()} ${mois(fin)}`
    : `${lundiDeLaSemaine.getDate()} ${mois(lundiDeLaSemaine)}–${fin.getDate()} ${mois(fin)}`
}

/** Le prochain jour de classe d'un enfant : aujourd'hui tant que sa journée n'est pas finie, sinon le suivant (trois semaines au plus : les vacances de Noël passées). */
export function prochainJourDecole(d: DonneesCours, memberId: string, maintenant: Date, vacances: Vacances[] = []): { jour: Date; creneaux: Creneau[] } | null {
  for (let n = 0; n < 22; n++) {
    const jour = plusJours(maintenant, n)
    if (vacancesDu(jour, vacances)) continue
    const creneaux = creneauxDuJour(d, memberId, jour)
    if (!creneaux.length) continue
    if (n === 0) {
      const fin = Math.max(...creneaux.map((c) => minutes(c.fin)))
      if (maintenant.getHours() * 60 + maintenant.getMinutes() >= fin) continue
    }
    return { jour, creneaux }
  }
  return null
}

/** Une journée type d'école primaire (le mercredi, souvent le matin seulement). */
export function journeeType(o: { jours: number[]; matin: boolean; cantine: boolean; apresMidi: boolean; garderie: boolean; sportJour: number | null; entree: string; sortie: string; /** en France */ mercrediCourt?: boolean }, memberId: string): CoursNouveau[] {
  const res: CoursNouveau[] = []
  const entree = hm(o.entree)
  const sortie = hm(o.sortie)
  for (const jour of o.jours) {
    const base = { member_id: memberId, jour, salle: null, semaine: 'toutes' as const }
    const sport = o.sportJour === jour
    if (o.matin) res.push({ ...base, debut: entree, fin: '11:30', titre: 'Classe du matin', preparatifs: [] })
    if (jour === 3 && o.mercrediCourt !== false) continue
    if (o.cantine) res.push({ ...base, debut: '11:30', fin: '13:30', titre: 'Cantine', preparatifs: [] })
    if (o.apresMidi) res.push({ ...base, debut: '13:30', fin: sortie, titre: sport ? 'Classe et sport' : 'Classe de l’après-midi', preparatifs: sport ? ['Baskets', 'Gourde'] : [] })
    if (o.garderie) res.push({ ...base, debut: sortie, fin: '18:00', titre: 'Garderie', preparatifs: [] })
  }
  return res.filter((c) => minutes(c.fin) > minutes(c.debut))
}

/** Ce qu'on a lu, rangé pour un enfant (les préparatifs habituels proposés). */
export const depuisLecture = (lus: CoursLu[], memberId: string): CoursNouveau[] =>
  lus.map((c) => ({ member_id: memberId, jour: c.jour, debut: hm(c.debut), fin: hm(c.fin), titre: c.titre, salle: c.salle || null, semaine: c.semaine, preparatifs: preparatifsSuggeres(c.titre) }))

/** Deux cours qui se chevauchent le même jour, la même semaine (un doublon à l'import). */
export function chevauche(a: Pick<Cours, 'jour' | 'debut' | 'fin' | 'semaine'>, b: Pick<Cours, 'jour' | 'debut' | 'fin' | 'semaine'>): boolean {
  if (a.jour !== b.jour) return false
  if (a.semaine !== 'toutes' && b.semaine !== 'toutes' && a.semaine !== b.semaine) return false
  return minutes(a.debut) < minutes(b.fin) && minutes(b.debut) < minutes(a.fin)
}

/** Ce que contient un QR code scanné dans « Relier Pronote » : le lien du calendrier (Pronote : « Export au format
 *  iCal »), ou pourquoi ce n'en est pas un. Le QR « de l'application » de Pronote (un jeton de connexion, en JSON) ou
 *  l'adresse du site lui-même ne partent jamais au serveur. */
export function lienDuQr(texte: string): { lien: string } | { erreur: 'appli' | 'pas-lien' } {
  const t = texte.trim()
  if (t.startsWith('{')) {
    try {
      const j = JSON.parse(t) as Record<string, unknown> | null
      if (j && typeof j === 'object' && ('jeton' in j || 'login' in j || 'url' in j)) return { erreur: 'appli' }
    } catch {
      /* pas du JSON */
    }
    return { erreur: 'pas-lien' }
  }
  if (!/^(webcals?|https?):\/\/\S+$/i.test(t) || t.length > 1000) return { erreur: 'pas-lien' }
  // le site de Pronote (« eleve.html », « mobile.parent.html ») : de quoi se connecter, pas le calendrier
  if (/\/pronote\/(mobile\.)?[a-z.]*\.html(?:[?#]|$)/i.test(t)) return { erreur: 'appli' }
  return { lien: t }
}
