// Exporter le budget (Elisa, 26 déc.) : la période qu'on veut, dans un classeur pour Excel (budgetPdf.ts fait la feuille à imprimer).
// Ce fichier se transmet : une dépense « moi uniquement » n'y est pas, et l'écran le dit.
import { lusSurLeTicket, parPoste, parts, posteDe, POSTES, totalDuMois, type Depense } from './budget'
import { classeur, colonne, type Page } from './classeur'
import { dansLaPeriode, nomDePeriode, type Bornes } from './periode'

export const deLaPeriode = (l: readonly Depense[], p: Bornes) => l.filter((d) => dansLaPeriode(d.jour, p) && !d.prive).sort((a, b) => a.jour.localeCompare(b.jour) || a.le.localeCompare(b.le))
export const moisDe = (l: readonly Depense[]) => [...new Set(l.map((d) => d.jour.slice(0, 7)))].sort()
const majuscule = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)
export const nomDuMois = (m: string, annee = true) => majuscule(new Date(`${m}-15T12:00`).toLocaleDateString('fr-FR', { month: 'long', ...(annee ? { year: 'numeric' } : {}) }))

/** Une ligne par dépense, ou par catégorie quand le ticket est réparti : filtrer « Enfants » dans Excel donne alors le bon total. */
export function pagesDuBudget(tout: readonly Depense[], p: Bornes, prenom: (id: string | null) => string): Page[] {
  const l = deLaPeriode(tout, p), mois = moisDe(l), somme = l.reduce((s, d) => s + d.total, 0)
  const n = l.reduce((s, d) => s + parts(d).length, 0)
  const pages: Page[] = [{
    nom: 'Dépenses', largeurs: [12, 30, 14, 13, 16, 22], total: true,
    lignes: [['Date', 'Quoi', 'Catégorie', 'Montant', 'Ajouté par', 'À savoir'],
      ...l.flatMap((d) => parts(d).map((x, i, s) => [{ jour: d.jour }, d.ou || posteDe(d.poste).nom, posteDe(x.k).nom, { euros: x.total }, prenom(d.par),
        [d.total < 0 && 'Remboursement', d.mensuel && 'Chaque mois', s.length > 1 && 'Ticket réparti'].filter(Boolean).join(', ') || null])),
      ['Total', null, null, { euros: somme, f: `SUM(D2:D${n + 1})` }]],
  }]
  const colonnes = [...POSTES].filter((x) => mois.some((m) => parPoste(l, m).some((y) => y.k === x.k)))
  pages.push({
    nom: 'Par mois', largeurs: [18, ...colonnes.map(() => 12), 13], total: mois.length > 1,
    lignes: [['Mois', ...colonnes.map((c) => c.nom), 'Total'],
      ...mois.map((m, i) => [nomDuMois(m), ...colonnes.map((c) => ({ euros: parPoste(l, m).find((y) => y.k === c.k)?.total ?? 0 })), { euros: totalDuMois(l, m), f: `SUM(B${i + 2}:${colonne(colonnes.length)}${i + 2})` }]),
      ...(mois.length > 1 ? [['Total', ...colonnes.map((c, i) => ({ euros: mois.reduce((s, m) => s + (parPoste(l, m).find((y) => y.k === c.k)?.total ?? 0), 0), f: `SUM(${colonne(i + 1)}2:${colonne(i + 1)}${mois.length + 1})` })), { euros: somme, f: `SUM(${colonne(colonnes.length + 1)}2:${colonne(colonnes.length + 1)}${mois.length + 1})` }]] : [])],
  })
  const articles = l.flatMap((d) => lusSurLeTicket(d.articles).map((a) => [{ jour: d.jour }, d.ou, a.n, a.q ?? 1, { euros: a.p }, posteDe(a.k ?? d.poste).nom]))
  if (articles.length) pages.push({ nom: 'Articles', largeurs: [12, 26, 34, 10, 11, 14], lignes: [['Date', 'Magasin', 'Article', 'Quantité', 'Payé', 'Catégorie'], ...articles] })
  return pages
}

/** (« Budget octobre à décembre 2026 » : la majuscule est celle de « Budget ») */
export const nomDuFichier = (p: Bornes, filtre = '') => { const n = nomDePeriode(p); return [filtre.replace(/[^\p{L}\p{N} ]/gu, ' ').trim().replace(/ +/g, ' '), n.charAt(0).toLowerCase() + n.slice(1)].filter(Boolean).join(' ') }
export const excelDuBudget = (tout: readonly Depense[], p: Bornes, prenom: (id: string | null) => string, filtre?: string) =>
  new File([classeur(pagesDuBudget(tout, p, prenom))], `Budget ${nomDuFichier(p, filtre)}.xlsx`, { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
