// La liste de courses en PDF (Elisa, 24 déc. : « pareil pour les courses, pouvoir exporter en pdf »). Une page A4 à imprimer
// ou à envoyer à celui qui y va : les rayons dans l'ordre du magasin, chacun à sa couleur, une case par article avec son
// icône et sa quantité, et de quoi ajouter à la main. Les caractères grandissent quand la liste est courte ; une très longue
// liste continue sur une deuxième page.
import type { jsPDF as JsPDF } from 'jspdf'
import { AUTRES, iconeDe, iconeDuRayon, lireArticle, qteLisible, RAYONS, rayonDe } from './courses'
import { COULEUR_RAYON } from './coursesCouleurs'
import { chargerImage, logo, POLICES, prechargerPdf, propre } from './pdfBase'

const ENCRE = '#1D1A2B', BRUME = '#5F5A73', VIOLET = '#5634C2', TRAIT = '#E4DDF4', CASE = '#A996DC'
const M = 15, L = 210 - 2 * M, ENTRE = 6, COL = (L - ENTRE) / 2, HAUT = 53, BAS = 284, PT = 0.3528

export type RayonPdf = { cle: string; label: string; articles: { nom: string; qte: string; icone: string }[] }
/** Les articles qui restent à acheter, rangés comme dans l'appli. */
export function rayonsPdf(titres: string[]): RayonPdf[] {
  const l = titres.map(lireArticle)
  return [...RAYONS, AUTRES].map((r) => ({ cle: r.key, label: r.label, articles: l.filter((a) => rayonDe(a.nom).key === r.key).map((a) => ({ nom: a.nom, qte: a.qte ? qteLisible(a.qte) : '', icone: iconeDe(a.nom) })) })).filter((r) => r.articles.length)
}

/** Une icône en feutrine, posée sur la couleur de ce qui est dessous : en JPEG sur le blanc (dix fois plus léger), en PNG sur
 *  une couleur (le JPEG la change un peu, on voyait un carré). */
async function icones(l: { icone: string; fond: string }[]): Promise<Map<string, string>> {
  const vues = new Map<string, string>()
  await Promise.all([...new Map(l.map((x) => [x.icone + x.fond, x])).values()].map(async ({ icone, fond }) => {
    const blanc = fond === '#ffffff', cote = blanc ? 168 : icone === 'sac-courses' ? 300 : 132
    const image = await chargerImage(`./art/courses/${icone}.webp`), c = document.createElement('canvas')
    c.width = c.height = cote
    const x = c.getContext('2d')
    if (!image || !x) return
    x.fillStyle = fond
    x.fillRect(0, 0, cote, cote)
    const k = Math.min(cote / image.naturalWidth, cote / image.naturalHeight), [w, h] = [image.naturalWidth * k, image.naturalHeight * k]
    x.drawImage(image, (cote - w) / 2, (cote - h) / 2, w, h)
    vues.set(icone + fond, blanc ? c.toDataURL('image/jpeg', 0.9) : c.toDataURL('image/png'))
  }))
  return vues
}

/** Un rayon, ou un morceau de rayon, posé dans une colonne. */
type Bloc = { r: RayonPdf; de: number; a: number; suite: boolean; h: number }
type Mesures = { k: number; tete: number; ecart: number; /** la hauteur de chaque article (un nom long tient sur deux lignes) */ haut: (a: RayonPdf['articles'][number]) => number }

/** Range les rayons dans des colonnes de cette hauteur, dans l'ordre ; rend null s'il en faut plus de `max`. */
function ranger(rayons: RayonPdf[], m: Mesures, hauteurs: (colonne: number) => number, couper: boolean, max: number): Bloc[][] | null {
  const cols: Bloc[][] = [[]]
  let y = 0
  const colonne = () => { cols.push([]); y = 0 }
  for (const r of rayons) {
    const tout = m.tete + r.articles.reduce((s, a) => s + m.haut(a), 0)
    if (!couper) {
      if (y && y + tout > hauteurs(cols.length - 1)) colonne()
      if (tout > hauteurs(cols.length - 1)) return null
      cols[cols.length - 1].push({ r, de: 0, a: r.articles.length, suite: false, h: tout })
      y += tout + m.ecart
    } else {
      let de = 0
      while (de < r.articles.length) {
        // jamais un titre seul en bas d'une colonne : au moins deux articles dessous (ou tout le rayon)
        const debut = m.tete + r.articles.slice(de, de + 2).reduce((s, a) => s + m.haut(a), 0)
        if (y && y + debut > hauteurs(cols.length - 1)) colonne()
        let h = m.tete, a = de
        while (a < r.articles.length && (a === de || y + h + m.haut(r.articles[a]) <= hauteurs(cols.length - 1))) h += m.haut(r.articles[a++])
        cols[cols.length - 1].push({ r, de, a, suite: de > 0, h })
        y += h + m.ecart
        de = a
      }
    }
    if (cols.length > max) return null
  }
  return cols
}

export async function pdfCourses(titres: string[], o: { famille?: string; maintenant?: Date } = {}): Promise<File> {
  const rayons = rayonsPdf(titres), nb = titres.length, maintenant = o.maintenant ?? new Date()
  const fondDe = (r: RayonPdf) => COULEUR_RAYON[r.cle] ?? COULEUR_RAYON.autres
  const [{ jsPDF, polices }, vues] = await Promise.all([prechargerPdf(), icones([{ icone: 'sac-courses', fond: '#F3EEFD' }, ...rayons.flatMap((r) => [{ icone: iconeDuRayon(r.cle), fond: fondDe(r) }, ...r.articles.map((a) => ({ icone: a.icone, fond: '#ffffff' }))])])])
  const doc: JsPDF = new jsPDF({ unit: 'mm', format: 'a4', compress: true })
  POLICES.forEach((p, i) => { doc.addFileToVFS(p.fichier, polices[i]); doc.addFont(p.fichier, p.famille, p.style) })
  const police = (f: 'Titre' | 'Texte' | 'Gras', t: number, c = ENCRE) => { doc.setFont(f === 'Titre' ? 'Titre' : 'Texte', f === 'Texte' ? 'normal' : 'bold'); doc.setFontSize(t); doc.setTextColor(c) }
  const image = (icone: string, fond: string, x: number, y: number, t: number) => { const v = vues.get(icone + fond); if (v) doc.addImage(v, v.startsWith('data:image/png') ? 'PNG' : 'JPEG', x, y, t, t, icone + fond, 'FAST') }
  doc.setProperties({ title: 'Liste de courses', subject: 'Liste de courses', creator: 'Nidoo', author: propre(o.famille ?? '') || 'Nidoo' })

  // ───── les mesures d'une ligne, à l'échelle k ─────
  const placeNom = (k: number, qte: string) => { police('Gras', 9.8 * k); return COL - (4 + 5 + 2.6 + 7.4 + 2.4) * k - 4 - (qte ? doc.getTextWidth(propre(qte)) + 5.4 * k : 0) }
  const nomEnLignes = (k: number, a: RayonPdf['articles'][number]): string[] => { const l = placeNom(k, a.qte); police('Gras', 11 * k); return doc.splitTextToSize(propre(a.nom), l) as string[] }
  /** à cette taille, chaque nom tient sur deux lignes, sans couper un mot */
  const aise = (k: number) => rayons.every((r) => r.articles.every((a) => { const l = placeNom(k, a.qte); police('Gras', 11 * k); return propre(a.nom).split(' ').every((x) => doc.getTextWidth(x) <= l) && nomEnLignes(k, a).length <= 2 }))
  const mesures = (k: number): Mesures => ({ k, tete: 11.4 * k, ecart: k < 0.9 ? 3.2 : 4.2, haut: (a) => 9.2 * k + (nomEnLignes(k, a).length - 1) * 11 * k * PT * 1.18 })

  // ───── la plus grande écriture qui tient sur une page, en gardant de quoi ajouter à la main ─────
  const dispo = BAS - HAUT, MAIN = 31
  let m = mesures(0.86), cols: Bloc[][] | null = null
  let coupe = false
  // (une liste un peu longue : d'abord sans la place du stylo, puis en laissant un rayon continuer dans l'autre colonne)
  for (const [reste, couper, tailles] of [[MAIN, false, [1.28, 1.2, 1.12, 1.04, 0.96, 0.9, 0.86]], [0, false, [0.9, 0.86, 0.82]], [0, true, [0.9, 0.86, 0.82, 0.79]]] as [number, boolean, number[]][]) {
    for (const k of tailles) if (!cols && (k <= 0.96 || aise(k))) { const e = mesures(k); const c = ranger(rayons, e, () => dispo - reste, couper, 2); coupe = couper; if (c) { m = e; cols = c } }
  }
  if (cols && m) {
    // deux colonnes de même hauteur : la plus petite hauteur qui suffit
    for (let h = 30; h < dispo; h += 2) { const c = ranger(rayons, m, () => h, coupe, 2); if (c) { cols = c; break } }
  } else {
    // une longue liste : un rayon peut continuer dans la colonne d'à côté, puis sur la page suivante
    m = mesures(0.92)
    const suite = BAS - 20, hauteurs = (c: number) => (c < 2 ? dispo : suite)
    cols = ranger(rayons, m, hauteurs, true, 200)!
    // la dernière page : ses deux colonnes à la même hauteur
    const pages = Math.ceil(cols.length / 2)
    for (let h = 24; h < suite; h += 2) { const c = ranger(rayons, m, (n) => (n < (pages - 1) * 2 ? hauteurs(n) : Math.min(h, hauteurs(n))), true, pages * 2); if (c) { cols = c; break } }
  }

  // ───── l'en-tête ─────
  doc.setFillColor('#F3EEFD'); doc.rect(0, 0, 210, 43, 'F')
  logo(doc, M, 8.5, 24)
  police('Titre', 25); doc.text('Liste de courses', M, 28)
  image('sac-courses', '#F3EEFD', 210 - M - 27, 8, 27)
  const date = maintenant.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }), jour = `${date[0].toUpperCase()}${date.slice(1)}`
  let sous = [`${nb} article${nb > 1 ? 's' : ''}`, jour, propre(o.famille ?? '')].filter(Boolean).join('  ·  ')
  police('Texte', 11, BRUME)
  while (doc.getTextWidth(sous) > L - 34 && sous.length > 20) sous = `${sous.replace(/…$/, '').slice(0, -1).trimEnd()}…`
  doc.text(sous, M, 35.6)

  // ───── une case, un article ─────
  const caseA = (x: number, milieu: number, k: number) => { const t = 5 * k; doc.setDrawColor(CASE); doc.setLineWidth(0.45); doc.setFillColor('#ffffff'); doc.roundedRect(x, milieu - t / 2, t, t, 1.35 * k, 1.35 * k, 'FD') }
  const bloc = (b: Bloc, x: number, y: number) => {
    const { k } = m, fond = fondDe(b.r), rond = 3.4
    doc.setFillColor(fond); doc.roundedRect(x, y, COL, m.tete + rond, rond, rond, 'F')
    doc.setFillColor('#ffffff'); doc.rect(x - 0.2, y + m.tete - 0.9 * k, COL + 0.4, rond + 0.9 * k + 0.2, 'F')
    const h = m.tete - 0.9 * k
    image(iconeDuRayon(b.r.cle), fond, x + 3 * k, y + (h - 7.4 * k) / 2, 7.4 * k)
    police('Titre', 12.5 * k); doc.text(propre(b.r.label), x + 12.8 * k, y + h / 2 + 12.5 * k * PT * 0.35)
    if (b.suite) { const l = doc.getTextWidth(propre(b.r.label)); police('Texte', 10 * k, BRUME); doc.text('(suite)', x + 12.8 * k + l + 1.8, y + h / 2 + 12.5 * k * PT * 0.35) }
    else { police('Gras', 10.5 * k, BRUME); doc.text(String(b.r.articles.length), x + COL - 4, y + h / 2 + 10.5 * k * PT * 0.35, { align: 'right' }) }
    let dy = y + m.tete - 0.9 * k
    b.r.articles.slice(b.de, b.a).forEach((a, i) => {
      const haut = m.haut(a), milieu = dy + haut / 2, lignes = nomEnLignes(k, a), pas = 11 * k * PT * 1.18
      if (i) { doc.setDrawColor(TRAIT); doc.setLineWidth(0.22); doc.line(x + 4 + 7.6 * k, dy, x + COL - 1, dy) }
      caseA(x + 4 * k, milieu, k)
      image(a.icone, '#ffffff', x + (4 + 5 + 2.6) * k, milieu - 3.7 * k, 7.4 * k)
      police('Gras', 11 * k)
      lignes.forEach((t, n) => doc.text(t, x + (4 + 5 + 2.6 + 7.4 + 2.4) * k, milieu + 11 * k * PT * 0.35 + (n - (lignes.length - 1) / 2) * pas))
      if (a.qte) {
        police('Gras', 9.8 * k, VIOLET)
        const q = propre(a.qte), w = doc.getTextWidth(q)
        doc.setFillColor('#F0EBFC'); doc.roundedRect(x + COL - 4 * k - w - 2.4 * k, milieu - 2.9 * k, w + 4.8 * k - 1.2 * k, 5.8 * k, 2.9 * k, 2.9 * k, 'F')
        doc.text(q, x + COL - 4 * k - w - 0.6 * k, milieu + 9.8 * k * PT * 0.35)
      }
      dy += haut
    })
    // le contour, par-dessus : les coins restent nets
    doc.setDrawColor(TRAIT); doc.setLineWidth(0.3); doc.roundedRect(x, y, COL, b.h - 0.9 * k + 0.6, rond, rond, 'S')
  }
  const pages = Math.max(1, Math.ceil(cols.length / 2))
  let fond = HAUT
  for (let p = 0; p < pages; p++) {
    if (p) { doc.addPage(); fond = 20 }
    const haut = p ? 20 : HAUT - 4
    ;[0, 1].forEach((c) => { let y = haut; for (const b of cols![p * 2 + c] ?? []) { bloc(b, M + c * (COL + ENTRE), y); y += b.h + m.ecart; fond = Math.max(fond, y) } })
  }

  // ───── « À ajouter » : le bas de la dernière page, pour écrire au stylo ─────
  const pas = 10.4, place = BAS - fond - 6
  const n = Math.min(8, Math.floor((place - 8) / pas))
  if (n >= 1) {
    let y = fond + 6
    police('Titre', 12.5); doc.text('À ajouter', M, y)
    y += 2.6
    for (let i = 0; i < n; i++) [0, 1].forEach((c) => {
      const x = M + c * (COL + ENTRE), yy = y + (i + 1) * pas
      caseA(x + 0.3, yy - 3.2, 1)
      doc.setDrawColor('#CFC5EA'); doc.setLineWidth(0.25); doc.line(x + 8, yy, x + COL, yy)
    })
  }
  if (pages > 1) for (let p = 1; p <= pages; p++) { doc.setPage(p); police('Texte', 9, BRUME); doc.text(`${p} / ${pages}`, 210 - M, 291, { align: 'right' }) }

  const jj = (v: number) => String(v).padStart(2, '0')
  return new File([doc.output('blob')], `Liste de courses ${jj(maintenant.getDate())}-${jj(maintenant.getMonth() + 1)}-${maintenant.getFullYear()}.pdf`, { type: 'application/pdf' })
}
