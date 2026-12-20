// Une recette en PDF (Elisa, 14 déc. : « pouvoir exporter la recette en pdf, ui ux avec écrit nidoo (avec le cœur) »).
// Une page A4 aux couleurs de Nidoo : le logo dessiné en vrai (des traits, pas une image), le titre en Fredoka, les
// repères (temps, difficulté, prix, calories et macros), les ingrédients pour la famille et les étapes numérotées.
// jsPDF et les polices ne se chargent qu'au premier export (ou juste avant, quand la fiche s'ouvre).
import type { jsPDF as JsPDF } from 'jspdf'
import { preparationDe } from './etapes'
import { CATEGORIES, PAYS, type Ligne, type Recette } from './recettes'
import { DIFFICULTES, difficulteDe, euros, reperesSurs } from './reperesRecettes'
import { duree } from './etapes'
import { choisir } from '../components/ui'

const POLICES = [
  { fichier: 'Fredoka_600SemiBold.ttf', famille: 'Fredoka', style: 'bold' },
  { fichier: 'Nunito_400Regular.ttf', famille: 'Nunito', style: 'normal' },
  { fichier: 'Nunito_700Bold.ttf', famille: 'Nunito', style: 'bold' },
  { fichier: 'Nunito_800ExtraBold.ttf', famille: 'NunitoX', style: 'bold' },
] as const

let pret: Promise<{ jsPDF: typeof JsPDF; polices: string[] }> | null = null
function base64(buf: ArrayBuffer): string {
  const octets = new Uint8Array(buf)
  let s = ''
  for (let i = 0; i < octets.length; i += 0x8000) s += String.fromCharCode(...octets.subarray(i, i + 0x8000))
  return btoa(s)
}
/** jsPDF et les polices, chargés une fois (appelé quand une fiche s'ouvre : l'export part ensuite tout de suite). */
export function prechargerPdf() {
  pret ??= Promise.all([
    import('jspdf'),
    ...POLICES.map((p) => fetch(`./fonts/pdf/${p.fichier}`).then((r) => {
      if (!r.ok) throw new Error('police')
      return r.arrayBuffer()
    }).then(base64)),
  ]).then(([mod, ...polices]) => ({ jsPDF: mod.jsPDF, polices }))
  pret.catch(() => (pret = null))
  return pret
}

// ───────── Couleurs et mesures (mm) ─────────
const ENCRE = '#22183A'
const BRUME = '#857E99'
const VIOLET = '#5634C2'
const LAVANDE = '#F4F0FE'
const TRAIT = '#E6E0F2'
const PECHE = '#FF8F5E'
const MACROS = [
  { k: 'proteines', court: 'Protéines', couleur: '#D9603A' },
  { k: 'glucides', court: 'Glucides', couleur: '#E9A23B' },
  { k: 'lipides', court: 'Lipides', couleur: '#6840CC' },
] as const
const A4 = { l: 210, h: 297 }
const MARGE = 16
const BAS = 278

/** Le logo « nidoo » et son cœur, d'après art/accueil/nidoo.svg (viewBox 428 × 160), à la largeur voulue. */
function logo(doc: JsPDF, x: number, y: number, largeur: number, couleur = VIOLET) {
  const k = largeur / 428
  const X = (u: number) => x + u * k
  const Y = (u: number) => y + u * k
  doc.setDrawColor(couleur)
  doc.setLineWidth(28 * k)
  doc.setLineCap('round')
  doc.setLineJoin('round')
  doc.line(X(22), Y(131), X(22), Y(72))
  doc.lines([[0, -36 * k, 56 * k, -38 * k, 56 * k, -2 * k], [0, 36 * k]], X(22), Y(97), [1, 1], 'S')
  doc.line(X(117), Y(73), X(117), Y(131))
  doc.circle(X(184), Y(102), 30 * k, 'S')
  doc.line(X(214), Y(35), X(214), Y(131))
  doc.circle(X(280), Y(102), 30 * k, 'S')
  doc.circle(X(376), Y(102), 30 * k, 'S')
  doc.setFillColor(PECHE)
  doc.lines(
    [
      [-4 * k, -2 * k, -22 * k, -14 * k, -22 * k, -26 * k],
      [0, -13 * k, 15 * k, -17 * k, 22 * k, -6 * k],
      [7 * k, -11 * k, 22 * k, -7 * k, 22 * k, 6 * k],
      [0, 12 * k, -18 * k, 24 * k, -22 * k, 26 * k],
    ],
    X(117), Y(51), [1, 1], 'F', true,
  )
}

const dateDuJour = () => new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })

/** Le PDF d'une recette, pour tant de personnes (les quantités de la fiche, telles qu'on les voit). */
export async function pdfDeRecette(recette: Recette, o: { personnes: number; lignes: Ligne[]; famille?: string }): Promise<File> {
  const { jsPDF, polices } = await prechargerPdf()
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true })
  POLICES.forEach((p, i) => {
    doc.addFileToVFS(p.fichier, polices[i])
    doc.addFont(p.fichier, p.famille, p.style)
  })
  doc.setProperties({ title: recette.nom, subject: 'Recette', creator: 'Nidoo', author: o.famille ?? 'Nidoo' })
  const police = (famille: 'Fredoka' | 'Nunito' | 'NunitoX', taille: number, couleur = ENCRE, style: 'normal' | 'bold' = famille === 'Nunito' ? 'normal' : 'bold') => {
    doc.setFont(famille, style)
    doc.setFontSize(taille)
    doc.setTextColor(couleur)
  }
  const prep = preparationDe(recette.id)
  const rep = recette.cat === 'bebe' ? null : reperesSurs(recette)
  const diff = difficulteDe(recette)

  // ── l'en-tête : le logo, la maison, la date
  logo(doc, MARGE, 13, 34)
  police('Nunito', 8.5, BRUME)
  doc.text(dateDuJour(), A4.l - MARGE, 22.6, { align: 'right' })
  if (o.famille) {
    police('Nunito', 9.5, ENCRE, 'bold')
    doc.text(o.famille, A4.l - MARGE, 18.2, { align: 'right' })
  }
  doc.setDrawColor(TRAIT)
  doc.setLineWidth(0.3)
  doc.line(MARGE, 30, A4.l - MARGE, 30)

  // ── le titre et sa ligne
  let y = 42
  police('Fredoka', 25)
  doc.setLineHeightFactor(1.08)
  const titre = doc.splitTextToSize(recette.nom, A4.l - 2 * MARGE) as string[]
  doc.text(titre, MARGE, y)
  y += (titre.length - 1) * 9.6 + 6.5
  const pays = recette.pays[0] && PAYS[recette.pays[0]] ? PAYS[recette.pays[0]].label : null
  const genre = recette.cat === 'bebe' ? 'Pour bébé' : CATEGORIES.find((c) => c.key === recette.cat)?.label
  const pour = recette.cat === 'bebe' ? `${o.personnes} portion${o.personnes > 1 ? 's' : ''}` : recette.parts ? `${recette.parts} parts` : `Pour ${o.personnes} personne${o.personnes > 1 ? 's' : ''}`
  police('Nunito', 10, BRUME)
  doc.text([pays, genre, pour].filter(Boolean).join('  ·  '), MARGE, y)
  y += 7

  // ── les repères, dans un bandeau lavande
  const colonnes = rep ? 4 : 3
  const lb = A4.l - 2 * MARGE
  doc.setFillColor(LAVANDE)
  doc.roundedRect(MARGE, y, lb, 25, 4, 4, 'F')
  const cl = lb / colonnes
  const etiquette = (t: string, i: number) => {
    police('NunitoX', 6.8, BRUME)
    doc.setCharSpace(0.35)
    doc.text(t.toUpperCase(), MARGE + 6 + i * cl, y + 7.5)
    doc.setCharSpace(0)
  }
  const valeur = (t: string, i: number, dx = 0) => {
    police('Fredoka', 15.5)
    doc.text(t, MARGE + 6 + i * cl + dx, y + 15.5)
  }
  const detail = (t: string, i: number) => {
    police('Nunito', 7.6, BRUME)
    doc.text(t, MARGE + 6 + i * cl, y + 20.6)
  }
  for (let i = 1; i < colonnes; i++) {
    doc.setDrawColor('#DCD3F3')
    doc.setLineWidth(0.25)
    doc.line(MARGE + i * cl, y + 5, MARGE + i * cl, y + 20)
  }
  etiquette('Prête en', 0)
  valeur(prep ? duree(prep.minutes) : '—', 0)
  if (prep?.repos) detail(`+ ${prep.repos}`, 0)
  etiquette('Difficulté', 1)
  if (diff) {
    const n = diff === 'facile' ? 1 : diff === 'moyen' ? 2 : 3
    for (let b = 0; b < 3; b++) {
      doc.setFillColor(b < n ? VIOLET : '#CFC4F0')
      const h = 2.2 + b * 1.5
      doc.roundedRect(MARGE + 6 + cl + b * 1.9, y + 15.6 - h, 1.25, h, 0.6, 0.6, 'F')
    }
    valeur(DIFFICULTES.find((d) => d.key === diff)!.label, 1, 7.5)
  }
  etiquette(recette.cat === 'bebe' ? 'La portion' : 'Par personne', 2)
  const prix = reperesSurs(recette)?.prix
  valeur(prix !== undefined ? euros(prix) : '—', 2)
  if (prix !== undefined) detail('en moyenne', 2)
  if (rep) {
    etiquette('Pour une part', 3)
    valeur(`${rep.kcal} kcal`, 3)
    let dx = 0
    for (const m of MACROS) {
      doc.setFillColor(m.couleur)
      doc.circle(MARGE + 6 + 3 * cl + dx + 0.9, y + 20.1, 0.9, 'F')
      police('Nunito', 7.4, ENCRE, 'bold')
      const t = `${m.court[0]} ${rep[m.k]} g`
      doc.text(t, MARGE + 6 + 3 * cl + dx + 2.6, y + 20.6)
      dx += 2.6 + doc.getTextWidth(t) + 3.2
    }
  }
  y += 33

  // ── deux colonnes : les ingrédients à gauche, la préparation à droite
  const gx = MARGE
  const gl = 60
  const dx0 = MARGE + gl + 9
  const dl = A4.l - MARGE - dx0
  let yg = y
  let yd = y
  police('Fredoka', 13, VIOLET)
  doc.text('Ingrédients', gx, yg)
  doc.text('Préparation', dx0, yd)
  yg += 5
  yd += 7
  police('Nunito', 8.2, BRUME)
  doc.text(recette.cat === 'bebe' ? `pour ${pour}` : recette.parts ? `pour ${recette.parts} parts` : `pour ${o.personnes} personne${o.personnes > 1 ? 's' : ''}`, gx, yg)
  yg += 6.5

  const aAcheter = o.lignes.filter((l) => !l.placard)
  const placard = o.lignes.filter((l) => l.placard)
  doc.setLineHeightFactor(1.25)
  const pied = () => {
    doc.setDrawColor(TRAIT)
    doc.setLineWidth(0.3)
    doc.line(MARGE, 284, A4.l - MARGE, 284)
    logo(doc, MARGE, 287, 15)
    police('Nunito', 7.4, BRUME)
    doc.text('Repères indicatifs pour une part (P protéines, G glucides, L lipides), d’après les ingrédients.', A4.l - MARGE, 290.6, { align: 'right' })
  }
  for (const l of aAcheter) {
    police('Nunito', 9.3, ENCRE, 'bold')
    const q = l.besoin ? `${l.besoin}  ` : ''
    const largeurQ = q ? doc.getTextWidth(q) : 0
    police('Nunito', 9.3, ENCRE)
    const nom = doc.splitTextToSize(l.nom, gl - 4 - largeurQ) as string[]
    doc.setFillColor(PECHE)
    doc.circle(gx + 0.9, yg - 1.1, 0.75, 'F')
    if (q) {
      police('Nunito', 9.3, ENCRE, 'bold')
      doc.text(q, gx + 3.2, yg)
    }
    police('Nunito', 9.3, ENCRE)
    doc.text(nom, gx + 3.2 + largeurQ, yg)
    yg += nom.length * 4.4 + 1.6
  }
  if (placard.length) {
    yg += 2.5
    police('NunitoX', 6.8, BRUME)
    doc.setCharSpace(0.35)
    doc.text('DANS LE PLACARD', gx, yg)
    doc.setCharSpace(0)
    yg += 4.6
    police('Nunito', 8.6, BRUME)
    const t = doc.splitTextToSize(placard.map((l) => (l.besoin ? `${l.nom} (${l.besoin})` : l.nom)).join(', '), gl) as string[]
    doc.text(t, gx, yg)
    yg += t.length * 4
  }

  // les étapes, numérotées ; une page de plus si elles ne tiennent pas
  const etapes = prep?.etapes ?? []
  let page = 1
  etapes.forEach((e, i) => {
    police('Nunito', 9.6, ENCRE)
    const t = doc.splitTextToSize(e.replace(/ /g, ' '), dl - 9) as string[]
    const haut = t.length * 4.6
    if (yd + haut > BAS) {
      pied()
      doc.addPage()
      page++
      logo(doc, MARGE, 13, 24)
      police('Nunito', 8.5, BRUME)
      doc.text(recette.nom, A4.l - MARGE, 19, { align: 'right' })
      yd = 34
    }
    doc.setFillColor(VIOLET)
    doc.circle(dx0 + 3, yd - 1.4, 3, 'F')
    police('NunitoX', 8.2, '#FFFFFF')
    doc.text(String(i + 1), dx0 + 3, yd - 0.15, { align: 'center' })
    police('Nunito', 9.6, ENCRE)
    doc.text(t, dx0 + 9, yd)
    yd += haut + 3.4
  })
  // de la place en bas de la page : des lignes pour ses notes (une recette imprimée, on la complète au crayon)
  const yNotes = Math.max(yg, yd) + 8
  if (page === 1 && yNotes < BAS - 32) {
    police('Fredoka', 13, VIOLET)
    doc.text('Mes notes', MARGE, yNotes)
    doc.setDrawColor(TRAIT)
    doc.setLineWidth(0.3)
    for (let l = yNotes + 9; l < BAS - 2; l += 8.5) doc.line(MARGE, l, A4.l - MARGE, l)
  }
  if (!etapes.length) {
    police('Nunito', 9.6, BRUME)
    doc.text('Les étapes de cette recette sont dans Nidoo.', dx0, yd)
  }
  pied()
  if (page > 1) {
    for (let p = 1; p <= page; p++) {
      doc.setPage(p)
      police('Nunito', 7.4, BRUME)
      doc.text(`${p} / ${page}`, A4.l / 2, 290.6, { align: 'center' })
    }
  }
  const nomFichier = `Nidoo - ${recette.nom}`.replace(/[^\p{L}\p{N} ._-]+/gu, ' ').replace(/\s+/g, ' ').trim()
  return new File([doc.output('blob')], `${nomFichier}.pdf`, { type: 'application/pdf' })
}

/** Partager le PDF (la feuille de partage de l'iPhone : Enregistrer dans Fichiers, Imprimer, Messages…) ; sur un
 *  ordinateur, le télécharger. Si l'iPhone refuse le partage (le temps de préparer le PDF a fait passer le toucher),
 *  une question le propose d'un nouveau toucher. */
async function partagerFichier(f: File): Promise<void> {
  const peut = typeof navigator.canShare === 'function' && navigator.canShare({ files: [f] })
  if (!peut) {
    const url = URL.createObjectURL(f)
    const a = document.createElement('a')
    a.href = url
    a.download = f.name
    document.body.appendChild(a)
    a.click()
    a.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
    return
  }
  try {
    await navigator.share({ files: [f], title: f.name.replace(/\.pdf$/, '') })
  } catch (e) {
    if ((e as Error)?.name !== 'NotAllowedError') return
    const i = await choisir({ title: 'Ton PDF est prêt', message: f.name, actions: [{ label: 'Partager ou enregistrer' }] })
    if (i === 0) await navigator.share({ files: [f], title: f.name.replace(/\.pdf$/, '') }).catch(() => {})
  }
}

export async function exporterRecettePdf(recette: Recette, o: { personnes: number; lignes: Ligne[]; famille?: string }): Promise<void> {
  try {
    await partagerFichier(await pdfDeRecette(recette, o))
  } catch {
    await choisir({ title: 'Le PDF n’a pas pu être préparé', message: 'Vérifie ta connexion et réessaie.', actions: [] }).catch(() => {})
  }
}
