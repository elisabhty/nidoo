// Le budget de la maison (Elisa, 26 déc. : « tout le monde a son budget commun ») : un seul pot, vu par ceux qu'on choisit ;
// une dépense « moi uniquement » n'est vue que de moi et n'entre dans aucun total. On note des dépenses, jamais des revenus,
// et jamais « qui doit combien ». Les règles sont dans la base (20261226203000_budget.sql) : ici, les mêmes, pour la démo.
import { ecrireChamp, lirePrix, prix } from './devise'
import type { Acces } from './accesTaches'
import type { Enveloppe } from './enveloppes'
import { lireArticle, lireQte } from './courses'

/** Les catégories, par familles (Elisa, 2 janv. : « il en faudrait beaucoup plus… genre là c'est shopping »), chacune avec son Mochi en
 *  situation (« des icônes du panda Mochi avec une tonne de vêtements, un peu humoristique » : public/art/mochi). Les huit premières clés
 *  datent du 26 décembre : elles ne changent pas, les dépenses déjà notées les gardent. La base les contrôle
 *  (20270102000000_plus_de_categories.sql). */
const LISTE = {
  'Au quotidien': { courses: 'Courses', resto: 'Restos', shopping: 'Shopping', sante: 'Santé', beaute: 'Beauté', animaux: 'Animaux' },
  'La maison': { logement: 'Logement', energie: 'Énergie', telephone: 'Téléphone', deco: 'Déco', travaux: 'Travaux', jardin: 'Jardin', menage: 'Ménage' },
  'La famille': { enfants: 'Enfants', bebe: 'Bébé', ecole: 'École', sport: 'Sport', cadeaux: 'Cadeaux', fetes: 'Fêtes' },
  'Les trajets': { voiture: 'Voiture', carburant: 'Carburant', transports: 'Transports', vacances: 'Vacances' },
  'Les loisirs': { sorties: 'Sorties', loisirs: 'Loisirs', livres: 'Livres', abonnements: 'Abonnements', hightech: 'High-tech' },
  'Les papiers': { assurances: 'Assurances', banque: 'Banque', impots: 'Impôts', epargne: 'Épargne', dons: 'Dons', travail: 'Travail', autres: 'Autres' },
} as const
type Familles = typeof LISTE
export type Poste = { [F in keyof Familles]: keyof Familles[F] }[keyof Familles]
export const FAMILLES_POSTES = Object.entries(LISTE).map(([nom, l]) => ({ nom, postes: Object.entries(l).map(([k, n]) => ({ k: k as Poste, nom: n as string, art: `mochi/${k}` })) }))
export const POSTES = FAMILLES_POSTES.flatMap((f) => f.postes)
const AUTRES = POSTES.find((p) => p.k === 'autres')!
/** (une catégorie plus récente que cette version de l'appli : « Autres ») */
export const posteDe = (k: Poste) => POSTES.find((p) => p.k === k) ?? AUTRES
/** Celles qu'on montre d'abord : les plus utilisées ici depuis trois mois, puis les plus courantes ; celle qui est choisie y est toujours. */
const COURANTES: Poste[] = ['courses', 'shopping', 'resto', 'logement', 'sante', 'enfants', 'voiture', 'sorties', 'ecole', 'beaute', 'cadeaux']
export function postesFrequents(l: readonly Pick<Depense, 'poste' | 'jour'>[], choisi: Poste | null, combienAuPlus = COURANTES.length): Poste[] {
  const compte = new Map<Poste, number>(), debut = l.reduce((m, d) => (d.jour > m ? d.jour : m), '').slice(0, 7), depuis = debut ? moisAvant(debut, 2) : ''
  for (const d of l) if (d.poste !== 'autres' && d.jour >= depuis && POSTES.some((p) => p.k === d.poste)) compte.set(d.poste, (compte.get(d.poste) ?? 0) + 1)
  const tri = [...new Set([...[...compte].sort((a, b) => b[1] - a[1]).map(([k]) => k), ...COURANTES])].slice(0, combienAuPlus)
  return choisi && !tri.includes(choisi) ? [...tri.slice(0, -1), choisi] : tri
}
const moisAvant = (m: string, n: number) => new Date(Date.UTC(Number(m.slice(0, 4)), Number(m.slice(5, 7)) - 1 - n, 1)).toISOString().slice(0, 7)

/** Une ligne du ticket : ce qui est écrit, et ce qu'on a payé pour elle en centimes ; `q` : on en a pris plusieurs (« 2 x 2,00 » : 2, et
 *  4 € en tout) ; `k` : elle compte dans une autre catégorie que le ticket. */
export type ArticleTicket = { n: string; p: number; q?: number; k?: Poste }
/** Combien d'articles, comme le compte le ticket : deux sachets de fromage font deux. */
export const combien = (l: readonly ArticleTicket[]) => l.reduce((s, a) => s + (a.q ?? 1), 0)
/** Une partie du montant mise ailleurs, sans article lu (« 20 € d'Enfants »). */
export const PART = 'Une partie'
export const lusSurLeTicket = (l: readonly ArticleTicket[]) => l.filter((a) => a.n !== PART)
export type SaisieDepense = { id: string; ou: string; /** en centimes ; négatif : un remboursement */ total: number; jour: string; poste: Poste; articles: ArticleTicket[]; prive: boolean; /** elle se remet toute seule au début du mois */ mensuel: boolean; /** le budget où elle compte ; null ou absent : la maison (enveloppes.ts) */ enveloppe?: string | null }
export type Depense = SaisieDepense & { par: string | null; /** quelqu'un d'autre l'a corrigée */ modif?: string | null; le: string }
export type ReglageBudget = { /** le montant qu'on se donne pour le mois, en centimes */ repere: number | null; par: string | null; /** je choisis qui le voit */ regle: boolean; acces: Acces }
/** `budget` : null si je ne le vois pas (`ouvert`), ou si personne ne l'a encore ouvert. `depenses` : seulement ce que je peux voir. */
export type EtatBudget = { ouvert: boolean; /** ceux qui voient le budget (on sait à qui on confie sa dépense, même sans voir le total) */ voient: string[]; budget: ReglageBudget | null; depenses: Depense[]; /** les budgets à part que je vois : « Vacances », « Noël »… ; leurs dépenses sont dans `depenses` */ autres?: Enveloppe[] }

/** « 84,20 € », ou dans la monnaie de la maison (src/lib/devise.ts) ; `rond` : « 412 € », sans les centimes. */
export const euro = (c: number, rond = false): string => prix(c, rond)
/** « 84,2 », « 84.20 € », « 1 240 » : en centièmes ; null si ce n'est pas un montant. */
export const lireMontant = (t: string): number | null => lirePrix(t)
/** Dans le champ : « 84,20 », « 12 ». */
export const ecrireMontant = (c: number) => ecrireChamp(c)

/** « +25,00 € » : ce qui revient. */
export const euroSigne = (c: number, rond = false) => (c < 0 ? `+${euro(-c, rond)}` : euro(c, rond))

/** Le ticket réparti : ce qui va dans chaque catégorie, celle du ticket d'abord. La somme fait toujours le total. */
export function parts(d: Pick<SaisieDepense, 'total' | 'poste' | 'articles'>): { k: Poste; total: number }[] {
  const ailleurs = new Map<Poste, number>()
  for (const a of d.articles) if (a.k && a.k !== d.poste && a.p > 0) ailleurs.set(a.k, (ailleurs.get(a.k) ?? 0) + a.p)
  let reste = d.total
  const l: { k: Poste; total: number }[] = []
  // (une remise sur le ticket : les articles peuvent faire plus que ce qu'on a payé)
  for (const [k, t] of ailleurs) {
    const x = Math.min(t, Math.max(0, reste))
    if (x > 0) (l.push({ k, total: x }), (reste -= x))
  }
  return reste || !l.length ? [{ k: d.poste, total: reste }, ...l] : l
}
export const partDe = (d: Pick<SaisieDepense, 'total' | 'poste' | 'articles'>, k: Poste) => parts(d).find((p) => p.k === k)?.total ?? 0

export const duMois = (l: readonly Depense[], mois: string) => l.filter((d) => d.jour.startsWith(mois))
const somme = (l: readonly Depense[]) => l.reduce((s, d) => s + (d.prive ? 0 : d.total), 0)
/** Ce qu'il reste, jusqu'à la fin du mois et aujourd'hui compris : « 38 € par jour », ou par semaine tant qu'il y en a plus d'une. */
export function rythme(reste: number, auj: string): { c: number; par: 'jour' | 'semaine' } | null {
  const [a, m, j] = auj.split('-').map(Number), jours = new Date(a, m, 0).getDate() - j + 1
  const c = jours > 7 ? (reste / jours) * 7 : reste / jours
  return jours > 1 && c >= 100 ? { c: Math.floor(c), par: jours > 7 ? 'semaine' : 'jour' } : null
}
export const totalDuMois = (l: readonly Depense[], mois: string) => somme(duMois(l, mois))
/** Du plus gros au plus petit ; « Autres » toujours à la fin. */
export function parPoste(l: readonly Depense[], mois: string) {
  const vus = duMois(l, mois)
  return POSTES.map((p) => ({ ...p, total: vus.reduce((s, d) => s + (d.prive ? 0 : partDe(d, p.k)), 0) }))
    .filter((p) => p.total !== 0).sort((a, b) => Number(a.k === 'autres') - Number(b.k === 'autres') || b.total - a.total)
}

const jours = (a: string, b: string) => Math.abs(Date.parse(`${a}T12:00Z`) - Date.parse(`${b}T12:00Z`)) / 864e5
/** Le même ticket, déjà là : le même total, à un jour près (la date d'un ticket se lit parfois mal) ; ou ce qui se remet chaque mois, et dont
 *  la facture arrive ensuite (le loyer noté le 5, sa quittance du 7). */
export const dejaNote = (d: Pick<SaisieDepense, 'id' | 'total' | 'jour' | 'enveloppe'>, l: readonly Depense[]) =>
  l.find((x) => x.id !== d.id && x.total === d.total && (jours(x.jour, d.jour) <= 1 || (!!x.mensuel && (x.enveloppe ?? null) === (d.enveloppe ?? null) && x.jour.slice(0, 7) === d.jour.slice(0, 7))))

/** Rangé la dernière fois : le même endroit va au même poste. */
export function posteHabituel(ou: string, l: readonly Depense[]): Poste | null {
  const c = plat(ou).trim()
  return c ? l.find((d) => plat(d.ou).trim() === c)?.poste ?? null : null
}

/** Ce qu'on achète pour un enfant, reconnu sur un ticket de courses. */
const BEBE = /COUCHE|PAMPERS|LINGETTES? (?:BB|BEBE)|LAIT (?:[123](?:ER|E|EME)? AGE|CROISS|INFANT|SUITE)|PETITS? POTS?\b|BLEDI|\bBEBE\b|\bBB\b|BIBERON|TETINE|NAPP(?:Y|IES)|DIAPER|\bBABY|PACIFIER|WINDEL|SCHNULLER|SAUGLING|PANAL(?:ES)?\b|CHUPETE|FRALDA|CHUPETA|MAMADEIRA|PANNOLIN|CIUCCIO|OMOGENEIZZAT/
const ENFANT = /JOUET|CAHIER|CARTABLE|CLASSEUR|\bTOYS?\b|SPIELZEUG|JUGUETE|BRINQUEDO|GIOCATTOL/
const pourUnEnfant = (n: string): Poste | null => (BEBE.test(n) ? 'bebe' : ENFANT.test(n) ? 'enfants' : null)
/** Les articles rangés tout seuls : comme la dernière fois ; sinon, sur un ticket de courses, ce qui est pour un bébé ou un enfant a sa catégorie. */
export function rangerArticles(articles: readonly ArticleTicket[], poste: Poste, l: readonly Depense[]): ArticleTicket[] {
  const connus = new Map<string, Poste>()
  for (const d of [...l].sort((a, b) => a.jour.localeCompare(b.jour))) if (d.poste === poste) for (const a of lusSurLeTicket(d.articles)) connus.set(plat(a.n), a.k ?? d.poste)
  return articles.map(({ k: _, ...a }) => {
    const { n, p } = a, k = connus.get(plat(n)) ?? ((poste === 'courses' ? pourUnEnfant(plat(n).toUpperCase()) : null) ?? poste)
    return k === poste || p <= 0 ? a : { ...a, k }
  })
}

// ───── Chercher ─────
export type Trouvee = { d: Depense; /** ce qui a répondu, quand ce n'est pas le nom : l'article et son prix */ article?: ArticleTicket }
/** Un magasin, un article, un montant, une catégorie, un prénom, un mois : tous les mots doivent y être. */
export function chercher(q: string, l: readonly Depense[], prenom: (id: string) => string | undefined): Trouvee[] {
  const voulus = plat(q).replace(/(\d)[\s\u202f](?=\d{3}(?!\d))/g, '$1').replace(/[€£$₺₹₪¥₫₽₴"«»]|\b(?:f cfa|dh|kr)\b/g, ' ').split(/\s+/).filter(Boolean).map((m) => m.replace(/^(\d+)[.,](\d{1,2})$/, '$1,$2'))
  if (!voulus.length) return []
  return [...l].sort((a, b) => b.jour.localeCompare(a.jour)).flatMap((d) => {
    const mois = new Date(`${d.jour}T12:00`).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }), abs = Math.abs(d.total)
    const nom = plat(d.ou), dits = [nom, ...parts(d).map((p) => plat(posteDe(p.k).nom)), plat(mois), d.par ? plat(prenom(d.par) ?? '') : '', d.total < 0 ? 'remboursement' : '', d.mensuel ? 'chaque mois' : ''].join(' ')
    const montant = `${Math.trunc(abs / 100)},${String(abs % 100).padStart(2, '0')}`
    const colle = (m: string) => dits.split(/[^\p{L}\p{M}\p{N}]+/u).some((x) => x.startsWith(m)) || (m.length > 3 && dits.includes(m)) || (/^\d+(,\d*)?$/.test(m) && montant.startsWith(m) && (m.includes(',') || montant.split(',')[0] === m))
    const reste = voulus.filter((m) => !colle(m))
    if (!reste.length) return [{ d }]
    const article = lusSurLeTicket(d.articles).find((a) => reste.every((m) => plat(a.n).split(/[^\p{L}\p{M}\p{N}]+/u).some((x) => x.length > 1 && (x.startsWith(m) || (x.length > 2 && un(m).startsWith(x))))))
    return article ? [{ d, article }] : []
  })
}

/** Ce que vaut ce qu'on a trouvé : le prix de l'article, la part de la catégorie choisie, sinon toute la dépense. */
export const vautIci = ({ d, article }: Trouvee, poste: Poste | null) => (article ? article.p : poste ? partDe(d, poste) : d.total)
/** Ce qu'on a trouvé, comme des dépenses entières (pour l'exporter) : « Couches T5, Le Grand Panier, 18,90 € ». */
export const enDepenses = (l: readonly Trouvee[], poste: Poste | null): Depense[] => l.map(({ d, article }) =>
  article ? { ...d, ou: [`${nomArticle(article.n)}${article.q ? ` ×${article.q}` : ''}`, d.ou].filter(Boolean).join(', '), total: article.p, poste: article.k ?? d.poste, articles: [] }
    : poste && parts(d).length > 1 ? { ...d, poste, total: partDe(d, poste), articles: lusSurLeTicket(d.articles).filter((a) => (a.k ?? d.poste) === poste).map(({ k: _, ...a }) => a) } : d)
/** « TOM GRAPPE » se lit « Tom grappe ». */
export const nomArticle = (n: string) => (n === n.toUpperCase() ? n.charAt(0) + n.slice(1).toLowerCase() : n)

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
export type Mensuelle = Pick<SaisieDepense, 'ou' | 'total' | 'poste' | 'prive' | 'enveloppe'> & { id: string; jour: number; par: string | null; dernier: string }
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
const mots = (t: string) => plat(t).split(/[^\p{L}\p{M}]+/u).filter((m) => m.length > 1 && !RIEN.has(m)).map(un)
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

const EMBALLE = new Set(['paquet', 'sachet', 'pot', 'brique', 'bouteille', 'canette', 'pack', 'lot', 'barquette', 'filet', 'tube', 'flacon', 'tablette', 'plaquette', 'bidon', 'sac', 'boîte', 'bocal', 'carton', 'recharge'])
/** Combien on en veut : « 2 sachets », oui ; un nombre seul, seulement si le ticket le vend à la pièce (« 3 x 0,99 » ; « Œufs · 6 » reste une boîte). */
const voulu = (t: string, a: ArticleTicket) => { const q = lireQte(lireArticle(t).qte); return q && Number.isInteger(q.n) && (EMBALLE.has(q.u) || (!q.u && !!a.q)) ? Math.max(1, q.n) : 1 }
/** Le prix de la liste, d'après les derniers tickets : seulement si on connaît au moins la moitié des articles (et deux). */
export function estimerListe(titres: readonly string[], depenses: readonly Depense[]): number | null {
  const tickets = depenses.filter((d) => d.poste === 'courses' && d.articles.length).sort((a, b) => b.jour.localeCompare(a.jour))
  if (!titres.length || !tickets.length) return null
  const prix = titres.flatMap((t) => {
    for (const d of tickets) {
      const i = surLeTicket(t, d.articles)
      // (deux sachets sur le ticket, un seul sur la liste : le prix d'un sachet)
      if (i >= 0 && d.articles[i].p > 0) return [Math.round(d.articles[i].p / (d.articles[i].q ?? 1)) * voulu(t, d.articles[i])]
    }
    return []
  }).sort((a, b) => a - b)
  if (prix.length < 2 || prix.length * 2 < titres.length) return null
  // les autres : au prix du milieu
  return prix.reduce((s, x) => s + x, 0) + prix[Math.floor(prix.length / 2)] * (titres.length - prix.length)
}
