// Le récapitulatif d'un planning de garde, en PDF (Elisa, 24 déc., puis son propre modèle le 27 : « Le planning de garde de … »,
// des phrases, deux cartes par maison, un message, et une page quand il n'y a qu'une demande). Un document de famille à garder
// ou à partager : on ne parle ni de juge, ni d'avocat, ni de médiation. Chaque parent a sa couleur (et ses initiales quand une
// semaine mélange les deux maisons : imprimé en noir et blanc, on s'y retrouve). Les dates, les numéros et la référence viennent
// de la base ; les prénoms et les noms, du parent qui télécharge : c'est écrit dedans.
import { garderNoms } from '../langues/nomsDeux'
import { initialesJours, locale, tr } from '../langues/parole'
import { lienVerifier, type Demande, type Piece } from './deuxMaisons'
import { STATUTS, TEINTES, type Teinte } from './deuxTeintes'
import { congesChanges, direConge, direDates, direEcole, partagees } from './deuxMots'
import { direAnnee } from './calendrierScolaire'
import { dateEntiere, detailPlanning, deuxSemaines, direFuseau, direFuseauEntier, direPeriode, direReference, dossiers, fuseauDuDocument, horodatage, initiales, jourDu, nuitEntiere, nuitsAcceptees, type Dossier, type Ligne, type Noms } from './deuxTrace'
import { elideDe } from './elision'
import { cetteAnnee, direDate, direHeure, ecart, jourDuPassage, plus, type Cote, type Rythme } from './garde'
import { datesDe, type Planning } from './gardeDates'
import { ecritDansLePdf, logo, POLICES, prechargerPdf, propre, telQuel } from './pdfBase'

const JOURS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche']
export type Identite = { prenom: string; nom: string }
export type Identites = Record<Cote | 'enfant', Identite>
/** « Julie Martin », « Karim », ou le surnom de Nidoo si rien n'est écrit. */
export const complet = (i: Identite | undefined, surnom: string) => propre(`${i?.prenom ?? ''} ${i?.nom ?? ''}`) || propre(surnom)

const ENCRE = '#1D1A2B', BRUME = '#5F5A73', TRAIT = '#E3DDF0', VIOLET = '#5634C2', LAVANDE = '#F3EEFD'
const M = 15, L = 210 - 2 * M, HAUT = 25, BAS = 276, PT = 0.3528

// ───── Les petits dessins (ceux de l'appli : lucide, sur 24) ─────
const DESSINS = {
  coche: 'M20 6 9 17l-5-5', croix: 'M18 6 6 18M6 6l12 12', retour: 'M9 14 4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11', horloge: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 7v5l3 2',
  lune: 'M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z', calendrier: 'M8 2v4M16 2v4M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2M3 10h18', relais: 'M8 3 4 7l4 4M4 7h16M16 21l4-4-4-4M20 17H4',
  soleil: 'M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M6.3 17.7l-1.4 1.4M19.1 4.9l-1.4 1.4', bouclier: 'M20 13c0 5-3.5 7.500-7.660 8.950a1 1 0 0 1-.670-.010C7.500 20.500 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.500-1.200 6.240-2.720a1.170 1.170 0 0 1 1.520 0C14.510 3.810 17 5 19 5a1 1 0 0 1 1 1zM9 12l2 2 4-4',
  lien: 'M9 17H7A5 5 0 0 1 7 7h2M15 7h2a5 5 0 1 1 0 10h-2M8 12h8', lu: 'M18 6 7 17l-5-5M22 10l-7.500 7.500L13 16', liste: 'M3 6h.01M3 12h.01M3 18h.01M8 6h13M8 12h13M8 18h13', info: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 16v-4M12 8h.01',
} as const
type Icone = keyof typeof DESSINS
const dessins = new Map<string, string>()
function dessin(i: Icone, couleur: string, gras = 2.3): string {
  const k = `${i}${couleur}${gras}`, deja = dessins.get(k)
  if (deja) return deja
  const c = document.createElement('canvas'); c.width = c.height = 144
  const x = c.getContext('2d')!
  x.scale(6, 6); x.strokeStyle = couleur; x.lineWidth = gras; x.lineCap = 'round'; x.lineJoin = 'round'; x.stroke(new Path2D(DESSINS[i]))
  const v = c.toDataURL('image/png'); dessins.set(k, v)
  return v
}

export async function pdfHistorique(p: Piece, qui: Partial<Identites> = {}): Promise<File> {
  const [{ jsPDF, polices }, qr] = await Promise.all([prechargerPdf(), p.ref ? import('qrcode-generator').then((m) => { const q = m.default(0, 'M'); q.addData(lienVerifier(p.ref!)); q.make(); return q }) : null])
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true })
  POLICES.forEach((x, i) => { doc.addFileToVFS(x.fichier, polices[i]); doc.addFont(x.fichier, x.famille, x.style) })
  type Police = 'Titre' | 'Texte' | 'Gras'
  const police = (f: Police, t: number, c = ENCRE) => { doc.setFont(f === 'Titre' ? 'Titre' : 'Texte', f === 'Texte' ? 'normal' : 'bold'); doc.setFontSize(t); doc.setTextColor(c) }
  // (les polices embarquées n'ont pas l'espace fine ni le trait d'union insécable)
  const net = (s: string) => s.replace(/n° /g, 'n°\u00a0').replace(/N° /g, 'N°\u00a0').replace(/(\d) h (?=\d)/g, '$1\u00a0h\u00a0').replace(/(\d) h/g, '$1\u00a0h').replace(/ ([:;?!»])/g, '\u00a0$1').replace(/« /g, '«\u00a0').replace(/[\u202f\u2009]/g, '\u00a0').replace(/\u2060/g, '').replace(/\u2011/g, '-').replace(/'/g, '’')
  const large = (s: string, f: Police, t: number) => { police(f, t); return doc.getTextWidth(net(s)) }
  const noms: Noms = { a: complet(qui.a, p.a), b: complet(qui.b, p.b) }, prenom = propre(qui.enfant?.prenom ?? '') || propre(p.prenom) || 'l’enfant', enfant = complet(qui.enfant, p.prenom || 'Prénom non renseigné')
  garderNoms([noms.a, noms.b, prenom, enfant])
  const init = { ...initiales(noms), enfant: (enfant.match(/\p{L}/u)?.[0] ?? '?').toUpperCase() }
  /** un surnom qui dit autre chose que le nom écrit : on le garde à côté (« Maman ») */
  const surnom = (n: string, s: string) => (s && !n.toLowerCase().split(' ').includes(s.toLowerCase()) && s.toLowerCase() !== n.toLowerCase() ? propre(s) : '')

  // ───── les outils : `y` est toujours le haut de ce qu'on pose ; chacun rend sa hauteur, et sait seulement mesurer ─────
  let y = HAUT
  const place = (haut: number) => { if (y + haut > BAS) { doc.addPage(); y = HAUT; return true } return false }
  const au_milieu = (s: string, x: number, yc: number, f: Police, t: number, c = ENCRE, align: 'left' | 'center' | 'right' = 'left') => { police(f, t, c); doc.text(net(s), x, yc + t * PT * 0.355, { align }) }
  const icone = (i: Icone, x: number, yc: number, t: number, c: string, gras?: number) => doc.addImage(dessin(i, c, gras), 'PNG', x, yc - t / 2, t, t, `${i}${c}${gras ?? ''}`, 'FAST')
  const boite = (x: number, y0: number, l: number, h: number, r: number, fond: string, trait?: string) => { doc.setFillColor(fond); if (trait) { doc.setDrawColor(trait); doc.setLineWidth(0.3) } doc.roundedRect(x, y0, l, h, r, r, trait ? 'FD' : 'F') }
  /** Un paragraphe, avec un début en gras si besoin. */
  const para = (dit: string, x: number, y0: number, l: number, o: { t?: number; c?: string; gras?: string; cg?: string; f?: Police; mesurer?: boolean; pas?: number } = {}) => {
    // (la phrase se dit entière dans la langue, puis s'écrit mot à mot)
    const texte = dit && tr(dit)
    if (o.gras) o = { ...o, gras: tr(o.gras) }
    return telQuel(() => paraDit(texte, x, y0, l, o))
  }
  const paraDit = (texte: string, x: number, y0: number, l: number, o: { t?: number; c?: string; gras?: string; cg?: string; f?: Police; mesurer?: boolean; pas?: number }) => {
    const { t = 9.6, c = ENCRE, f: f0 = 'Texte' } = o, pas = t * PT * (o.pas ?? 1.42), mots = [...(o.gras ? net(o.gras).split(' ').map((m) => ({ m, f: 'Gras' as Police })) : []), ...(texte ? net(texte).split(' ').map((m) => ({ m, f: f0 })) : [])]
    const lignes: { m: string; f: Police; x: number }[][] = [[]]
    let cx = 0
    for (const { m, f } of mots) {
      police(f, t)
      // un mot plus long que la ligne (un nom composé) se coupe après son trait d'union, sinon où il faut
      const bouts = doc.getTextWidth(m) > l ? (m.match(/[^-]+-?|-/g) ?? [m]).flatMap((b) => (doc.getTextWidth(b) > l ? (doc.splitTextToSize(b, l) as string[]) : [b])) : [m]
      bouts.forEach((bout, i) => {
        const w = doc.getTextWidth(bout)
        if (cx && cx + w > l) { lignes.push([]); cx = 0 }
        lignes[lignes.length - 1].push({ m: bout, f, x: cx })
        cx += w + (i === bouts.length - 1 ? doc.getTextWidth('\u00a0') : 0)
      })
    }
    if (!o.mesurer) lignes.forEach((li, i) => li.forEach((k) => { police(k.f, t, k.f === 'Gras' && o.gras ? o.cg ?? c : c); doc.text(k.m, x + k.x, y0 + i * pas + t * PT * 1.08) }))
    return lignes.length * pas
  }
  /** Une pastille arrondie ; rend sa largeur. `droite` : `x` est son bord droit. */
  const pilule = (s: string, x: number, yc: number, o: Teinte & { icone?: Icone; t?: number; droite?: boolean; max?: number }) => {
    let t = o.t ?? 8.6
    while (o.max && t > 6.5 && large(s, 'Gras', t) + (o.icone ? 4.4 : 0) + 5.2 > o.max) t -= 0.3
    const w = large(s, 'Gras', t) + (o.icone ? 4.4 : 0) + 5.2, x0 = o.droite ? x - w : x, h = 6
    boite(x0 + 0.15, yc - h / 2 + 0.15, w - 0.3, h - 0.3, h / 2 - 0.15, o.fond, o.trait)
    if (o.icone) icone(o.icone, x0 + 2.2, yc, 3.7, o.encre, 2.8)
    au_milieu(s, x0 + (o.icone ? 6.9 : 2.6), yc, 'Gras', t, o.encre)
    return w
  }
  const largeurPilule = (s: string, avecIcone = false, t = 8.6) => large(s, 'Gras', t) + (avecIcone ? 4.4 : 0) + 5.2
  /** Deux semaines, une case par nuit, à la couleur et aux initiales de celui chez qui l'enfant dort. */
  const semaines = (r: Rythme, x: number, y0: number, l: number, o: { grand?: boolean; mesurer?: boolean } = {}) => {
    const h = o.grand ? 13.4 : 10.6, ecart = o.grand ? 6 : 4.5, cl = (l - ecart) / 14, tj = o.grand ? 7.8 : 7, ti = o.grand ? 10 : 8.4, lab = o.grand ? 5.6 : 4.8
    if (o.mesurer) return lab + h
    deuxSemaines(r).forEach((s, n) => {
      const x0 = x + n * (7 * cl + ecart)
      para(`Semaine du ${direDate(s[0].j)} ${s[0].j.slice(0, 4)}`, x0, y0, 7 * cl, { t: o.grand ? 8.8 : 8, c: BRUME, gras: undefined })
      // les nuits qui se suivent chez le même parent ne font qu'une bande, comme sur le calendrier de l'appli
      for (let i = 0; i < 7;) { let k = i; while (k + 1 < 7 && s[k + 1].c === s[i].c) k++; boite(x0 + i * cl + 0.35, y0 + lab, (k - i + 1) * cl - 0.7, h, 2.6, TEINTES[s[i].c].fond, TEINTES[s[i].c].trait); i = k + 1 }
      s.forEach((z, i) => { const xc = x0 + (i + 0.5) * cl; au_milieu(`${initialesJours()[i]} ${+z.j.slice(8)}`, xc, y0 + lab + h * 0.3, 'Texte', tj, TEINTES[z.c].encre, 'center'); au_milieu(init[z.c], xc, y0 + lab + h * 0.68, 'Gras', ti, TEINTES[z.c].encre, 'center') })
    })
    return lab + h
  }
  /** « Nuit du 6 au 7 février 2027   chez Karim Benali » */
  const nuitDite = (j: string, c: Cote, x: number, y0: number, l: number, mesurer = false) => {
    const s = `Nuit ${nuitEntiere(j)}`, w = large(s, 'Gras', 9.8) + 6.6, chez = `chez ${noms[c]}`, wp = largeurPilule(chez), dessous = w + 3 + wp > l
    if (!mesurer) { icone('lune', x, y0 + 3.5, 4.4, TEINTES[c].encre); au_milieu(s, x + 6.6, y0 + 3.5, 'Gras', 9.8); pilule(chez, dessous ? x + 6.6 : x + w + 3, y0 + 3.5 + (dessous ? 6.9 : 0), { ...TEINTES[c], max: l - 6.6 }) }
    return dessous ? 14.2 : 7.4
  }
  /** Le motif, dans la bulle de celui qui l'a écrit, mot pour mot : ce que nos polices ne savent pas dessiner (un emoji, une
   *  autre écriture) est dessiné par le téléphone, plutôt que d'être retiré. */
  const bulle = (texte: string, c: Cote, x: number, y0: number, l: number, mesurer = false) => {
    const t = 9.6, dedans = l - 10, entier = `« ${texte} »`, ici = ecritDansLePdf(texte)
    const k = 9, px = t * PT * k, pas = px * 1.42, lignes: string[] = []
    let hauteur = 0
    const police_ = `500 ${px}px ${getComputedStyle(document.body).fontFamily || 'system-ui'}, "Apple Color Emoji", "Noto Color Emoji", sans-serif`
    if (ici) hauteur = entier.split(/\r?\n/).reduce((h, b) => h + para(b || ' ', x, 0, dedans, { t, mesurer: true }), 0)
    else {
      const m = document.createElement('canvas').getContext('2d')!; m.font = police_
      for (const bloc of entier.split(/\r?\n/)) { let li = ''; for (const mot of bloc.split(' ')) { const n = li ? `${li} ${mot}` : mot; if (li && m.measureText(n).width > dedans * k) { lignes.push(li); li = mot } else li = n } lignes.push(li) }
      hauteur = (lignes.length * pas) / k
    }
    const h = hauteur + 11
    if (mesurer) return h
    boite(x, y0, l, h, 2.8, TEINTES[c].fond); doc.setFillColor(TEINTES[c].trait); doc.roundedRect(x, y0 + 3, 1.1, h - 6, 0.55, 0.55, 'F')
    au_milieu(`Message ${elideDe(noms[c])}`, x + 5.5, y0 + 5, 'Gras', 9, TEINTES[c].encre)
    let yt = y0 + 8
    if (ici) for (const b of entier.split(/\r?\n/)) yt += para(b || ' ', x + 5.5, yt, dedans, { t })
    else {
      const toile = document.createElement('canvas'); toile.width = Math.ceil(dedans * k); toile.height = Math.ceil(lignes.length * pas + px * 0.3)
      const g = toile.getContext('2d')!; g.fillStyle = TEINTES[c].fond; g.fillRect(0, 0, toile.width, toile.height); g.font = police_; g.fillStyle = ENCRE
      lignes.forEach((li, i) => g.fillText(li, 0, px * 1.08 + i * pas))
      doc.addImage(toile.toDataURL('image/png'), 'PNG', x + 5.5, yt, toile.width / k, toile.height / k, undefined, 'FAST')
    }
    return h
  }
  // ═════ Les blocs du récapitulatif (le modèle d'Elisa, 27 déc. : une page qui se lit comme une lettre, sans tableau de bord) ═════
  const trait = (y0: number, x = M, l = L) => { doc.setDrawColor(TRAIT); doc.setLineWidth(0.25); doc.line(x, y0, x + l, y0) }
  // les heures du document sont celles du pays du planning ; l'instant exact, en temps universel, est à la fin
  const Z = fuseauDuDocument(p)
  const [jourDoc, heureDoc] = dateEntiere(p.quand, Z).split(' à ')
  /** « 28 décembre à 10 h 12 » ; l'année seulement si ce n'est pas celle du document. */
  const quandDit = (iso: string) => dateEntiere(iso, Z).replace(/ (\d{4})(?= )/, (m, an: string) => (an === jourDoc.slice(-4) ? '' : m))
  const entre = (du: string, au: string) => direPeriode({ du, au, cree: p.cree })
  const joursCourts = new Intl.DateTimeFormat(locale(), { weekday: 'short', timeZone: 'UTC' }), court = (j: string) => joursCourts.format(new Date(`${j}T12:00:00Z`))
  /** « Une semaine chez chaque parent » : le nom d'un planning, sans jargon. */
  const nomDuPlanning = (r: Planning) => r.modele === 'semaine' ? 'Une semaine chez chaque parent' : r.modele === 'weekend' ? 'Un week-end sur deux' : r.modele === '2255' ? 'Jours fixes et week-ends alternés' : r.modele === '223' ? 'Deux nuits, deux nuits, puis trois' : 'Un planning sur mesure, sur deux semaines'
  const ligneDite = (t: string, v: string, x: number, y0: number, l: number, mesurer = false) => { if (!mesurer) para(t, x, y0, 38, { t: 9.4, f: 'Gras' }); return para(v, x + 42, y0, l - 42, { t: 9.4, mesurer }) }
  /** Un planning entier : son nom, le jour du relais, deux semaines dessinées, le lieu et les vacances. `si` : il n'est pas
   *  (encore) accepté, il se dit au conditionnel. `jour` : les deux semaines montrées sont celles d'alors. */
  const planning = (r0: Rythme, si: boolean, jour: string, y0: number, mesurer = false) => {
    const r = r0 as Planning, saut = Math.floor(ecart(r.ref, jour) / 14), ref = saut > 0 ? plus(r.ref, saut * 14) : r.ref, jp = jourDuPassage(r)
    let k = y0
    const mot = (s: string, o: Parameters<typeof para>[4], x = M, l = L) => { k += para(s, x, k, l, { ...o, mesurer }) }
    mot(nomDuPlanning(r), { t: 12.4, f: 'Gras' }); k += 0.3
    if (r.modele !== 'semaine') { mot(detailPlanning(r, noms, prenom)[0].v, { t: 9.8 }); k += 0.2 }
    const h = direHeure(r.heure), le = jp == null ? '' : `le ${JOURS[jp]}`
    mot(jp == null ? (si ? `Les changements de maison se feraient à ${h}.` : `Les changements de maison se font à ${h}.`) : si ? `Le changement de maison se ferait ${le} à ${h}.` : `Le changement de maison se fait ${le} à ${h}.`, { t: 9.8 })
    // l'heure locale prévue, et son fuseau : à part de l'horodatage des demandes
    if (r.fuseau || p.fuseau) mot(`Heure de ${direFuseauEntier(r.fuseau ?? Z, +jour.slice(0, 4))}.`, { t: 8.6, c: BRUME })
    k += 2.6
    const lc = (L - 5) / 2
    if (jp != null) {
      // d'un relais à l'autre : une carte par maison
      const premier = plus(ref, jp)
      if (!mesurer) [premier, plus(premier, 7)].forEach((d, i) => {
        const c = r.cycle[(((ecart(r.ref, d) % 14) + 14) % 14)] as Cote, x = M + i * (lc + 5), cl = (lc - 9) / 7
        boite(x, k, lc, 29, 3.4, TEINTES[c].fond, TEINTES[c].trait)
        para(`Chez ${noms[c]}`, x + 5, k + 3.4, lc - 10, { t: 11, f: 'Gras', c: TEINTES[c].encre }); para(entre(d, plus(d, 6)), x + 5, k + 8.9, lc - 10, { t: 8.6, c: TEINTES[c].encre })
        for (let n = 0; n < 7; n++) { const j = plus(d, n), xc = x + 4.5 + (n + 0.5) * cl; au_milieu(court(j), xc, k + 17.4, 'Texte', 7.8, TEINTES[c].encre, 'center'); au_milieu(String(+j.slice(8)), xc, k + 23, 'Gras', 10.8, TEINTES[c].encre, 'center') }
      })
      k += 29
    } else {
      k += semaines({ ...r, ref }, M, k, L, { grand: true, mesurer }) + 2.6
      if (!mesurer) { let x = M; for (const c of ['a', 'b'] as const) x += pilule(`${init[c]} : chez ${noms[c]}`, x, k + 3, { ...TEINTES[c], max: L / 2 - 2 }) + 3 }
      k += 6
    }
    k += 1.8
    mot(r.vacances === 'moitie' ? 'Chaque case représente une nuit. Ces deux semaines se répètent, sauf pendant les vacances partagées.' : 'Chaque case représente une nuit. Ces deux semaines se répètent.', { t: 8.2, c: BRUME }); k += 2.6
    const ailleurs = direLieuNomme(r)
    if (ailleurs) k += ligneDite('Lieu de rendez-vous', ailleurs, M, k, L, mesurer) + 1.8
    const an = direAnnee(r.annee, r.ecole?.debut ?? '09-01'), qui = noms[r.premiere]
    const moitie = si ? (r.zone ? `${prenom} passerait la moitié des vacances chez chaque parent (zone ${r.zone}).` : `${prenom} passerait la moitié des vacances chez chaque parent.`) : r.zone ? `${prenom} passe la moitié des vacances chez chaque parent (zone ${r.zone}).` : `${prenom} passe la moitié des vacances chez chaque parent.`
    const debut = si ? `En ${an}, les vacances commenceraient chez ${qui}.` : `En ${an}, les vacances commencent chez ${qui}.`, ensuite = si ? 'Ensuite, chaque parent aurait la première moitié à tour de rôle.' : 'Ensuite, chaque parent a la première moitié à tour de rôle.'
    k += ligneDite('Vacances scolaires', r.vacances === 'moitie' ? [moitie, debut, ensuite].join(' ') : si ? 'Le rythme habituel continuerait pendant les vacances.' : 'Le rythme habituel continue pendant les vacances.', M, k, L, mesurer)
    if (r.ecole) {
      k += 1.8 + ligneDite('Calendrier scolaire', direEcole(r.ecole), M, k + 1.8, L, mesurer)
      // les dates sur lesquelles les parents se sont mis d'accord : l'école peut changer les siennes, pas celles-là
      const l = r.vacances === 'moitie' ? partagees(r.ecole.periodes ?? [], jour) : []
      if (l.length) k += 1.8 + ligneDite(si ? 'Dates proposées' : 'Dates retenues', l.map((v) => `${v.nom} ${direConge(v)} ${v.fin.slice(0, 4)}`).join(', '), M, k + 1.8, L, mesurer)
    }
    if (datesDe(r).length) k += 1.8 + ligneDite('Périodes personnalisées', datesNommees(r), M, k + 1.8, L, mesurer)
    return k - y0
  }
  /** Où l'on se retrouve, sans « chez toi ». */
  const direLieuNomme = (r: Planning) => { const ailleurs = r.ou === 'autre' ? (r.adresse?.trim() ? `« ${propre(r.adresse)} »` : '') : r.ou ? `Chez ${noms[r.ou]}` : ''; return r.lieu === 'ecole' ? (ailleurs ? `À l’école. Les jours sans école : ${ailleurs[0].toLowerCase()}${ailleurs.slice(1)}.` : 'À l’école') : ailleurs }
  const datesNommees = (r: Planning) => direDates(datesDe(r), { moi: 'a', autre: noms.b }, 99).replace(/chez toi/g, `chez ${noms.a}`).replace(/Chez toi/g, `Chez ${noms.a}`)
  /** Est-ce un planning qu'on se propose (« la proposition »), ou une nuit (« la demande ») ? */
  const planningDe = (l: Ligne[]) => l.some((x) => x.rythme)
  const etatDe = (d: Dossier) => ({ ...STATUTS[d.etat ?? 'attend'], t: d.etat === 'attend' ? 'En attente de réponse' : STATUTS[d.etat ?? 'attend'].t })

  // ═════ Le bandeau ═════
  const sa = surnom(noms.a, p.a), sb = surnom(noms.b, p.b)
  police('Titre', 23)
  const lt = telQuel(() => doc.splitTextToSize(net(tr(`Le planning de garde ${elideDe(prenom)}`)), L) as string[])
  const sous = sa && sb ? `Échanges entre ${noms.a} (${sa} dans Nidoo) et ${noms.b} (${sb} dans Nidoo)` : sa ? `Échanges entre ${noms.a} (${sa} dans Nidoo) et ${noms.b}` : sb ? `Échanges entre ${noms.a} et ${noms.b} (${sb} dans Nidoo)` : `Échanges entre ${noms.a} et ${noms.b}`, hs0 = para(sous, 0, 0, L, { t: 10.4, mesurer: true }), periode = p.du || p.au ? direPeriode(p) : ''
  police('Titre', 23)
  const hb = 27.6 + lt.length * 9.3 + hs0 + (periode ? 5.4 : 0) + 4.6
  doc.setFillColor(LAVANDE); doc.rect(0, 0, 210, hb, 'F')
  logo(doc, M, 11, 24)
  au_milieu(jourDoc, M + L, 16.2, 'Gras', 9.8, VIOLET, 'right')
  police('Titre', 23); telQuel(() => doc.text(lt, M, 34.4, { lineHeightFactor: 1.16 }))
  y = 27.6 + lt.length * 9.3
  y += para(sous, M, y, L, { t: 10.4, c: BRUME })
  if (periode) para(periode, M, y + 0.4, L, { t: 10.4, f: 'Gras', c: VIOLET })
  y = hb + 8

  // ═════ Le planning de garde en vigueur, s'il y en a un ═════
  const l = dossiers(p, noms, prenom), jourPdf = jourDu(p.quand, Z)
  const acceptee = (d: NonNullable<Piece['actuel']>) => `Demande n° ${d.n} ${elideDe(noms[d.par])}, acceptée par ${noms[d.par === 'a' ? 'b' : 'a']} le ${quandDit(d.repondu_at!)}.`
  const enTete = (t: string, dit: string, pastille: (Teinte & { t: string; icone?: Icone }) | null, avec: number) => {
    place(Math.min(avec + 14, BAS - HAUT))
    const w = pastille ? largeurPilule(pastille.t, !!pastille.icone) + 4 : 0, h = para(t, M, y, L - w, { t: 15, f: 'Titre', pas: 1.24 })
    if (pastille) pilule(pastille.t, M + L, y + 3.3, { fond: pastille.fond, trait: pastille.trait, encre: pastille.encre, icone: pastille.icone, droite: true })
    y += h + 0.6
    if (dit) y += para(dit, M, y, L, { t: 9.4, c: BRUME })
    y += 2.4
  }
  if (p.rythme) {
    const r = cetteAnnee(p.rythme, jourPdf), h = planning(r, false, jourPdf, 0, true)
    enTete('Le planning de garde en vigueur', p.actuel ? acceptee(p.actuel) : '', { fond: STATUTS.oui.fond, trait: STATUTS.oui.trait, encre: STATUTS.oui.encre, icone: 'coche', t: 'Accepté par les deux parents' }, h)
    y += planning(r, false, jourPdf, y)
    // les nuits changées depuis, d'un commun accord
    const nuits = nuitsAcceptees(p, noms)
    if (nuits.length) {
      place(16); y += 4
      y += para('Les changements de garde acceptés', M, y, L, { t: 11.4, f: 'Gras' }) + 1
      for (const n of nuits) { const h1 = nuitDite(n.jour, n.cote, 0, 0, L, true); place(h1 + 1); nuitDite(n.jour, n.cote, M, y, L); y += h1 + 0.6 }
    }
  }
  // une période : le planning d'avant, s'il a changé depuis
  if (p.avant && p.avant.id !== p.actuel?.id) {
    const h = planning(p.avant.contenu as Rythme, false, p.du ?? jourPdf, 0, true)
    if (y + h + 24 > BAS) { doc.addPage(); y = HAUT } else { y += 6; trait(y); y += 7 }
    enTete('Le planning au début de la période', acceptee(p.avant), null, h)
    y += planning(p.avant.contenu as Rythme, false, p.du ?? jourPdf, y)
  }

  // ═════ Les demandes, l'une après l'autre, avec leurs réponses ═════
  const demandes = l.filter((d) => d.genre !== 'acces')
  if (!demandes.length) { if (p.rythme || p.avant) { y += 6; trait(y); y += 7 } enTete('Les demandes', p.du || p.au ? 'Aucune demande pendant cette période.' : 'Aucune demande pour l’instant.', null, 6) }
  /** Les vacances qui changent par rapport au planning accepté juste avant : l'historique de ces dates-là (Elisa, 28 déc.). */
  const vacancesNouvelles = (e: Ligne): { t: string; v: string }[] => {
    const avant = p.demandes.filter((d) => d.genre === 'rythme' && d.etat === 'oui' && d.n !== e.n && Date.parse(d.repondu_at!) <= Date.parse(e.quand)).sort((a, b) => Date.parse(b.repondu_at!) - Date.parse(a.repondu_at!))[0] ?? (p.avant && p.avant.n !== e.n ? p.avant : null)
    const a = (avant?.contenu as Planning | undefined)?.ecole?.periodes, b = e.rythme?.ecole?.periodes
    return a && b ? congesChanges(a, b, jourDu(e.quand, Z)).slice(0, 8).map((c) => ({ t: c.nom, v: c.avant && c.apres ? `Avant : ${direConge(c.avant)}. Maintenant : ${direConge(c.apres)}.` : c.apres ? `Nouvelles dates : ${direConge(c.apres)}.` : `Retirées : ${direConge(c.avant!)}.` })) : []
  }
  /** Ce qui est proposé, le message qui l'accompagne, et quand l'autre l'a lu. */
  const contenu = (e: Ligne, d: Dossier, etat: Demande['etat'], y0: number, mesurer = false) => {
    let k = y0
    if (e.vue !== undefined) {
      const autre = noms[e.cote === 'a' ? 'b' : 'a'], pasLu = /^Pas/.test(e.vue), dem = p.demandes.find((x) => x.n === e.n)
      const prop = planningDe(d.lignes), s = pasLu ? (prop ? `À ${heureDoc}, ${autre} n’avait pas encore lu la proposition.` : `À ${heureDoc}, ${autre} n’avait pas encore lu la demande.`) : !dem?.vu_at ? '' : prop ? `${autre} a lu la proposition le ${quandDit(dem.vu_at)}.` : `${autre} a lu la demande le ${quandDit(dem.vu_at)}.`
      if (s) k += para(s, M, k, L, { t: 9.8, mesurer })
      if (etat === 'attend' && !p.rythme && e.rythme) k += para('Aucun planning de garde n’avait encore été accepté par les deux parents.', M, k, L, { t: 9.8, mesurer })
      if (k > y0) k += 3
    }
    if (e.nuits) { for (const n of e.nuits) k += nuitDite(n.j, n.c, M, k, L, mesurer) + 0.6; k += 1 }
    // (celui d'aujourd'hui est déjà dessiné en haut : on ne le répète pas)
    else if (e.rythme && p.rythme && p.actuel?.n === e.n) k += para('Ce planning est en vigueur et figure au début du document.', M, k, L, { t: 9.8, mesurer }) + 3
    else if (e.rythme) k += planning(e.rythme, etat !== 'oui', jourDu(e.quand, Z), k, mesurer) + 3.6
    if (e.rythme) for (const c of vacancesNouvelles(e)) k += ligneDite(c.t, c.v, M, k, L, mesurer) + 1.8
    if (e.motif) k += bulle(e.motif, e.cote, M, k, L, mesurer) + 2
    return k - y0
  }
  demandes.forEach((d, i) => {
    const e0 = d.lignes[0], st = etatDe(d), propose = d.lignes.filter((x) => x.ton === 'propose'), fini = d.lignes.filter((x) => x.ton !== 'propose')
    const etatDeLigne = (e: Ligne): Demande['etat'] => p.demandes.find((x) => x.n === e.n)?.etat ?? 'attend'
    const h0 = contenu(e0, d, etatDeLigne(e0), 0, true)
    if (i || p.rythme || p.avant) { if (y + Math.min(h0, BAS - HAUT - 30) + 34 > BAS) { doc.addPage(); y = HAUT } else { y += 5; trait(y); y += 7 } }
    enTete(planningDe(d.lignes) ? `La proposition ${elideDe(e0.qui)}` : `La demande ${elideDe(e0.qui)}`, `Demande n° ${e0.n} envoyée le ${quandDit(e0.quand)}`, { fond: st.fond, trait: st.trait, encre: st.encre, t: st.t, icone: d.etat === 'attend' ? undefined : st.icone }, h0)
    y += contenu(e0, d, etatDeLigne(e0), y)
    for (const e of propose.slice(1)) {
      const h = contenu(e, d, etatDeLigne(e), 0, true)
      if (y + h + 16 > BAS) { doc.addPage(); y = HAUT } else y += 3
      y += para(e.cote === e0.cote && propose[propose.indexOf(e) - 1]?.cote === e.cote ? (e.rythme ? `${e.qui} a modifié sa proposition` : `${e.qui} a modifié sa demande`) : e.rythme ? `${e.qui} a proposé un autre planning` : `${e.qui} a proposé de nouvelles dates`, M, y, L, { t: 12, f: 'Gras', c: TEINTES[e.cote].encre }) + 0.4
      y += para(`Demande n° ${e.n} envoyée le ${quandDit(e.quand)}`, M, y, L, { t: 9.2, c: BRUME }) + 2.4
      y += contenu(e, d, etatDeLigne(e), y)
    }
    for (const e of fini) {
      const prop = planningDe(d.lignes), q = quandDit(e.quand), s = STATUTS[e.ton === 'oui' ? 'oui' : e.ton === 'non' ? 'non' : 'annule']
      const dit = e.ton === 'oui' ? (prop ? `${e.qui} a accepté la proposition le ${q}.` : `${e.qui} a accepté la demande le ${q}.`) : e.ton === 'non' ? (prop ? `${e.qui} a refusé la proposition le ${q}.` : `${e.qui} a refusé la demande le ${q}.`) : prop ? `${e.qui} a retiré sa proposition le ${q}.` : `${e.qui} a retiré sa demande le ${q}.`
      const h = para(dit, 0, 0, L - 7, { t: 10, f: 'Gras', mesurer: true }) + (e.motif ? bulle(e.motif, e.cote, 0, 0, L, true) + 2 : 0) + 2
      place(h)
      icone(s.icone, M, y + 2.7, 4.6, s.encre, 2.8)
      y += para(dit, M + 7, y, L - 7, { t: 10, f: 'Gras' }) + 2
      if (e.motif) y += bulle(e.motif, e.cote, M, y, L) + 2
    }
  })
  // les accès au planning, en une ligne chacun
  const acces = l.filter((d) => d.genre === 'acces').map((d) => d.lignes[0])
  if (acces.length) {
    if (y + 24 > BAS) { doc.addPage(); y = HAUT } else { y += 5; trait(y); y += 7 }
    y += para('L’accès au planning', M, y, L, { t: 12, f: 'Gras' }) + 1
    for (const e of acces) { const v = `${e.qui} ${e.quoi[0].toLowerCase()}${e.quoi.slice(1)}`, h = Math.max(para(v, 0, 0, L - 46, { t: 9.4, mesurer: true }), 4); place(h + 1); para(quandDit(e.quand), M, y, 44, { t: 9.4, c: BRUME }); y += para(v, M + 46, y, L - 46, { t: 9.4 }) + 1 }
  }

  // ═════ L'horodatage technique : l'instant exact de chaque étape, le même dans tous les pays ═════
  const instants = [...p.demandes].sort((a, b) => a.n - b.n).flatMap((d) => [{ n: d.n, t: 'Envoyée', q: d.created_at }, ...(d.vu_at ? [{ n: d.n, t: 'Lue', q: d.vu_at }] : []), ...(d.repondu_at && d.etat !== 'attend' ? [{ n: d.n, t: d.etat === 'oui' ? 'Acceptée' : d.etat === 'non' ? 'Déclinée' : 'Retirée', q: d.repondu_at }] : [])])
  if (instants.length) {
    if (y + 26 > BAS) { doc.addPage(); y = HAUT } else { y += 5; trait(y); y += 7 }
    y += para('Horodatage technique', M, y, L, { t: 12, f: 'Gras' }) + 0.4
    y += para(`Dans ce document, les heures sont celles de ${direFuseau(Z, p.quand)}. Ici, le même instant en temps universel (UTC), identique dans tous les pays.`, M, y, L, { t: 8.6, c: BRUME }) + 1.8
    const lc = (L - 6) / 2, hl = 4.7
    for (let i = 0; i < instants.length; i += 2) {
      place(hl)
      instants.slice(i, i + 2).forEach((x, c) => { const x0 = M + c * (lc + 6); au_milieu(`N° ${x.n}`, x0, y + hl / 2, 'Gras', 8.2, VIOLET); au_milieu(tr(x.t), x0 + 13, y + hl / 2, 'Texte', 8.2); au_milieu(horodatage(x.q), x0 + lc, y + hl / 2, 'Texte', 8.2, BRUME, 'right') })
      y += hl
    }
  }

  // ═════ À propos de cet historique, et comment le vérifier ═════
  const textes = [
    'Nidoo conserve les demandes et les réponses, avec leurs messages, leurs dates et leurs heures. Une fois enregistrés, ces éléments ne peuvent plus être modifiés par les parents. Les demandes retirées avant leur consultation par l’autre parent ne figurent pas dans cet historique.',
    p.par ? `${noms[p.par]} a renseigné les noms lors du téléchargement. Nidoo ne vérifie pas l’identité des parents.` : 'Les noms ont été renseignés lors du téléchargement. Nidoo ne vérifie pas l’identité des parents.',
    `Cet historique retrace le planning prévu ainsi que les demandes et les réponses des parents. Il ne confirme pas les périodes de garde effectivement réalisées et ne remplace ni un accord signé ni une décision de justice.`,
  ]
  const lp = L - (qr ? 40 : 0), hp = Math.max(8 + textes.reduce((s, t) => s + para(t, 0, 0, lp, { t: 8.6, mesurer: true }) + 1.8, 0), qr ? 40 : 0)
  if (y + 11 + hp > BAS + 2) { doc.addPage(); y = HAUT } else { y += 5; trait(y); y += 6 }
  let k = y + para('À propos de cet historique', M, y, lp, { t: 11.6, f: 'Gras' }) + 1.6
  for (const t of textes) k += para(t, M, k, lp, { t: 8.6, c: BRUME }) + 1.8
  if (qr) {
    const n = qr.getModuleCount(), c = 25, z = c / n, x0 = M + L - 30, y0 = y
    boite(x0, y0, 30, 30, 2.6, '#ffffff', TRAIT); doc.setFillColor(ENCRE)
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (qr.isDark(i, j)) doc.rect(x0 + 2.5 + j * z, y0 + 2.5 + i * z, z + 0.02, z + 0.02, 'F')
    au_milieu('Vérifier le document', x0 + 15, y0 + 33.4, 'Gras', 8.2, ENCRE, 'center'); au_milieu(direReference(p.ref!), x0 + 15, y0 + 37.2, 'Gras', 7.4, VIOLET, 'center')
    doc.link(x0, y0, 30, 40, { url: lienVerifier(p.ref!) })
  }

  const pages = doc.getNumberOfPages()
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i)
    if (i > 1) { logo(doc, M, 8, 18); au_milieu(`Planning de garde ${elideDe(prenom)}`, M + L, 13.4, 'Gras', 8.6, BRUME, 'right') }
    trait(281.5)
    const cree = p.par ? `Généré à la demande de ${noms[p.par]} le ${dateEntiere(p.quand, Z)}. Heures de ${direFuseau(Z, p.quand)}.` : `Généré le ${dateEntiere(p.quand, Z)}. Heures de ${direFuseau(Z, p.quand)}.`
    para(cree, M, 283, L - 20, { t: 8.2, c: BRUME })
    if (p.ref) para(`Référence du document · ${direReference(p.ref)}`, M, 287, L - 20, { t: 8.2, c: BRUME })
    au_milieu(`${i} / ${pages}`, M + L, 288.6, 'Gras', 8.4, VIOLET, 'right')
  }
  doc.setProperties({ title: `Le planning de garde ${elideDe(prenom)}`, subject: p.ref ? `Référence ${direReference(p.ref)}` : '', creator: 'Nidoo', author: 'Nidoo' })
  const nom = `Nidoo - ${tr('Récapitulatif du planning de garde')} - ${prenom}`.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N} ._-]+/gu, ' ').replace(/\s+/g, ' ').trim()
  return new File([doc.output('blob')], `${nom}.pdf`, { type: 'application/pdf' })
}
