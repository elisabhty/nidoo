// Tout l'agenda dans un fichier (Elisa, 26 déc. : « on peut pas exporter les agendas », le reproche fait à TimeTree) : le format .ics,
// que lisent Apple, Google et Outlook. Seulement ce que je vois dans Nidoo. Rien ne part sur un serveur : le fichier se fait sur le
// téléphone.
//
// Les heures sont écrites à l'heure d'ici, avec les règles de l'heure d'été : écrit en temps universel, le judo de 18 h passait à
// 19 h en avril. Et sans rappel : cent événements d'un coup, ce serait cent sonneries.
import { titreCalendrier } from './calendrierMots'
import { categorieDe } from './categories'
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
const decalage = (d: Date) => { const m = -d.getTimezoneOffset(), a = Math.abs(m); return `${m < 0 ? '-' : '+'}${deux(Math.floor(a / 60))}${deux(a % 60)}` }

/** Les règles de l'heure d'ici (heure d'été, heure d'hiver), d'après cette année : « le dernier dimanche de mars, à 2 h ». */
export function reglesFuseau(annee = new Date().getFullYear(), nom = fuseauIci()): string[] {
  const l = ['BEGIN:VTIMEZONE', `TZID:${nom}`], sauts: { avant: Date; apres: Date }[] = []
  for (let d = new Date(annee, 0, 1, 12); d.getFullYear() === annee; d = new Date(annee, d.getMonth(), d.getDate() + 1, 12)) {
    const n = new Date(annee, d.getMonth(), d.getDate() + 1, 12)
    if (n.getTimezoneOffset() === d.getTimezoneOffset()) continue
    let [a, b] = [d.getTime(), n.getTime()]
    while (b - a > 60_000) { const m = Math.floor((a + b) / 120_000) * 60_000; if (m <= a) break; if (new Date(m).getTimezoneOffset() === d.getTimezoneOffset()) a = m; else b = m }
    sauts.push({ avant: new Date(a), apres: new Date(b) })
  }
  if (sauts.length !== 2) {
    const o = decalage(new Date(annee, 0, 1))
    return [...l, 'BEGIN:STANDARD', 'DTSTART:19700101T000000', `TZOFFSETFROM:${o}`, `TZOFFSETTO:${o}`, 'END:STANDARD', 'END:VTIMEZONE']
  }
  for (const { avant, apres } of sauts) {
    // l'heure de la montre à l'instant du saut, avant qu'on la change
    const montre = new Date(avant.getTime() + 60_000 - avant.getTimezoneOffset() * 60_000)
    const [mois, jour, sem] = [montre.getUTCMonth(), montre.getUTCDate(), montre.getUTCDay()], fin = new Date(Date.UTC(annee, mois + 1, 0)).getUTCDate()
    const rang = jour + 7 > fin ? -1 : Math.ceil(jour / 7)
    // la même règle en 1970 : d'où elle part
    const dernier = new Date(Date.UTC(1970, mois + 1, 0)), premier = new Date(Date.UTC(1970, mois, 1))
    const j70 = rang < 0 ? dernier.getUTCDate() - ((dernier.getUTCDay() - sem + 7) % 7) : 1 + ((sem - premier.getUTCDay() + 7) % 7) + (rang - 1) * 7
    const ete = apres.getTimezoneOffset() < avant.getTimezoneOffset() ? 'DAYLIGHT' : 'STANDARD'
    l.push(`BEGIN:${ete}`, `DTSTART:1970${deux(mois + 1)}${deux(j70)}T${deux(montre.getUTCHours())}${deux(montre.getUTCMinutes())}00`, `RRULE:FREQ=YEARLY;BYMONTH=${mois + 1};BYDAY=${rang}${JOURS[sem]}`, `TZOFFSETFROM:${decalage(avant)}`, `TZOFFSETTO:${decalage(apres)}`, `END:${ete}`)
  }
  return [...l, 'END:VTIMEZONE']
}

/** Le rythme, comme Nidoo le compte : le 31 de chaque mois tombe le dernier jour des mois plus courts, le 29 février le 28. */
export function regleIcs(e: FamEvent): string | null {
  const r = repeteDe(e), j = new Date(e.starts_at).getDate()
  if (!r) return null
  if (r === 'jour') return 'FREQ=DAILY'
  if (r === 'semaine') return 'FREQ=WEEKLY'
  if (r === '2semaines') return 'FREQ=WEEKLY;INTERVAL=2'
  const fin = j > 28 ? Array.from({ length: j - 27 }, (_, i) => 28 + i).join(',') : ''
  if (r === 'mois') return fin ? `FREQ=MONTHLY;BYMONTHDAY=${fin};BYSETPOS=-1` : 'FREQ=MONTHLY'
  return j === 29 && new Date(e.starts_at).getMonth() === 1 ? 'FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=28,29;BYSETPOS=-1' : 'FREQ=YEARLY'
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
  const l = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//NIDOO//Agenda de la famille//FR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', `X-WR-CALNAME:${texte(o.nom ?? 'Nidoo')}`, `X-WR-TIMEZONE:${tz}`, ...reglesFuseau(maintenant.getFullYear(), tz)]
  for (const e of aExporter(events, o)) {
    const r = repeteDe(e), debut = r && o.aVenir ? nextOccurrence(e, false, maintenant) : new Date(e.starts_at)
    l.push('BEGIN:VEVENT', `UID:${e.id}@nidoo`, `DTSTAMP:${heureUtc(maintenant)}`)
    if (e.all_day) {
      const fin = finDe(e, debut)
      fin.setDate(fin.getDate() + 1) // la fin d'une journée entière est exclue
      l.push(`DTSTART;VALUE=DATE:${jourIcs(debut)}`, `DTEND;VALUE=DATE:${jourIcs(fin)}`)
    } else {
      const plusieurs = e.ends_on && finDe(e, debut) > debut ? finDe(e, debut) : null
      const fin = plusieurs ? new Date(plusieurs.getFullYear(), plusieurs.getMonth(), plusieurs.getDate(), 23, 59) : new Date(debut.getTime() + 3_600_000)
      l.push(`DTSTART;TZID=${tz}:${heureIci(debut)}`, `DTEND;TZID=${tz}:${heureIci(fin)}`)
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
