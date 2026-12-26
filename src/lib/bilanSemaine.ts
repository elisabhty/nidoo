// « La semaine de la famille », le dimanche soir (Elisa, 26 déc. : « le point sur les 7 derniers jours, dimanche soir quand on
// arrive sur l'appli : les tâches qui restent ? des gardes ? des nuits ? en ouvrant un mini cadre, avec suivant, suivant »).
// Une petite carte à pages : ce qu'on a vécu, les tâches qui restent, où dort l'enfant qui a deux maisons, les nuits du bébé,
// et la semaine qui vient. Une page sans rien à dire n'existe pas. Ici, seulement les calculs (rien de React, pour les tests).
import { direDate, ecart, jourDe, lundiDe, nuit, plus, type Cote, type Garde } from './garde'
import { compterReveils, journalDe, nuitDerniere, reglageDeLaNuit, quiCommence, type Changement, type ReglageNuits, type Reveil } from './nuits'

/** Le dimanche, à partir de 18 h : l'heure où part la notification. Avant, et le lundi matin, la carte attend dans « Pour toi ». */
export const HEURE_BILAN = 18
export const soirDuBilan = (now = new Date()) => now.getDay() === 0 && now.getHours() >= HEURE_BILAN

/** Le lundi de la semaine qu'on regarde : le lundi matin, c'est encore celle d'avant. */
export function lundiDuBilan(now = new Date()): string {
  const j = jourDe(now)
  return now.getDay() === 1 ? plus(j, -7) : lundiDe(j)
}
/** « Du 21 au 27 décembre », « Du 28 décembre au 3 janvier » */
export function direSemaine(lundi: string): string {
  const fin = plus(lundi, 6)
  return `Du ${lundi.slice(0, 7) === fin.slice(0, 7) ? direDate(lundi).replace(/ .*/, '') : direDate(lundi)} au ${direDate(fin)}`
}

// ───── Les tâches ─────
type Tache = { id: string; echeance?: string | null; created_at: string }
/** Ce qui presse d'abord, puis les miennes, puis les plus anciennes : le même ordre que sur l'accueil. */
export function rangerTaches<T extends Tache>(l: readonly T[], pourMoi: (t: T) => boolean): T[] {
  const poids = (t: T) => `${t.echeance ?? '9999'}|${pourMoi(t) ? 0 : 1}|${t.created_at}`
  return [...l].sort((a, b) => poids(a).localeCompare(poids(b)))
}

// ───── Deux maisons ─────
/** Des nuits de suite dans la même maison, dans une semaine de sept (`du` : 0 lundi … 6 dimanche). */
export type Sejour = { c: Cote; du: number; n: number }
export function sejoursDeLaSemaine(g: Garde, lundi: string): Sejour[] {
  const l: Sejour[] = []
  for (let i = 0; i < 7; i++) {
    const c = nuit(g, plus(lundi, i)), d = l[l.length - 1]
    if (d && d.c === c) d.n++
    else l.push({ c, du: i, n: 1 })
  }
  return l
}
export const nuitsChez = (l: Sejour[], c: Cote) => l.reduce((n, s) => n + (s.c === c ? s.n : 0), 0)
/** Des frères et sœurs qui dorment ensemble les deux semaines, chez le même autre parent : une seule page. */
export function memesNuits<X extends { lien: string; cote: Cote }>(l: { x: X; g: Garde }[], lundi: string): { x: X; g: Garde; tous: X[] }[] {
  const m = new Map<string, { x: X; g: Garde; tous: X[] }>()
  for (const { x, g } of l) {
    const cle = `${x.lien} ${x.cote} ${Array.from({ length: 14 }, (_, i) => nuit(g, plus(lundi, i))).join('')}`, deja = m.get(cle)
    if (deja) deja.tous.push(x)
    else m.set(cle, { x, g, tous: [x] })
  }
  return [...m.values()]
}

// ───── Les nuits du bébé ─────
/** `n` : combien de réveils ; null : rien n'a été noté cette nuit-là (ce n'est pas zéro, on ne sait pas). */
export type NuitPassee = { cle: string; n: number | null }
/** Les sept dernières nuits finies, de la plus ancienne à la dernière. */
export function septNuits(r: ReglageNuits, changements: readonly Changement[], reveils: Reveil[], now: Date): NuitPassee[] {
  const derniere = nuitDerniere(r, now)
  return Array.from({ length: 7 }, (_, i) => {
    const cle = plus(derniere, i - 6), n = compterReveils(journalDe(reveils, reglageDeLaNuit(r, changements, cle), cle, now))
    return { cle, n: n || null }
  })
}
/** La nuit la plus calme, s'il y en a une seule et qu'on peut comparer (au moins trois nuits notées). */
export function plusCalme(l: NuitPassee[]): NuitPassee | null {
  const notees = l.filter((x): x is { cle: string; n: number } => x.n !== null)
  if (notees.length < 3) return null
  const min = Math.min(...notees.map((x) => x.n)), k = notees.filter((x) => x.n === min)
  return k.length === 1 ? k[0] : null
}
/** Qui commence, les sept nuits qui viennent (à partir de `du`). */
export const quiVeille = (r: ReglageNuits, du: string) => Array.from({ length: 7 }, (_, i) => ({ cle: plus(du, i), qui: quiCommence(r, plus(du, i)) }))

// ───── La semaine qui vient ─────
/** Ce qui arrive d'ici la fin de la semaine suivante, sans ce qui est déjà passé (un séjour commencé compte encore : `fin`). */
export function aVenir<E extends { at: Date; fin?: Date }>(l: readonly E[], lundi: string, now: Date): E[] {
  const borne = plus(lundi, 14)
  return l.filter((x) => (x.fin ?? x.at).getTime() > now.getTime() && ecart(jourDe(x.at), borne) > 0).sort((a, b) => a.at.getTime() - b.at.getTime())
}
