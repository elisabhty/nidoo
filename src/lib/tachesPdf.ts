// Les choses à faire, en PDF (Elisa, 26 déc.) : une feuille à cocher, par personne, comme la liste de courses. D'abord ce qui est pour
// toute la maison, puis chacun ; la date sous le nom, en pêche quand elle est passée ou que c'est pour aujourd'hui.
import { heureLocale } from '../langues/dates'
import type { jsPDF as JsPDF } from 'jspdf'
import { assignes } from './ajoutTache'
import { chargerImage, fichierPdf, couper, logo, POLICES, prechargerPdf, propre } from './pdfBase'
import type { ListItem, Member } from './types'

const ENCRE = '#1D1A2B', BRUME = '#5F5A73', PECHE = '#B4501F', TRAIT = '#E4DDF4', CASE = '#A996DC', PT = 0.3528
const M = 15, L = 210 - 2 * M, ENTRE = 6, COL = (L - ENTRE) / 2, HAUT = 53, BAS = 284
type Tache = Pick<ListItem, 'id' | 'title' | 'echeance' | 'heure' | 'assigned_to' | 'aussi_a'>
export type Groupe = { nom: string; taches: { titre: string; quand: string; presse: boolean }[] }

const isoDe = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
/** Une tâche confiée à deux personnes est chez les deux : chacun coche la sienne. */
export function groupesTaches(taches: readonly Tache[], membres: readonly Pick<Member, 'id' | 'display_name'>[], maintenant = new Date()): Groupe[] {
  const auj = isoDe(maintenant)
  const lire = (l: readonly Tache[]) => [...l].sort((a, b) => (a.echeance ?? '9').localeCompare(b.echeance ?? '9')).map((t) => {
    const j = t.echeance?.slice(0, 10)
    const quand = !j ? '' : j === auj ? 'Aujourd’hui' : new Date(`${j}T12:00`).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
    return { titre: t.title, quand: quand && `${quand[0].toUpperCase()}${quand.slice(1)}${t.heure ? ` · ${heureLocale(+t.heure.slice(0, 2), +t.heure.slice(3, 5)) ?? `${Number(t.heure.slice(0, 2))}h${t.heure.slice(3)}`}` : ''}`, presse: !!j && j <= auj }
  })
  const connus = new Set(membres.map((m) => m.id))
  return [
    { nom: 'Toute la maison', taches: lire(taches.filter((t) => !assignes(t).some((id) => connus.has(id)))) },
    ...membres.map((m) => ({ nom: m.display_name, taches: lire(taches.filter((t) => assignes(t).includes(m.id))) })),
  ].filter((g) => g.taches.length)
}

export async function pdfTaches(taches: readonly Tache[], o: { membres: readonly Pick<Member, 'id' | 'display_name'>[]; famille?: string; maintenant?: Date }): Promise<File> {
  const maintenant = o.maintenant ?? new Date(), groupes = groupesTaches(taches, o.membres, maintenant), nb = taches.length
  const [{ jsPDF, polices }, art] = await Promise.all([prechargerPdf(), chargerImage('./art/picto-missions.webp')])
  const doc: JsPDF = new jsPDF({ unit: 'mm', format: 'a4', compress: true })
  POLICES.forEach((p, i) => { doc.addFileToVFS(p.fichier, polices[i]); doc.addFont(p.fichier, p.famille, p.style) })
  const police = (f: 'Titre' | 'Texte' | 'Gras', t: number, c = ENCRE) => { doc.setFont(f === 'Titre' ? 'Titre' : 'Texte', f === 'Texte' ? 'normal' : 'bold'); doc.setFontSize(t); doc.setTextColor(c) }
  doc.setProperties({ title: 'À faire', subject: 'Tâches', creator: 'Nidoo', author: propre(o.famille ?? '') || 'Nidoo' })
  doc.setFillColor('#F3EEFD'); doc.rect(0, 0, 210, 43, 'F')
  logo(doc, M, 8.5, 24)
  police('Titre', 25); doc.text('À faire', M, 28)
  if (art) {
    const c = document.createElement('canvas'), k = 300 / Math.max(art.naturalWidth, art.naturalHeight)
    c.width = art.naturalWidth * k; c.height = art.naturalHeight * k
    c.getContext('2d')?.drawImage(art, 0, 0, c.width, c.height)
    const h = 27, w = h * c.width / c.height
    doc.addImage(c.toDataURL('image/png'), 'PNG', 210 - M - w, 8, w, h, undefined, 'FAST')
  }
  const date = maintenant.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
  // le nom de la maison, même long, s'écrit en entier : un peu plus petit s'il le faut
  const sous = [`${nb} tâche${nb !== 1 ? 's' : ''} à faire`, `${date[0].toUpperCase()}${date.slice(1)}`, propre(o.famille ?? '')].filter(Boolean).join('  ·  ')
  for (let t = 11; police('Texte', t, BRUME), t > 7 && doc.getTextWidth(sous) > L - 34; t -= 0.4);
  doc.text(sous, M, 35.6)

  const T = 11.6, D = 9.4, TETE = 10.6
  const mesure = (t: Groupe['taches'][number]) => { police('Gras', T); const nom = couper(doc, propre(t.titre), COL - 17); return { nom, h: 5.4 + nom.length * T * PT * 1.18 + (t.quand ? D * PT * 1.35 : 0) } }
  const caseA = (x: number, milieu: number) => { doc.setDrawColor(CASE); doc.setLineWidth(0.45); doc.setFillColor('#ffffff'); doc.roundedRect(x, milieu - 2.7, 5.4, 5.4, 1.4, 1.4, 'FD') }
  // chacun se pose dans la colonne la plus courte ; ce qui ne tient pas continue à côté, puis sur une autre page, avec son nom
  let page = 1, fonds = [HAUT - 4, HAUT - 4]
  const tientEn = (y: number, h: number) => y + h <= BAS
  for (const g of groupes) {
    let i = 0
    while (i < g.taches.length) {
      const besoin = TETE + g.taches.slice(i, i + 2).reduce((s, t) => s + mesure(t).h, 0)
      let col = fonds[0] <= fonds[1] ? 0 : 1
      if (!tientEn(fonds[col], besoin)) { doc.addPage(); page++; fonds = [20, 20]; col = 0 }
      let y = fonds[col]
      const x = M + col * (COL + ENTRE), debut = y, premiere = i
      let h = TETE
      while (i < g.taches.length && (i === premiere || y + h + mesure(g.taches[i]).h <= BAS)) h += mesure(g.taches[i++]).h
      doc.setFillColor('#F0EBFC'); doc.roundedRect(x, y, COL, TETE + 3.4, 3.4, 3.4, 'F'); doc.setFillColor('#ffffff'); doc.rect(x - 0.2, y + TETE - 0.8, COL + 0.4, 5, 'F')
      police('Titre', 12.5); const nomG = propre(g.nom); doc.text(nomG, x + 4, y + 6.6)
      if (premiere) { const w = doc.getTextWidth(nomG); police('Texte', 9.6, BRUME); doc.text('(suite)', x + 4 + w + 1.8, y + 6.6) }
      else { police('Gras', 10.5, BRUME); doc.text(String(g.taches.length), x + COL - 4, y + 6.6, { align: 'right' }) }
      let yy = y + TETE - 0.8
      g.taches.slice(premiere, i).forEach((t, n) => {
        const m = mesure(t)
        if (n) { doc.setDrawColor(TRAIT); doc.setLineWidth(0.22); doc.line(x + 12, yy, x + COL - 1, yy) }
        caseA(x + 4, yy + m.h / 2)
        police('Gras', T); let base = yy + 2.7 + T * PT * 0.86
        m.nom.forEach((l) => { doc.text(l, x + 12.6, base); base += T * PT * 1.18 })
        if (t.quand) { police('Texte', D, t.presse ? PECHE : BRUME); doc.text(propre(t.quand), x + 12.6, base) }
        yy += m.h
      })
      doc.setDrawColor(TRAIT); doc.setLineWidth(0.3); doc.roundedRect(x, debut, COL, h - 0.8, 3.4, 3.4, 'S')
      y += h + 4.4; fonds[col] = y
    }
  }
  // de quoi ajouter à la main, sous la colonne la plus courte
  const bas = Math.max(...fonds) + 6, pas = 10.4, n = Math.min(8, Math.floor((BAS - bas - 6) / pas))
  if (n >= 1) {
    police('Titre', 12.5); doc.text('Autres tâches à ajouter', M, bas)
    for (let i = 0; i < n; i++) [0, 1].forEach((c) => { const x = M + c * (COL + ENTRE), yy = bas + 2.6 + (i + 1) * pas; caseA(x + 0.3, yy - 3); doc.setDrawColor('#CFC5EA'); doc.setLineWidth(0.25); doc.line(x + 8.4, yy, x + COL, yy) })
  }
  if (page > 1) for (let p = 1; p <= page; p++) { doc.setPage(p); police('Texte', 9, BRUME); doc.text(`${p} / ${page}`, 210 - M, 291, { align: 'right' }) }
  const jj = (v: number) => String(v).padStart(2, '0')
  return fichierPdf(doc.output('blob'), 'À faire', `${jj(maintenant.getDate())}-${jj(maintenant.getMonth() + 1)}-${maintenant.getFullYear()}`)
}
