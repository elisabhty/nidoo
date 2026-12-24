// L'historique d'un planning de garde, en PDF (Elisa, 24 déc.). Sobre : il peut être lu par un médiateur, un avocat ou un
// juge. Les dates et les heures viennent de la base, pas du téléphone ; la référence est la même chez les deux parents.
import type { Deux, Historique } from './deuxMaisons'
import { dateEntiere, direPlanningEntier, lignesHistorique, referenceHistorique, sansReponse, type Ligne, type Noms } from './deuxTrace'
import { cetteAnnee, jourDe } from './garde'
import { logo, POLICES, prechargerPdf } from './pdfBase'

const ENCRE = '#1D1A2B', BRUME = '#5F5A73', TRAIT = '#E4DDF4', VIOLET = '#5634C2', M = 18, L = 210 - 2 * M, BAS = 276, PT = 0.3528
const TONS: Record<Ligne['ton'], string> = { propose: '#6840CC', oui: '#2F7D57', non: '#8A8597', retire: '#8A8597', acces: '#2F6FB5' }

/** `complets` : les noms que le parent a écrits pour ce document (ils ne quittent pas son téléphone). */
export async function pdfHistorique(x: Deux, h: Historique, complets: Partial<Noms> = {}, maintenant = new Date()): Promise<File> {
  const { jsPDF, polices } = await prechargerPdf(), reference = await referenceHistorique(h)
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true })
  POLICES.forEach((p, i) => { doc.addFileToVFS(p.fichier, polices[i]); doc.addFont(p.fichier, p.famille, p.style) })
  const police = (f: 'Titre' | 'Texte' | 'Gras', t: number, c = ENCRE) => { doc.setFont(f === 'Titre' ? 'Titre' : 'Texte', f === 'Texte' ? 'normal' : 'bold'); doc.setFontSize(t); doc.setTextColor(c) }
  // (les polices embarquées n'ont pas l'espace fine ni le trait d'union insécable)
  const net = (s: string) => s.replace(/n° /g, 'n°\u00a0').replace(/[\u202f\u2009]/g, '\u00a0').replace(/\u2060/g, '').replace(/\u2011/g, '-')
  const noms: Noms = x.cote === 'a' ? { a: x.moi, b: x.autre } : { a: x.autre, b: x.moi }, prenom = x.fiche.prenom
  let y = 0
  const place = (haut: number) => { if (y + haut > BAS) { doc.addPage(); y = 22 } }
  /** Un paragraphe, avec un début en gras si besoin ; rend sa hauteur. */
  const para = (texte: string, o: { x?: number; l?: number; t?: number; c?: string; gras?: string; mesurer?: boolean } = {}) => {
    const { x: gauche = M, l = L, t = 10, c = ENCRE } = o, pas = t * PT * 1.45, mots = [...(o.gras ? net(o.gras).split(' ').map((m) => ({ m, f: 'Gras' as const })) : []), ...net(texte).split(' ').map((m) => ({ m, f: 'Texte' as const }))]
    const lignes: { m: string; f: 'Gras' | 'Texte'; x: number }[][] = [[]]
    let cx = 0
    for (const { m, f } of mots) {
      police(f, t, c)
      const w = doc.getTextWidth(m), e = doc.getTextWidth('\u00a0')
      if (cx && cx + w > l) { lignes.push([]); cx = 0 }
      lignes[lignes.length - 1].push({ m, f, x: cx })
      cx += w + e
    }
    if (!o.mesurer) lignes.forEach((li, i) => li.forEach((k) => { police(k.f, t, c); doc.text(k.m, gauche + k.x, y + i * pas) }))
    return lignes.length * pas
  }
  const titre = (s: string) => { place(26); y += 11; police('Titre', 14); doc.text(net(s), M, y); y += 8 }

  // ───── l'en-tête ─────
  doc.setFillColor('#F3EEFD'); doc.rect(0, 0, 210, 47, 'F')
  logo(doc, M, 9.5, 25)
  police('Titre', 21); doc.text('Historique du planning de garde', M, 31)
  police('Texte', 10.5, BRUME); doc.text(net(`Établi le ${dateEntiere(maintenant)}, heure de Paris`), M, 38.5)
  y = 58
  const fiche = (k: string, v: string) => { police('Texte', 10, BRUME); doc.text(net(k), M, y); y += Math.max(6.6, para(v, { x: M + 34, l: L - 34 }) + 1.4) }
  const nommer = (c: 'a' | 'b') => { const n = complets[c]?.trim(); return n && n.toLowerCase() !== noms[c].toLowerCase() ? `${n} (${noms[c]})` : noms[c] }
  fiche('Enfant', prenom)
  fiche('Parents', nommer('a')); y -= 0.6
  police('Texte', 10); doc.text(net(nommer('b')), M + 34, y); y += 6.6
  fiche('Référence', reference)

  // ───── le planning ─────
  titre('Le planning en vigueur')
  y += para(x.rythme ? direPlanningEntier(cetteAnnee(x.rythme, jourDe(maintenant)), noms, prenom) : 'Aucun planning n’a encore été accepté par les deux parents.')

  // ───── ce qui s'est passé ─────
  const l = lignesHistorique(h, noms, prenom), attendent = sansReponse(h)
  titre('Ce qui s’est passé, dans l’ordre')
  if (!l.length) y += para('Aucune demande pour l’instant.', { c: BRUME })
  let jourAvant = ''
  for (const e of l) {
    const [jour, heure] = dateEntiere(e.quand).split(' à '), g = M + 40, large = L - 40
    const haut = para(`${e.quoi}${e.n && e.ton === 'propose' ? ` (demande n° ${e.n})` : ''}`, { gras: e.qui, l: large, mesurer: true })
    const page = doc.getNumberOfPages()
    place(haut + 6)
    if (doc.getNumberOfPages() !== page) jourAvant = ''
    doc.setDrawColor(TRAIT); doc.setLineWidth(0.25); doc.line(jour === jourAvant ? g : M, y - 5, M + L, y - 5)
    if (jour !== jourAvant) { police('Gras', 9.5); doc.text(net(jour), M, y) }
    police('Texte', 9.5, BRUME); doc.text(net(heure), M, jour === jourAvant ? y : y + 4.8)
    doc.setFillColor(TONS[e.ton]); doc.circle(g - 4, y - 1.2, 1.15, 'F')
    para(`${e.quoi}${e.n && e.ton === 'propose' ? ` (demande n° ${e.n})` : ''}`, { gras: e.qui, x: g, l: large })
    y += Math.max(haut, jour === jourAvant ? 0 : 9) + 5
    jourAvant = jour
  }
  if (attendent.length) { place(12); y += para(`Sans réponse à ce jour : demande${attendent.length > 1 ? 's' : ''} n° ${attendent.join(' et n° ')}.`, { c: BRUME }) + 2 }

  // ───── ce qu'est ce document ─────
  place(34); y += 6
  doc.setDrawColor(TRAIT); doc.line(M, y - 5, M + L, y - 5)
  y += para('Ce document reprend les demandes et les réponses enregistrées par Nidoo, avec la date et l’heure de chacune. Aucun des deux parents ne peut les modifier. Une demande retirée avant d’avoir été vue par l’autre parent n’y figure pas. Tant que rien ne change, les deux parents obtiennent la même référence. Ce document ne remplace ni une décision de justice, ni un accord signé.', { t: 8.8, c: BRUME })

  const pages = doc.getNumberOfPages()
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p)
    police('Texte', 8.2, BRUME)
    doc.text(net(`Nidoo · Planning de garde · ${prenom} · Référence ${reference}`), M, 287)
    doc.text(`Page ${p} sur ${pages}`, M + L, 287, { align: 'right' })
    if (p > 1) { doc.setDrawColor(VIOLET); doc.setLineWidth(0.5); doc.line(M, 13, M + 12, 13) }
  }
  const nom = `Nidoo - Historique du planning de garde - ${prenom}`.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N} ._-]+/gu, ' ').replace(/\s+/g, ' ').trim()
  return new File([doc.output('blob')], `${nom}.pdf`, { type: 'application/pdf' })
}
