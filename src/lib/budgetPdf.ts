// Le budget en PDF (Elisa, 26 déc.) : le total, ce qui va où, puis chaque dépense, au style des autres feuilles de Nidoo. Pour une
// année, les mois côte à côte. Rien de « moi uniquement » (budgetExport.ts).
import type { jsPDF as JsPDF } from 'jspdf'
import { euro as enChiffres, euroSigne as enChiffresSigne, parPoste, parts, posteDe, POSTES, type Depense, type Poste } from './budget'
import { deLaPeriode, moisDe, nomDuFichier, nomDuMois } from './budgetExport'
import { devise, signe } from './devise'
import { chargerImage, ecritDansLePdf, fichierPdf, couper, logo, POLICES, prechargerPdf, propre } from './pdfBase'
import { moisEntiers, nomDePeriode, type Bornes } from './periode'

/** Un signe que la police du PDF n'a pas (« ₺ », « ₹ ») : son code, « TRY », « INR ». */
const lisible = (t: string) => (ecritDansLePdf(signe()) ? t : t.replace(signe(), ` ${devise()} `).replace(/\s+/g, '\u00a0').trim())
const euro = (c: number, rond = false) => lisible(enChiffres(c, rond)), euroSigne = (c: number, rond = false) => lisible(enChiffresSigne(c, rond))
const ENCRE = '#1D1A2B', BRUME = '#5F5A73', TRAIT = '#E4DDF4', VERT = '#2F7A55', PT = 0.3528
const M = 15, L = 210 - 2 * M, BAS = 283

export async function pdfBudget(tout: readonly Depense[], p: Bornes, o: { famille?: string; /** « Vacances » : un budget à part ; absent, celui de la maison */ budget?: string; /** son image, en haut */ image?: string; /** son montant vaut pour tout, pas pour un mois */ enTout?: boolean; /** « Santé », « « couches » » : seulement ce qu'on a cherché */ filtre?: string; repere?: number | null; prenom: (id: string | null) => string }): Promise<File> {
  const nomme = [o.budget, o.filtre].filter(Boolean).join(' '), l = deLaPeriode(tout, p), mois = moisDe(l), nom = nomDePeriode(p), plusieurs = p.du.slice(0, 7) !== p.au.slice(0, 7)
  const total = l.reduce((s, d) => s + d.total, 0)
  const postes = POSTES.map((x) => ({ ...x, total: mois.reduce((s, m) => s + (parPoste(l, m).find((y) => y.k === x.k)?.total ?? 0), 0) })).filter((x) => x.total !== 0).sort((a, b) => b.total - a.total)
  const [{ jsPDF, polices }, ...images] = await Promise.all([prechargerPdf(), chargerImage(`./art/${o.image ?? 'picto-courses'}.webp`), ...postes.map((x) => chargerImage(`./art/${x.art}.webp`))])
  const doc: JsPDF = new jsPDF({ unit: 'mm', format: 'a4', compress: true })
  POLICES.forEach((x, i) => { doc.addFileToVFS(x.fichier, polices[i]); doc.addFont(x.fichier, x.famille, x.style) })
  const police = (f: 'Titre' | 'Texte' | 'Gras', t: number, c = ENCRE) => { doc.setFont(f === 'Titre' ? 'Titre' : 'Texte', f === 'Texte' ? 'normal' : 'bold'); doc.setFontSize(t); doc.setTextColor(c) }
  const ecrire = (t: string, x: number, y: number, droite = false) => doc.text(propre(t), x, y, droite ? { align: 'right' } : undefined)
  const dessins = new Map<HTMLImageElement, string>()
  const image = (i: HTMLImageElement | null | undefined, x: number, y: number, cote: number) => {
    if (!i) return
    const c = document.createElement('canvas'), k = 220 / Math.max(i.naturalWidth, i.naturalHeight)
    c.width = Math.round(i.naturalWidth * k); c.height = Math.round(i.naturalHeight * k)
    if (!dessins.has(i)) (c.getContext('2d')?.drawImage(i, 0, 0, c.width, c.height), dessins.set(i, c.toDataURL('image/png')))
    const e = cote / Math.max(c.width, c.height)
    doc.addImage(dessins.get(i)!, 'PNG', x + (cote - c.width * e) / 2, y + (cote - c.height * e) / 2, c.width * e, c.height * e, i.src, 'FAST')
  }
  doc.setProperties({ title: `Budget ${nomDuFichier(p, nomme)}`, subject: 'Budget', creator: 'Nidoo', author: propre(o.famille ?? '') || 'Nidoo' })
  doc.setFillColor('#F3EEFD'); doc.rect(0, 0, 210, 43, 'F')
  logo(doc, M, 8.5, 24)
  police('Titre', 25); ecrire(o.budget ?? 'Budget', M, 28)
  police('Texte', 11, BRUME); ecrire([o.budget ? 'Budget' : '', o.filtre ?? '', nom, `${l.length} dépense${l.length > 1 ? 's' : ''}`, o.famille ?? ''].filter(Boolean).join('  ·  '), M, 35.6)
  image(images[0], 210 - M - 27, 8, 27)

  // le total, et ce qu'on s'était donné (un mois entier seulement : plusieurs mois, ou quinze jours, n'ont pas ce repère)
  let y = 57
  police('Titre', 30); ecrire(euro(total), M, y)
  if ((!plusieurs || o.enTout) && o.repere && total > 0) {
    const w = doc.getTextWidth(propre(euro(total)))
    police('Texte', 11.5, BRUME); ecrire(`sur ${euro(o.repere, true)}, ${total > o.repere ? `${euro(total - o.repere, true)} de plus que prévu` : `il reste ${euro(o.repere - total, true)}`}`, M + w + 5, y)
  } else if (moisEntiers(p) && mois.length > 1) {
    const w = doc.getTextWidth(propre(euro(total)))
    police('Texte', 11.5, BRUME); ecrire(`environ ${euro(total / mois.length, true)} par mois`, M + w + 5, y)
  }
  y += 9
  // ce qui va où : une barre par catégorie, la plus grosse prend toute la largeur
  const plus = Math.max(1, ...postes.map((x) => x.total)), COL = (L - 8) / 2
  postes.forEach((x, i) => {
    const cx = M + (i % 2) * (COL + 8), cy = y + Math.floor(i / 2) * 13
    image(images[i + 1], cx, cy, 9)
    police('Gras', 10.5); ecrire(x.nom, cx + 12, cy + 4); ecrire(euroSigne(x.total), cx + COL, cy + 4, true)
    doc.setFillColor('#EDE6FA'); doc.roundedRect(cx + 12, cy + 6, COL - 12, 2, 1, 1, 'F')
    if (x.total > 0) { doc.setFillColor('#A07FE4'); doc.roundedRect(cx + 12, cy + 6, Math.max(2, (COL - 12) * x.total / plus), 2, 1, 1, 'F') }
  })
  y += Math.ceil(postes.length / 2) * 13 + 6

  let page = 1
  const neuve = (h: number) => { if (y + h <= BAS) return false; doc.addPage(); page++; y = 20; return true }
  if (mois.length > 1) {
    neuve(12 + mois.length * 7)
    police('Titre', 13); ecrire('Mois par mois', M, y); y += 3
    const deuxAns = p.du.slice(0, 4) !== p.au.slice(0, 4), N = deuxAns ? 34 : 28
    const haut = Math.max(1, ...mois.map((m) => l.filter((d) => d.jour.startsWith(m)).reduce((s, d) => s + d.total, 0)))
    for (const m of mois) {
      const t = l.filter((d) => d.jour.startsWith(m)).reduce((s, d) => s + d.total, 0)
      y += 7; police('Texte', 10.5); ecrire(nomDuMois(m, deuxAns), M, y)
      doc.setFillColor('#EDE6FA'); doc.roundedRect(M + N, y - 2.7, L - N - 28, 3, 1.4, 1.4, 'F')
      if (t > 0) { doc.setFillColor('#A07FE4'); doc.roundedRect(M + N, y - 2.7, Math.max(3, (L - N - 28) * t / haut), 3, 1.4, 1.4, 'F') }
      police('Gras', 10.5); ecrire(euroSigne(t), M + L, y, true)
    }
    y += 12
  }
  // chaque dépense, mois par mois
  const X = { jour: M, quoi: M + 21, poste: M + 92, par: M + 130 }
  const titres = (t: string) => { police('Titre', 13); ecrire(t, M, y); y += 2.6; doc.setDrawColor(TRAIT); doc.setLineWidth(0.3); doc.line(M, y, M + L, y) }
  for (const m of mois) {
    neuve(22); titres(plusieurs ? nomDuMois(m) : 'Chaque dépense')
    for (const d of l.filter((x) => x.jour.startsWith(m))) {
      police('Gras', 10); const nom = couper(doc, propre(d.ou || posteDe(d.poste).nom), X.poste - X.quoi - 4), p2 = parts(d)
      const h = Math.max(nom.length, p2.length) * 10 * PT * 1.22 + 3.4
      if (neuve(h)) titres(`${plusieurs ? nomDuMois(m) : 'Chaque dépense'} (suite)`)
      const b = y + 5.2
      police('Texte', 10, BRUME); ecrire(new Date(`${d.jour}T12:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }), X.jour, b)
      police('Gras', 10); nom.forEach((t, i) => ecrire(t, X.quoi, b + i * 10 * PT * 1.22))
      police('Texte', 10, BRUME); p2.forEach((x, i) => ecrire(p2.length > 1 ? `${posteDe(x.k as Poste).nom} ${euro(x.total)}` : `${posteDe(x.k).nom}${d.total < 0 ? ', remboursé' : ''}`, X.poste, b + i * 10 * PT * 1.22))
      ecrire(couper(doc, propre(o.prenom(d.par)), 24)[0] ?? '', X.par + 8, b)
      police('Gras', 10, d.total < 0 ? VERT : ENCRE); ecrire(euroSigne(d.total), M + L, b, true)
      y += h; doc.setDrawColor(TRAIT); doc.setLineWidth(0.18); doc.line(M, y, M + L, y)
    }
    y += 11
  }
  if (page > 1) for (let i = 1; i <= page; i++) { doc.setPage(i); police('Texte', 9, BRUME); doc.text(`${i} / ${page}`, 210 - M, 291, { align: 'right' }) }
  return fichierPdf(doc.output('blob'), 'Budget', nomDuFichier(p, nomme))
}
