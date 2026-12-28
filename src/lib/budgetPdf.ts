// Le budget en PDF (Elisa, 26 déc.) : le total, ce qui va où, puis chaque dépense, au style des autres feuilles de Nidoo. Pour une
// année, les mois côte à côte. Rien de « moi uniquement » (budgetExport.ts).
import type { jsPDF as JsPDF } from 'jspdf'
import { euro as enChiffres, euroSigne as enChiffresSigne, parPoste, parts, posteDe, POSTES, type Depense, type Poste } from './budget'
import { deLaPeriode, moisDe, nomDuFichier, nomDuMois } from './budgetExport'
import { moisSuivis } from './budgetVivant'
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
  const postes = POSTES.map((x) => ({ ...x, total: mois.reduce((s, m) => s + (parPoste(l, m).find((y) => y.k === x.k)?.total ?? 0), 0) })).filter((x) => x.total !== 0).sort((a, b) => Number(a.k === 'autres') - Number(b.k === 'autres') || b.total - a.total)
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
  police('Texte', 11, BRUME); ecrire([o.budget ? 'Budget' : '', o.filtre ?? '', nom, `${l.length} dépense${l.length !== 1 ? 's' : ''}`, o.famille ?? ''].filter(Boolean).join('  ·  '), M, 35.6)
  image(images[0], 210 - M - 27, 8, 27)

  // le total, et ce qu'on s'était donné (un mois entier seulement : plusieurs mois, ou quinze jours, n'ont pas ce repère)
  let y = 57
  police('Titre', 30); ecrire(euro(total), M, y)
  if ((!plusieurs || o.enTout) && o.repere && total > 0) {
    const w = doc.getTextWidth(propre(euro(total)))
    police('Texte', 11.5, BRUME); ecrire(`sur ${euro(o.repere, true)}, ${total > o.repere ? `${euro(total - o.repere, true)} au-dessus du budget` : `il reste ${euro(o.repere - total, true)}`}`, M + w + 5, y)
  } else if (moisEntiers(p) && mois.length > 1) {
    const w = doc.getTextWidth(propre(euro(total)))
    police('Texte', 11.5, BRUME); ecrire(`environ ${euro(total / mois.length, true)} par mois`, M + w + 5, y)
  }
  y += 9
  /** Un mot, centré sur `x`, un peu plus petit s'il le faut pour tenir dans sa colonne. */
  const centre = (t: string, x: number, y: number, largeur: number, f: 'Texte' | 'Gras', taille: number, c = ENCRE) => {
    police(f, taille, c)
    const w = doc.getTextWidth(propre(t))
    if (w > largeur) doc.setFontSize(Math.max(6.5, (taille * largeur) / w))
    doc.text(propre(t), x, y, { align: 'center' })
  }
  /** Des bâtons debout, posés sur une ligne (Elisa, 27 déc. : « je préfère en bâton vers le haut ») : le montant dessus, et dessous
   *  l'image et le nom. `haut` : le plus grand, en millimètres. Rend la hauteur prise. */
  const batons = (b: { nom: string; v: number; dit: string; img?: HTMLImageElement | null; sous?: string }[], haut: number, large: number) => {
    const COL = Math.min(large, L / b.length), W = Math.min(15, COL * 0.56), max = Math.max(1, ...b.map((x) => x.v)), sol = y + 5 + haut, dessins = b.some((x) => x.img !== undefined)
    b.forEach((x, i) => {
      const cx = M + COL * (i + 0.5), h = x.v > 0 ? Math.max(0.7, (haut * x.v) / max) : 0
      // (arrondi en haut, droit au sol)
      if (h) { const r = Math.min(2.2, W / 2, h), k = r * 0.4477; doc.setFillColor('#A07FE4'); doc.lines([[0, r - h], [0, k - r, k, -r, r, -r], [W - 2 * r, 0], [r - k, 0, r, r - k, r, r], [0, h - r]], cx - W / 2, sol, [1, 1], 'F', true) }
      if (x.v || b.length < 7) centre(x.dit, cx, sol - h - 2.2, COL - 1, 'Gras', 10.5)
      if (dessins) image(x.img, cx - 5, sol + 2.5, 10)
      centre(x.nom, cx, sol + (dessins ? 17 : 5.4), COL - 1.2, 'Texte', 10.5)
      if (x.sous) centre(x.sous, cx, sol + 9.8, COL - 1.2, 'Texte', 9, BRUME)
    })
    doc.setDrawColor('#D9CDF3'); doc.setLineWidth(0.45); doc.line(M, sol, M + L, sol)
    return 5 + haut + (dessins ? 17 : b.some((x) => x.sous) ? 10 : 6)
  }
  let page = 1
  const neuve = (h: number) => { if (y + h <= BAS) return false; doc.addPage(); page++; y = 20; return true }
  if (postes.length) {
    neuve(72)
    y += batons(postes.map((x, i) => ({ nom: x.nom, v: x.total, dit: euroSigne(x.total), img: images[i + 1] })), 46, 34) + 13
  }
  if (mois.length > 1) {
    // (un mois sans rien garde sa place : le temps se lit de gauche à droite) ; douze au plus par rangée, toutes à la même échelle
    const tous = moisSuivis(mois[0], mois[mois.length - 1]).map((m) => ({ m, v: l.filter((d) => d.jour.startsWith(m)).reduce((s, d) => s + d.total, 0) }))
    const deuxAns = mois[0].slice(0, 4) !== mois[mois.length - 1].slice(0, 4), court = tous.length > 6, par = Math.ceil(tous.length / Math.ceil(tous.length / 12)), max = Math.max(1, ...tous.map((x) => x.v))
    for (let i = 0; i < tous.length; i += par) {
      const r = tous.slice(i, i + par), h = tous.length > 12 ? 30 : 40, plusHaut = Math.max(1, ...r.map((x) => x.v))
      neuve(h + 26)
      if (!i) { police('Titre', 13); ecrire('Dépenses par mois', M, y); y += 5 }
      y += batons(r.map(({ m, v }, n) => ({ nom: court ? new Date(`${m}-15T12:00`).toLocaleDateString('fr-FR', { month: 'short' }) : nomDuMois(m, false), v, dit: euroSigne(v, court), ...(deuxAns && { sous: !n || m.endsWith('-01') ? m.slice(0, 4) : ' ' }) })), (h * plusHaut) / max, Math.min(30, L / par)) + 9
    }
    y += 4
  }
  // chaque dépense, mois par mois
  const X = { jour: M, quoi: M + 21, poste: M + 92, par: M + 130 }
  /** `t` : le total de ce mois, au bout de la ligne : dans les bâtons, il est arrondi */
  const titres = (nom: string, t?: number) => { police('Titre', 13); ecrire(nom, M, y); if (t !== undefined) (police('Gras', 11), ecrire(euroSigne(t), M + L, y, true)); y += 2.6; doc.setDrawColor(TRAIT); doc.setLineWidth(0.3); doc.line(M, y, M + L, y) }
  for (const m of mois) {
    neuve(22); titres(plusieurs ? nomDuMois(m) : 'Détail des dépenses', mois.length > 1 ? l.filter((d) => d.jour.startsWith(m)).reduce((s, d) => s + d.total, 0) : undefined)
    for (const d of l.filter((x) => x.jour.startsWith(m))) {
      police('Gras', 10); const nom = couper(doc, propre(d.ou || posteDe(d.poste).nom), X.poste - X.quoi - 4), p2 = parts(d)
      const h = Math.max(nom.length, p2.length) * 10 * PT * 1.22 + 3.4
      if (neuve(h)) titres(`${plusieurs ? nomDuMois(m) : 'Détail des dépenses'} (suite)`)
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
