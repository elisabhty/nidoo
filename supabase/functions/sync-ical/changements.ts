import type { SeanceLue } from './ical.ts'

export type AvisCours = { type: 'annule' | 'deplace' | 'salle'; uid: string; debut: string }
const origine = (s: SeanceLue) => Date.parse(s.origine ?? '')

/** Les occurrences d'une série portent leur heure d'origine, pas leur nouvelle heure.
 * La disparition d'un cours peut être un export partiel : seule une annulation explicite fait foi. */
export function changements(avant: SeanceLue[], apres: SeanceLue[], maintenant = Date.now()): AvisCours[] {
  const avis: AvisCours[] = []
  const groupes = new Map<string, { anciens: Set<SeanceLue>; nouveaux: Set<SeanceLue> }>()
  for (const [liste, cote] of [[avant, 'anciens'], [apres, 'nouveaux']] as const) {
    for (const s of liste) {
      if (s.journee) continue
      if (!groupes.has(s.uid)) groupes.set(s.uid, { anciens: new Set(), nouveaux: new Set() })
      groupes.get(s.uid)![cote].add(s)
    }
  }
  const comparer = (a: SeanceLue, b: SeanceLue) => {
    if (a.annule || Date.parse(b.fin) <= maintenant) return
    const type = b.annule ? 'annule'
      : Date.parse(a.debut) !== Date.parse(b.debut) || Date.parse(a.fin) !== Date.parse(b.fin) ? 'deplace'
      : (a.salle ?? '').trim() !== (b.salle ?? '').trim() ? 'salle' : null
    if (type) avis.push({ type, uid: b.uid, debut: b.debut })
  }
  const unique = (liste: Set<SeanceLue>, cle: (s: SeanceLue) => number) => {
    const m = new Map<number, SeanceLue | null>()
    for (const s of liste) {
      const t = cle(s)
      if (Number.isFinite(t)) m.set(t, m.has(t) ? null : s)
    }
    return m
  }
  for (const { anciens, nouveaux } of groupes.values()) {
    const apparier = (
      avantCle: (s: SeanceLue) => number, apresCle: (s: SeanceLue) => number,
      compatible = (_a: SeanceLue, _b: SeanceLue) => true,
    ) => {
      const a = unique(anciens, avantCle), b = unique(nouveaux, apresCle)
      for (const [t, s] of b) {
        const precedent = a.get(t)
        if (!s || !precedent || !compatible(precedent, s)) continue
        comparer(precedent, s)
        anciens.delete(precedent)
        nouveaux.delete(s)
      }
    }
    const sansIdentite = (a: SeanceLue, b: SeanceLue) => !Number.isFinite(origine(a)) || !Number.isFinite(origine(b))
    const debut = (s: SeanceLue) => Date.parse(s.debut)
    // D'abord l'identité certaine, même si deux cours ont échangé leurs créneaux.
    apparier(origine, origine)
    // Les lignes historiques n'avaient pas encore d'identité ; préserver les cours déjà déplacés mais inchangés.
    apparier(debut, debut, sansIdentite)
    // Une exception nouvelle pointe vers la date de l'ancien cours : celle-ci était connue avant la migration.
    apparier(s => Number.isFinite(origine(s)) ? NaN : debut(s), origine)
    // Les exports sans RECURRENCE-ID gardent l'ancienne heuristique, uniquement pour une paire non ambiguë.
    if (anciens.size !== 1 || nouveaux.size !== 1) continue
    const a = [...anciens][0], b = [...nouveaux][0]
    if (sansIdentite(a, b) && Date.parse(a.fin) > maintenant && Math.abs(debut(b) - debut(a)) < 28 * 86400000) comparer(a, b)
  }
  return avis.sort((a, b) => Date.parse(a.debut) - Date.parse(b.debut))
}
