// Le calendrier du téléphone, écrit comme un fichier d'école (lib/calendrierEcole.ts), sans le téléphone : testé à part.
import type { RendezVousLu } from './agendaRegles'

/** Jusqu'où on lit : huit semaines, comme un lien d'école. */
export const JOURS = 56
const deux = (n: number) => String(n).padStart(2, '0')
const utc = (ms: number) => new Date(ms).toISOString().replace(/[-:]|\.\d{3}/g, '')
const jour = (d: Date) => `${d.getFullYear()}${deux(d.getMonth() + 1)}${deux(d.getDate())}`
const texte = (s: string) => s.replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\r?\n/g, '\\n')
const PAS: Record<string, (d: Date, n: number) => Date> = {
  jour: (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, d.getHours(), d.getMinutes()),
  semaine: (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7 * n, d.getHours(), d.getMinutes()),
  '2semaines': (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + 14 * n, d.getHours(), d.getMinutes()),
}

/** Les rendez-vous lus dans le calendrier, écrits comme un fichier d'école. Ce qui revient est écrit autant de fois qu'il le faut : l'iPhone
 *  n'en donne qu'un, daté de sa toute première fois. */
export function icsDuTelephone(lus: readonly RendezVousLu[], nom: string, fuseau: string, maintenant = new Date(), jours = JOURS): string {
  const debut = new Date(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate()).getTime(), fin = debut + jours * 86400000
  const l = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//NIDOO//Calendrier du telephone//FR', `X-WR-CALNAME:${texte(nom)}`, `X-WR-TIMEZONE:${fuseau}`]
  for (const r of lus) {
    const duree = Math.max(0, r.fin - r.debut), pas = PAS[r.repete ?? ''], un = new Date(r.debut)
    for (let n = 0, d = un; n < 4000 && d.getTime() < fin; n++, d = pas(un, n)) {
      if (d.getTime() + Math.max(duree, 1) > debut) {
        l.push('BEGIN:VEVENT', `UID:${texte(r.cle).slice(0, 190)}`)
        if (r.journee) {
          const der = new Date(d.getTime() + Math.max(duree, 86400000) + 3600000)
          l.push(`DTSTART;VALUE=DATE:${jour(d)}`, `DTEND;VALUE=DATE:${jour(der)}`)
        } else l.push(`DTSTART:${utc(d.getTime())}`, `DTEND:${utc(d.getTime() + duree)}`)
        l.push(`SUMMARY:${texte(r.titre)}`)
        if (r.lieu) l.push(`LOCATION:${texte(r.lieu)}`)
        l.push('END:VEVENT')
      }
      if (!pas) break
    }
  }
  return [...l, 'END:VCALENDAR'].join('\r\n') + '\r\n'
}
