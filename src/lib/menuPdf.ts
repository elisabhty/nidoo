// Le menu de la semaine en PDF (Elisa, 29 déc. : « il n'y a pas de possibilité d'exporter en pdf »). Une page A4 à accrocher au
// frigo ou à envoyer : les sept jours, le déjeuner et le dîner, chaque plat avec son image comme dans l'appli ; un repas libre
// garde deux lignes, pour l'écrire au stylo. Le même en-tête que la liste de courses (coursesPdf.ts).
// La feuille se lit par tout le monde : un repas qui contient une allergie de la maison dit « Contient : … », sans nommer personne ; cette ligne-là n'est jamais coupée.
import type { jsPDF as JsPDF } from 'jspdf'
import { dateDe, emojiDuMot, enOrdre, estBebe, JOURS, nomBebe, platsDu, pourLaFamille, principalDe, recetteDe, titreSemaine, type Menu, type Repas, type Service } from './menus'
import { FONDS_PLATS, photoDe, platDe, type Recette } from './recettes'
import { allergiesDuPlat, nomAllergie } from './cuisine'
import type { CleAllergie } from './allergies'
import { chargerImage, couper, fichierPdf, logo, POLICES, prechargerPdf, propre, telQuel } from './pdfBase'
import { langue } from '../langues/parole'

const ENCRE = '#1D1A2B', BRUME = '#5F5A73', VIOLET = '#5634C2', TRAIT = '#E4DDF4', LAVANDE = '#F3EEFD', STYLO = '#CFC5EA', ROUGE = '#B3261E'
const M = 15, L = 210 - 2 * M, HAUT = 57, BAS = 286, PT = 0.3528
const JOUR = 23, ENTRE = 3, CASE = (L - JOUR - ENTRE) / 2, IMAGE = 19

export type PlatPdf = { nom: string; recette: Recette | null; titre: string | null }
/** Un repas : le plat, et ce qui va avec. `mot` : « Entrée », « Dessert », « Pour bébé », ou rien (un accompagnement). */
export type RepasPdf = { plat: PlatPdf; /** il n'y a que le plat du bébé */ bebe: boolean; avec: { mot: string; nom: string }[]; /** les allergies de la maison qu'il y a dans ce repas */ contient: string[] }
export type JourPdf = { jour: string; nom: string; n: number; midi: RepasPdf | null; soir: RepasPdf | null }

const MOTS: Partial<Record<Service, string>> = { entree: 'Entrée', dessert: 'Dessert', boisson: 'Boisson' }
const nomDe = (m: Menu) => (estBebe(m) ? nomBebe(m) : recetteDe(m)?.nom ?? m.titre ?? '')
function repasPdf(plats: Menu[], allergies: CleAllergie[]): RepasPdf | null {
  const l = plats.filter((m) => nomDe(m).trim()), famille = l.filter(pourLaFamille), bebes = l.filter(estBebe)
  // rien que le plat du bébé : c'est lui qu'on montre
  const p = principalDe(famille) ?? bebes[0]
  if (!p) return null
  return {
    plat: { nom: nomDe(p), recette: recetteDe(p), titre: p.titre },
    bebe: estBebe(p),
    avec: [
      ...enOrdre(famille).filter((x) => x.m !== p).map((x) => ({ mot: MOTS[x.service] ?? '', nom: nomDe(x.m) })),
      ...bebes.filter((m) => m !== p).map((m) => ({ mot: 'Pour bébé', nom: nomDe(m) })),
    ],
    contient: [...new Set(l.flatMap((m) => allergiesDuPlat(recetteDe(m), m.titre ?? '', allergies)))].map((k) => nomAllergie(k).toLowerCase()),
  }
}
/** Les sept jours, comme l'appli les range. */
export const semainePdf = (jours: string[], menus: Menu[], allergies: CleAllergie[] = []): JourPdf[] => jours.map((jour, i) => ({
  jour, nom: JOURS[i], n: dateDe(jour).getDate(), midi: repasPdf(platsDu(menus, jour, 'midi'), allergies), soir: repasPdf(platsDu(menus, jour, 'soir'), allergies),
}))

const EMOJIS = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'
/** La vignette d'un plat, coins ronds : en feutrine sur sa couleur, la photo de la famille, ou l'emoji de ce qu'on a écrit. */
async function vignette({ recette: r, titre }: PlatPdf): Promise<string | null> {
  const cote = 224, [a, b] = r ? FONDS_PLATS[r.cat] : ['#F6F4FB', '#E5E0F1']
  const src = r ? photoDe(r) : null, dessin = r ? platDe(r) : null
  const photo = src ? await chargerImage(src) : null, plat = !photo && dessin ? await chargerImage(dessin) : null
  const dessiner = (avecPhoto: boolean) => {
    const c = document.createElement('canvas')
    c.width = c.height = cote
    const x = c.getContext('2d')
    if (!x) return null
    x.fillStyle = '#ffffff'
    x.fillRect(0, 0, cote, cote)
    const R = 52
    x.beginPath()
    x.moveTo(R, 0); x.arcTo(cote, 0, cote, cote, R); x.arcTo(cote, cote, 0, cote, R); x.arcTo(0, cote, 0, 0, R); x.arcTo(0, 0, cote, 0, R)
    x.clip()
    const g = x.createLinearGradient(cote * 0.33, 0, cote * 0.67, cote)
    g.addColorStop(0, a); g.addColorStop(1, b)
    x.fillStyle = g
    x.fillRect(0, 0, cote, cote)
    const image = avecPhoto ? photo : plat
    if (image) {
      const k = avecPhoto ? Math.max(cote / image.naturalWidth, cote / image.naturalHeight) : Math.min((cote * 0.88) / image.naturalWidth, (cote * 0.88) / image.naturalHeight)
      const [l, h] = [image.naturalWidth * k, image.naturalHeight * k]
      x.drawImage(image, (cote - l) / 2, (cote - h) / 2, l, h)
    } else {
      const e = r?.emoji ?? emojiDuMot(titre ?? '')
      x.font = `${cote * 0.56}px ${EMOJIS}`
      x.textAlign = 'center'
      const m = x.measureText(e)
      x.fillStyle = ENCRE
      x.fillText(e, cote / 2, cote / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2)
    }
    return c.toDataURL('image/jpeg', 0.92)
  }
  // une photo venue d'un autre site ne se laisse pas recopier : l'emoji la remplace
  try { return dessiner(!!photo) } catch { return dessiner(false) }
}

export async function pdfMenu(o: { debut: Date; jours: string[]; menus: Menu[]; allergies?: CleAllergie[]; famille?: string }): Promise<File> {
  const semaine = semainePdf(o.jours, o.menus, o.allergies), cle = (p: PlatPdf) => p.recette?.id ?? `mot-${emojiDuMot(p.titre ?? '')}`
  const plats = new Map(semaine.flatMap((j) => [j.midi, j.soir]).filter((r): r is RepasPdf => !!r).map((r) => [cle(r.plat), r.plat]))
  const [{ jsPDF, polices }, images, casserole] = await Promise.all([
    prechargerPdf(),
    Promise.all([...plats].map(async ([k, p]) => [k, await vignette(p)] as const)).then((l) => new Map(l)),
    chargerImage('./art/courses/casserole.webp'),
  ])
  const doc: JsPDF = new jsPDF({ unit: 'mm', format: 'a4', compress: true })
  POLICES.forEach((p, i) => { doc.addFileToVFS(p.fichier, polices[i]); doc.addFont(p.fichier, p.famille, p.style) })
  const police = (f: 'Titre' | 'Texte' | 'Gras', t: number, c = ENCRE) => { doc.setFont(f === 'Titre' ? 'Titre' : 'Texte', f === 'Texte' ? 'normal' : 'bold'); doc.setFontSize(t); doc.setTextColor(c) }
  /** sur une ligne, avec « … » si c'est trop long */
  const court = (t: string, largeur: number) => { let s = t; while (s.length > 3 && doc.getTextWidth(s) > largeur) s = `${s.replace(/…$/, '').slice(0, -1).trimEnd()}…`; return s }
  doc.setProperties({ title: 'Menu de la semaine', subject: 'Menu de la semaine', creator: 'Nidoo', author: propre(o.famille ?? '') || 'Nidoo' })

  // ───── l'en-tête ─────
  doc.setFillColor(LAVANDE); doc.rect(0, 0, 210, 43, 'F')
  logo(doc, M, 8.5, 24)
  police('Titre', 25); doc.text('Menu de la semaine', M, 28)
  police('Texte', 11, BRUME); doc.text(court([propre(titreSemaine(o.debut)), propre(o.famille ?? '')].filter(Boolean).join('  ·  '), L - 34), M, 35.6)
  if (casserole) {
    const c = document.createElement('canvas'), x = c.getContext('2d')
    c.width = c.height = 300
    if (x) {
      x.fillStyle = LAVANDE
      x.fillRect(0, 0, 300, 300)
      const k = Math.min(300 / casserole.naturalWidth, 300 / casserole.naturalHeight), [w, h] = [casserole.naturalWidth * k, casserole.naturalHeight * k]
      x.drawImage(casserole, (300 - w) / 2, (300 - h) / 2, w, h)
      doc.addImage(c.toDataURL('image/png'), 'PNG', 210 - M - 27, 8, 27, 27, 'casserole', 'FAST')
    }
  }

  // ───── les deux colonnes ─────
  const X = { midi: M + JOUR, soir: M + JOUR + CASE + ENTRE } as Record<Repas, number>
  police('Gras', 10.5, VIOLET); doc.text('Déjeuner', X.midi + 3, HAUT - 5); doc.text('Dîner', X.soir + 3, HAUT - 5)

  // ───── un repas, mesuré : le plat et ce qui va avec, écrits le plus grand possible dans cette hauteur ─────
  type Ecrit = { t: number; petit: number; lignes: string[]; sous: { t: string; rouge?: boolean }[]; haut: number }
  const TAILLES = [[12, 8.8], [11.5, 8.8], [11, 8.6], [10.5, 8.4], [10, 8.2], [9.5, 8], [9, 7.6], [8.5, 7.2], [8, 7]]
  const largeur = (r: RepasPdf) => CASE - 6 - (images.get(cle(r.plat)) ? IMAGE + 3.4 : 1)
  // (chaque texte se traduit entier, une fois : une ligne coupée ne repasse pas par le dictionnaire, « cousins de Bordeaux »
  // deviendrait « cousins de Burgundy »)
  const deux = langue() === 'fr' ? ' : ' : ': '
  const ecrire = (r: RepasPdf, dispo: number): Ecrit => {
    const large = largeur(r), nom = propre(r.plat.nom)
    const petits = [
      ...(r.bebe ? [{ t: propre('Pour bébé') }] : []),
      ...r.avec.map((a) => ({ t: a.mot ? `${propre(a.mot)}${deux}${propre(a.nom)}` : `+ ${propre(a.nom)}` })),
      ...(r.contient.length ? [{ t: `${propre('Contient')}${deux}${r.contient.map((x) => propre(x)).join(', ')}`, rouge: true }] : []),
    ]
    return telQuel(() => mesurer(nom, petits, large, dispo))
  }
  const mesurer = (nom: string, petits: Ecrit['sous'], large: number, dispo: number): Ecrit => {
    let e!: Ecrit
    const haut = () => e.lignes.length * e.t * PT * 1.2 + (e.sous.length ? 1 + e.sous.length * e.petit * PT * 1.36 : 0)
    for (const [t, petit] of TAILLES) {
      police('Gras', t)
      const lignes = couper(doc, nom, large), entier = nom.split(' ').every((m) => doc.getTextWidth(m) <= large)
      const sous = petits.flatMap((p) => { police(p.rouge ? 'Gras' : 'Texte', petit); return couper(doc, p.t, large).map((x) => ({ ...p, t: x })) })
      e = { t, petit, lignes, sous, haut: 0 }
      if (entier && haut() <= dispo) break
    }
    // encore trop long : ce qui va avec s'arrête à « … », les allergies restent
    while (haut() > dispo) {
      const i = e.sous.map((x) => !x.rouge).lastIndexOf(true)
      if (i < 1) break
      e.sous.splice(i, 1)
      if (!e.sous[i - 1].rouge) e.sous[i - 1] = { t: `${e.sous[i - 1].t.replace(/…$/, '')}…` }
    }
    return { ...e, haut: haut() }
  }
  const repas = (r: RepasPdf | null, x: number, y: number, h: number) => {
    const milieu = y + h / 2
    if (!r) {
      // libre : de quoi écrire
      doc.setDrawColor(STYLO); doc.setLineWidth(0.25)
      for (const d of [-1.5, 7]) doc.line(x + 4, milieu + d, x + CASE - 4, milieu + d)
      return
    }
    const v = images.get(cle(r.plat)), large = largeur(r), gauche = x + CASE - 3 - large
    if (v) doc.addImage(v, 'JPEG', x + 3, milieu - IMAGE / 2, IMAGE, IMAGE, cle(r.plat), 'FAST')
    const e = ecrire(r, h - MARGE), pas = e.t * PT * 1.2, pasPetit = e.petit * PT * 1.36
    let dy = milieu - e.haut / 2 + pas * 0.76
    telQuel(() => {
      police('Gras', e.t)
      e.lignes.forEach((l) => { doc.text(l, gauche, dy); dy += pas })
      dy += 1 - pas + pasPetit
      e.sous.forEach((p) => { police(p.rouge ? 'Gras' : 'Texte', e.petit, p.rouge ? ROUGE : BRUME); doc.text(p.t, gauche, dy); dy += pasPetit })
    })
  }

  // ───── les sept jours : un jour chargé (le réveillon) prend plus de place, les autres se partagent le reste ─────
  const MARGE = 4.4, INTER = 2.6, place = BAS - HAUT - 7 * INTER, MIN = IMAGE + 4
  const veut = semaine.map((j) => Math.max(MIN, ...[j.midi, j.soir].map((r) => (r ? ecrire(r, 999).haut + MARGE : 0))))
  const total = veut.reduce((s, v) => s + v, 0)
  let bas = 0, haut = place
  for (let i = 0; i < 40; i++) { const v = (bas + haut) / 2; if (veut.reduce((s, x) => s + Math.max(x, v), 0) > place) haut = v; else bas = v }
  const hauteurs = veut.map((v) => (total > place ? MIN + ((v - MIN) * (place - 7 * MIN)) / (total - 7 * MIN) : Math.max(v, bas)))
  let y = HAUT
  semaine.forEach((j, i) => {
    const h = hauteurs[i], cx = M + (JOUR - 4) / 2
    let tj = 10.5
    police('Gras', tj, BRUME); while (tj > 7 && doc.getTextWidth(propre(j.nom)) > JOUR - 3) police('Gras', (tj -= 0.5), BRUME)
    doc.text(propre(j.nom), cx, y + h / 2 - 5.2, { align: 'center' })
    police('Titre', 23, VIOLET); doc.text(String(j.n), cx, y + h / 2 + 5.4, { align: 'center' })
    for (const r of ['midi', 'soir'] as const) {
      doc.setDrawColor(TRAIT); doc.setFillColor('#ffffff'); doc.setLineWidth(0.35); doc.roundedRect(X[r], y, CASE, h, 4.6, 4.6, 'FD')
      repas(j[r], X[r], y, h)
    }
    y += h + INTER
  })

  const jj = (v: number) => String(v).padStart(2, '0')
  return fichierPdf(doc.output('blob'), 'Menu de la semaine', `${jj(o.debut.getDate())}-${jj(o.debut.getMonth() + 1)}-${o.debut.getFullYear()}`)
}
