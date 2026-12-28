// L'heure du passage est celle de la maison où le planning a été fait (l'audit international du 28 déc. : 18 h à Montréal s'écrivait 12 h).
// garde.ts, la copie exacte de celle de l'appli, écrit toujours l'heure de Paris : on la relit ici, et on la remet dans le bon fuseau.
import { heureUtc } from './garde.ts'

const PARIS = 'Europe/Paris'
const deux = (n: number) => String(n).padStart(2, '0')

export function aLHeureDe(ics: string, fuseau: string | null | undefined): string {
  if (!fuseau || fuseau === PARIS) return ics
  try { new Intl.DateTimeFormat('en-US', { timeZone: fuseau }) } catch { return ics }
  const f = new Intl.DateTimeFormat('en-US', { timeZone: PARIS, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' })
  return ics
    .replace(/^(DTSTART|DTEND):(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)\d\dZ/gm, (_, quoi: string, a: string, m: string, j: string, h: string, mi: string) => {
      const p = Object.fromEntries(f.formatToParts(new Date(Date.UTC(+a, +m - 1, +j, +h, +mi))).map((x) => [x.type, x.value]))
      const la = heureUtc(`${p.year}-${deux(+p.month)}-${deux(+p.day)}`, `${deux(+p.hour)}:${deux(+p.minute)}`, fuseau)
      return `${quoi}:${la.toISOString().replace(/[-:]|\.\d{3}/g, '')}`
    })
    .replace(`X-WR-TIMEZONE:${PARIS}`, `X-WR-TIMEZONE:${fuseau}`)
}
