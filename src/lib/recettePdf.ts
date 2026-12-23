// Une recette en PDF (Elisa, 14 déc. : « pouvoir exporter la recette en pdf, ui ux avec écrit nidoo (avec le cœur) » ;
// 22 déc. : « améliorer le pdf »). Une page A4 qu'on a envie d'accrocher au frigo : en haut, le plat en grand sur un
// bandeau lavande ; ses repères sur quatre cartes ; à gauche les ingrédients à cocher et l'équilibre d'une part ; à
// droite les étapes, écrites aussi grand que la page le permet, et « le petit + Nidoo » ; en bas, de quoi noter.
// jsPDF et les polices ne se chargent qu'au premier export (ou juste avant, quand la fiche s'ouvre).
import type { jsPDF as JsPDF } from 'jspdf'
import { duree, preparationDe, ustensilesDe } from './etapes'
import { astucesPour } from './etapes/astuces'
import { CATEGORIES, FONDS_PLATS, PAYS, photoDe, qteAcote, type Ligne, type Recette } from './recettes'
import { desAge } from './regimes'
import { DIFFICULTES, difficulteDe, euros, reperesSurs } from './reperesRecettes'
import { choisir } from '../components/ui'

// les polices de l'appli (Bricolage Grotesque et Plus Jakarta Sans, licence libre), au format que jsPDF sait lire
const POLICES = [
  { fichier: 'Bricolage_800.ttf', famille: 'Titre', style: 'bold' },
  { fichier: 'Jakarta_500.ttf', famille: 'Texte', style: 'normal' },
  { fichier: 'Jakarta_700.ttf', famille: 'Texte', style: 'bold' },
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
const ENCRE = '#1D1A2B'
const BRUME = '#6B6580'
const VIOLET = '#5634C2'
const LAVANDE = '#EFE9FE'
const LAVANDE_PALE = '#F8F6FE'
const TRAIT = '#E4DDF4'
const PECHE = '#FF8F5E'
const MACROS = [
  { k: 'proteines', nom: 'Protéines', couleur: '#E2703A', kcal: 4 },
  { k: 'glucides', nom: 'Glucides', couleur: '#E9A23B', kcal: 4 },
  { k: 'lipides', nom: 'Lipides', couleur: '#6840CC', kcal: 9 },
] as const
const A4 = { l: 210, h: 297 }
const MARGE = 15
const LARGE = A4.l - 2 * MARGE
/** où s'arrête le contenu, au-dessus du pied de page */
const BAS = 281
/** un point typographique, en millimètres */
const PT = 0.3528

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

/** Ce que les polices du PDF savent écrire ; le reste garde sa lettre de base (« Phở » s'écrit « Pho ») ou s'en va
 *  (un emoji dans le nom d'une recette ajoutée). Les apostrophes deviennent les vraies. */
const ECRIT = /[\u0020-\u007E\u00A0-\u00FF\u0131\u0152\u0153\u2013\u2014\u2018-\u201D\u2022\u2026\u20AC]/
const propre = (t: string) =>
  [...t.normalize('NFC').replace(/[\u202F\u2009]/g, '\u00A0').replace(/'/g, '’')]
    .map((c) => (ECRIT.test(c) ? c : [...c.normalize('NFD')].filter((x) => ECRIT.test(x)).join('')))
    .join('')
    .replace(/ {2,}/g, ' ')
    .trim()

const EMOJIS = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'
function emojiAuCentre(x: CanvasRenderingContext2D, emoji: string, cx: number, cy: number, taille: number) {
  x.font = `${taille}px ${EMOJIS}`
  x.textAlign = 'center'
  x.textBaseline = 'alphabetic'
  const m = x.measureText(emoji)
  x.fillText(emoji, cx, cy + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2)
}
const chargerImage = (src: string) =>
  new Promise<HTMLImageElement | null>((fin) => {
    const i = new Image()
    const t = window.setTimeout(() => fin(null), 4000)
    i.crossOrigin = 'anonymous'
    i.onload = () => (window.clearTimeout(t), fin(i))
    i.onerror = () => (window.clearTimeout(t), fin(null))
    i.src = src
  })
/** Le plat, comme sur sa vignette dans l'appli (sa photo, ou son emoji sur la couleur de sa catégorie), en image. */
async function vignettePdf(r: Recette): Promise<string | null> {
  const cote = 620
  const dessiner = (photo: HTMLImageElement | null) => {
    const c = document.createElement('canvas')
    c.width = c.height = cote
    const x = c.getContext('2d')
    if (!x) return null
    if (photo) {
      const k = Math.max(cote / photo.naturalWidth, cote / photo.naturalHeight)
      const [l, h] = [photo.naturalWidth * k, photo.naturalHeight * k]
      x.drawImage(photo, (cote - l) / 2, (cote - h) / 2, l, h)
    } else {
      const g = x.createLinearGradient(cote * 0.33, 0, cote * 0.67, cote)
      g.addColorStop(0, FONDS_PLATS[r.cat][0])
      g.addColorStop(1, FONDS_PLATS[r.cat][1])
      x.fillStyle = g
      x.fillRect(0, 0, cote, cote)
      emojiAuCentre(x, r.emoji, cote / 2, cote / 2, cote * 0.6)
    }
    return c.toDataURL('image/jpeg', 0.92)
  }
  const src = photoDe(r)
  const photo = src ? await chargerImage(src) : null
  try {
    return dessiner(photo)
  } catch {
    // une photo venue d'un autre site ne se laisse pas recopier : l'emoji la remplace
    return photo ? dessiner(null) : null
  }
}
function drapeauPdf(emoji: string): string | null {
  const c = document.createElement('canvas')
  c.width = c.height = 96
  const x = c.getContext('2d')
  if (!x) return null
  emojiAuCentre(x, emoji, 48, 48, 78)
  return c.toDataURL('image/png')
}

type Bout = { t: string; gras: boolean }
/** les durées et les températures, en gras, comme dans la fiche */
const RE_TEMPS = /(\d+(?:\sà\s\d+)?(?:\smin\b|h(?:\d{2})?\b|\s°C))/

/** Le PDF d'une recette, pour tant de personnes (les quantités de la fiche, telles qu'on les voit). */
export async function pdfDeRecette(recette: Recette, o: { personnes: number; lignes: Ligne[]; famille?: string }): Promise<File> {
  const [{ jsPDF, polices }, image] = await Promise.all([prechargerPdf(), vignettePdf(recette)])
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true })
  POLICES.forEach((p, i) => {
    doc.addFileToVFS(p.fichier, polices[i])
    doc.addFont(p.fichier, p.famille, p.style)
  })
  doc.setProperties({ title: recette.nom, subject: 'Recette', creator: 'Nidoo', author: o.famille ?? 'Nidoo' })
  const police = (famille: 'Titre' | 'Texte' | 'Gras', taille: number, couleur = ENCRE) => {
    doc.setFont(famille === 'Titre' ? 'Titre' : 'Texte', famille === 'Texte' ? 'normal' : 'bold')
    doc.setFontSize(taille)
    doc.setTextColor(couleur)
  }
  /** la même police, un peu plus petite s'il le faut pour tenir dans la largeur */
  const tenir = (t: string, famille: 'Titre' | 'Texte' | 'Gras', taille: number, largeur: number, couleur = ENCRE) => {
    let k = taille
    police(famille, k, couleur)
    while (k > 6 && doc.getTextWidth(t) > largeur) police(famille, (k -= 0.4), couleur)
  }
  const carte = (x: number, y: number, l: number, h: number, r: number, fond: string, trait?: string) => {
    doc.setFillColor(fond)
    if (trait) {
      doc.setDrawColor(trait)
      doc.setLineWidth(0.3)
    }
    doc.roundedRect(x, y, l, h, r, r, trait ? 'FD' : 'F')
  }
  const pourBebe = recette.cat === 'bebe'
  const prep = preparationDe(recette.id)
  const rep = reperesSurs(recette)
  const diff = difficulteDe(recette)
  const nom = propre(recette.nom)
  const s = (n: number) => (n > 1 ? 's' : '')

  // ── le bandeau : le logo, la maison ; le nom en grand ; le plat dans son cadre
  const hautBandeau = 89
  doc.setFillColor(LAVANDE)
  doc.rect(0, 0, A4.l, hautBandeau, 'F')
  doc.setFillColor('#E5DBFD')
  doc.circle(A4.l - 24, 60, 47, 'F')
  // (le rond s'arrête au bas du bandeau)
  doc.setFillColor('#FFFFFF')
  doc.rect(-5, hautBandeau, A4.l + 10, 30, 'F')
  logo(doc, MARGE, 12, 31)
  if (o.famille) {
    tenir(propre(o.famille), 'Gras', 9.5, 90)
    doc.text(propre(o.famille), A4.l - MARGE, 16.4, { align: 'right' })
  }
  police('Texte', 8.4, BRUME)
  doc.text(dateDuJour(), A4.l - MARGE, o.famille ? 20.8 : 18.6, { align: 'right' })

  const cadre = 46
  const cx = A4.l - MARGE - cadre
  const cy = 27
  carte(cx - 1.6, cy - 1.6, cadre + 3.2, cadre + 3.2, 9.4, '#FFFFFF')
  if (image) {
    // ses coins ronds sont découpés dans le PDF
    doc.saveGraphicsState()
    doc.roundedRect(cx, cy, cadre, cadre, 7.8, 7.8, null)
    doc.clip()
    doc.discardPath()
    doc.addImage(image, 'JPEG', cx, cy, cadre, cadre, undefined, 'FAST')
    doc.restoreGraphicsState()
  }

  const lt = LARGE - cadre - 9
  let tailleTitre = 33
  let titre: string[] = []
  for (; ; tailleTitre -= 2.5) {
    police('Titre', tailleTitre)
    titre = doc.splitTextToSize(nom, lt) as string[]
    if (titre.length <= 2 || tailleTitre <= 23) break
  }
  const hl = tailleTitre * PT * 1.08
  // où c'est cuisiné, quel genre de plat, pour combien : de petites pastilles blanches
  const lePays = recette.pays[0] ? PAYS[recette.pays[0]] : undefined
  const pour = pourBebe ? `${o.personnes} portion${s(o.personnes)}` : recette.parts ? `${recette.parts} parts` : `${o.personnes} personne${s(o.personnes)}`
  const pastilles = [
    lePays && { t: lePays.label, drapeau: lePays.drapeau },
    { t: pourBebe ? (recette.age ? `Bébé, ${desAge(recette.age)}` : 'Pour bébé') : CATEGORIES.find((c) => c.key === recette.cat)?.label ?? 'Recette' },
    { t: pour },
  ].filter((x): x is { t: string; drapeau?: string } => !!x)
  police('Gras', 8.8)
  const rangees: { t: string; drapeau?: string; x: number; l: number }[][] = [[]]
  let px = 0
  for (const p of pastilles) {
    const l = doc.getTextWidth(propre(p.t)) + 7 + (p.drapeau ? 5 : 0)
    if (px + l > lt && px) {
      rangees.push([])
      px = 0
    }
    rangees[rangees.length - 1].push({ ...p, x: px, l })
    px += l + 2
  }
  const blocTitre = titre.length * hl + 3.6 + rangees.length * 9 - 2
  let y = cy + cadre / 2 - blocTitre / 2
  police('Titre', tailleTitre)
  titre.forEach((t, i) => doc.text(t, MARGE, y + tailleTitre * PT * 0.82 + i * hl))
  y += titre.length * hl + 3.6
  for (const rangee of rangees) {
    for (const p of rangee) {
      carte(MARGE + p.x, y, p.l, 7, 3.5, '#FFFFFF')
      const d = p.drapeau ? drapeauPdf(p.drapeau) : null
      if (d) doc.addImage(d, 'PNG', MARGE + p.x + 2.6, y + 1.2, 4.6, 4.6, undefined, 'FAST')
      police('Gras', 8.8, VIOLET)
      doc.text(propre(p.t), MARGE + p.x + 3.5 + (p.drapeau ? 5 : 0), y + 4.65)
    }
    y += 9
  }

  // ── les repères : des cartes posées à cheval sur le bas du bandeau
  const icones = {
    temps: (x: number, yy: number) => {
      doc.circle(x, yy, 2.5, 'S')
      doc.lines([[0, 1.7], [1.2, 0.8]], x, yy - 1.5, [1, 1], 'S')
    },
    difficulte: (x: number, yy: number) => {
      const n = diff === 'facile' ? 1 : diff === 'moyen' ? 2 : 3
      for (let b = 0; b < 3; b++) {
        doc.setFillColor(b < n ? VIOLET : '#C9BBF1')
        const h = 2.2 + b * 1.4
        doc.roundedRect(x - 2.65 + b * 2, yy + 2.5 - h, 1.3, h, 0.6, 0.6, 'F')
      }
    },
    prix: (x: number, yy: number) => {
      doc.circle(x, yy, 2.6, 'S')
      police('Gras', 8.6, VIOLET)
      doc.text('€', x, yy + 1.1, { align: 'center' })
    },
    kcal: (x: number, yy: number) => {
      doc.setFillColor(VIOLET)
      doc.lines([[0.5, 1.6, 2.5, 2.5, 2.5, 4.4], [0, 1.6, -1.1, 2.5, -2.5, 2.5], [-1.4, 0, -2.5, -0.9, -2.5, -2.5], [0, -1.2, 0.7, -1.9, 1.1, -2.8], [0.3, 0.7, 0.8, 0.9, 1.1, 0.7], [0.4, -0.7, 0, -1.4, 0.3, -2.3]], x, yy - 3.5, [1, 1], 'F', true)
    },
  }
  const cartes: { icone: keyof typeof icones; valeur: string; mot: string }[] = []
  if (prep) cartes.push({ icone: 'temps', valeur: duree(prep.minutes), mot: 'en tout' })
  if (diff) cartes.push({ icone: 'difficulte', valeur: DIFFICULTES.find((d) => d.key === diff)!.label, mot: 'difficulté' })
  if (rep) cartes.push({ icone: 'prix', valeur: euros(rep.prix), mot: pourBebe ? 'la portion' : 'par personne' })
  if (rep && !pourBebe) cartes.push({ icone: 'kcal', valeur: `${rep.kcal} kcal`, mot: 'par personne' })
  const yc = hautBandeau - 10
  if (cartes.length) {
    const lc = (LARGE - (cartes.length - 1) * 4) / cartes.length
    cartes.forEach((c, i) => {
      const x = MARGE + i * (lc + 4)
      carte(x, yc + 0.9, lc, 20, 5, '#DDD2FA')
      carte(x, yc, lc, 20, 5, '#FFFFFF')
      doc.setFillColor(LAVANDE)
      doc.circle(x + 9, yc + 10, 5.2, 'F')
      doc.setDrawColor(VIOLET)
      doc.setLineWidth(0.55)
      icones[c.icone](x + 9, yc + 10)
      tenir(propre(c.valeur), 'Titre', 13.5, lc - 20)
      doc.text(propre(c.valeur), x + 16.6, yc + 9.7)
      police('Texte', 7.8, BRUME)
      doc.text(c.mot, x + 16.6, yc + 14)
    })
  }

  // ── deux colonnes. On mesure d'abord : les étapes s'écrivent aussi grand que la page le permet
  const y0 = yc + 20 + 10
  const gl = 64
  const dx = MARGE + gl + 9
  const dl = A4.l - MARGE - dx

  /** « 1 cuillère à soupe » prend toute la ligne : « 1 c. à soupe » ; « 1 pièce » d'échalote : « 1 » */
  const quantite = (l: Ligne) => propre(l.besoin ? qteAcote(l).replace(/cuillères? à/, 'c. à') : '')
  const interieur = gl - 10
  const lignesDe = (ls: Ligne[], taille: number, retrait: number) =>
    ls.map((l) => {
      const q = quantite(l)
      police('Gras', taille)
      const lq = q ? doc.getTextWidth(q) + 3 : 0
      police('Texte', taille)
      return { q, noms: doc.splitTextToSize(propre(l.nom), interieur - retrait - lq) as string[] }
    })
  const serre = o.lignes.length > 13
  const pasIng = serre ? 6.1 : 7.2
  const pasPlacard = serre ? 4.9 : 5.6
  const achats = lignesDe(o.lignes.filter((l) => !l.placard), 9.6, 6)
  const placard = lignesDe(o.lignes.filter((l) => l.placard), 8.8, 0)
  const hauteurDe = (ls: { noms: string[] }[], pas: number) => ls.reduce((h, l) => h + pas + (l.noms.length - 1) * 4.2, 0)
  const hIng = 18.5 + hauteurDe(achats, pasIng) + (placard.length ? 8 + hauteurDe(placard, pasPlacard) : 0) + 3
  const equilibre = rep && !pourBebe && y0 + hIng + 5 + 33 <= BAS ? 33 : 0
  const finGauche = y0 + hIng + (equilibre ? 5 + equilibre : 0)

  // un texte où les durées sont en gras : coupé en lignes à la main (jsPDF ne sait couper que d'une seule police)
  const enLignes = (texte: string, taille: number, largeur: number): Bout[][] => {
    const mots = propre(texte).split(RE_TEMPS).flatMap((b, i) => (i % 2 ? [{ t: b, gras: true }] : (b.match(/[^ ]* |[^ ]+$/g) ?? []).map((t) => ({ t, gras: false }))))
    const mesure = (b: Bout) => (police(b.gras ? 'Gras' : 'Texte', taille), doc.getTextWidth(b.t))
    const lignes: Bout[][] = [[]]
    let x = 0
    mots.forEach((b, i) => {
      // un mot collé au suivant (« 7 min, ») passe à la ligne avec lui
      const suite = mots[i + 1] && !b.t.endsWith(' ') ? mesure({ ...mots[i + 1], t: mots[i + 1].t.trimEnd() }) : 0
      const l = mesure({ ...b, t: b.t.trimEnd() })
      const colle = i > 0 && !mots[i - 1].t.endsWith(' ')
      if (x && !colle && x + l + suite > largeur) {
        lignes.push([])
        x = 0
      }
      lignes[lignes.length - 1].push(b)
      x += mesure(b)
    })
    return lignes
  }
  const ecrire = (lignes: Bout[][], x: number, yy: number, taille: number, pas: number, couleur = ENCRE) =>
    lignes.forEach((l, i) => {
      let xx = x
      for (const b of l) {
        police(b.gras ? 'Gras' : 'Texte', taille, couleur)
        doc.text(b.t, xx, yy + i * pas)
        xx += doc.getTextWidth(b.t)
      }
    })

  const etapes = prep?.etapes ?? []
  const astuces = etapes.length ? astucesPour(recette.id, etapes).slice(0, 2) : []
  // avant de commencer : ce qui demande d'attendre, puis ce qu'il faut sortir
  const avant = prep ? propre([prep.repos, ...ustensilesDe(prep)].filter(Boolean).join('  ·  ')) : ''
  police('Texte', 8.8)
  const avantLignes = avant ? (doc.splitTextToSize(avant, dl) as string[]) : []
  const debutEtapes = y0 + 9 + (avantLignes.length ? 0.6 + avantLignes.length * 4.2 : 0) + 8.4
  const mesurer = (taille: number) => {
    const pas = taille * PT * 1.42
    const textes = etapes.map((e) => enLignes(e, taille, dl - 11))
    const ecart = taille * 0.36
    const hauteur = textes.reduce((h, t) => h + Math.max(7, t.length * pas) + ecart, 0)
    const tAstuce = Math.min(10, taille - 1)
    const pasA = tAstuce * PT * 1.42
    const lesAstuces = astuces.map((a) => enLignes(a.texte, tAstuce, dl - 15))
    const hAstuces = lesAstuces.length ? 13.5 + lesAstuces.reduce((h, t) => h + t.length * pasA, 0) + (lesAstuces.length - 1) * 2 + 2.5 : 0
    return { taille, pas, textes, ecart, tAstuce, pasA, lesAstuces, hAstuces, fin: debutEtapes + hauteur + (hAstuces ? 2 + hAstuces : 0) }
  }
  const NOTES = 34
  const essais = [12.4, 11.8, 11.2, 10.6, 10].map(mesurer)
  const plan = essais.find((e) => e.fin + 7 + NOTES <= BAS) ?? essais.slice(2).find((e) => e.fin <= BAS) ?? essais[essais.length - 1]

  // ── à gauche : les ingrédients, à cocher
  carte(MARGE, y0, gl, hIng, 6, LAVANDE_PALE, TRAIT)
  const gx = MARGE + 5
  const gd = MARGE + gl - 5
  police('Titre', 14.5, VIOLET)
  doc.text('Ingrédients', gx, y0 + 9)
  police('Texte', 8.4, BRUME)
  doc.text(`pour ${pour}`, gx, y0 + 13.6)
  let yg = y0 + 18.5
  achats.forEach((l, i) => {
    doc.setDrawColor('#B9A6F5')
    doc.setLineWidth(0.4)
    doc.setFillColor('#FFFFFF')
    doc.roundedRect(gx, yg - 0.2, 3.7, 3.7, 1.1, 1.1, 'FD')
    police('Texte', 9.6)
    l.noms.forEach((t, k) => doc.text(t, gx + 6, yg + 2.9 + k * 4.2))
    police('Gras', 9.6)
    if (l.q) doc.text(l.q, gd, yg + 2.9, { align: 'right' })
    yg += pasIng + (l.noms.length - 1) * 4.2
    if (i < achats.length - 1) {
      doc.setDrawColor('#ECE6F8')
      doc.setLineWidth(0.25)
      doc.line(gx + 6, yg - (pasIng - 3.7) / 2 - 0.1, gd, yg - (pasIng - 3.7) / 2 - 0.1)
    }
  })
  if (placard.length) {
    yg += 3.6
    police('Gras', 8.4, VIOLET)
    doc.text('Dans le placard', gx, yg + 1)
    yg += 4.4
    for (const l of placard) {
      police('Texte', 8.8, BRUME)
      l.noms.forEach((t, k) => doc.text(t, gx, yg + 2.6 + k * 4.2))
      if (l.q) {
        police('Gras', 8.8, BRUME)
        doc.text(l.q, gd, yg + 2.6, { align: 'right' })
      }
      yg += pasPlacard + (l.noms.length - 1) * 4.2
    }
  }
  // l'équilibre d'une part : trois barres, à la part de chacun dans les calories
  if (equilibre && rep) {
    const ye = y0 + hIng + 5
    carte(MARGE, ye, gl, equilibre, 6, LAVANDE_PALE, TRAIT)
    police('Titre', 11.5, VIOLET)
    doc.text('Dans une part', gx, ye + 8)
    const total = MACROS.reduce((n, m) => n + rep[m.k] * m.kcal, 0) || 1
    MACROS.forEach((m, i) => {
      const yy = ye + 14.6 + i * 6.2
      police('Texte', 8.8)
      doc.text(m.nom, gx, yy)
      police('Gras', 8.8)
      doc.text(`${rep[m.k]} g`, gd, yy, { align: 'right' })
      const [bx, bl] = [gx + 18.5, gl - 10 - 18.5 - 11]
      carte(bx, yy - 2.2, bl, 2.2, 1.1, '#E9E2F8')
      carte(bx, yy - 2.2, Math.max(2.2, (bl * rep[m.k] * m.kcal) / total), 2.2, 1.1, m.couleur)
    })
  }

  // ── à droite : la préparation
  let page = 1
  const pied = () => {
    logo(doc, MARGE, 285.6, 14)
    police('Texte', 7.4, BRUME)
    if (rep) doc.text('Prix et valeurs indicatifs, calculés d’après les ingrédients.', A4.l - MARGE, 289.6, { align: 'right' })
  }
  police('Titre', 14.5, VIOLET)
  doc.text('Préparation', dx, y0 + 9)
  police('Texte', 8.8, BRUME)
  avantLignes.forEach((t, i) => doc.text(t, dx, y0 + 13.8 + i * 4.2))
  let yd = debutEtapes
  let x0 = dx
  // une page de plus si la recette ne tient pas : elle prend alors toute la largeur
  const pageSuivante = () => {
    pied()
    doc.addPage()
    page++
    x0 = MARGE
    tenir(nom, 'Titre', 14.5, LARGE - 24, VIOLET)
    doc.text(nom, MARGE, 21)
    police('Texte', 8.8, BRUME)
    doc.text('La suite', A4.l - MARGE, 21, { align: 'right' })
    yd = 34
  }
  etapes.forEach((e, i) => {
    let t = plan.textes[i]
    if (yd + t.length * plan.pas > BAS) {
      if (page === 1) pageSuivante()
    }
    if (page > 1) t = enLignes(e, plan.taille, LARGE - 11)
    const milieu = yd - plan.taille * PT * 0.35
    doc.setFillColor(VIOLET)
    doc.circle(x0 + 3.4, milieu, 3.4, 'F')
    police('Gras', 9, '#FFFFFF')
    doc.text(String(i + 1), x0 + 3.4, milieu + 9 * PT * 0.36, { align: 'center' })
    ecrire(t, x0 + 11, yd, plan.taille, plan.pas)
    yd += Math.max(7, t.length * plan.pas) + plan.ecart
  })
  if (!etapes.length) {
    police('Texte', 10.5, BRUME)
    doc.text('Les étapes de cette recette sont dans Nidoo.', dx, yd)
    yd += 6
  }
  // « le petit + Nidoo », sous les étapes
  if (plan.hAstuces) {
    if (yd + 2 + plan.hAstuces > BAS && page === 1) pageSuivante()
    const l = page > 1 ? LARGE : dl
    const ya = yd - plan.taille * PT * 0.8 + 2
    carte(x0, ya, l, plan.hAstuces, 6, '#FFF3EB')
    doc.setFillColor(PECHE)
    doc.circle(x0 + 8.2, ya + 7.4, 2.9, 'F')
    doc.setDrawColor('#FFFFFF')
    doc.setLineWidth(0.7)
    doc.line(x0 + 6.9, ya + 7.4, x0 + 9.5, ya + 7.4)
    doc.line(x0 + 8.2, ya + 6.1, x0 + 8.2, ya + 8.7)
    police('Titre', 11.5, '#A84A22')
    doc.text('Le petit + Nidoo', x0 + 13, ya + 8.8)
    let yy = ya + 15.6
    plan.lesAstuces.forEach((t) => {
      ecrire(t, x0 + 5.3, yy, plan.tAstuce, plan.pasA, '#5B3A2A')
      yy += t.length * plan.pasA + 2
    })
    yd = ya + plan.hAstuces
  }

  // ── en bas, s'il reste de la place : de quoi noter (une recette imprimée, on la complète au crayon)
  const yn = Math.max(page === 1 ? finGauche : 0, yd) + 7
  if (BAS - yn >= 24) {
    const h = Math.min(BAS - yn, 78)
    carte(MARGE, yn, LARGE, h, 6, '#FFFFFF', TRAIT)
    police('Titre', 11.5, VIOLET)
    doc.text('Nos notes', MARGE + 6, yn + 9)
    const etoile = (x: number, yy: number, r: number) => {
      const p = Array.from({ length: 10 }, (_, i) => {
        const a = -Math.PI / 2 + (i * Math.PI) / 5
        const k = i % 2 ? r * 0.48 : r
        return [x + Math.cos(a) * k, yy + Math.sin(a) * k]
      })
      doc.lines(p.slice(1).map((q, i) => [q[0] - p[i][0], q[1] - p[i][1]]), p[0][0], p[0][1], [1, 1], 'S', true)
    }
    doc.setDrawColor('#B9A6F5')
    doc.setLineWidth(0.4)
    for (let i = 0; i < 5; i++) etoile(A4.l - MARGE - 8 - i * 6.6, yn + 7.8, 2.5)
    police('Texte', 8.4, BRUME)
    doc.text('On en refait ?', A4.l - MARGE - 8 - 4 * 6.6 - 5, yn + 8.8, { align: 'right' })
    doc.setDrawColor(TRAIT)
    doc.setLineWidth(0.3)
    for (let l = yn + 18.5; l < yn + h - 4; l += 8.6) doc.line(MARGE + 6, l, A4.l - MARGE - 6, l)
  }
  pied()
  if (page > 1) {
    for (let p = 1; p <= page; p++) {
      doc.setPage(p)
      police('Gras', 7.8, BRUME)
      doc.text(`${p} / ${page}`, A4.l / 2, 289.6, { align: 'center' })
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
