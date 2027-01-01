// L'agenda d'un mois, à imprimer et à coller sur le frigo (Elisa, 26 déc.). Une page A4 couchée : le mois en grand, une case par jour,
// chaque événement avec sa petite image, son heure et son nom en entier. L'écriture rapetisse un peu quand le mois est chargé ; si un
// jour déborde quand même, une deuxième page dit tout ce qu'il contient. Rien n'est coupé sans le dire. Ce qui dure (des vacances, un
// week-end) est un ruban qui traverse ses jours : il ne s'écrit pas quatorze fois.
import { depuisLe, joursEcole, premierJour, septJours } from './semainePays'
import type { jsPDF as JsPDF } from 'jspdf'
import { titreCalendrier } from './calendrierMots'
import { categorieDe } from './categories'
import { chargerImage, fichierPdf, couper, logo, POLICES, prechargerPdf, propre } from './pdfBase'
import type { FamEvent, Member } from './types'
import { finDe, nextOccurrence, occursOn, timeLabel } from './util'

const ENCRE = '#1D1A2B', BRUME = '#5F5A73', VIOLET = '#5634C2', TRAIT = '#E4DDF4', LAVANDE = '#F3EEFD', PT = 0.3528
const L = 297, H = 210, M = 9, HAUT = 29, TETES = 7.5, LARGE = (L - 2 * M) / 7, BAS = H - 8
const MOIS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre']
const SEMAINE = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche']

export type Fait = { id: string; titre: string; heure: string; art: string; qui: string; lieu: string }
/** Un ruban d'une semaine : de la colonne `de` à la colonne `a` (0 = le premier jour de la semaine), sur sa ligne ; `suite` : commencé avant, `encore` : continue après. */
export type Ruban = { fait: Fait; de: number; a: number; ligne: number; suite: boolean; encore: boolean }
export type Case = { jour: Date; ici: boolean; faits: Fait[] }
export type Semaine = { cases: Case[]; rubans: Ruban[] }
/** au-delà, un ruban de plus prendrait toute la case : il s'écrit alors jour par jour */
const LIGNES_RUBANS = 3

/** Les semaines du mois, du premier jour de la première au dernier de la dernière. `ouvre` : le jour où s'ouvre la semaine, comme dans le
 *  calendrier de l'appli (1 le lundi, 7 le dimanche aux États-Unis ou au Brésil ; src/lib/semainePays.ts). */
export function semainesDuMois(events: readonly FamEvent[], annee: number, mois: number, membres: readonly Pick<Member, 'id' | 'display_name'>[] = [], ouvre = 1): Semaine[] {
  const premier = new Date(annee, mois, 1), avant = (premier.getDay() - ouvre + 7) % 7, nb = Math.ceil((avant + new Date(annee, mois + 1, 0).getDate()) / 7)
  const lire = (e: FamEvent, at: Date): Fait => {
    const titre = titreCalendrier(e), noms = (e.members ?? []).map((id) => membres.find((m) => m.id === id)?.display_name).filter((x): x is string => !!x && !titre.toLowerCase().includes(x.toLowerCase()))
    return { id: e.id, titre, heure: e.all_day ? '' : timeLabel(at), art: categorieDe(e.kind).art, qui: noms.length > 3 ? '' : noms.join(', '), lieu: e.lieu?.split('\n')[0]?.trim() ?? '' }
  }
  return Array.from({ length: nb }, (_, s) => {
    const jours = Array.from({ length: 7 }, (_, c) => {
      const jour = new Date(annee, mois, 1 - avant + s * 7 + c), ici = jour.getMonth() === mois
      const l = ici ? events.flatMap((e) => { const at = occursOn(e, jour) && nextOccurrence(e, false, jour); return at ? [{ e, at, cle: `${e.id}:${+at}`, dure: finDe(e, at) > at }] : [] }) : []
      return { jour, ici, l: l.sort((a, b) => Number(b.e.all_day) - Number(a.e.all_day) || +a.at - +b.at || a.e.title.localeCompare(b.e.title, 'fr')) }
    })
    // ce qui dure : du premier au dernier jour qu'il a cette semaine, sur la première ligne libre
    const rubans: (Ruban & { cle: string })[] = []
    jours.forEach((j, c) => j.l.filter((x) => x.dure).forEach((x) => {
      const deja = rubans.find((r) => r.cle === x.cle)
      if (deja) return void (deja.a = c)
      let ligne = 0
      while (rubans.some((r) => r.ligne === ligne && r.a >= c - 1 && r.de <= c && jours[c].l.some((y) => y.cle === r.cle))) ligne++
      const debut = +new Date(x.at.getFullYear(), x.at.getMonth(), x.at.getDate()) === +j.jour
      rubans.push({ cle: x.cle, fait: { ...lire(x.e, x.at), ...(debut ? {} : { heure: '' }) }, de: c, a: c, ligne, suite: !debut, encore: false })
    }))
    for (const r of rubans) {
      const [id, at] = [r.cle.slice(0, r.cle.lastIndexOf(':')), Number(r.cle.slice(r.cle.lastIndexOf(':') + 1))]
      const e = events.find((x) => x.id === id)!
      r.encore = +finDe(e, new Date(at)) > +jours[r.a].jour
    }
    const gardes = rubans.filter((r) => r.ligne < LIGNES_RUBANS), cles = new Set(gardes.map((r) => r.cle))
    return { rubans: gardes.map(({ cle: _, ...r }) => r), cases: jours.map(({ jour, ici, l }) => ({ jour, ici, faits: l.filter((x) => !cles.has(x.cle)).map((x) => lire(x.e, x.at)) })) }
  })
}

async function images(arts: string[]): Promise<Map<string, string>> {
  const vues = new Map<string, string>()
  await Promise.all([...new Set(arts)].map(async (art) => {
    const i = await chargerImage(`./art/${art}.webp`), c = document.createElement('canvas')
    c.width = c.height = 96
    const x = c.getContext('2d')
    if (!i || !x) return
    const k = Math.min(96 / i.naturalWidth, 96 / i.naturalHeight), [w, h] = [i.naturalWidth * k, i.naturalHeight * k]
    x.drawImage(i, (96 - w) / 2, (96 - h) / 2, w, h)
    vues.set(art, c.toDataURL('image/png'))
  }))
  return vues
}

export async function pdfAgenda(events: readonly FamEvent[], o: { annee: number; mois: number; famille?: string; membres?: readonly Pick<Member, 'id' | 'display_name'>[] }): Promise<File> {
  const ouvre = premierJour(), ecole = joursEcole(), repos = septJours(ouvre).map((j) => !ecole.includes(j))
  const semaines = semainesDuMois(events, o.annee, o.mois, o.membres, ouvre), titreMois = `${MOIS[o.mois]} ${o.annee}`, maison = propre(o.famille ?? '')
  const [{ jsPDF, polices }, vues] = await Promise.all([prechargerPdf(), images(semaines.flatMap((s) => [...s.rubans.map((r) => r.fait.art), ...s.cases.flatMap((c) => c.faits.map((f) => f.art))]))])
  const doc: JsPDF = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'landscape', compress: true })
  POLICES.forEach((p, i) => { doc.addFileToVFS(p.fichier, polices[i]); doc.addFont(p.fichier, p.famille, p.style) })
  doc.setProperties({ title: `Agenda ${titreMois}`, subject: 'Agenda', creator: 'Nidoo', author: maison || 'Nidoo' })
  const police = (f: 'Titre' | 'Texte' | 'Gras', t: number, c = ENCRE) => { doc.setFont(f === 'Titre' ? 'Titre' : 'Texte', f === 'Texte' ? 'normal' : 'bold'); doc.setFontSize(t); doc.setTextColor(c) }
  const image = (art: string, x: number, y: number, t: number) => { const v = vues.get(art); if (v) doc.addImage(v, 'PNG', x, y, t, t, art, 'FAST') }

  const TOTAL = BAS - HAUT - TETES, INTER = PT * 1.16
  // ───── un événement : son image, l'heure puis le nom, sur autant de lignes qu'il en faut ─────
  const enTete = (f: Fait) => propre(`${f.heure ? `${f.heure.replace(/ /g, '\u00A0')}  ` : ''}${f.titre}`)
  const lignes = (f: Fait, k: number) => {
    const x = 4.4 * k + 1.2, l = LARGE - 2.6 - x
    police('Gras', 8.2 * k)
    const nom = couper(doc, enTete(f), l)
    police('Texte', 7.2 * k)
    const qui = f.qui ? couper(doc, propre(f.qui), l) : []
    return { x, nom, qui, h: nom.length * 8.2 * k * INTER + qui.length * 7.2 * k * INTER + 1.3 * k }
  }
  // ───── les rubans d'une semaine : la hauteur de chaque ligne, et ce qu'ils prennent en haut de chaque jour ─────
  const rubansDe = (s: Semaine, k: number) => {
    police('Gras', 8.2 * k)
    const noms = s.rubans.map((r) => couper(doc, enTete(r.fait), (r.a - r.de + 1) * LARGE - 4.4 * k - 5))
    const hauts = Array.from({ length: LIGNES_RUBANS }, (_, n) => Math.max(0, ...s.rubans.map((r, i) => (r.ligne === n ? noms[i].length * 8.2 * k * INTER + 1.9 * k : 0))))
    const y = (n: number) => hauts.slice(0, n).reduce((t, h) => t + h + 0.7, 0)
    return { noms, hauts, y, prend: (c: number) => Math.max(0, ...s.rubans.filter((r) => r.de <= c && c <= r.a).map((r) => y(r.ligne + 1) + 0.5)) }
  }
  const veut = (c: Case, k: number, prend: number) => 8 + prend + c.faits.reduce((s, f) => s + lignes(f, k).h, 0)
  // la plus grande écriture où tout tient ; une semaine chargée prend de la hauteur à celles qui sont vides
  const mise = (k: number) => {
    const egale = TOTAL / semaines.length, r = semaines.map((s) => rubansDe(s, k))
    const besoins = semaines.map((s, n) => Math.max(20, ...s.cases.map((c, i) => veut(c, k, r[n].prend(i))))), somme = besoins.reduce((a, b) => a + b, 0)
    if (besoins.every((b) => b <= egale)) return { k, hautes: besoins.map(() => egale), trop: 0 }
    if (somme <= TOTAL) return { k, hautes: besoins.map((b) => b + (TOTAL - somme) / besoins.length), trop: 0 }
    // trop plein : les semaines calmes ne gardent que leur besoin, les autres se partagent le reste
    let part = egale
    for (let i = 0; i < besoins.length; i++) { const calmes = besoins.filter((b) => b <= part); part = (TOTAL - calmes.reduce((a, b) => a + b, 0)) / (besoins.length - calmes.length) }
    const hautes = besoins.map((b) => Math.min(b, part))
    return { k, hautes, trop: semaines.reduce((t, s, n) => t + s.cases.filter((c, i) => veut(c, k, r[n].prend(i)) > hautes[n] + 0.01).length, 0) }
  }
  // jamais plus petit que ce qui se lit devant un frigo : ce qui ne tient pas est page 2
  const essais = [1.18, 1.1, 1, 0.92].map(mise)
  const { k, hautes } = essais.find((e) => !e.trop) ?? essais.slice(2).sort((a, b) => a.trop - b.trop)[0]
  const debutDe = (n: number) => HAUT + TETES - 1.5 + hautes.slice(0, n).reduce((a, b) => a + b, 0)

  // ───── l'en-tête ─────
  const entete = (sous: string) => {
    doc.setFillColor(LAVANDE); doc.rect(0, 0, L, HAUT - 5, 'F')
    police('Titre', 27); doc.text(titreMois, M, 16.4)
    logo(doc, L - M - 25, 4.6, 25)
    police('Gras', 9.5, BRUME); if (sous) doc.text(sous, L - M, 20, { align: 'right' })
  }
  entete(maison)
  depuisLe(SEMAINE, ouvre).forEach((s, i) => { police('Gras', 9.4, repos[i] ? VIOLET : BRUME); doc.text(s, M + i * LARGE + LARGE / 2, HAUT + 2.6, { align: 'center' }) })

  // ───── les fonds et le quadrillage, puis les rubans et les jours par-dessus ─────
  const deborde: Case[] = [], y0 = debutDe(0)
  semaines.forEach((s, n) => s.cases.forEach((c, i) => {
    if (!c.ici || repos[i]) { doc.setFillColor(c.ici ? '#FBF9FF' : '#F7F6FA'); doc.rect(M + i * LARGE, debutDe(n), LARGE, hautes[n], 'F') }
  }))
  doc.setDrawColor(TRAIT); doc.setLineWidth(0.3)
  for (let i = 1; i < 7; i++) doc.line(M + i * LARGE, y0, M + i * LARGE, y0 + TOTAL)
  for (let i = 1; i < semaines.length; i++) doc.line(M, debutDe(i), L - M, debutDe(i))
  doc.setLineWidth(0.4); doc.setDrawColor('#D3C7F0'); doc.rect(M, y0, L - 2 * M, TOTAL, 'S')
  /** l'heure en violet, au début de la première ligne, puis le nom */
  const nomEn = (nom: string[], f: Fait, x: number, base: number) => nom.forEach((t, n) => {
    const h = n === 0 && f.heure ? propre(f.heure.replace(/ /g, '\u00A0')) : '', y = base + n * 8.2 * k * INTER
    let xx = x
    if (h && t.startsWith(h)) { doc.setTextColor(VIOLET); doc.text(h, x, y); xx += doc.getTextWidth(h) + 1.1 * k; t = t.slice(h.length).trimStart() }
    doc.setTextColor(ENCRE); doc.text(t, xx, y)
  })
  semaines.forEach((s, n) => {
    const y = debutDe(n), HAUTE = hautes[n], bandes = rubansDe(s, k)
    s.rubans.forEach((r, i) => {
      // le bout est droit, au bord de la case, quand il vient de la semaine d'avant ou continue après
      const [x, l, yy, h] = [M + r.de * LARGE + (r.suite ? 0.2 : 1.1), (r.a - r.de + 1) * LARGE - (r.suite ? 0.2 : 1.1) - (r.encore ? 0.2 : 1.1), y + 7 + bandes.y(r.ligne), bandes.hauts[r.ligne]]
      doc.setFillColor('#E8E0FB'); doc.roundedRect(x, yy, l, h, 1.5, 1.5, 'F')
      if (r.suite) doc.rect(x, yy, 2, h, 'F')
      if (r.encore) doc.rect(x + l - 2, yy, 2, h, 'F')
      image(r.fait.art, M + r.de * LARGE + 1.9, yy + (Math.min(h, 8.2 * k * INTER + 1.9 * k) - 4.2 * k) / 2, 4.2 * k)
      police('Gras', 8.2 * k); nomEn(bandes.noms[i], r.fait, M + r.de * LARGE + 2.6 + 4.4 * k, yy + 0.95 * k + 8.2 * k * PT * 0.93)
    })
    s.cases.forEach((c, i) => {
      const x = M + i * LARGE, prend = bandes.prend(i)
      police('Titre', 12.5, c.ici ? (repos[i] ? VIOLET : ENCRE) : '#C9C4D8'); doc.text(String(c.jour.getDate()), x + 1.8, y + 5.2)
      let yy = y + 7 + prend
      const trop = veut(c, k, prend) > HAUTE + 0.01, reste = [...c.faits]
      while (reste.length) {
        const f = reste[0], m = lignes(f, k)
        if (yy + m.h > y + HAUTE - (trop ? 4 : 0.2)) break
        image(f.art, x + 1.4, yy + 0.1, 4.2 * k)
        const base = yy + 8.2 * k * PT * 0.98
        police('Gras', 8.2 * k); nomEn(m.nom, f, x + 1.4 + m.x, base)
        police('Texte', 7.2 * k, BRUME)
        m.qui.forEach((t, n) => doc.text(t, x + 1.4 + m.x, base + m.nom.length * 8.2 * k * INTER + n * 7.2 * k * INTER - 0.25 * k))
        yy += m.h
        reste.shift()
      }
      if (reste.length) {
        // page 2, ce jour-là en entier : ce qui dure aussi
        deborde.push({ ...c, faits: [...s.rubans.filter((r) => r.de <= i && i <= r.a).map((r) => r.fait), ...c.faits] })
        police('Gras', 7.4, VIOLET); doc.text(`+ ${reste.length} (voir suite)`, x + LARGE - 1.8, y + HAUTE - 1.5, { align: 'right' })
      }
    })
  })

  // ───── les jours trop pleins, en entier, page 2 ─────
  if (deborde.length) {
    doc.addPage()
    entete('Détail des journées chargées')
    const col = (L - 2 * M - 16) / 3
    let x = M, y = HAUT + 6
    for (const c of deborde) {
      const jour = c.jour.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric' })
      const titre = () => { police('Titre', 13); doc.text(propre(`${jour[0].toUpperCase()}${jour.slice(1)}`), x, y); y += 6.4 }
      const suite = (h: number) => { if (y + h <= BAS) return false; x += col + 8; y = HAUT + 6; if (x > L - M - col / 2) { doc.addPage(); entete('Détail des journées chargées'); x = M; y = HAUT + 6 } return true }
      suite(18); titre()
      for (const f of c.faits) {
        police('Gras', 9.6)
        const nom = couper(doc, propre(f.titre), col - 24)
        police('Texte', 8.4)
        const sous = [f.qui, f.lieu].filter(Boolean).flatMap((t) => couper(doc, propre(t), col - 24)), h = nom.length * 4 + sous.length * 3.5 + 2.6
        if (suite(h)) titre()
        image(f.art, x, y - 3.6, 5.2)
        police('Gras', 9.6, VIOLET); doc.text(f.heure ? propre(f.heure) : '', x + 7, y)
        police('Gras', 9.6); nom.forEach((t, n) => doc.text(t, x + 23, y + n * 4))
        police('Texte', 8.4, BRUME); sous.forEach((t, n) => doc.text(t, x + 23, y + nom.length * 4 + n * 3.5 - 0.3))
        y += h
      }
      y += 4
    }
  }
  return fichierPdf(doc.output('blob'), 'Agenda', titreMois)
}
