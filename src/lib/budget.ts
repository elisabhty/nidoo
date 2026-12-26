// Le budget de la maison (Elisa, 26 déc. : « tout le monde a son budget commun ») : un seul pot, vu par ceux qu'on choisit ;
// une dépense « moi uniquement » n'est vue que de moi et n'entre dans aucun total. On note des dépenses, jamais des revenus,
// et jamais « qui doit combien ». Les règles sont dans la base (20261226203000_budget.sql) : ici, les mêmes, pour la démo.
import type { Acces } from './accesTaches'
import { lireArticle } from './courses'

export type Poste = 'courses' | 'logement' | 'enfants' | 'transports' | 'sante' | 'sorties' | 'cadeaux' | 'autres'
export const POSTES: { k: Poste; nom: string; art: string }[] = [
  { k: 'courses', nom: 'Courses', art: 'picto-courses' },
  { k: 'logement', nom: 'Logement', art: 'maison-maison' },
  { k: 'enfants', nom: 'Enfants', art: 'picto-activite' },
  { k: 'sorties', nom: 'Sorties', art: 'picto-sortie' },
  { k: 'transports', nom: 'Transports', art: 'picto-lieu' },
  { k: 'sante', nom: 'Santé', art: 'courses/pansements' },
  { k: 'cadeaux', nom: 'Cadeaux', art: 'picto-cadeau' },
  { k: 'autres', nom: 'Autres', art: 'picto-autre' },
]
export const posteDe = (k: Poste) => POSTES.find((p) => p.k === k) ?? POSTES[7]

/** Une ligne du ticket : ce qui est écrit, et son prix en centimes. */
export type ArticleTicket = { n: string; p: number }
export type SaisieDepense = { id: string; ou: string; /** en centimes */ total: number; jour: string; poste: Poste; articles: ArticleTicket[]; prive: boolean; /** elle se remet toute seule au début du mois */ mensuel: boolean }
export type Depense = SaisieDepense & { par: string | null; /** quelqu'un d'autre l'a corrigée */ modif?: string | null; le: string }
export type ReglageBudget = { /** le montant qu'on se donne pour le mois, en centimes */ repere: number | null; par: string | null; /** je choisis qui le voit */ regle: boolean; acces: Acces }
/** `budget` : null si je ne le vois pas (`ouvert`), ou si personne ne l'a encore ouvert. `depenses` : seulement ce que je peux voir. */
export type EtatBudget = { ouvert: boolean; /** ceux qui voient le budget (on sait à qui on confie sa dépense, même sans voir le total) */ voient: string[]; budget: ReglageBudget | null; depenses: Depense[] }

const milliers = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, '\u202f')
/** « 84,20 € » ; `rond` : « 412 € », sans les centimes. */
export function euro(c: number, rond = false): string {
  const x = rond ? Math.round(c / 100) * 100 : Math.round(c)
  return `${x < 0 ? '−' : ''}${milliers(Math.trunc(Math.abs(x) / 100))}${rond ? '' : `,${String(Math.abs(x) % 100).padStart(2, '0')}`}\u00a0€`
}
/** « 84,2 », « 84.20 € », « 1 240 » : en centimes ; null si ce n'est pas un montant. */
export function lireMontant(t: string): number | null {
  const m = /^(\d{1,7})(?:[.,](\d{0,2}))?$/.exec(t.replace(/[\s\u00a0\u202f€]/g, ''))
  const c = m ? Number(m[1]) * 100 + Number((m[2] ?? '').padEnd(2, '0')) : 0
  return c > 0 && c <= 100_000_000 ? c : null
}
/** Dans le champ : « 84,20 », « 12 ». */
export const ecrireMontant = (c: number) => (c % 100 ? `${Math.trunc(c / 100)},${String(c % 100).padStart(2, '0')}` : String(c / 100))

export const duMois = (l: readonly Depense[], mois: string) => l.filter((d) => d.jour.startsWith(mois))
const somme = (l: readonly Depense[]) => l.reduce((s, d) => s + (d.prive ? 0 : d.total), 0)
/** Les quatre tuiles : au-delà, « Autres » rassemble le reste. */
export function tuiles(l: readonly Depense[], mois: string) {
  const p = parPoste(l, mois)
  if (p.length <= 4) return { devant: p, reste: null }
  const reste = p.slice(3)
  return { devant: p.slice(0, 3), reste: { postes: reste, total: reste.reduce((s, x) => s + x.total, 0) } }
}
export const totalDuMois = (l: readonly Depense[], mois: string) => somme(duMois(l, mois))
/** Du plus gros au plus petit ; « Autres » toujours à la fin. */
export function parPoste(l: readonly Depense[], mois: string) {
  const vus = duMois(l, mois)
  return POSTES.map((p) => ({ ...p, total: somme(vus.filter((d) => d.poste === p.k)) }))
    .filter((p) => p.total > 0).sort((a, b) => Number(a.k === 'autres') - Number(b.k === 'autres') || b.total - a.total)
}

const jours = (a: string, b: string) => Math.abs(Date.parse(`${a}T12:00Z`) - Date.parse(`${b}T12:00Z`)) / 864e5
/** Le même ticket, déjà là : le même total, à un jour près (la date d'un ticket se lit parfois mal). */
export const dejaNote = (d: Pick<SaisieDepense, 'id' | 'total' | 'jour'>, l: readonly Depense[]) =>
  l.find((x) => x.id !== d.id && x.total === d.total && jours(x.jour, d.jour) <= 1)

/** Rangé la dernière fois : le même endroit va au même poste. */
export function posteHabituel(ou: string, l: readonly Depense[]): Poste | null {
  const c = plat(ou).trim()
  return c ? l.find((d) => plat(d.ou).trim() === c)?.poste ?? null : null
}

// ───── Les droits, comme dans la base ─────
type Reglage = Pick<ReglageBudget, 'par' | 'acces'>
export const voitBudget = (b: Reglage | null | undefined, moi: string) =>
  !!b && (b.par === moi || b.acces.visibilite === 'famille' || (b.acces.visibilite === 'selection' && b.acces.visible_par.includes(moi)))
export const regleBudget = (b: Reglage | null | undefined, moi: string) => !!b && (b.par ? b.par === moi : voitBudget(b, moi))
export const depenseVisible = (d: Pick<Depense, 'par' | 'prive'>, voit: boolean, moi: string) => d.par === moi || (voit && !d.prive)
export const peutCorriger = (d: Pick<Depense, 'par' | 'prive'>, voit: boolean, moi: string) => depenseVisible(d, voit, moi)
export const peutRetirer = (d: Pick<Depense, 'par' | 'prive'>, regle: boolean, moi: string) => d.par === moi || (regle && !d.prive)

// ───── Chaque mois ─────
/** Ce qui se remet tout seul (loyer, cantine) ; `dernier` : le dernier mois où elle a été posée. Comme dans la base, pour la démo. */
export type Mensuelle = Pick<SaisieDepense, 'ou' | 'total' | 'poste' | 'prive'> & { id: string; jour: number; par: string | null; dernier: string }
export function aReporter(m: Mensuelle, mois: string): string[] {
  const jours: string[] = []
  let [a, n] = m.dernier.split('-').map(Number)
  while (jours.length < 24) {
    if (++n > 12) (n = 1, a++)
    const cle = `${a}-${String(n).padStart(2, '0')}`
    if (cle > mois) break
    jours.push(`${cle}-${String(Math.min(m.jour, new Date(Date.UTC(a, n, 0)).getUTCDate())).padStart(2, '0')}`)
  }
  return jours.slice(-12)
}

// ───── Le ticket et la liste de courses ─────
const plat = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').replace(/æ/g, 'ae')
const RIEN = new Set('de du des la le les au aux et en a d l un une pour avec sans sur kg gr cl ml lot sachet paquet boite bouteille pack barquette pot'.split(' '))
/** Ce qui précise sans changer l'article : le ticket ne l'écrit pas toujours. */
const DETAIL = new Set('bio frais fraiche plein air demi ecreme entier entiere nature rouge vert verte blanc blanche jaune noir noire petit petite gros grosse grand grande tranche rape moulu doux douce surgele maison liquide bebe complet epaisse nouveau nouvelle leger allege'.split(' '))
/** « pomme » n'est pas « pomme de terre » : ce mot en plus sur le ticket en fait autre chose. */
const AUTRE_CHOSE: Record<string, string[]> = { pomme: ['terre', 'compote', 'jus'], lait: ['coco', 'corp', 'demaquillant', 'chocolat', 'amande', 'soja', 'avoine'], pain: ['epice', 'mie', 'burger', 'chocolat'], beurre: ['cacahuete', 'cacah'], haricot: [], orange: ['jus'], citron: ['jus'], tomate: ['sauce', 'concentre', 'ketchup', 'soupe'], poulet: ['bouillon', 'nugget'], creme: ['solaire', 'main', 'dessert', 'marron'], riz: ['lait'], eau: ['javel', 'toilette'] }
const un = (m: string) => (m.length > 3 ? m.replace(/(?:s|x)$/, '') : m)
const mots = (t: string) => plat(t).split(/[^a-z]+/).filter((m) => m.length > 1 && !RIEN.has(m)).map(un)
/** « tom » et « yaou » sur le ticket disent « tomate » et « yaourt ». */
const pareil = (voulu: string, ecrit: string) => voulu === ecrit || (ecrit.length >= 3 && voulu.startsWith(ecrit)) || (voulu.length >= 4 && ecrit.startsWith(voulu) && ecrit.length - voulu.length <= 2)

/** La ligne du ticket où se trouve cet article de la liste, ou -1. */
export function surLeTicket(titre: string, articles: readonly ArticleTicket[]): number {
  const m = mots(lireArticle(titre).nom)
  const durs = m.filter((x) => !DETAIL.has(x)), voulus = durs.length ? durs : m
  if (!voulus.length) return -1
  const non = AUTRE_CHOSE[voulus[0]]?.filter((x) => !m.some((y) => pareil(x, y))) ?? []
  return articles.findIndex((a) => {
    const e = mots(a.n)
    return voulus.every((v) => e.some((x) => pareil(v, x))) && !e.some((x) => non.some((y) => pareil(y, x) && !voulus.includes(x)))
  })
}

/** Le prix de la liste, d'après les derniers tickets : seulement si on connaît au moins la moitié des articles (et deux). */
export function estimerListe(titres: readonly string[], depenses: readonly Depense[]): number | null {
  const tickets = depenses.filter((d) => d.poste === 'courses' && d.articles.length).sort((a, b) => b.jour.localeCompare(a.jour))
  if (!titres.length || !tickets.length) return null
  const prix = titres.flatMap((t) => {
    for (const d of tickets) {
      const i = surLeTicket(t, d.articles)
      if (i >= 0 && d.articles[i].p > 0) return [d.articles[i].p]
    }
    return []
  }).sort((a, b) => a - b)
  if (prix.length < 2 || prix.length * 2 < titres.length) return null
  // les autres : au prix du milieu
  return prix.reduce((s, x) => s + x, 0) + prix[Math.floor(prix.length / 2)] * (titres.length - prix.length)
}
