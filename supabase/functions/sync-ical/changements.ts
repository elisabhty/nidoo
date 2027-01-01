import type { SeanceLue } from './ical.ts'

export type AvisCours = { type: 'annule' | 'deplace' | 'salle'; uid: string; debut: string }

/** Les occurrences inchangées sont appariées avant de chercher un déplacement.
 * La disparition d'un cours peut être un export partiel : seule une annulation explicite fait foi. */
export function changements(avant: SeanceLue[], apres: SeanceLue[], maintenant = Date.now()): AvisCours[] {
  const avis: AvisCours[] = []
  const groupes = new Map<string, { anciens: Map<number, SeanceLue>; nouveaux: SeanceLue[] }>()
  for (const s of avant) {
    if (s.journee) continue
    if (!groupes.has(s.uid)) groupes.set(s.uid, { anciens: new Map(), nouveaux: [] })
    groupes.get(s.uid)!.anciens.set(Date.parse(s.debut), s)
  }
  const comparer = (a: SeanceLue, b: SeanceLue) => {
    if (a.annule || Date.parse(b.fin) <= maintenant) return
    const type = b.annule ? 'annule'
      : Date.parse(a.debut) !== Date.parse(b.debut) || Date.parse(a.fin) !== Date.parse(b.fin) ? 'deplace'
      : (a.salle ?? '').trim() !== (b.salle ?? '').trim() ? 'salle' : null
    if (type) avis.push({ type, uid: b.uid, debut: b.debut })
  }
  for (const s of apres) {
    const groupe = groupes.get(s.uid)
    if (!groupe || s.journee) continue
    const t = Date.parse(s.debut), a = groupe.anciens.get(t)
    if (!a) groupe.nouveaux.push(s)
    else { comparer(a, s); groupe.anciens.delete(t) }
  }
  for (const { anciens, nouveaux } of groupes.values()) {
    if (anciens.size !== 1 || nouveaux.length !== 1) continue
    const a = [...anciens.values()][0], b = nouveaux[0]
    // Une série hebdomadaire qui glisse hors des huit semaines ne s'est pas déplacée.
    if (Date.parse(a.fin) > maintenant && Math.abs(Date.parse(b.debut) - Date.parse(a.debut)) < 28 * 86400000) comparer(a, b)
  }
  return avis
}
