// Lire un calendrier iCal (RFC 5545) d'emploi du temps, d'où qu'il vienne : Pronote, ÉcoleDirecte, Skolengo, mais aussi WebUntis, ManageBac,
// Canvas, Moodle, Google Agenda ou Outlook (Elisa, 28 déc. : « un moteur universel, plutôt qu'un connecteur par pays »). Rien que du texte,
// sans Deno : testé à part (tests/ical.test.mjs, tests/icalMonde.test.mjs).
import { fuseauDit, fuseauxDuFichier, valide } from './fuseaux.ts'
import { annuleDit, genreDe, type Genre } from './genres.ts'
import { joursRepetes, type Jour } from './recurrence.ts'

export type SeanceLue = {
  uid: string; debut: string; fin: string; titre: string; salle: string | null; annule: boolean; motif: string | null
  /** ce que c'est (genres.ts) */ genre: Genre
  /** toute la journée : `debut` et `fin` disent le premier et le dernier jour, à midi en temps universel (la même date partout) */ journee: boolean
  /** l'heure de l'école : 8 h 30 à Paris se lit 8 h 30, même de Bangkok */ fuseau: string
}

/** Les lignes repliées (une longue ligne continue sur la suivante, qui commence par une espace) sont recollées. */
function deplier(brut: string): string[] {
  return brut.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').replace(/\n[ \t]/g, '').split('\n')
}

function decoder(s: string): string {
  return s.replace(/\\n/gi, ' ').replace(/\\,/g, ',').replace(/\\;/g, ';').replace(/\\\\/g, '\\').replace(/\s+/g, ' ').trim()
}

// (un par fuseau : en refaire un à chaque cours prenait plusieurs secondes sur un gros calendrier)
const formats = new Map<string, Intl.DateTimeFormat>()
const formatDe = (fuseau: string) => {
  let f = formats.get(fuseau)
  if (!f) formats.set(fuseau, (f = new Intl.DateTimeFormat('en-US', { timeZone: fuseau, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' })))
  return f
}
/** Le décalage d'un fuseau à un instant, en millisecondes (Paris : +1 h l'hiver, +2 h l'été). */
function decalage(t: number, fuseau: string): number {
  const p = formatDe(fuseau).formatToParts(new Date(t))
  const v = (k: string) => Number(p.find((x) => x.type === k)?.value ?? 0)
  return Date.UTC(v('year'), v('month') - 1, v('day'), v('hour'), v('minute'), v('second')) - t
}

/** Une heure murale d'un fuseau en instant (l'heure du changement d'heure comprise). */
export function versInstant(y: number, mo: number, d: number, h: number, mi: number, s: number, fuseau = 'Europe/Paris'): Date {
  const naif = Date.UTC(y, mo - 1, d, h, mi, s)
  let t = naif - decalage(naif, fuseau)
  const d2 = decalage(t, fuseau)
  if (naif - d2 !== t) t = naif - d2
  return new Date(t)
}

type Mur = { a: number; m: number; j: number; h: number; mi: number; s: number }
type Valeur = { v: string; p: Record<string, string> }
const lireMur = (v: string): (Mur & { z: boolean; jour: boolean }) | null => {
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z?))?$/.exec(v.trim())
  if (!m) return null
  const [a, mo, j, h, mi, s] = [m[1], m[2], m[3], m[4] ?? '0', m[5] ?? '0', m[6] ?? '0'].map(Number)
  return mo < 1 || mo > 12 || j < 1 || j > 31 || h > 24 || mi > 59 ? null : { a, m: mo, j, h, mi, s, z: m[7] === 'Z', jour: m[4] === undefined }
}

/** « 20261214T083000 » (à l'heure du TZID, sinon de `defaut`), « 20261214T073000Z » (UTC) ; un jour entier : null. */
export function lireDate(valeur: string, params: Record<string, string>, defaut = 'Europe/Paris', propres?: ReadonlyMap<string, string>): Date | null {
  const x = lireMur(valeur)
  if (!x || x.jour) return null
  if (x.z) return new Date(Date.UTC(x.a, x.m - 1, x.j, x.h, x.mi, x.s))
  return versInstant(x.a, x.m, x.j, x.h, x.mi, x.s, fuseauDit(params.TZID, propres) ?? defaut)
}
/** L'heure de la montre, dans un fuseau, à un instant. */
function mur(t: number, fuseau: string): Mur {
  const d = new Date(t + decalage(t, fuseau))
  return { a: d.getUTCFullYear(), m: d.getUTCMonth() + 1, j: d.getUTCDate(), h: d.getUTCHours(), mi: d.getUTCMinutes(), s: d.getUTCSeconds() }
}

const ANNULE = /\b(annul[ée]e?s?|prof\.?\s*absent|absence\s+(du\s+)?prof(esseur)?|cours\s+supprim[ée]|exceptionnellement\s+supprim)/i
// Ce que Pronote met devant la matière (« Absente : LATIN - DUPAS M. », « DISPENSE - Présence Facultative : ÉPS ») et qui
// n'est pas un cours annulé : l'élève absente, dispensée, une sortie… (lu sur la démo d'Index Éducation, PRONOTE 2026.2)
const STATUT = /^(cours\s+)?(absente?|dispensée?|dispense|pr[ée]sence\s+facultative|sortie\s+p[ée]dagogique|exceptionnel|modifi[ée]e?|maintenu|changement\s+de\s+salle|d[ée]plac[ée]e?|remplacement)$/i

/** « MATHEMATIQUES » devient « Mathematiques », « ANGLAIS LV1 » « Anglais LV1 » ; « Histoire-Géo » reste tel quel. */
function propre(t: string): string {
  const s = t.replace(/\s+/g, ' ').trim()
  if (s.length > 3 && s === s.toUpperCase() && /[A-Z]/.test(s)) return (s.charAt(0) + s.slice(1).toLowerCase()).split(' ').map((m) => (/\d/.test(m) ? m.toUpperCase() : m)).join(' ')
  return s
}

/** « P1D », « PT1H30M », « P1W » → millisecondes */
function duree(t: string): number {
  const m = /^\+?P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(t.trim())
  return m ? ((Number(m[1] ?? 0) * 7 + Number(m[2] ?? 0)) * 86400 + Number(m[3] ?? 0) * 3600 + Number(m[4] ?? 0) * 60 + Number(m[5] ?? 0)) * 1000 : 0
}
const JOUR = 86400000
const jourUtc = (d: Jour) => Date.UTC(d.a, d.m - 1, d.j)
const jourDuTemps = (t: number): Jour => { const d = new Date(t); return { a: d.getUTCFullYear(), m: d.getUTCMonth() + 1, j: d.getUTCDate() } }
/** « MATHEMATIQUES - M. DUPONT », « Matière : ANGLAIS » : la façon de Pronote et de ses cousins ; les autres gardent leur texte entier. */
const A_LA_PRONOTE = /\s[-–]\s*(?:M\.|Mme|Mlle|MM\.)\s?\S|\s[-–]\s\p{Lu}{2,}\s\p{Lu}\.|^(?:absente?|dispens[ée]e?|cours annul[ée])/iu
const MAX_JOURS = 45

type Evt = { props: Record<string, Valeur>; exclus: Valeur[]; ajouts: Valeur[] }
type Options = { max?: number; /** l'heure de la maison : pour un calendrier qui ne dit pas la sienne */ fuseau?: string | null }

/** Ce qu'il y a dans un calendrier, entre deux instants : les cours (avec une heure) et les journées entières ; au plus `max`, dans l'ordre. */
export function lireCalendrier(brut: string, depuis: Date, jusqua: Date, options: number | Options = {}): SeanceLue[] {
  const { max = 1500, fuseau = null } = typeof options === 'number' ? { max: options } : options
  const lignes = deplier(brut), propres = fuseauxDuFichier(lignes)
  const dit = lignes.find((l) => /^X-WR-TIMEZONE[:;]/i.test(l))
  const defaut = (dit && fuseauDit(dit.slice(dit.indexOf(':') + 1), propres)) || (propres.size === 1 ? [...propres.values()][0] : null) || valide(fuseau) || 'Europe/Paris'
  const source = sourceDuCalendrier(brut), francais = !!source && FRANCAISES.has(source)
  const evts: Evt[] = []
  let ev: Evt | null = null
  // un rappel (VALARM) dans un cours a aussi sa DESCRIPTION, parfois son UID (Google, iCloud) : on le saute
  let imbrique = 0
  for (const brute of lignes) {
    const ligne = brute.trimEnd()
    if (ev && imbrique) {
      if (/^BEGIN:/i.test(ligne)) imbrique++
      else if (/^END:/i.test(ligne)) imbrique--
      continue
    }
    if (ligne === 'BEGIN:VEVENT') ev = { props: {}, exclus: [], ajouts: [] }
    else if (ev && /^BEGIN:/i.test(ligne)) imbrique = 1
    else if (ligne === 'END:VEVENT') (ev && evts.push(ev), ev = null)
    else if (ev) {
      // (un « : » dans un réglage entre guillemets, « TZID="(UTC+01:00) Paris" », ne compte pas)
      const i = ligne.search(/:(?=(?:[^"]*"[^"]*")*[^"]*$)/)
      if (i <= 0) continue
      const [nom, ...ps] = ligne.slice(0, i).split(';')
      const p: Record<string, string> = {}
      for (const x of ps) {
        const j = x.indexOf('=')
        if (j > 0) p[x.slice(0, j).toUpperCase()] = x.slice(j + 1)
      }
      const cle = nom.toUpperCase(), val = { v: ligne.slice(i + 1), p }
      if (cle === 'EXDATE' || cle === 'RDATE') for (const v of val.v.split(',')) (cle === 'EXDATE' ? ev.exclus : ev.ajouts).push({ v, p })
      else ev.props[cle] = val
    }
  }

  // une fois déplacée ou annulée dans une série (RECURRENCE-ID) : elle remplace celle que la règle donnait
  const instant = (x: Valeur) => { const m = lireMur(x.v); return !m ? NaN : m.jour ? jourUtc(m) : lireDate(x.v, x.p, defaut, propres)!.getTime() }
  const remplaces = new Map<string, Set<number>>()
  for (const { props: g } of evts) if (g['RECURRENCE-ID'] && g.UID) {
    const cle = g.UID.v.trim(), l = remplaces.get(cle) ?? new Set<number>()
    remplaces.set(cle, l.add(instant(g['RECURRENCE-ID'])))
  }

  const res: SeanceLue[] = []
  for (const { props: g, exclus, ajouts } of evts) {
    const d = g.DTSTART && lireMur(g.DTSTART.v)
    if (!d || !g.UID) continue
    const zone = d.z ? defaut : fuseauDit(g.DTSTART.p.TZID, propres) ?? defaut
    const debut = instant(g.DTSTART), f = g.DTEND ? instant(g.DTEND) : g.DURATION ? debut + duree(g.DURATION.v) : d.jour ? debut + JOUR : debut
    const long = Math.max(0, (Number.isFinite(f) ? f : debut) - debut)
    // plus de douze heures d'affilée, ou une échéance sans durée (« à rendre pour 23 h 59 ») : une journée, pas un cours
    const journee = d.jour || long > 12 * 3600000 || long === 0

    const resume = decoder(g.SUMMARY?.v ?? '') || 'Cours', desc = decoder(g.DESCRIPTION?.v ?? '')
    // Pronote range le statut dans CATEGORIES : « Cours - Cours annulé », « Cours - Prof. absent »
    const categories = decoder(g.CATEGORIES?.v ?? ''), statut = (g.STATUS?.v ?? '').trim().toUpperCase()
    const motifTexte = ANNULE.exec(resume) ?? ANNULE.exec(categories) ?? ANNULE.exec(desc)
    const annule = statut === 'CANCELLED' || !!motifTexte || annuleDit(resume) || annuleDit(categories)
    // la matière : « Matière : ANGLAIS LV1 » dans la description de Pronote ; sinon le résumé (« Cours annulé - MATHEMATIQUES - M. DUPONT »,
    // « Absente : LATIN - DUPAS M. »), sans le statut ni le professeur. Ailleurs, le texte de l'école, tel qu'elle l'a écrit.
    const ligneMatiere = (g.DESCRIPTION?.v ?? '').split(/\\n/i).map(decoder).map((l) => /^mati[èe]re\s*:\s*(.+)$/i.exec(l)?.[1]).find(Boolean)
    const pronote = francais || !!ligneMatiere || A_LA_PRONOTE.test(resume)
    const morceaux = resume.split(/\s+[-–]\s+|\s*:\s+/).map((x) => x.trim()).filter(Boolean)
    const matiere = pronote && !journee ? ligneMatiere ?? morceaux.find((x) => !ANNULE.test(x) && !STATUT.test(x)) ?? morceaux[0] ?? 'Cours' : resume
    const titre = (pronote ? propre(matiere).slice(0, 60) : matiere.slice(0, 80).trim()) || 'Cours'
    const url = `${g.URL?.v ?? ''} ${g.UID.v}`
    const genre: Genre = /assignment|\/mod\/assign|homework/i.test(url) ? 'devoir' : genreDe(`${resume} ${categories}`, journee)

    const poser = (t: number) => {
      const fin = t + long
      let a = t, b = fin
      if (journee) {
        // les jours, à l'heure de l'école ; la fin d'une journée entière est exclue
        const un = d.jour ? jourDuTemps(t) : mur(t, zone), der = d.jour ? jourDuTemps(Math.max(t, fin - JOUR)) : mur(Math.max(t, fin - 1), zone)
        a = jourUtc(un) + JOUR / 2
        b = Math.max(a, jourUtc(der) + JOUR / 2)
      }
      // (une journée d'aujourd'hui compte jusqu'au soir)
      if (a >= jusqua.getTime() || (journee ? b + JOUR / 2 : b) <= depuis.getTime() || (journee && b - a > 200 * JOUR)) return
      res.push({
        uid: g.UID.v.trim().slice(0, 200), debut: new Date(a).toISOString(), fin: new Date(b).toISOString(), titre,
        salle: g.LOCATION ? decoder(g.LOCATION.v).slice(0, 40) || null : null,
        annule, motif: annule ? (/prof/i.test(motifTexte?.[0] ?? '') ? 'Prof absent' : 'Annulé') : null, genre, journee, fuseau: zone,
      })
    }

    if (!g.RRULE && !ajouts.length) { poser(debut); continue }
    const sauf = new Set(exclus.map(instant)), autres = g['RECURRENCE-ID'] ? undefined : remplaces.get(g.UID.v.trim())
    // (« EXDATE:20261214 », sans heure, pour un cours à 9 h : ce jour-là)
    const saufJours = new Set(exclus.filter((x) => lireMur(x.v)?.jour).map((x) => x.v.trim()))
    const aLHeure = (j: Jour) => (d.jour ? jourUtc(j) : versInstant(j.a, j.m, j.j, depart.h, depart.mi, depart.s, zone).getTime())
    const depart: Mur = d.z ? mur(debut, zone) : d
    const vus = new Set<number>()
    const garder = (t: number) => {
      const j = d.jour ? jourDuTemps(t) : mur(t, zone)
      if (Number.isNaN(t) || vus.has(t) || sauf.has(t) || autres?.has(t) || saufJours.has(`${j.a}${String(j.m).padStart(2, '0')}${String(j.j).padStart(2, '0')}`)) return
      vus.add(t)
      poser(t)
    }
    if (g.RRULE) {
      const jusque = /UNTIL=([^;]+)/i.exec(g.RRULE.v)?.[1], u = jusque ? lireMur(jusque) : null
      const limite = u ? (u.jour ? jourUtc(u) + JOUR - 1 : lireDate(jusque!, g.DTSTART.p, defaut, propres)!.getTime()) : Infinity
      const avant = new Date(depuis.getTime() - Math.min(long, MAX_JOURS * JOUR) - JOUR), apres = new Date(jusqua.getTime() + JOUR)
      // (« jusqu'au 18 décembre » : ce jour-là compte encore)
      for (const j of joursRepetes(g.RRULE.v, depart, jourDuTemps(avant.getTime()), jourDuTemps(apres.getTime()), (x) => (u?.jour ? jourUtc(x) : aLHeure(x)) > limite)) garder(aLHeure(j))
    } else garder(debut)
    for (const x of ajouts) garder(instant(x))
  }
  return res.sort((a, b) => a.debut.localeCompare(b.debut)).slice(0, max)
}

/** D'où vient un calendrier : ce que dit son adresse, puis ce qu'il dit de lui (PRODID, X-WR-CALNAME) ; null si on ne sait pas. */
const SOURCES: [RegExp, string][] = [
  [/index.?education|pronote|hyperplanning/i, 'Pronote'], [/ecole.?directe|aplim/i, 'ÉcoleDirecte'], [/skolengo|kdecole/i, 'Skolengo'],
  [/webuntis|untis/i, 'WebUntis'], [/schulmanager/i, 'Schulmanager'], [/iserv/i, 'IServ'], [/managebac|faria/i, 'ManageBac'], [/schoology/i, 'Schoology'], [/instructure|\bcanvas\b/i, 'Canvas'],
  [/powerschool/i, 'PowerSchool'], [/parentsquare/i, 'ParentSquare'], [/veracross/i, 'Veracross'], [/finalsite/i, 'Finalsite'], [/blackbaud|myschoolapp/i, 'Blackbaud'], [/itslearning/i, 'itslearning'],
  [/brightspace|desire2learn|\bd2l\b/i, 'Brightspace'], [/moodle/i, 'Moodle'], [/\btoddle/i, 'Toddle'], [/compass(?:.education|\.school)/i, 'Compass'], [/smartschool/i, 'Smartschool'], [/\barbor\b/i, 'Arbor'],
  [/calendar\.google|google inc|google calendar/i, 'Google Agenda'], [/outlook|office365|microsoft/i, 'Outlook'], [/icloud|apple inc|mac os x|\bios\b/i, 'Calendrier Apple'],
]
const FRANCAISES = new Set(['Pronote', 'ÉcoleDirecte', 'Skolengo'])
export function sourceDuCalendrier(brut: string, url = ''): string | null {
  const tete = deplier(brut.slice(0, 4000)).filter((l) => /^(PRODID|X-WR-CALNAME)[:;]/i.test(l)).join(' ')
  let site = ''
  try { site = url ? new URL(url).hostname : '' } catch { /* pas une adresse */ }
  // (un fichier téléchargé d'une école, puis passé par l'agenda d'Apple, reste celui de l'école)
  for (const t of [site, tete]) { const s = t && SOURCES.find(([r]) => r.test(t)); if (s) return s[1] }
  return null
}

/** Un lien collé : webcal:// devient https:// ; seulement un vrai nom de site (pas une adresse IP ni le réseau local). */
export function lienValide(brut: string): string | null {
  let s = brut.trim()
  if (!s || s.length > 1000) return null
  s = s.replace(/^webcals?:\/\//i, 'https://').replace(/^http:\/\//i, 'https://')
  let u: URL
  try {
    u = new URL(s)
  } catch {
    return null
  }
  if (u.protocol !== 'https:' || u.username || u.password || (u.port && u.port !== '443')) return null
  const h = u.hostname.toLowerCase()
  if (!h.includes('.') || /^[\d.]+$/.test(h) || h.includes(':') || h.startsWith('[')) return null
  if (/(^|\.)(localhost|local|internal|lan|home|arpa)$/.test(h)) return null
  return u.toString()
}
