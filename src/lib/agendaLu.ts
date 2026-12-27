// Un événement déjà écrit pour un agenda (Elisa, 27 déc. : « Scan de QR code, c'est OK ? ») : le QR code d'une affiche contient souvent
// l'événement lui-même (« BEGIN:VEVENT … »), ou un lien « Ajouter à mon agenda » de Google ou d'Outlook, dont la page demande un compte.
// Tout est dans le texte ou dans l'adresse : rien à deviner, rien à demander à internet. L'heure est rendue à l'heure d'ici.
import { decalage, instantA } from './fuseau'
import type { EvenementLu } from './lienImport'

const deux = (n: number) => String(n).padStart(2, '0')
const jourDe = (d: Date) => `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}`
const heureDe = (d: Date) => `${deux(d.getHours())}:${deux(d.getMinutes())}`
type Moment = { jour: string; heure: string }

/** « 20270313T180000Z », « 20270313T180000 » (à l'heure de `zone`, sinon d'ici), « 20270313 », « 2027-03-13T18:00:00+01:00 ». */
function moment(brut: string, zone = ''): Moment | null {
  const m = brut.trim().match(/^(\d{4})-?(\d\d)-?(\d\d)(?:T(\d\d):?(\d\d)(?::?\d\d(?:\.\d+)?)?(Z|[+-]\d\d:?\d\d)?)?$/i)
  if (!m) return null
  const [, a, mo, j, h, mi, z] = m, jour = `${a}-${mo}-${j}`, vrai = new Date(Number(a), Number(mo) - 1, Number(j))
  if (jourDe(vrai) !== jour || Number(h ?? 0) > 23 || Number(mi ?? 0) > 59) return null
  if (!h) return { jour, heure: '' }
  let d: Date | null = null
  if (z) d = new Date(`${jour}T${h}:${mi}:00${/z/i.test(z) ? 'Z' : z.replace(/^(...)(\d\d)$/, '$1:$2')}`)
  // (un fuseau inconnu, « Romance Standard Time » : l'heure telle qu'elle est écrite)
  else if (zone && decalage(zone, vrai) !== null) d = instantA(jour, `${h}:${mi}`, zone)
  return d && !Number.isNaN(d.getTime()) ? { jour: jourDe(d), heure: heureDe(d) } : { jour, heure: `${h}:${mi}` }
}
const veille = (jour: string) => { const [a, m, j] = jour.split('-').map(Number); return jourDe(new Date(a, m - 1, j - 1)) }

function evenement(titre: string, debut: Moment | null, fin: Moment | null, lieu: string, note: string, lien = ''): EvenementLu | null {
  const t = titre.replace(/\s+/g, ' ').trim().slice(0, 80)
  if (!t || !debut) return null
  // une journée entière finit « le lendemain » dans un agenda ; une soirée qui passe minuit reste une soirée
  const dernier = fin && !fin.heure ? veille(fin.jour) : fin?.jour ?? ''
  const nuit = !!fin?.heure && !!debut.heure && fin.heure <= '06:00' && veille(fin.jour) === debut.jour
  return {
    genre: 'evenement', titre: t, date: debut.jour, heure: debut.heure, date_fin: dernier > debut.jour && !nuit ? dernier : '',
    heure_fin: debut.heure && fin?.heure && (nuit || fin.jour === debut.jour) ? fin.heure : '',
    lieu: lieu.replace(/\s*\n\s*/g, ', ').replace(/\s+/g, ' ').trim().slice(0, 160), note: note.trim().slice(0, 400), image: null, lien, site: '',
  }
}
const sansBalises = (t: string) => t.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '')

/** Le premier événement d'un texte d'agenda (iCalendar) ; null s'il n'y en a pas. */
export function evenementAgenda(texte: string): EvenementLu | null {
  const bloc = texte.replace(/\r\n?/g, '\n').replace(/\n[ \t]/g, '').match(/BEGIN:VEVENT\s*\n([\s\S]*?)(?:\n\s*END:VEVENT|$)/i)?.[1]
  if (!bloc) return null
  const champ = (nom: string) => { const m = bloc.match(new RegExp(`^\\s*${nom}((?:;[^:;\\n"]*(?:"[^"\\n]*")?)*):(.*)$`, 'im')); return m && { reglages: m[1], valeur: m[2].trim() } }
  const dit = (nom: string) => (champ(nom)?.valeur ?? '').replace(/\\n/gi, '\n').replace(/\\([,;\\])/g, '$1')
  const quand = (nom: string) => { const c = champ(nom); return c ? moment(c.valeur, c.reglages.match(/TZID="?([^";:]+)/i)?.[1]) : null }
  const url = dit('URL')
  return evenement(dit('SUMMARY'), quand('DTSTART'), quand('DTEND'), dit('LOCATION'), dit('DESCRIPTION'), /^https?:\/\//i.test(url) ? url : '')
}

/** Un lien « Ajouter à mon agenda » (Google, Outlook) : tout est écrit dans l'adresse. null pour tous les autres liens. */
export function evenementDuLienAgenda(lien: string): EvenementLu | null {
  let u: URL
  try { u = new URL(lien) } catch { return null }
  const q = u.searchParams, h = u.hostname.toLowerCase()
  if (/^(?:calendar|www)\.google\.[a-z.]{2,6}$/.test(h) && /\/calendar\/|^\/calendar/.test(u.pathname) && q.get('dates')) {
    const [a, b] = (q.get('dates') ?? '').split('/'), z = q.get('ctz') ?? ''
    return evenement(q.get('text') ?? '', moment(a, z), b ? moment(b, z) : null, q.get('location') ?? '', sansBalises(q.get('details') ?? ''))
  }
  if (/^outlook\.(?:live|office|office365)\.com$/.test(h) && q.get('startdt')) {
    const jour = /^true$/i.test(q.get('allday') ?? ''), m = (n: string) => { const x = moment(q.get(n) ?? ''); return x && jour ? { ...x, heure: '' } : x }
    return evenement(q.get('subject') ?? '', m('startdt'), q.get('enddt') ? m('enddt') : null, q.get('location') ?? '', sansBalises(q.get('body') ?? ''))
  }
  return null
}
