// Tout l'agenda dans un fichier (Elisa, 26 déc. : « on peut pas exporter les agendas », le reproche fait à TimeTree) : le format .ics,
// que lisent Apple, Google et Outlook. Seulement ce que je vois dans Nidoo. Rien ne part sur un serveur : le fichier se fait sur le
// téléphone.
//
// Les heures sont écrites à l'heure d'ici (ce qui revient : à celle de là où on l'a noté), avec les règles de l'heure d'été : écrit en
// temps universel, le judo de 18 h passait à 19 h en avril. Et sans rappel : cent événements d'un coup, ce serait cent sonneries.
import { titreCalendrier } from './calendrierMots'
import { categorieDe } from './categories'
import { decalage, horlogeDe, lireA } from './fuseau'
import { lieuUneLigne } from './lieuEvenement'
import type { FamEvent, Member } from './types'
import { finDe, nextOccurrence, repeteDe } from './util'

const deux = (n: number) => String(n).padStart(2, '0')
const jourIcs = (d: Date) => `${d.getFullYear()}${deux(d.getMonth() + 1)}${deux(d.getDate())}`
export const heureIci = (d: Date) => `${jourIcs(d)}T${deux(d.getHours())}${deux(d.getMinutes())}00`
const heureUtc = (d: Date) => `${d.getUTCFullYear()}${deux(d.getUTCMonth() + 1)}${deux(d.getUTCDate())}T${deux(d.getUTCHours())}${deux(d.getUTCMinutes())}00Z`
const texte = (s: string) => s.replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\r?\n/g, '\\n')
const JOURS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA']

export const fuseauIci = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Paris'
/** « +01:00 » dans ce format : +0100 */
const signe = (m: number) => { const a = Math.abs(m); return `${m < 0 ? '-' : '+'}${deux(Math.floor(a / 60))}${deux(a % 60)}` }
const JOUR = 86_400_000
type Saut = { t: number; avant: number; apres: number }

/** Les changements d'heure d'un fuseau, cette année-là : l'instant, et le décalage d'avant et d'après (en minutes). */
function sauts(zone: string, annee: number): Saut[] {
  const l: Saut[] = [], a = (t: number) => decalage(zone, new Date(t)) ?? 0
  for (let t = Date.UTC(annee, 0, 1), v = a(t); t < Date.UTC(annee + 1, 0, 1); t += JOUR) {
    const n = a(t + JOUR)
    if (n === v) continue
    let [x, y] = [t, t + JOUR]
    while (y - x > 60_000) { const m = Math.floor((x + y) / 120_000) * 60_000; if (m <= x) break; if (a(m) === v) x = m; else y = m }
    l.push({ t: y, avant: v, apres: n })
    v = n
  }
  return l
}
/** « Le dernier dimanche de mars, à 2 h » : ce que dit un changement d'heure, sur la montre qu'on va changer. */
function regleDe(s: Saut) {
  const m = new Date(s.t + s.avant * 60_000), mois = m.getUTCMonth(), jour = m.getUTCDate(), fin = new Date(Date.UTC(m.getUTCFullYear(), mois + 1, 0)).getUTCDate()
  return { mois, sem: m.getUTCDay(), rang: jour + 7 > fin ? -1 : Math.ceil(jour / 7), h: m.getUTCHours(), min: m.getUTCMinutes(), avant: s.avant, apres: s.apres }
}
const nomSaut = (s: { avant: number; apres: number }) => (s.apres > s.avant ? 'DAYLIGHT' : 'STANDARD')

/** Les règles de l'heure d'un fuseau, dites au calendrier qui lira le fichier. La même règle tous les ans (la France, les États-Unis) : une
 *  ligne pour l'été, une pour l'hiver. Sinon (le Maroc et son ramadan, le Chili, l'Égypte) : chaque changement à sa date, pour les
 *  années qui viennent (l'audit du 28 déc.). */
export function reglesFuseau(annee = new Date().getFullYear(), nom = fuseauIci(), jusqua = annee + 5): string[] {
  const l = ['BEGIN:VTIMEZONE', `TZID:${nom}`], ans = Array.from({ length: jusqua - annee + 1 }, (_, n) => sauts(nom, annee + n)), cette = ans[0].map(regleDe)
  const fixe = (o: number) => ['BEGIN:STANDARD', 'DTSTART:19700101T000000', `TZOFFSETFROM:${signe(o)}`, `TZOFFSETTO:${signe(o)}`, 'END:STANDARD']
  if (ans.every((x) => !x.length)) return [...l, ...fixe(decalage(nom, new Date(Date.UTC(annee, 0, 1))) ?? 0), 'END:VTIMEZONE']
  if (cette.length === 2 && ans.every((x) => JSON.stringify(x.map(regleDe)) === JSON.stringify(cette))) {
    for (const r of cette) {
      // la même règle en 1970 : d'où elle part
      const dernier = new Date(Date.UTC(1970, r.mois + 1, 0)), premier = new Date(Date.UTC(1970, r.mois, 1))
      const j70 = r.rang < 0 ? dernier.getUTCDate() - ((dernier.getUTCDay() - r.sem + 7) % 7) : 1 + ((r.sem - premier.getUTCDay() + 7) % 7) + (r.rang - 1) * 7
      l.push(`BEGIN:${nomSaut(r)}`, `DTSTART:1970${deux(r.mois + 1)}${deux(j70)}T${deux(r.h)}${deux(r.min)}00`, `RRULE:FREQ=YEARLY;BYMONTH=${r.mois + 1};BYDAY=${r.rang}${JOURS[r.sem]}`, `TZOFFSETFROM:${signe(r.avant)}`, `TZOFFSETTO:${signe(r.apres)}`, `END:${nomSaut(r)}`)
    }
    return [...l, 'END:VTIMEZONE']
  }
  const tous = ans.flat()
  l.push(...fixe(tous[0].avant))
  for (const s of tous) {
    const m = new Date(s.t + s.avant * 60_000)
    l.push(`BEGIN:${nomSaut(s)}`, `DTSTART:${m.getUTCFullYear()}${deux(m.getUTCMonth() + 1)}${deux(m.getUTCDate())}T${deux(m.getUTCHours())}${deux(m.getUTCMinutes())}00`, `TZOFFSETFROM:${signe(s.avant)}`, `TZOFFSETTO:${signe(s.apres)}`, `END:${nomSaut(s)}`)
  }
  return [...l, 'END:VTIMEZONE']
}
/** L'heure où compter ce qui revient : celle de là où on l'a noté (le judo de 14 h à Paris, exporté de Tokyo, reste à 14 h à Paris). */
export const fuseauExport = (e: FamEvent): string => (repeteDe(e) && !e.all_day ? horlogeDe(e.fuseau) : null) ?? fuseauIci()

/** Le rythme, comme Nidoo le compte : le 31 de chaque mois tombe le dernier jour des mois plus courts, le 29 février le 28. */
export function regleIcs(e: FamEvent, zone = fuseauExport(e)): string | null {
  const r = repeteDe(e), la = lireA(new Date(e.starts_at), zone), j = la.getDate()
  if (!r) return null
  if (r === 'jour') return 'FREQ=DAILY'
  if (r === 'semaine') return 'FREQ=WEEKLY'
  if (r === '2semaines') return 'FREQ=WEEKLY;INTERVAL=2'
  const fin = j > 28 ? Array.from({ length: j - 27 }, (_, i) => 28 + i).join(',') : ''
  if (r === 'mois') return fin ? `FREQ=MONTHLY;BYMONTHDAY=${fin};BYSETPOS=-1` : 'FREQ=MONTHLY'
  return j === 29 && la.getMonth() === 1 ? 'FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=28,29;BYSETPOS=-1' : 'FREQ=YEARLY'
}

/** Une ligne de plus de 75 octets se replie (la règle du format : Outlook y tient). */
function plier(l: string): string {
  const t = new TextEncoder()
  let sortie = '', n = 0
  for (const c of l) {
    const p = t.encode(c).length
    if (n + p > 74) { sortie += '\r\n '; n = 1 }
    sortie += c
    n += p
  }
  return sortie
}

type Options = { membres?: Pick<Member, 'id' | 'display_name'>[]; /** seulement ce qui vient (sinon tout, passé compris) */ aVenir?: boolean; /** ceux qui viennent déjà du calendrier de ce téléphone */ sauf?: ReadonlySet<string>; maintenant?: Date; /** ce que Nidoo écrit lui-même (« Anniversaire de Léa », « Avec Tom »), dans la langue de l'appli ; sinon en français */ dire?: (t: string) => string }

/** « Visio : https://… » : le mot se traduit, l'adresse jamais. */
export const visioDite = (url: string, dire: (t: string) => string) => { const m = dire('Visio'); return m === 'Visio' ? `Visio : ${url}` : `${m}: ${url}` }

/** Les événements à mettre dans le fichier. */
export function aExporter(events: readonly FamEvent[], { aVenir, sauf, maintenant = new Date() }: Options = {}): FamEvent[] {
  const jour = new Date(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate())
  return events
    .filter((e) => !sauf?.has(e.id) && (!aVenir || finDe(e, nextOccurrence(e, false, maintenant)) >= jour))
    .sort((a, b) => +new Date(a.starts_at) - +new Date(b.starts_at))
}

export function agendaIcs(events: readonly FamEvent[], o: Options & { nom?: string } = {}): string {
  const maintenant = o.maintenant ?? new Date(), tz = fuseauIci(), dire = o.dire ?? ((t: string) => t)
  const aMettre = aExporter(events, o), an = maintenant.getFullYear(), zones = new Map([[tz, an]])
  // les règles partent du plus vieux rendez-vous écrit à cette heure-là (dix ans au plus)
  for (const e of aMettre) if (!e.all_day) { const z = fuseauExport(e); zones.set(z, Math.max(an - 10, Math.min(zones.get(z) ?? an, o.aVenir ? an : new Date(e.starts_at).getFullYear()))) }
  const l = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//NIDOO//Agenda de la famille//FR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', `X-WR-CALNAME:${texte(o.nom ?? 'Nidoo')}`, `X-WR-TIMEZONE:${tz}`, ...[...zones].flatMap(([z, depuis]) => reglesFuseau(depuis, z, an + 5))]
  for (const e of aMettre) {
    const r = repeteDe(e), debut = r && o.aVenir ? nextOccurrence(e, false, maintenant) : new Date(e.starts_at)
    l.push('BEGIN:VEVENT', `UID:${e.id}@nidoo`, `DTSTAMP:${heureUtc(maintenant)}`)
    if (e.all_day) {
      const fin = finDe(e, debut)
      fin.setDate(fin.getDate() + 1) // la fin d'une journée entière est exclue
      l.push(`DTSTART;VALUE=DATE:${jourIcs(debut)}`, `DTEND;VALUE=DATE:${jourIcs(fin)}`)
    } else {
      const plusieurs = e.ends_on && finDe(e, debut) > debut ? finDe(e, debut) : null
      const fin = plusieurs ? new Date(plusieurs.getFullYear(), plusieurs.getMonth(), plusieurs.getDate(), 23, 59) : new Date(debut.getTime() + 3_600_000)
      const z = fuseauExport(e)
      l.push(`DTSTART;TZID=${z}:${heureIci(lireA(debut, z))}`, `DTEND;TZID=${z}:${heureIci(lireA(fin, z))}`)
    }
    const regle = regleIcs(e)
    if (regle) l.push(`RRULE:${regle}`)
    l.push(`SUMMARY:${texte(dire(titreCalendrier(e)))}`, `CATEGORIES:${texte(dire(categorieDe(e.kind).label))}`, /* (pour son image, sur la page agenda.html) */ `X-NIDOO-GENRE:${e.kind}`)
    if (e.lieu) l.push(`LOCATION:${texte(lieuUneLigne(e.lieu))}`)
    if (e.visio) l.push(`URL:${e.visio}`)
    const avec = (e.members ?? []).map((id) => o.membres?.find((m) => m.id === id)?.display_name).filter((x): x is string => !!x)
    const notes = [avec.length ? dire(`Avec ${avec.length > 1 ? `${avec.slice(0, -1).join(', ')} et ${avec[avec.length - 1]}` : avec[0]}`) : '', e.visio ? visioDite(e.visio, dire) : '', e.description ?? ''].filter(Boolean).join('\n\n')
    if (notes) l.push(`DESCRIPTION:${texte(notes)}`)
    l.push('END:VEVENT')
  }
  l.push('END:VCALENDAR')
  return l.map(plier).join('\r\n') + '\r\n'
}

const nomSur = (s: string) => s.replace(/[^\p{L}\p{N} ._-]+/gu, ' ').replace(/\s+/g, ' ').trim()
export const fichierAgenda = (events: readonly FamEvent[], o: Options & { nom?: string } = {}) =>
  new File([agendaIcs(events, o)], `Agenda ${nomSur(o.nom ?? 'Nidoo')}.ics`, { type: 'text/calendar' })

// ───────── Vers le calendrier de l'iPhone ─────────
// iOS n'ouvre plus un .ics rangé dans Fichiers : seul Safari propose « Tout ajouter ». L'agenda y part après le # de l'adresse
// (il ne va sur aucun serveur), compressé pour que l'adresse reste courte. La page agenda.html le montre avant de l'ajouter.

async function compresser(s: string): Promise<string> {
  const brut = new TextEncoder().encode(s)
  let octets = brut
  if (typeof CompressionStream === 'function') octets = new Uint8Array(await new Response(new Blob([brut]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer())
  let bin = ''
  for (let i = 0; i < octets.length; i += 0x8000) bin += String.fromCharCode(...octets.subarray(i, i + 0x8000))
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
/** La langue de la page, dans son adresse (public/pages-langues.js) ; rien : en français. */
export const pageEn = (langue?: string) => (langue && langue !== 'fr' ? `?l=${langue}` : '')
/** Au-delà, l'adresse serait trop longue pour Safari : on garde ce qui vient en premier. */
const ADRESSE_MAX = 60_000
export async function pageAgenda(base: string, events: readonly FamEvent[], o: Options & { nom?: string; /** celle de l'appli : la page la parle aussi */ langue?: string } = {}): Promise<{ url: string; nombre: number; reste: number }> {
  const tous = aExporter(events, { ...o, aVenir: true }).sort((a, b) => +nextOccurrence(a, false, o.maintenant) - +nextOccurrence(b, false, o.maintenant))
  for (let n = tous.length; ; n = Math.floor(n * 0.7)) {
    const d = await compresser(agendaIcs(tous.slice(0, n), { ...o, aVenir: true }))
    if (d.length < ADRESSE_MAX || n < 2) return { url: `${base}agenda.html${pageEn(o.langue)}#${d}`, nombre: n, reste: tous.length - n }
  }
}
