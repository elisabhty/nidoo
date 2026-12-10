// Lire un calendrier iCal (RFC 5545) d'emploi du temps : Pronote, ÉcoleDirecte, Skolengo… Rien que du texte, sans
// Deno : testé à part (tests/ical.test.mjs).

export type SeanceLue = { uid: string; debut: string; fin: string; titre: string; salle: string | null; annule: boolean; motif: string | null }

/** Les lignes repliées (une longue ligne continue sur la suivante, qui commence par une espace) sont recollées. */
function deplier(brut: string): string[] {
  return brut.replace(/\r\n/g, '\n').replace(/\n[ \t]/g, '').split('\n')
}

function decoder(s: string): string {
  return s.replace(/\\n/gi, ' ').replace(/\\,/g, ',').replace(/\\;/g, ';').replace(/\\\\/g, '\\').replace(/\s+/g, ' ').trim()
}

/** Le décalage d'un fuseau à un instant, en millisecondes (Paris : +1 h l'hiver, +2 h l'été). */
function decalage(t: number, fuseau: string): number {
  const p = new Intl.DateTimeFormat('en-US', { timeZone: fuseau, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(new Date(t))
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

function fuseauValide(f: string | undefined): string {
  if (!f) return 'Europe/Paris'
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: f })
    return f
  } catch {
    return 'Europe/Paris'
  }
}

/** « 20261214T083000 » (heure de Paris, ou du TZID), « 20261214T073000Z » (UTC) ; un jour entier : null. */
export function lireDate(valeur: string, params: Record<string, string>): Date | null {
  const m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})?(Z?)$/.exec(valeur.trim())
  if (!m) return null
  const [y, mo, d, h, mi, s] = [m[1], m[2], m[3], m[4], m[5], m[6] ?? '0'].map(Number)
  if (m[7] === 'Z') return new Date(Date.UTC(y, mo - 1, d, h, mi, s))
  return versInstant(y, mo, d, h, mi, s, fuseauValide(params.TZID?.replace(/^"|"$/g, '')))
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

/** Les séances (cours avec une heure) d'un calendrier, entre deux instants ; au plus `max`. */
export function lireCalendrier(brut: string, depuis: Date, jusqua: Date, max = 1500): SeanceLue[] {
  const res: SeanceLue[] = []
  let ev: { props: Record<string, { v: string; p: Record<string, string> }> } | null = null
  // un rappel (VALARM) dans un cours a aussi sa DESCRIPTION, parfois son UID (Google, iCloud) : on le saute
  let imbrique = 0
  for (const brute of deplier(brut)) {
    const ligne = brute.trimEnd()
    if (ev && imbrique) {
      if (/^BEGIN:/i.test(ligne)) imbrique++
      else if (/^END:/i.test(ligne)) imbrique--
      continue
    }
    if (ligne === 'BEGIN:VEVENT') ev = { props: {} }
    else if (ev && /^BEGIN:/i.test(ligne)) imbrique = 1
    else if (ligne === 'END:VEVENT') {
      if (ev) {
        const g = ev.props
        const debut = g.DTSTART ? lireDate(g.DTSTART.v, g.DTSTART.p) : null
        let fin = g.DTEND ? lireDate(g.DTEND.v, g.DTEND.p) : null
        if (debut && !fin && g.DURATION) {
          const dm = /^PT(?:(\d+)H)?(?:(\d+)M)?$/.exec(g.DURATION.v.trim())
          if (dm) fin = new Date(debut.getTime() + ((Number(dm[1] ?? 0) * 60) + Number(dm[2] ?? 0)) * 60000)
        }
        if (debut && fin && fin > debut && fin.getTime() - debut.getTime() <= 12 * 3600000 && debut < jusqua && fin > depuis && g.UID) {
          const resume = decoder(g.SUMMARY?.v ?? 'Cours')
          const desc = decoder(g.DESCRIPTION?.v ?? '')
          // Pronote range le statut dans CATEGORIES : « Cours - Cours annulé », « Cours - Prof. absent »
          const categories = decoder(g.CATEGORIES?.v ?? '')
          const statut = (g.STATUS?.v ?? '').trim().toUpperCase()
          const motifTexte = ANNULE.exec(resume) ?? ANNULE.exec(categories) ?? ANNULE.exec(desc)
          const annule = statut === 'CANCELLED' || !!motifTexte
          // la matière : « Matière : ANGLAIS LV1 » dans la description de Pronote ; sinon le résumé (« Cours annulé -
          // MATHEMATIQUES - M. DUPONT », « Absente : LATIN - DUPAS M. »), sans le statut ni le professeur
          const ligneMatiere = (g.DESCRIPTION?.v ?? '').split(/\\n/i).map(decoder).map((l) => /^mati[èe]re\s*:\s*(.+)$/i.exec(l)?.[1]).find(Boolean)
          const morceaux = resume.split(/\s+[-–]\s+|\s*:\s+/).map((x) => x.trim()).filter(Boolean)
          const matiere = ligneMatiere ?? morceaux.find((x) => !ANNULE.test(x) && !STATUT.test(x)) ?? morceaux[0] ?? 'Cours'
          res.push({
            uid: g.UID.v.trim().slice(0, 200),
            debut: debut.toISOString(),
            fin: fin.toISOString(),
            titre: propre(matiere).slice(0, 60) || 'Cours',
            salle: g.LOCATION ? decoder(g.LOCATION.v).slice(0, 40) || null : null,
            annule,
            motif: annule ? (/prof/i.test(motifTexte?.[0] ?? '') ? 'Prof absent' : 'Annulé') : null,
          })
          if (res.length >= max) break
        }
      }
      ev = null
    } else if (ev) {
      const i = ligne.indexOf(':')
      if (i <= 0) continue
      const [nom, ...ps] = ligne.slice(0, i).split(';')
      const p: Record<string, string> = {}
      for (const x of ps) {
        const j = x.indexOf('=')
        if (j > 0) p[x.slice(0, j).toUpperCase()] = x.slice(j + 1)
      }
      ev.props[nom.toUpperCase()] = { v: ligne.slice(i + 1), p }
    }
  }
  return res
}

/** D'où vient un fichier .ics importé à la main (son PRODID, ou le nom du calendrier) ; null si on ne sait pas. */
export function sourceDuCalendrier(brut: string): string | null {
  const tete = deplier(brut.slice(0, 4000)).filter((l) => /^(PRODID|X-WR-CALNAME)[:;]/i.test(l)).join(' ')
  if (/index.?education|pronote/i.test(tete)) return 'Pronote'
  if (/ecole.?directe|aplim/i.test(tete)) return 'ÉcoleDirecte'
  if (/skolengo|kdecole/i.test(tete)) return 'Skolengo'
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
