// L'historique d'un planning de garde, en PDF (Elisa, 24 déc., d'après son modèle, puis « fais en sorte que ce soit plus ui
// ux »). Il se lit d'un coup d'œil, et reste sérieux : un médiateur, un avocat ou un juge peut le recevoir. Chaque parent a sa
// couleur ET ses initiales (imprimé en noir et blanc, on s'y retrouve) ; les plannings se voient nuit par nuit ; chaque demande
// est une carte avec ses réponses, son résultat en haut, l'heure de chaque geste et les motifs mot pour mot. Les dates, les
// numéros et la référence viennent de la base ; les prénoms et les noms, du parent qui télécharge : c'est écrit dedans.
import { garderNoms, heureDite } from '../langues/nomsDeux'
import { initialesJours, tr } from '../langues/parole'
import { lienVerifier, type Demande, type Piece } from './deuxMaisons'
import { STATUTS, TEINTES, type Teinte } from './deuxTeintes'
import { ceQuiChange, dateEntiere, detailPlanning, deuxSemaines, direPeriode, direReference, dossiers, initiales, jourEntier, nuitEntiere, nuitsAcceptees, type Dossier, type Ligne, type Noms } from './deuxTrace'
import { elideDe } from './elision'
import { cetteAnnee, direDate, jourDe, type Cote, type Rythme } from './garde'
import { ecritDansLePdf, logo, POLICES, prechargerPdf, propre, telQuel } from './pdfBase'

export type Identite = { prenom: string; nom: string }
export type Identites = Record<Cote | 'enfant', Identite>
/** « Julie Martin », « Karim », ou le surnom de Nidoo si rien n'est écrit. */
export const complet = (i: Identite | undefined, surnom: string) => propre(`${i?.prenom ?? ''} ${i?.nom ?? ''}`) || propre(surnom)

const ENCRE = '#1D1A2B', BRUME = '#5F5A73', TRAIT = '#E3DDF0', VIOLET = '#5634C2', LAVANDE = '#F3EEFD', PALE = '#FAF8FE'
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
  const surnom = (n: string, s: string) => (s && !n.toLowerCase().split(' ').includes(s.toLowerCase()) && s.toLowerCase() !== n.toLowerCase() ? `${propre(s)} dans Nidoo` : '')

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
  const tete = (c: Cote | 'enfant', xc: number, yc: number, r: number) => { doc.setFillColor(TEINTES[c].fond); doc.setDrawColor(TEINTES[c].trait); doc.setLineWidth(0.3); doc.circle(xc, yc, r - 0.15, 'FD'); au_milieu(init[c], xc, yc, 'Gras', r * 2.25, TEINTES[c].encre, 'center') }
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
    const t = 9.6, dedans = l - 9, entier = `« ${texte} »`, ici = ecritDansLePdf(texte)
    const k = 9, px = t * PT * k, pas = px * 1.42, lignes: string[] = []
    let hauteur = 0
    const police_ = `500 ${px}px ${getComputedStyle(document.body).fontFamily || 'system-ui'}, "Apple Color Emoji", "Noto Color Emoji", sans-serif`
    if (ici) hauteur = entier.split(/\r?\n/).reduce((h, b) => h + para(b || ' ', x, 0, dedans, { t, mesurer: true }), 0)
    else {
      const m = document.createElement('canvas').getContext('2d')!; m.font = police_
      for (const bloc of entier.split(/\r?\n/)) { let li = ''; for (const mot of bloc.split(' ')) { const n = li ? `${li} ${mot}` : mot; if (li && m.measureText(n).width > dedans * k) { lignes.push(li); li = mot } else li = n } lignes.push(li) }
      hauteur = (lignes.length * pas) / k
    }
    const h = hauteur + 9.6
    if (mesurer) return h
    boite(x, y0, l, h, 2.8, TEINTES[c].pale, TEINTES[c].trait)
    au_milieu(`Motif indiqué par ${noms[c]}`, x + 4.5, y0 + 4.4, 'Gras', 8.2, TEINTES[c].encre)
    let yt = y0 + 7
    if (ici) for (const b of entier.split(/\r?\n/)) yt += para(b || ' ', x + 4.5, yt, dedans, { t })
    else {
      const toile = document.createElement('canvas'); toile.width = Math.ceil(dedans * k); toile.height = Math.ceil(lignes.length * pas + px * 0.3)
      const g = toile.getContext('2d')!; g.fillStyle = TEINTES[c].pale; g.fillRect(0, 0, toile.width, toile.height); g.font = police_; g.fillStyle = ENCRE
      lignes.forEach((li, i) => g.fillText(li, 0, px * 1.08 + i * pas))
      doc.addImage(toile.toDataURL('image/png'), 'PNG', x + 4.5, yt, toile.width / k, toile.height / k, undefined, 'FAST')
    }
    return h
  }
  /** Le relais et les vacances d'un planning, avec leur petit dessin. */
  const details = (r: Rythme & { zone?: string }, x: number, y0: number, l: number, o: { t?: number; mesurer?: boolean; /** « comme la demande n° 1 » */ vacances?: string } = {}) => {
    const t = o.t ?? 9.2, d = detailPlanning(r, noms, prenom); let h = 0
    for (const [i, s] of [['relais', `Relais : ${d[3].v[0].toLowerCase()}${d[3].v.slice(1)}`], ['soleil', `Vacances scolaires : ${o.vacances ?? `${d[4].v[0].toLowerCase()}${d[4].v.slice(1)}`}`]] as [Icone, string][]) { if (!o.mesurer) icone(i, x, y0 + h + 2.4, 4, BRUME); h += para(s, x + 6.6, y0 + h, l - 6.6, { t, mesurer: o.mesurer }) + 1.2 }
    return h
  }
  const titre = (i: Icone, s: string, avec: number) => { if (!place(avec + 12)) y += 6; boite(M, y, 7.6, 7.6, 2.3, LAVANDE); icone(i, M + 1.6, y + 3.8, 4.4, VIOLET); au_milieu(s, M + 10.6, y + 3.8, 'Titre', 14.2); y += 10.2 }

  // ═════ La première page : qui, et ce qui est en place ═════
  const grand = net(`Historique du planning de garde ${elideDe(prenom)}`)
  police('Titre', 22)
  const lt = telQuel(() => doc.splitTextToSize(net(tr(grand)), L) as string[]), etabli = `Établi le ${dateEntiere(p.quand)}, heure de Paris${p.par ? `, par ${noms[p.par]}` : ''}.`, he = para(etabli, 0, 0, L, { mesurer: true })
  police('Titre', 22)
  const hb = 36.2 + lt.length * 9 + he
  doc.setFillColor(LAVANDE); doc.rect(0, 0, 210, hb, 'F')
  logo(doc, M, 10, 25)
  if (p.ref) pilule('Document vérifiable', M + L, 15.4, { fond: '#ffffff', trait: TEINTES.a.trait, encre: VIOLET, icone: 'bouclier', droite: true })
  police('Titre', 22); telQuel(() => doc.text(lt, M, 32.5, { lineHeightFactor: 1.16 }))
  const ys = 26.8 + lt.length * 9
  para(direPeriode(p), M, ys, L, { t: 10.8, f: 'Gras', c: VIOLET })
  para(etabli, M, ys + 6, L, { c: BRUME })
  y = hb + 6

  // ───── l'enfant et ses deux parents ─────
  const E = 4, lc = (L - 2 * E) / 3, gens = [{ c: 'enfant' as const, role: 'Enfant', n: enfant, s: surnom(enfant, p.prenom) }, { c: 'a' as const, role: 'Parent', n: noms.a, s: surnom(noms.a, p.a) }, { c: 'b' as const, role: 'Parent', n: noms.b, s: surnom(noms.b, p.b) }]
  const hn = gens.map((g) => para(g.n, 0, 0, lc - 21, { t: 10.8, f: 'Gras', mesurer: true, pas: 1.28 })), hg = Math.max(18.5, ...gens.map((g, i) => hn[i] + (g.s ? 5 : 0) + 10.5))
  gens.forEach((g, i) => {
    const x = M + i * (lc + E)
    boite(x, y, lc, hg, 3.6, '#ffffff', TRAIT); tete(g.c, x + 9.6, y + hg / 2, 5.7)
    let k = y + (hg - (4.6 + hn[i] + (g.s ? 4.4 : 0))) / 2
    k += para(g.role, x + 18, k, lc - 21, { t: 8.4, c: BRUME }) + 0.2
    k += para(g.n, x + 18, k, lc - 21, { t: 10.8, f: 'Gras', pas: 1.28 })
    if (g.s) para(g.s, x + 18, k, lc - 21, { t: 8.4, c: BRUME })
  })
  y += hg

  // ───── l'organisation actuelle ─────
  const acceptee = (d: NonNullable<Piece['actuel']>) => `Demande n° ${d.n} ${elideDe(noms[d.par])}, acceptée par ${noms[d.par === 'a' ? 'b' : 'a']} le ${dateEntiere(d.repondu_at!)}.`
  if (p.rythme) {
    const r = cetteAnnee(p.rythme, jourDe(new Date(p.quand))), D = L - 12, X = M + 6, alt = detailPlanning(r, noms, prenom)[0].v
    const h1 = para(alt, X, 0, D, { t: 11, f: 'Gras', mesurer: true }), h2 = semaines(r, X, 0, D, { grand: true, mesurer: true }), h3 = details(r, X, 0, D, { t: 9.6, mesurer: true }), h4 = p.actuel ? para(acceptee(p.actuel), X, 0, D - 6.6, { t: 9.6, mesurer: true }) + 1 : 0, H = 5 + h1 + 2.6 + h2 + 7 + h3 + h4 + 3.6
    titre('calendrier', 'Organisation actuelle', H)
    boite(M, y, L, H, 3.6, '#ffffff', TRAIT)
    let k = y + 5
    k += para(alt, X, k, D, { t: 11, f: 'Gras' }) + 2.6
    k += semaines(r, X, k, D, { grand: true }) + 1.4
    k += para('Une case est une nuit. Ces deux semaines se répètent.', X, k, D, { t: 8.4, c: BRUME }) + 1.4
    k += details(r, X, k, D, { t: 9.6 })
    if (p.actuel) { icone('coche', X, k + 2.5, 4, '#1F6B4A', 2.8); para(acceptee(p.actuel), X + 6.6, k, D - 6.6, { t: 9.6 }) }
    y += H
  } else { titre('calendrier', 'Organisation actuelle', 14); boite(M, y, L, 13, 3.6, PALE); au_milieu('Aucun planning n’a encore été accepté par les deux parents.', M + 6, y + 6.5, 'Texte', 9.8, BRUME); y += 13 }

  // ───── d'où l'on vient ─────
  const adoptes = p.demandes.filter((d) => d.genre === 'rythme' && d.etat === 'oui' && d.id !== p.initial?.id).sort((a, b) => Date.parse(a.repondu_at!) - Date.parse(b.repondu_at!)), debut = p.du && p.avant ? p.avant : p.initial
  if (p.initial && debut) {
    if (p.initial.id === p.actuel?.id) {
      const s = `Le planning initial, accepté le ${dateEntiere(p.initial.repondu_at!)}, est toujours l’organisation actuelle.`, h = para(s, 0, 0, L - 18.6, { mesurer: true }) + 6.4
      titre('horloge', 'Planning initial et modifications', h); boite(M, y, L, h, 3.6, PALE); icone('coche', M + 6, y + h / 2, 4.4, '#1F6B4A', 2.8); para(s, M + 12.6, y + 3.2, L - 18.6); y += h
    } else {
      const etapes = [{ t: debut.id !== p.initial.id ? 'Au début de la période' : 'Planning initial', d: debut }, ...adoptes.filter((d) => d.id !== debut.id).map((d) => ({ t: 'Nouveau planning', d }))]
      const mesure = (z: (typeof etapes)[number]) => { const r = z.d.contenu as Rythme & { zone?: string }, l = L - 12, court = z.d.id === p.actuel?.id; return { r, l, court, h: 5 + 6 + para(acceptee(z.d), 0, 0, l, { t: 9.2, mesurer: true }) + (court ? 7 : 2.4 + semaines(r, 0, 0, l, { mesurer: true }) + 2.4 + details(r, 0, 0, l, { mesurer: true })) + 2.6 } }
      titre('horloge', 'Planning initial et modifications', mesure(etapes[0]).h)
      etapes.forEach((z, i) => {
        const { r, l, court, h } = mesure(z)
        if (i) { if (!place(h + 4)) y += 4 }
        boite(M, y, L, h, 3.6, '#ffffff', TRAIT)
        let k = y + 5
        au_milieu(`${z.t}`, M + 6, k + 2.2, 'Gras', 10.6); au_milieu(jourEntier(z.d.repondu_at!), M + L - 6, k + 2.2, 'Gras', 9.4, BRUME, 'right'); k += 6
        k += para(acceptee(z.d), M + 6, k, l, { t: 9.2, c: BRUME })
        if (court) pilule('Organisation actuelle', M + 6, k + 4, { fond: STATUTS.oui.fond, trait: STATUTS.oui.trait, encre: STATUTS.oui.encre, icone: 'coche' })
        else { k += 2.4; k += semaines(r, M + 6, k, l) + 2.4; details(r, M + 6, k, l) }
        y += h
      })
    }
  }

  // ───── les changements ponctuels acceptés ─────
  const ponctuels = nuitsAcceptees(p, noms)
  if (ponctuels.length) {
    titre('lune', 'Changements ponctuels acceptés', 12)
    for (const [i, x] of ponctuels.entries()) {
      const droite = `N° ${x.n}, le ${jourEntier(x.quand)}`, l = L - 12 - large(droite, 'Texte', 9) - 4, h = nuitDite(x.jour, x.cote, 0, 0, l, true) + 2.2
      place(h)
      if (i && y > HAUT) { doc.setDrawColor(TRAIT); doc.setLineWidth(0.25); doc.line(M + 2, y, M + L - 2, y) }
      nuitDite(x.jour, x.cote, M + 6, y + 1.1, l); au_milieu(droite, M + L - 6, y + 4.6, 'Texte', 9, BRUME, 'right')
      y += h
    }
  }

  const l = dossiers(p, noms, prenom)
  if (!l.length) { titre('liste', 'Historique des demandes', 13); boite(M, y, L, 13, 3.6, PALE); au_milieu(p.du || p.au ? 'Aucune demande pendant cette période.' : 'Aucune demande pour l’instant.', M + 6, y + 6.5, 'Texte', 9.8, BRUME); y += 13 }

  // ───── ce que dit ce document, et comment le vérifier ─────
  const textes = [
    'Les demandes, les réponses, leurs motifs et leurs horaires ont été enregistrés par Nidoo au moment de chaque action. Les parents ne peuvent pas les modifier. Une demande retirée avant d’avoir été lue par l’autre parent n’y figure pas.',
    'Les prénoms et les noms complets ont été écrits par la personne qui a téléchargé ce document. Nidoo ne vérifie pas l’identité des parents.',
    `Ce document décrit le planning prévu. Il ne confirme pas où ${prenom} a effectivement passé chaque nuit, et ne remplace ni une décision de justice ni un accord signé.`,
  ]
  const lp = L - 12 - (qr ? 38 : 0), hp = Math.max(textes.reduce((s, t) => s + para(t, 0, 0, lp, { t: 8.5, mesurer: true }) + 1.5, 0) + 13.4, qr ? 45 : 0)
  /** En bas de la première page s'il y a la place, sinon à la fin. */
  const ici = doc.getNumberOfPages() === 1 && y + 5 + hp <= BAS + 3.5
  const portee = () => {
    if (ici) y += 5; else if (!place(hp + 6)) y += 6
    boite(M, y, L, hp, 3.6, LAVANDE)
    icone('info', M + 6, y + 7.4, 5, VIOLET); au_milieu('Portée du document', M + 13, y + 7.4, 'Titre', 12)
    let k = y + 11.8
    for (const t of textes) k += para(t, M + 6, k, lp, { t: 8.5 }) + 1.5
    if (qr) {
      const n = qr.getModuleCount(), c = 26, z = c / n, x0 = M + L - 6 - 31, y0 = y + 4
      boite(x0, y0, 31, 31, 2.6, '#ffffff'); doc.setFillColor(ENCRE)
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (qr.isDark(i, j)) doc.rect(x0 + 2.5 + j * z, y0 + 2.5 + i * z, z + 0.02, z + 0.02, 'F')
      au_milieu('Vérifier ce document', x0 + 15.5, y0 + 34, 'Gras', 8.2, ENCRE, 'center'); au_milieu(direReference(p.ref!), x0 + 15.5, y0 + 38, 'Gras', 7.8, VIOLET, 'center')
      doc.link(x0, y0, 31, 40, { url: lienVerifier(p.ref!) })
    }
    y += hp
  }
  if (ici) portee()

  // ═════ Chaque demande, avec ses réponses ═════
  if (l.length) {
    // (une page à peine commencée : on continue dessous, au lieu de la laisser presque vide)
    if (doc.getNumberOfPages() > 1 && y < 130) y += 9; else { doc.addPage(); y = HAUT + 1 }
    boite(M, y, 9.4, 9.4, 2.8, LAVANDE); icone('liste', M + 2, y + 4.7, 5.4, VIOLET); au_milieu('Historique des demandes', M + 13, y + 4.7, 'Titre', 18.5); y += 13
    y += para(`${direPeriode(p)}. Toutes les heures sont celles de Paris.${p.du || p.au ? ' Les numéros sont ceux de l’historique complet.' : ''}`, M, y, L, { c: BRUME }) + 3.4
    if (p.demandes.length) {
      // le résultat en chiffres
      const n = (e: Demande['etat']) => p.demandes.filter((d) => d.etat === e).length, cases = [{ n: p.demandes.length, t: p.demandes.length > 1 ? 'Demandes' : 'Demande', fond: TEINTES.a.fond, trait: TEINTES.a.trait, encre: VIOLET }, ...(['oui', 'non', 'annule', 'attend'] as const).map((e) => ({ n: n(e), t: n(e) > 1 ? STATUTS[e].plusieurs : STATUTS[e].t, fond: STATUTS[e].fond, trait: STATUTS[e].trait, encre: STATUTS[e].encre }))].filter((c) => c.n), e = 3.2, l = (L - e * 4) / 5
      cases.forEach((c, i) => { const x = M + i * (l + e); boite(x + 0.15, y, l - 0.3, 16.4, 3.4, c.fond, c.trait); au_milieu(String(c.n), x + 5, y + 6.2, 'Titre', 16, c.encre); au_milieu(c.t, x + 5, y + 12.3, 'Gras', 8.6, c.encre) })
      y += 16.4
    }
  }
  const X = M + 17.4, W = L - 17.4 - 6
  /** Un geste d'un parent : ses initiales, l'heure, ce qu'il a proposé ou répondu, son motif, et quand l'autre l'a lu. */
  const geste = (e: Ligne, y0: number, jour: string, avant: Ligne | undefined, mesurer = false) => {
    const neuf = ceQuiChange(avant, e, noms)
    const [j, h0] = dateEntiere(e.quand).split(' à '), heure = heureDite(h0), quand = j === jour ? heure : `${j.replace(/ \d{4}$/, '')}, ${heure}`, wq = large(quand, 'Gras', 9.2), wn = e.n && e.ton === 'propose' ? largeurPilule(`N° ${e.n}`, false, 8.2) + 2.4 : 0, reste = W - wq - wn - 3
    const uneLigne = large(e.qui, 'Gras', 10.4) + large(`  ${e.titre}`, 'Texte', 9.4) <= reste
    let k = y0
    if (!mesurer) {
      au_milieu(quand, X + W, k + 2.6, 'Gras', 9.2, BRUME, 'right')
      if (wn) pilule(`N° ${e.n}`, X + W - wq - 2.4, k + 2.6, { fond: '#ffffff', trait: TEINTES.a.trait, encre: VIOLET, t: 8.2, droite: true })
    }
    k += para(e.qui, X, k, uneLigne ? W : reste, { t: 10.4, f: 'Gras', c: TEINTES[e.cote].encre, mesurer })
    if (uneLigne) { if (!mesurer) au_milieu(e.titre, X + large(e.qui, 'Gras', 10.4) + 2.6, y0 + 2.6, 'Texte', 9.4, BRUME) } else k += para(e.titre, X, k - 0.4, W, { t: 9.4, c: BRUME, mesurer })
    k += 0.9
    if (e.nuits) for (const n of e.nuits) k += nuitDite(n.j, n.c, X, k, W, mesurer)
    else if (e.rythme) { k += 0.6; if (neuf) k += para(neuf.dit, X, k, W, { t: 9.6, f: 'Gras', mesurer }) + 0.6; if (!neuf || neuf.rythme) k += para(detailPlanning(e.rythme, noms, prenom)[0].v, X, k, W, { t: 9.6, mesurer }); k += 1.4; k += semaines(e.rythme, X, k, W, { mesurer }) + 2; k += details(e.rythme, X, k, W, { t: 9, mesurer, vacances: neuf && !neuf.vacances ? `comme la demande n° ${avant!.n}.` : undefined }) }
    else if (e.effet) {
      const w = large(e.phrase!, 'Texte', 9.6), s = STATUTS[e.ton === 'oui' ? 'oui' : 'annule'], dessous = w + 3 + largeurPilule(e.effet, true) > W
      if (!mesurer) { au_milieu(e.phrase!, X, k + 3.2, 'Texte', 9.6); pilule(e.effet, dessous ? X : X + w + 3, k + 3.2 + (dessous ? 7 : 0), { fond: s.fond, trait: s.trait, encre: s.encre, icone: e.ton === 'oui' ? 'coche' : undefined }) }
      k += dessous ? 13.6 : 6.6
    } else k += para(e.quoi, X, k, W, { mesurer })
    if (e.motif) { k += 1.2; k += bulle(e.motif, e.cote, X, k, W, mesurer) + 1 }
    if (e.vue) { k += 0.8; if (!mesurer) icone(/^Pas/.test(e.vue) ? 'horloge' : 'lu', X, k + 2, 3.8, BRUME); k += para(e.vue, X + 5.6, k, W - 5.6, { t: 8.5, c: BRUME, mesurer }) }
    return Math.max(k - y0, 9.4)
  }
  const carte = (d: Dossier) => {
    const jour = jourEntier(d.lignes[0].quand), fin = jourEntier(d.lignes[d.lignes.length - 1].quand), deuxNuits = [...d.lignes].reverse().find((x) => x.nuits)?.nuits?.length === 2
    if (d.genre === 'acces') {
      const e = d.lignes[0], s = `${e.qui} ${e.quoi[0].toLowerCase()}${e.quoi.slice(1)}`, h = para(s, 0, 0, L - 18, { t: 9.4, mesurer: true }) + 10.4
      if (!place(h + 5)) y += 5
      boite(M, y, L, h, 3.6, PALE, TRAIT); icone('lien', M + 5.4, y + h / 2, 5, BRUME); para(s, M + 13.4, y + 3, L - 18, { t: 9.4 }); para(dateEntiere(e.quand), M + 13.4, y + h - 7, L - 18, { t: 8.5, c: BRUME })
      y += h
      return
    }
    const avant = (i: number) => d.lignes.slice(0, i).reverse().find((x) => x.rythme), hs = d.lignes.map((e, i) => geste(e, 0, jour, avant(i), true)), TETE = 12.6, ENTRE = 4.6, FIN = 4.4, tout = TETE + 4 + hs.reduce((s, h) => s + h, 0) + ENTRE * (hs.length - 1) + FIN
    // une petite carte ne se coupe pas ; une longue se coupe entre deux gestes
    if (y + 5 + (tout <= 82 ? tout : TETE + 4 + hs[0] + FIN) > BAS) { doc.addPage(); y = HAUT } else y += 5
    const st = STATUTS[d.etat ?? 'attend']
    for (let i = 0; i < hs.length;) {
      // ce qui tient sur cette page
      let n = i, h = TETE + 4 + FIN + hs[i]
      while (n + 1 < hs.length && y + h + ENTRE + hs[n + 1] <= BAS) h += ENTRE + hs[++n]
      boite(M, y, L, h, 3.8, '#ffffff', TRAIT)
      // l'en-tête : de quoi il s'agit, quand, et le résultat
      doc.setFillColor(PALE); doc.roundedRect(M + 0.15, y + 0.15, L - 0.3, TETE, 3.7, 3.7, 'F'); doc.rect(M + 0.15, y + TETE - 4, L - 0.3, 4, 'F')
      doc.setDrawColor(TRAIT); doc.setLineWidth(0.25); doc.line(M, y + TETE, M + L, y + TETE)
      const yc = y + TETE / 2, nom = d.genre === 'rythme' ? 'Planning de garde' : deuxNuits ? 'Changement de deux nuits' : 'Changement d’une nuit'
      icone(d.genre === 'rythme' ? 'calendrier' : 'lune', M + 6, yc, 5, VIOLET); au_milieu(`${nom}${i ? ' (suite)' : ''}`, M + 13.4, yc, 'Titre', 11.8)
      const xd = M + 13.4 + large(`${nom}${i ? ' (suite)' : ''}`, 'Titre', 11.8) + 3; au_milieu(jour === fin ? jour : `Du ${jour.replace(/ \d{4}$/, '')} au ${fin}`, xd, yc, 'Texte', 9.2, BRUME)
      pilule(st.t, M + L - 5, yc, { fond: st.fond, trait: st.trait, encre: st.encre, icone: st.icone, droite: true })
      let k = y + TETE + 4
      for (let q = i; q <= n; q++) {
        const e = d.lignes[q], xc = M + 9, yt = k + 4.4
        if (q < n) { doc.setDrawColor(TRAIT); doc.setLineWidth(0.7); doc.line(xc, yt + 5.6, xc, k + hs[q] + ENTRE - 1) }
        tete(e.cote, xc, yt, 4.6)
        if (e.effet) { const b = STATUTS[e.ton === 'oui' ? 'oui' : e.ton === 'non' ? 'non' : 'annule']; doc.setFillColor('#ffffff'); doc.circle(xc + 3.5, yt + 3.4, 2.5, 'F'); doc.setFillColor(b.fond); doc.setDrawColor(b.trait); doc.setLineWidth(0.3); doc.circle(xc + 3.5, yt + 3.4, 2.1, 'FD'); icone(b.icone, xc + 2.2, yt + 3.4, 2.6, b.encre, 3.4) }
        geste(e, k, jour, avant(q))
        k += hs[q] + ENTRE
      }
      y += h; i = n + 1
      if (i < hs.length) { doc.addPage(); y = HAUT }
    }
  }
  l.forEach(carte)
  if (!ici) portee()

  const pages = doc.getNumberOfPages()
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i)
    if (i > 1) { logo(doc, M, 8, 18); au_milieu(`Planning de garde ${elideDe(prenom)}`, M + L, 13.4, 'Gras', 8.6, BRUME, 'right') }
    doc.setDrawColor(TRAIT); doc.setLineWidth(0.25); doc.line(M, 283, M + L, 283)
    au_milieu(`${p.ref ? `Référence ${direReference(p.ref)}  ·  ` : ''}${jourEntier(p.quand)}`, M, 288, 'Texte', 8.2, BRUME); au_milieu(`${i} / ${pages}`, M + L, 288, 'Gras', 8.2, BRUME, 'right')
  }
  doc.setProperties({ title: `Historique du planning de garde ${elideDe(prenom)}`, subject: p.ref ? `Référence ${direReference(p.ref)}` : '', creator: 'Nidoo', author: 'Nidoo' })
  const nom = `Nidoo - ${tr('Historique du planning de garde')} - ${prenom}`.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N} ._-]+/gu, ' ').replace(/\s+/g, ' ').trim()
  return new File([doc.output('blob')], `${nom}.pdf`, { type: 'application/pdf' })
}
