// Les dates, les heures et les nombres. L'appli les écrit en français (« lundi 3 mars », « du 28 au 29 nov. », « le 1er
// janvier 2027 ») ; ici, on les relit et on les récrit comme on les dit dans la langue choisie, dans l'ordre qui est le
// sien (« Monday, March 3 » à New York, « lunes, 3 de marzo » à Madrid). Seuls les chiffres (« 03/12 », « 14:30 »,
// « 1 234,5 ») partent directement avec la langue.
import { MONTANT, SIGNES } from '../lib/devises'
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']
const MOIS_COURTS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.']
const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi']
const JOURS_COURTS = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.']
const un = (l: string[]) => l.map((x) => x.replace('.', '\\.')).join('|')
const J = `(${un([...JOURS, ...JOURS_COURTS])})`, M = `(${un([...MOIS, ...MOIS_COURTS])})`
const RE_DATE = new RegExp(`^(le )?(?:${J},? )?(?:le )?(1er|\\d{1,2}) ${M}(?: (\\d{4}))?$`, 'i')
const RE_JOUR_NUM = new RegExp(`^(le )?${J},? (?:le )?(1er|\\d{1,2})$`, 'i')
/** « Octobre à décembre 2026 », « de novembre 2026 à janvier 2027 » ; « 28 déc.–1 janv. » */
const RE_MOIS_A = new RegExp(`^(?:de |d’)?${M}(?: (\\d{4}))? à ${M} (\\d{4})$`, 'i'), RE_COURTES = new RegExp(`^(1er|\\d{1,2}) ${M}\\s?–\\s?(1er|\\d{1,2}) ${M}$`, 'i')
const RE_JOUR = new RegExp(`^${J}$`, 'i')
const RE_MOIS = new RegExp(`^${M}(?: (\\d{4}))?$`, 'i')
const RE_PLAGE = /^du (.+?) au (.+)$/i
const RE_HEURE = /^(\d{1,2}) ?h(?: ?(\d{2}))?$/
const RE_MINUTES = /^(\d+) ?min$/
const RE_MESURE = /^(\d[\d ]*),(\d+)( ?(?:kg|g|l|cl|ml|km|m|cm|€|%))?$/i

type Fn = (this: unknown, l?: Intl.LocalesArgument, o?: Intl.DateTimeFormatOptions & Intl.NumberFormatOptions) => string
type Dites = { toLocaleDateString: Fn; toLocaleTimeString: Fn }
const D = Date.prototype as unknown as Dites
const DT = Date.prototype as unknown as { toLocaleString: Fn }
const N = Number.prototype as unknown as { toLocaleString: Fn }
const origine = { date: D.toLocaleDateString, heure: D.toLocaleTimeString, tout: DT.toLocaleString, nombre: N.toLocaleString }

let locale: string | null = null
const francais = (l: Intl.LocalesArgument) => l === 'fr-FR' || l === 'fr'
/** Une date avec des mots reste écrite en français ici : elle se traduit avec la phrase où elle est. */
const enMots = (o?: Intl.DateTimeFormatOptions) => !!o && (o.weekday === 'long' || o.weekday === 'short' || o.month === 'long' || o.month === 'short')

/** Une heure (« 14:30 », ou l'heure et les minutes) comme on la lit ici ; null : en français, l'appli l'écrit elle-même. */
export function heureLocale(h: number, m = 0): string | null {
  if (!locale) return null
  return origine.heure.call(new Date(2026, 0, 5, h, m), locale, { hour: 'numeric', minute: '2-digit' }).replace(/\u202f/g, '\u00a0')
}

/** « à Londres » : « in London », « en Londres » (`anglais` : le nom de la ville dans son fuseau, « London ») ; null : en français. */
export function enVille(ville: string, anglais: string): string | null {
  const l = locale?.slice(0, 2)
  return l ? `${{ en: 'in', es: 'en', pt: 'em', it: 'a', de: 'in' }[l] ?? 'in'} ${l === 'en' || l === 'de' ? anglais : ville}` : null
}

/** « 19:00 la veille à Paris » : « the day before » ; null : en français, ou le même jour. */
export function autreJour(ecart: number): string | null {
  const l = locale?.slice(0, 2)
  if (!l || !ecart) return null
  const [avant, apres] = { es: ['del día anterior', 'del día siguiente'], pt: ['do dia anterior', 'do dia seguinte'], it: ['del giorno prima', 'del giorno dopo'], de: ['am Vortag', 'am Folgetag'] }[l] ?? ['the day before', 'the next day']
  return ` ${ecart < 0 ? avant : apres}`
}

/** La langue où l'on écrit en ce moment, « fr » d'office. (Sans src/langues/parole.ts : Siri s'en sert aussi, sans la page.) */
export const langueDite = () => locale?.slice(0, 2) ?? 'fr'
/** Dans un champ, « 12,40 » s'écrit « 12.40 » en anglais. */
export const virgule = () => (locale?.startsWith('en') ? '.' : ',')
const RE_PRIX = new RegExp(`^([−+≈-]?[\\s\\u00a0]?)(\\d[\\d\\s\\u00a0\\u202f]*)(?:,(\\d{1,3}))?[\\s\\u00a0\\u202f]?(${SIGNES})$`)
/** « 12,40 € » se lit « €12.40 » en anglais, « 84,20 R$ » « R$ 84,20 » en portugais ; ailleurs, comme en français. */
export function prixLocal(t: string): string {
  const x = locale && !/^(?:es|it|de)/.test(locale) ? RE_PRIX.exec(t.trim()) : null
  if (!x) return t
  const [, moins, n, v, s] = x
  if (!locale!.startsWith('en')) return s === 'R$' ? `${moins}R$\u00a0${n.trim()}${v ? `,${v}` : ''}` : t
  const chiffres = `${n.trim().replace(/[\s\u00a0\u202f]/g, ',')}${v ? `.${v}` : ''}`
  return /[A-Za-zÀ-ž]$/.test(s) ? `${moins}${chiffres}\u00a0${s}` : `${moins}${s}${s.length > 1 ? '\u00a0' : ''}${chiffres}`
}

const rang = (long: string[], court: string[], x: string) => { const t = x.toLowerCase(); return Math.max(long.indexOf(t), court.indexOf(t)) }
const court = (x: string, l: string[]) => (l.includes(x.toLowerCase()) && x.endsWith('.') ? 'short' : 'long')
const tete = (modele: string, t: string) => (/^[A-ZÀ-Ý]/.test(modele) ? t.charAt(0).toUpperCase() + t.slice(1) : t)

type Lue = { d: Date; o: Intl.DateTimeFormatOptions }
/** « lundi 3 mars 2027 » → le jour, et la façon dont il est écrit. Sans année, une année où ce jour tombe bien un lundi. */
function lire(t: string): Lue | null {
  const x = RE_DATE.exec(t)
  if (!x) return null
  const [, , js, js2, ms, an] = x, jour = parseInt(js2, 10), mois = rang(MOIS, MOIS_COURTS, ms), semaine = js ? rang(JOURS, JOURS_COURTS, js) : -1
  let annee = an ? Number(an) : 2028
  if (!an && js) for (let a = 2024; a < 2052; a++) if (new Date(a, mois, jour, 12).getDay() === semaine && new Date(a, mois, jour, 12).getMonth() === mois) { annee = a; break }
  return { d: new Date(annee, mois, jour, 12), o: { ...(js ? { weekday: court(js, JOURS_COURTS) } : {}), day: 'numeric', month: court(ms, MOIS_COURTS), ...(an ? { year: 'numeric' } : {}) } }
}

/** À partir de maintenant, on lit et on écrit dans cette langue. Rend de quoi relire ce que l'appli a écrit en français. */
export function datesDites(l: string | null): ((t: string, heure?: boolean) => string) & { devant?: (t: string) => string; plage?: (t: string) => string | null } {
  locale = l
  D.toLocaleDateString = origine.date; D.toLocaleTimeString = origine.heure; DT.toLocaleString = origine.tout; N.toLocaleString = origine.nombre
  if (!l) return (t) => t
  D.toLocaleDateString = function (x, o) { return origine.date.call(this, francais(x) && !enMots(o) ? l : x, o) }
  D.toLocaleTimeString = function (x, o) { return origine.heure.call(this, francais(x) ? l : x, o) }
  DT.toLocaleString = function (x, o) { return origine.tout.call(this, francais(x) && !enMots(o) ? l : x, o) }
  N.toLocaleString = function (x, o) { return origine.nombre.call(this, francais(x) ? l : x, o) }
  const [H, MN] = l.startsWith('de') ? ['Std.', 'Min.'] : ['h', 'min']
  const virgule = l.startsWith('en')
  const LE = { en: 'on', es: 'el', pt: 'em', it: 'il', de: 'am' }[l.slice(0, 2)]
  const ecrire = ({ d, o }: Lue) => origine.date.call(d, l, o)
  /** « vendredi 1er janvier à 18 h » au milieu d'une phrase : « el viernes… », « am Freitag… », « na sexta-feira… » (l'italien : rien). */
  const devant = (t: string): string => {
    // (« hasta las 3:00 », « hasta la 1:00 »)
    const h = l.startsWith('es') ? RE_HEURE.exec(t.trim()) : null
    if (h) return Number(h[1]) === 1 ? 'la ' : 'las '
    const x = new RegExp(`^(?:${J}|(?:1er|\\d{1,2}) ${M})(?![a-zà-ÿ])`, 'i').exec(t.trim())
    if (!x) return ''
    const lg = l.slice(0, 2)
    if (lg === 'pt') return x[1] ? (['dimanche', 'dim.', 'samedi', 'sam.'].includes(x[1].toLowerCase()) ? 'no ' : 'na ') : 'em '
    return lg === 'it' && x[1] ? '' : `${LE} `
  }
  /** « le 13 » tout seul : « on the 13th », « el 13 », « am 13. » */
  const leJour = (k: number): string => {
    const lg = l.slice(0, 2), th = k % 10 === 1 && k !== 11 ? 'st' : k % 10 === 2 && k !== 12 ? 'nd' : k % 10 === 3 && k !== 13 ? 'rd' : 'th'
    return lg === 'en' ? `on the ${k}${th}` : lg === 'pt' ? `no dia ${k}` : lg === 'de' ? `am ${k}.` : `${LE} ${k}`
  }
  /** « du 13 au 26 février » au milieu d'une phrase : « del 13 al 26 de febrero », « vom 13. bis 26. Februar ». Ailleurs : « 13–26 February ». */
  const plage = (t: string): string | null => {
    if (/^(?:1er|\d{1,2})$/.test(t.trim())) return leJour(parseInt(t, 10))
    const p = RE_PLAGE.exec(t.trim()), b = p && lire(p[2])
    if (!p || !b) return null
    const lg = l.slice(0, 2), num = /^(?:1er|\d{1,2})$/.test(p[1]) ? parseInt(p[1], 10) : null, a = num ? null : lire(p[1])
    if (!num && !a) return null
    const x = num ? (lg === 'de' ? `${num}.` : lg === 'en' && l !== 'en-GB' ? null : String(num)) : ecrire(a!)
    const y = ecrire(b), un = x ?? ecrire({ d: new Date(b.d.getFullYear(), b.d.getMonth(), num!, 12), o: b.o }), [de, au] = { en: ['from', 'to'], es: ['del', 'al'], pt: ['de', 'a'], it: ['dal', 'al'], de: ['vom', 'bis'] }[lg]!
    return `${de} ${un} ${au} ${y}`
  }
  return Object.assign((t: string, heure?: boolean): string => {
    const date = lire(t)
    // (« le 5 mars » se dit « on March 5 » ; après « jusqu'au », le modèle a déjà pris le petit mot)
    if (date) return tete(t, /^le /i.test(t) ? `${LE} ${ecrire(date)}` : ecrire(date))
    const p = RE_PLAGE.exec(t)
    if (p) {
      const b = lire(p[2])
      // « du 28 au 29 novembre » : le 28 est du même mois
      const a = b && (lire(p[1]) ?? (/^(?:1er|\d{1,2})$/.test(p[1]) ? { d: new Date(b.d.getFullYear(), b.d.getMonth(), parseInt(p[1], 10), 12), o: b.o } : null))
      if (a && b) {
        if (!b.o.year && !a.o.year && a.d > b.d) b.d.setFullYear(a.d.getFullYear() + 1)
        const memeAn = a.d.getFullYear() === b.d.getFullYear()
        const f = new Intl.DateTimeFormat(l, b.o) as Intl.DateTimeFormat & { formatRange?: (x: Date, y: Date) => string }
        // (d'une année à l'autre, l'iPhone ajouterait les années à une plage qui ne les dit pas)
        return tete(t, memeAn && f.formatRange ? f.formatRange(a.d, b.d).replace(/[\u2009\u202f]/g, ' ').replace(/(\d) – (\d+(?: |\.|$))/, '$1–$2') : `${ecrire(a)} – ${ecrire(b)}`)
      }
    }
    const n = RE_JOUR_NUM.exec(t)
    if (n) {
      // un mois où ce numéro tombe ce jour-là
      const s = rang(JOURS, JOURS_COURTS, n[2]), num = parseInt(n[3], 10), w = court(n[2], JOURS_COURTS)
      for (let i = 0; i < 60; i++) { const d = new Date(2026, i, num, 12); if (d.getDate() === num && d.getDay() === s) return tete(t, (n[1] ? devant(n[2]) : '') + (virgule ? `${origine.date.call(d, l, { weekday: w })} ${num}` : origine.date.call(d, l, { weekday: w, day: 'numeric' }))) }
    }
    const ma = RE_MOIS_A.exec(t)
    if (ma) {
      const b = new Date(Number(ma[4]), rang(MOIS, MOIS_COURTS, ma[3]), 15, 12), a = new Date(Number(ma[2] ?? ma[4]), rang(MOIS, MOIS_COURTS, ma[1]), 15, 12)
      return tete(t, `${origine.date.call(a, l, { month: 'long', ...(ma[2] ? { year: 'numeric' } : {}) })} – ${origine.date.call(b, l, { month: 'long', year: 'numeric' })}`)
    }
    const co = RE_COURTES.exec(t)
    if (co) return `${ecrire(lire(`${co[1]} ${co[2]}`)!)} – ${ecrire(lire(`${co[3]} ${co[4]}`)!)}`
    // « le 6 février chez toi et le 13 chez Papa » : le 13 tout seul, dans la même phrase
    const seul = /^le (1er|\d{1,2})$/.exec(t)
    if (seul) return leJour(parseInt(seul[1], 10))
    const j = RE_JOUR.exec(t)
    if (j) return tete(t, origine.date.call(new Date(2026, 0, 4 + rang(JOURS, JOURS_COURTS, j[1]), 12), l, { weekday: court(j[1], JOURS_COURTS) }))
    const m = RE_MOIS.exec(t)
    if (m) return tete(t, origine.date.call(new Date(m[2] ? Number(m[2]) : 2028, rang(MOIS, MOIS_COURTS, m[1]), 15, 12), l, { month: court(m[1], MOIS_COURTS), ...(m[2] ? { year: 'numeric' } : {}) }))
    const h = RE_HEURE.exec(t)
    if (h && heure && Number(h[1]) < 25) return heureLocale(Number(h[1]) % 24, Number(h[2] ?? 0))!
    if (h) return h[2] ? `${Number(h[1])} ${H} ${Number(h[2])} ${MN}` : `${Number(h[1])} ${H}`
    const mn = RE_MINUTES.exec(t)
    if (mn) return `${mn[1]} ${MN}`
    const q = RE_MESURE.exec(t)
    if (MONTANT.test(t)) { const p = prixLocal(t); if (p !== t) return p }
    if (q && virgule) return `${q[1].replace(/ /g, ',')}.${q[2]}${q[3] ?? ''}`
    return t
  }, { devant, plage })
}
