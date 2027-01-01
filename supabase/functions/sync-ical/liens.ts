/** D'où vient un calendrier : ce que dit son adresse, puis ce qu'il dit de lui (PRODID, X-WR-CALNAME) ; null si on ne sait pas. */
const SOURCES: [RegExp, string][] = [
  [/timeedit/i, 'TimeEdit'], [/mytimetable/i, 'MyTimetable'], [/edupage/i, 'EduPage'], [/celcat/i, 'CELCAT'], [/\bADE(?:Campus|Soft|Direct)?\b/i, 'ADE'],
  [/index.?education|pronote|hyperplanning/i, 'Pronote'], [/ecole.?directe|aplim/i, 'ÉcoleDirecte'], [/skolengo|kdecole/i, 'Skolengo'],
  [/webuntis|untis/i, 'WebUntis'], [/schulmanager/i, 'Schulmanager'], [/iserv/i, 'IServ'], [/managebac|faria/i, 'ManageBac'], [/schoology/i, 'Schoology'], [/instructure|\bcanvas\b/i, 'Canvas'],
  [/powerschool/i, 'PowerSchool'], [/parentsquare/i, 'ParentSquare'], [/veracross/i, 'Veracross'], [/finalsite/i, 'Finalsite'], [/blackbaud|myschoolapp/i, 'Blackbaud'], [/itslearning/i, 'itslearning'],
  [/brightspace|desire2learn|\bd2l\b/i, 'Brightspace'], [/moodle/i, 'Moodle'], [/\btoddle/i, 'Toddle'], [/compass(?:.education|\.school)/i, 'Compass'], [/smartschool/i, 'Smartschool'], [/\barbor\b/i, 'Arbor'],
  [/calendar\.google|google inc|google calendar/i, 'Google Agenda'], [/outlook|office365|microsoft/i, 'Outlook'], [/icloud|apple inc|mac os x|\bios\b/i, 'Calendrier Apple'],
]
/** Un lien collé : webcal:// devient https:// ; seulement un vrai nom de site (pas une adresse IP ni le réseau local). */
export function lienValide(brut: string): string | null {
  let s = brut.trim()
  if (!s || s.length > 4096 || /[\s\\]/.test(s)) return null
  s = s.replace(/^webcals?:\/\//i, 'https://').replace(/^http:\/\//i, 'https://')
  if (!/^https:\/\/[^/]/i.test(s)) return null
  let u: URL
  try {
    u = new URL(s)
  } catch {
    return null
  }
  if (u.protocol !== 'https:' || u.username || u.password || (u.port && u.port !== '443')) return null
  const h = u.hostname.toLowerCase().replace(/\.$/, '')
  if (!h.includes('.') || /^[\d.]+$/.test(h) || h.includes(':') || h.startsWith('[')) return null
  if (/(^|\.)(localhost|local|internal|lan|home|arpa)$/.test(h)) return null
  u.hash = ''
  return u.href.length <= 4096 ? u.href : null
}

export function sourceDuTexte(t: string): string | null {
  return SOURCES.find(([r]) => r.test(t))?.[1] ?? null
}

/** Domaines personnalisés des écoles : seules les routes connues identifient le logiciel.
 *  Ni le nom de l'élève ni la clé du calendrier ne servent à deviner la plateforme. */
export function sourceDuLien(lien: string): string | null {
  if (!lien) return null
  let u: URL
  try { u = new URL(lien) } catch { return null }
  const p = u.pathname.toLowerCase()
  if (u.hostname === 'www.google.com' && p.startsWith('/calendar/ical/')) return 'Google Agenda'
  if (/\/webuntis\/ical\.do$/.test(p)) return 'WebUntis'
  if (/\/calendar\/export_execute\.php$/.test(p)) return 'Moodle'
  if (/\/feeds\/calendars\/[^/]+\.ics$/.test(p)) return 'Canvas'
  if (/\/jsp\/custom\/modules\/plannings\/ical\.jsp$/.test(p)) return 'ADE'
  if (/\/pronote\/ical\//.test(p)) return 'Pronote'
  if (/\/hyperplanning\/ical\//.test(p)) return 'Hyperplanning'
  if (/\/d2l\/le\/calendar\//.test(p)) return 'Brightspace'
  if (/^(?:[\w-]+\.)*icloud\.com$/.test(u.hostname)) return 'Calendrier Apple'
  return sourceDuTexte(u.hostname)
}

type Erreur = 'appli' | 'pas-lien' | 'plusieurs' | 'page' | 'long'
export type LectureLien = { lien: string; source: string | null; direct: boolean } | { erreur: Erreur }

/** Extraire une souscription explicitement encodée par l'agenda, jamais une redirection arbitraire. */
function abonnement(u: URL): string | null {
  const h = u.hostname, p = u.pathname.toLowerCase()
  const google = (h === 'calendar.google.com' || h === 'www.google.com') && p.startsWith('/calendar')
  const outlook = /^(?:outlook\.live\.com|outlook\.office(?:365)?\.com)$/.test(h) && /\/calendar\/(?:\d+\/)?(?:addfromweb|deeplink\/subscribe)\/?$/.test(p)
  if (!google && !outlook) return null
  // URLSearchParams transformerait les + d'une signature en espaces.
  const valeurs = new URLSearchParams(u.search.replace(/\+/g, '%2B'))
  const liens = valeurs.getAll(google ? 'cid' : 'url')
  return liens.length === 1 && /^(?:webcals?|https?):\/\//i.test(liens[0]) ? liens[0] : null
}

function candidat(t: string, enveloppe = true): LectureLien {
  if (t.length > 4096) return { erreur: 'long' }
  const lien = lienValide(t)
  if (!lien) return { erreur: 'pas-lien' }
  const u = new URL(lien)
  const p = u.pathname.toLowerCase()
  if (/\/pronote\/(mobile\.)?[a-z.]*\.html$/i.test(p) || /\/(?:login|signin|sign-in|oauth2?|authorize|sso|saml2?)(?:[./]|$)/i.test(p)
      || /^(accounts\.google\.com|login\.microsoftonline\.com|login\.live\.com)$/.test(u.hostname)
      || [...u.searchParams.keys()].some(k => /^(?:password|passwd|id_token|refresh_token|samlresponse|login|otp)$/i.test(k))) return { erreur: 'appli' }
  const inclus = enveloppe && abonnement(u)
  if (inclus) return candidat(inclus, false)
  const source = sourceDuLien(lien)
  if (((u.hostname === 'calendar.google.com' || (u.hostname === 'www.google.com' && p.startsWith('/calendar'))) && !/\/ical\/|\.ics$/i.test(p)) ||
      (source === 'Outlook' && /(?:\/calendar\/?|\.html?|\/calendar\/(?:view|addfromweb|deeplink).*)$/i.test(p)) ||
      /\/(?:calendar\/(?:view|index)\.php|webuntis\/(?:index\.do)?|calendar\/embed)\/?$/.test(p) ||
      /\.(?:pdf|png|jpe?g|docx?|xlsx?)$/.test(p)) return { erreur: 'page' }
  const direct = /^webcals?:/i.test(t)
    || /(?:^|[/.])(?:ics|ical(?:endar)?|icalfeed)(?:[./;_-]|$)/i.test(p)
    || /\/calendar\/export_execute\.php$/.test(p)
    || (source === 'Calendrier Apple' && p.startsWith('/published/'))
    || [...u.searchParams].some(([k,v]) => /^(?:format|type|export|output|action|view)$/i.test(k) && /^(?:ical|ics|icalendar|text\/calendar)$/i.test(v))
  if (!direct && (p === '/' && !u.search || /\.html?$/.test(p))) return { erreur: 'page' }
  return { lien, source, direct }
}

/** Presse-papiers, saisie et QR : une seule adresse utile, même dans un message multilingue. */
export function lireLienEcole(texte: string): LectureLien {
  if (texte.length > 32768) return { erreur: 'long' }
  let t = texte.replace(/[\u200B\u200E\u200F\u061C\u2066-\u2069\uFEFF]/g, '').trim()
  if (/^(?:\{|\[\s*\{)/.test(t) || /"(?:jeton|login|password|token)"\s*:/i.test(t)) return { erreur: /"(?:login|jeton|url|token)"\s*:/i.test(t) ? 'appli' : 'pas-lien' }
  if (/^(?:WIFI:|BEGIN:|otpauth:|mailto:|data:|javascript:)/i.test(t)) return { erreur: 'pas-lien' }
  if (/^(?:https?|webcals?)%3a%2f%2f/i.test(t)) {
    try { t = decodeURIComponent(t) } catch { return { erreur: 'pas-lien' } }
  }
  // Adresse copiée sans protocole depuis la barre du navigateur : demander confirmation.
  if (/^(?:[\p{L}\p{M}\p{N}-]+\.)+[\p{L}]{2,}\/[^\s<>"\\]+$/u.test(t)) {
    const lu = candidat('https://' + t)
    if ('erreur' in lu) return lu
    return lu.direct ? { ...lu, direct: false } : { erreur: 'pas-lien' }
  }
  const urls = t.match(/(?:webcals?|https?):\/\/[^\s<>"“”«»「」【】。）、，；！？]+/gi) ?? []
  const valides = new Map<string, Extract<LectureLien, { lien: string }>>()
  let erreur: Erreur = 'pas-lien'
  for (let brut of urls) {
    if (brut !== t) {
      brut = brut.replace(/[.,;!،؛’'»]+$/u, '')
      if (brut.endsWith(')') && !brut.includes('(')) brut = brut.slice(0, -1)
    }
    const r = candidat(brut.replace(/&(?:amp|#38|#x26);/gi, '&'))
    if ('erreur' in r) {
      if (erreur !== 'long') erreur = r.erreur
      continue
    }
    if (!valides.get(r.lien)?.direct) valides.set(r.lien, r)
  }
  const tous = [...valides.values()], directs = tous.filter(x => x.direct)
  if (directs.length === 1 && erreur !== 'long') return directs[0]
  if (tous.length > 1 || (tous.length && urls.length > 1)) return { erreur: 'plusieurs' }
  return tous[0] ?? { erreur }
}
