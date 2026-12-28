// Les fuseaux d'un calendrier (l'audit du 28 déc. : 9 h à New York devenait 3 h). Un calendrier dit le sien de bien des façons :
// « America/New_York », « Eastern Standard Time » (Outlook), « /mozilla.org/20050126_1/Europe/Paris », un nom à lui avec ses règles
// (VTIMEZONE), ou rien du tout : c'est alors l'heure de la maison, que l'appli donne. Testé à part (tests/icalMonde.test.mjs).

const PARIS = 'Europe/Paris'
export function valide(f: string | null | undefined): string | null {
  if (!f || f.length > 64) return null
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: f })
    return f
  } catch {
    return null
  }
}

/** Les noms de Windows (Outlook, Exchange, Microsoft 365), avec leur grande ville. */
const WINDOWS: Record<string, string> = {
  'dateline standard time': 'Etc/GMT+12', 'hawaiian standard time': 'Pacific/Honolulu', 'alaskan standard time': 'America/Anchorage', 'pacific standard time': 'America/Los_Angeles',
  'pacific standard time (mexico)': 'America/Tijuana', 'us mountain standard time': 'America/Phoenix', 'mountain standard time': 'America/Denver', 'mountain standard time (mexico)': 'America/Mazatlan',
  'central america standard time': 'America/Guatemala', 'central standard time': 'America/Chicago', 'central standard time (mexico)': 'America/Mexico_City', 'canada central standard time': 'America/Regina',
  'sa pacific standard time': 'America/Bogota', 'eastern standard time': 'America/New_York', 'us eastern standard time': 'America/Indiana/Indianapolis', 'haiti standard time': 'America/Port-au-Prince',
  'venezuela standard time': 'America/Caracas', 'atlantic standard time': 'America/Halifax', 'sa western standard time': 'America/La_Paz', 'pacific sa standard time': 'America/Santiago',
  'paraguay standard time': 'America/Asuncion', 'central brazilian standard time': 'America/Cuiaba', 'newfoundland standard time': 'America/St_Johns', 'e. south america standard time': 'America/Sao_Paulo',
  'argentina standard time': 'America/Buenos_Aires', 'sa eastern standard time': 'America/Cayenne', 'greenland standard time': 'America/Godthab', 'montevideo standard time': 'America/Montevideo',
  'azores standard time': 'Atlantic/Azores', 'cape verde standard time': 'Atlantic/Cape_Verde', 'utc': 'UTC', 'gmt standard time': 'Europe/London', 'greenwich standard time': 'Africa/Abidjan',
  'morocco standard time': 'Africa/Casablanca', 'w. europe standard time': 'Europe/Berlin', 'central europe standard time': 'Europe/Budapest', 'romance standard time': PARIS,
  'central european standard time': 'Europe/Warsaw', 'w. central africa standard time': 'Africa/Lagos', 'namibia standard time': 'Africa/Windhoek', 'jordan standard time': 'Asia/Amman',
  'gtb standard time': 'Europe/Bucharest', 'middle east standard time': 'Asia/Beirut', 'egypt standard time': 'Africa/Cairo', 'syria standard time': 'Asia/Damascus', 'e. europe standard time': 'Europe/Chisinau',
  'south africa standard time': 'Africa/Johannesburg', 'fle standard time': 'Europe/Kiev', 'israel standard time': 'Asia/Jerusalem', 'libya standard time': 'Africa/Tripoli', 'arabic standard time': 'Asia/Baghdad',
  'turkey standard time': 'Europe/Istanbul', 'arab standard time': 'Asia/Riyadh', 'belarus standard time': 'Europe/Minsk', 'russian standard time': 'Europe/Moscow', 'e. africa standard time': 'Africa/Nairobi',
  'iran standard time': 'Asia/Tehran', 'arabian standard time': 'Asia/Dubai', 'azerbaijan standard time': 'Asia/Baku', 'mauritius standard time': 'Indian/Mauritius', 'georgian standard time': 'Asia/Tbilisi',
  'caucasus standard time': 'Asia/Yerevan', 'afghanistan standard time': 'Asia/Kabul', 'west asia standard time': 'Asia/Tashkent', 'pakistan standard time': 'Asia/Karachi', 'india standard time': 'Asia/Calcutta',
  'sri lanka standard time': 'Asia/Colombo', 'nepal standard time': 'Asia/Katmandu', 'central asia standard time': 'Asia/Almaty', 'bangladesh standard time': 'Asia/Dhaka', 'myanmar standard time': 'Asia/Rangoon',
  'se asia standard time': 'Asia/Bangkok', 'china standard time': 'Asia/Shanghai', 'singapore standard time': 'Asia/Singapore', 'w. australia standard time': 'Australia/Perth', 'taipei standard time': 'Asia/Taipei',
  'tokyo standard time': 'Asia/Tokyo', 'korea standard time': 'Asia/Seoul', 'cen. australia standard time': 'Australia/Adelaide', 'aus central standard time': 'Australia/Darwin',
  'e. australia standard time': 'Australia/Brisbane', 'aus eastern standard time': 'Australia/Sydney', 'tasmania standard time': 'Australia/Hobart', 'west pacific standard time': 'Pacific/Port_Moresby',
  'central pacific standard time': 'Pacific/Guadalcanal', 'new zealand standard time': 'Pacific/Auckland', 'fiji standard time': 'Pacific/Fiji', 'samoa standard time': 'Pacific/Apia', 'tonga standard time': 'Pacific/Tongatapu',
}
const nu = (f: string) => f.trim().replace(/^"|"$/g, '').trim()

/** Un fuseau écrit d'une façon ou d'une autre → le sien, ou null. `propres` : ceux que le fichier décrit lui-même (VTIMEZONE). */
export function fuseauDit(f: string | null | undefined, propres: ReadonlyMap<string, string> = new Map()): string | null {
  if (!f) return null
  const t = nu(f)
  // « Eastern Standard Time » est aussi, pour certains moteurs, un vieux nom : Windows d'abord
  const w = WINDOWS[t.toLowerCase()]
  if (w) return valide(w)
  const deja = /[/]|^(?:utc|gmt)$/i.test(t) ? valide(t.replace(/^\//, '')) : null
  if (deja) return deja
  // « /mozilla.org/20050126_1/America/Argentina/Buenos_Aires »
  const m = t.split('/').filter(Boolean)
  for (let i = 1; i < m.length; i++) { const v = m.length - i > 1 ? valide(m.slice(i).join('/')) : null; if (v) return v }
  // « (UTC+01:00) Bruxelles, Copenhague, Madrid, Paris » n'a pas de ville sûre : le fichier dit ses règles
  return propres.get(t) ?? valide(t)
}

/** Les fuseaux que le fichier décrit : leur vrai nom s'il est dit (X-LIC-LOCATION), sinon leur décalage, quand il ne change pas. */
export function fuseauxDuFichier(lignes: readonly string[]): Map<string, string> {
  const r = new Map<string, string>()
  let id = '', lieu = '', la = false, decalages = new Set<string>()
  for (const brute of lignes) {
    const l = brute.trimEnd()
    if (l === 'BEGIN:VTIMEZONE') (la = true, id = '', lieu = '', decalages = new Set())
    else if (la && l === 'END:VTIMEZONE') {
      la = false
      if (!id) continue
      const vrai = fuseauDit(id) ?? fuseauDit(lieu)
      const seul = decalages.size === 1 ? /^([+-])(\d\d)00$/.exec([...decalages][0]) : null
      const f = vrai ?? (seul ? valide(+seul[2] ? `Etc/GMT${seul[1] === '+' ? '-' : '+'}${+seul[2]}` : 'UTC') : null)
      if (f) r.set(nu(id), f)
    } else if (la && /^TZID[;:]/i.test(l)) id = l.slice(l.indexOf(':') + 1)
    else if (la && /^X-LIC-LOCATION:/i.test(l)) lieu = l.slice(l.indexOf(':') + 1)
    else if (la && /^TZOFFSETTO:/i.test(l)) decalages.add(l.slice(11).trim().slice(0, 5))
  }
  return r
}
