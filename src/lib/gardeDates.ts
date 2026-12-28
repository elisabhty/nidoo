// Les dates particulières d'un planning de garde (Elisa, 27 déc. : « modifier avec un petit crayon, juste mettre les jours qu'il
// a, et les jours de relais ») : quelques nuits, choisies sur le calendrier, qui ne suivent pas le rythme. Elles partent avec la
// proposition, et l'autre parent accepte le tout. Le calcul reste celui de garde.ts : une date particulière y compte comme une
// nuit décidée à deux, que la base ajoute aussi pour l'agenda, les widgets et les rappels (private.deux_echanges).
import { autreCote, ecart, gardesPassees, nuit, plus, vacancesDuJour, type Cote, type Echange, type Garde, type Passe, type Rythme, type Vacance } from './garde'

export type Dates = Partial<Record<Cote, string[]>>
/** Un planning complet : le rythme, la zone scolaire, et les dates choisies à la main (pour chaque maison, les nuits). */
export type Planning = Rythme & { zone?: string; dates?: Dates }
/** `planning` : la nuit vient du planning lui-même, pas d'une demande : elle peut encore changer. */
type Decidee = Echange & { planning?: boolean }
export const MAX_DATES = 60

export const datesDe = (r: object | null | undefined): { j: string; c: Cote }[] => (['a', 'b'] as const).flatMap((c) => ((r as { dates?: Dates } | null | undefined)?.dates?.[c] ?? []).map((j) => ({ j, c }))).sort((x, y) => x.j.localeCompare(y.j))
/** Un planning, avec ses dates particulières et les changements déjà acceptés. Il porte ses vacances (`ecole.periodes`) ; un planning
 *  d'avant, sa zone : on lit alors `vacances`. `passes` : ceux qu'il a remplacés, pour les nuits déjà passées. */
export const gardeAvec = (r: Planning, vacances: Vacance[], echanges: Echange[] = [], passes?: Passe[] | null): Garde => ({
  rythme: r, vacances: r.ecole?.periodes ?? vacances, passes: gardesPassees(passes, echanges),
  echanges: [...datesDe(r).map(({ j, c }): Decidee => ({ pour: c, prend: j, rend: null, planning: true })), ...echanges.filter((e) => !(e as Decidee).planning)],
})
/** Cette nuit a déjà été changée par une demande acceptée. */
export const dejaChangee = (g: Garde, j: string) => g.echanges.some((e) => !(e as Decidee).planning && (e.prend === j || e.rend === j))
/** Peut-on demander cette nuit ? Comme `nuitDemandable`, mais une date particulière du planning se demande comme une autre. */
export const demandable = (g: Garde, pour: Cote, j: string, aujourdhui: string) => j >= aujourdhui && ecart(aujourdhui, j) <= 180 && nuit(g, j) !== pour && !dejaChangee(g, j)
/** Peut-on changer cette nuit au crayon ? À venir, et pas déjà modifiée par une demande acceptée. */
export const crayonnable = (g: Garde, j: string, aujourdhui: string) => j >= aujourdhui && ecart(aujourdhui, j) <= 365 && !dejaChangee(g, j)

const ranger = (l: { j: string; c: Cote }[]): Dates | undefined => {
  const d: Dates = {}
  for (const c of ['a', 'b'] as const) { const x = l.filter((y) => y.c === c).map((y) => y.j); if (x.length) d[c] = x }
  return d.a || d.b ? d : undefined
}
/** Le même planning, avec ces dates-là (sans la clé, quand il n'y en a plus). */
export function avecDates<R extends Planning>(r: R, l: { j: string; c: Cote }[]): R {
  const { dates: _, ...reste } = r, d = ranger(l)
  return (d ? { ...reste, dates: d } : reste) as R
}
const sansDates = (r: Planning, vacances: Vacance[]): Garde => ({ rythme: r, vacances, echanges: [] })
/** Cette nuit-là, l'autre maison. Si c'est ce que le rythme dit déjà, la date n'est plus particulière. */
export function changerNuit<R extends Planning>(r: R, vacances: Vacance[], j: string): R {
  const c = autreCote(nuit(gardeAvec(r, vacances), j)), l = datesDe(r).filter((x) => x.j !== j)
  return avecDates(r, nuit(sansDates(r, vacances), j) === c ? l : [...l, { j, c }].sort((x, y) => x.j.localeCompare(y.j)))
}
/** Avant d'envoyer : une date que le rythme dit déjà (il a changé entre-temps) n'est plus particulière. */
export const epurer = <R extends Planning>(r: R, vacances: Vacance[]): R => (r.dates ? avecDates(r, datesDe(r).filter((x) => nuit(sansDates(r, vacances), x.j) !== x.c)) : r)
/** « Toutes les deux semaines » : cette nuit change dans le rythme lui-même. Pas pendant des vacances partagées (le rythme n'y
 *  compte pas), ni si une maison n'aurait plus aucune nuit. */
export function repeterNuit<R extends Planning>(r: R, vacances: Vacance[], j: string): R | null {
  if (vacancesDuJour(sansDates(r, vacances), j)) return null
  const k = (((ecart(r.ref, j) % 14) + 14) % 14), c = nuit(gardeAvec(r, vacances), j)
  if (r.cycle[k] === c) return null
  const cycle = `${r.cycle.slice(0, k)}${c}${r.cycle.slice(k + 1)}`
  if (!/a/.test(cycle) || !/b/.test(cycle)) return null
  const n: R = { ...r, modele: 'perso', cycle }
  return avecDates(n, datesDe(r).filter((x) => nuit(sansDates(n, vacances), x.j) !== x.c))
}
/** Un planning qu'on rouvre : les dates passées n'ont plus rien à dire (on garde le mois en cours, encore affiché). */
export const datesAVenir = <R extends Planning>(r: R, aujourdhui: string): R => (r.dates ? avecDates(r, datesDe(r).filter((x) => x.j >= `${aujourdhui.slice(0, 7)}-01`)) : r)
export const datesValables = (d: unknown): boolean => d === undefined || (!!d && typeof d === 'object' && Object.entries(d).every(([k, v]) => (k === 'a' || k === 'b') && Array.isArray(v) && v.every((x) => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x))) && datesDe({ dates: d as Dates }).length <= MAX_DATES)
/** Des nuits qui se suivent dans la même maison : « du 5 au 8 février » se dit mieux que quatre dates. `au` : le lendemain de la dernière. */
export function suites(l: { j: string; c: Cote }[]): { du: string; au: string; n: number; c: Cote }[] {
  const r: { du: string; au: string; n: number; c: Cote }[] = []
  for (const { j, c } of l) { const d = r[r.length - 1]; if (d && d.c === c && d.au === j) { d.au = plus(j, 1); d.n++ } else r.push({ du: j, au: plus(j, 1), n: 1, c }) }
  return r
}
