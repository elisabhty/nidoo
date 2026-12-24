// L'historique d'un planning de garde, en PDF (Elisa, 24 déc., d'après son modèle). Sobre : il peut être lu par un médiateur,
// un avocat ou un juge. D'abord qui, et ce qui est en place ; puis chaque demande et chaque réponse, avec l'heure et le motif
// écrit par chacun, mot pour mot. Les dates, les numéros et la référence viennent de la base ; les prénoms et les noms, du
// parent qui télécharge : c'est écrit dans le document.
import { lienVerifier, type Piece } from './deuxMaisons'
import { bilan, dateEntiere, detailPlanning, direPeriode, direPlanningEntier, direReference, jourEntier, lignesHistorique, nuitsAcceptees, sansReponse, type Ligne, type Noms } from './deuxTrace'
import { elideDe } from './elision'
import { cetteAnnee, jourDe, type Cote } from './garde'
import { ecritDansLePdf, logo, POLICES, prechargerPdf, propre } from './pdfBase'

export type Identite = { prenom: string; nom: string }
export type Identites = Record<Cote | 'enfant', Identite>
/** « Julie Martin », « Karim », ou le surnom de Nidoo si rien n'est écrit. */
export const complet = (i: Identite | undefined, surnom: string) => propre(`${i?.prenom ?? ''} ${i?.nom ?? ''}`) || propre(surnom)

const ENCRE = '#1D1A2B', BRUME = '#5F5A73', TRAIT = '#DDD7EA', VIOLET = '#5634C2', LILAS = '#F3F0FB', GRIS = '#F6F5F9', M = 18, L = 210 - 2 * M, BAS = 276, HAUT = 31, PT = 0.3528
const TONS: Record<Ligne['ton'], string> = { propose: ENCRE, oui: '#1F6B4A', non: '#9A3412', retire: BRUME, acces: '#2F5F9E' }

export async function pdfHistorique(p: Piece, qui: Partial<Identites> = {}): Promise<File> {
  const [{ jsPDF, polices }, qr] = await Promise.all([prechargerPdf(), p.ref ? import('qrcode-generator').then((m) => { const q = m.default(0, 'M'); q.addData(lienVerifier(p.ref!)); q.make(); return q }) : null])
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true })
  POLICES.forEach((x, i) => { doc.addFileToVFS(x.fichier, polices[i]); doc.addFont(x.fichier, x.famille, x.style) })
  const police = (f: 'Titre' | 'Texte' | 'Gras', t: number, c = ENCRE) => { doc.setFont(f === 'Titre' ? 'Titre' : 'Texte', f === 'Texte' ? 'normal' : 'bold'); doc.setFontSize(t); doc.setTextColor(c) }
  // (les polices embarquées n'ont pas l'espace fine ni le trait d'union insécable)
  const net = (s: string) => s.replace(/n° /g, 'n°\u00a0').replace(/ h (?=\d)/g, '\u00a0h\u00a0').replace(/(\d) h/g, '$1\u00a0h').replace(/ ([:;?!»])/g, '\u00a0$1').replace(/« /g, '«\u00a0').replace(/[\u202f\u2009]/g, '\u00a0').replace(/\u2060/g, '').replace(/\u2011/g, '-').replace(/'/g, '’')
  const noms: Noms = { a: complet(qui.a, p.a), b: complet(qui.b, p.b) }, prenom = propre(qui.enfant?.prenom ?? '') || propre(p.prenom) || 'l’enfant', enfant = complet(qui.enfant, p.prenom || 'Prénom non renseigné')
  /** un surnom qui dit autre chose que le nom écrit : on le garde à côté (« Maman ») */
  const surnom = (n: string, s: string) => (s && s.toLowerCase() !== n.toLowerCase() && !n.toLowerCase().split(' ').includes(s.toLowerCase()) ? ` (${s} dans Nidoo)` : '')
  let y = HAUT
  const place = (haut: number) => { if (y + haut > BAS) { doc.addPage(); y = HAUT; return true } return false }
  /** Un paragraphe, avec un début en gras si besoin ; rend sa hauteur. Il passe à la page suivante s'il le faut. */
  const para = (texte: string, o: { x?: number; l?: number; t?: number; c?: string; gras?: string; cg?: string; mesurer?: boolean } = {}) => {
    const { x: gauche = M, l = L, t = 9.8, c = ENCRE } = o, pas = t * PT * 1.45, mots = [...(o.gras ? net(o.gras).split(' ').map((m) => ({ m, f: 'Gras' as const })) : []), ...net(texte).split(' ').map((m) => ({ m, f: 'Texte' as const }))]
    const lignes: { m: string; f: 'Gras' | 'Texte'; x: number }[][] = [[]]
    let cx = 0
    for (const { m, f } of mots) {
      police(f, t, c)
      // un mot plus long que la ligne (un nom sans espace, une adresse) se coupe
      for (const bout of doc.getTextWidth(m) > l ? (doc.splitTextToSize(m, l) as string[]) : [m]) {
        const w = doc.getTextWidth(bout)
        if (cx && cx + w > l) { lignes.push([]); cx = 0 }
        lignes[lignes.length - 1].push({ m: bout, f, x: cx })
        cx += w + doc.getTextWidth('\u00a0')
      }
    }
    if (!o.mesurer) lignes.forEach((li, i) => li.forEach((k) => { police(k.f, t, k.f === 'Gras' ? o.cg ?? c : c); doc.text(k.m, gauche + k.x, y + i * pas) }))
    return lignes.length * pas
  }
  /** Le motif, exactement comme il a été écrit : ce que nos polices ne savent pas dessiner (un emoji, une autre écriture) est
   *  dessiné par le téléphone, plutôt que d'être retiré. */
  const motif = (texte: string, o: { x: number; l: number; t: number; mesurer?: boolean }) => {
    const entier = `« ${texte} »`
    if (ecritDansLePdf(texte)) return entier.split(/\r?\n/).reduce((h, bout) => { const y0 = y; y += h; const k = para(bout || ' ', { ...o, c: ENCRE }); y = y0; return h + k }, 0)
    const k = 5, px = o.t * PT * k * 1.0, pas = px * 1.45, c = document.createElement('canvas'), x = c.getContext('2d')!, police_ = `500 ${px}px ${getComputedStyle(document.body).fontFamily || 'system-ui'}, "Apple Color Emoji", "Noto Color Emoji", sans-serif`
    x.font = police_
    const lignes: string[] = []
    for (const bloc of entier.split(/\r?\n/)) { let l = ''; for (const m of bloc.split(' ')) { const n = l ? `${l} ${m}` : m; if (l && x.measureText(n).width > o.l * k) { lignes.push(l); l = m } else l = n } lignes.push(l) }
    c.width = Math.ceil(o.l * k); c.height = Math.ceil(lignes.length * pas + px * 0.3)
    if (!o.mesurer) {
      x.fillStyle = '#ffffff'; x.fillRect(0, 0, c.width, c.height); x.font = police_; x.fillStyle = ENCRE
      lignes.forEach((l, i) => x.fillText(l, 0, px + i * pas))
      doc.addImage(c.toDataURL('image/png'), 'PNG', o.x, y - px / k, c.width / k, c.height / k, undefined, 'FAST')
    }
    return (lignes.length * pas) / k
  }
  const regle = (x = M, l = L, c = TRAIT) => { doc.setDrawColor(c); doc.setLineWidth(0.25); doc.line(x, y, x + l, y) }
  const titre = (s: string, avec = 26) => { if (!place(avec)) y += 8; police('Titre', 14.5); doc.text(net(s), M, y); y += 7 }
  /** « Alternance   Une semaine chez… » */
  const rang = (k: string, v: string) => { place(8); police('Gras', 9.8); doc.text(net(k), M, y); y += para(v, { x: M + 40, l: L - 40 }) + 1.9 }

  // ───── qui, et quoi ─────
  police('Titre', 21); y += 3; doc.text(doc.splitTextToSize(net(`Historique du planning de garde ${elideDe(prenom)}`), L) as string[], M, y)
  y += 8.4 * (doc.splitTextToSize(net(`Historique du planning de garde ${elideDe(prenom)}`), L) as string[]).length - 0.6
  y += para(`${direPeriode(p)}. Document établi le ${dateEntiere(p.quand)}, heure de Paris.`, { c: BRUME }) - 1
  regle(); y += 7
  rang('Enfant', `${enfant}${surnom(enfant, p.prenom)}`)
  rang('Parents', `${noms.a}${surnom(noms.a, p.a)}`); y -= 0.6
  y += para(`${noms.b}${surnom(noms.b, p.b)}`, { x: M + 40, l: L - 40 }) + 1.9
  if (p.par) rang('Téléchargé par', noms[p.par])

  // ───── ce qui est en place ─────
  titre('Organisation actuelle')
  const dit = (d: NonNullable<Piece['actuel']>) => `Demande n° ${d.n} ${elideDe(noms[d.par])}, acceptée par ${noms[d.par === 'a' ? 'b' : 'a']} le ${dateEntiere(d.repondu_at!)}.`
  if (p.rythme) {
    if (p.actuel) y += para(dit(p.actuel), { c: BRUME }) + 2.6
    for (const x of detailPlanning(cetteAnnee(p.rythme, jourDe(new Date(p.quand))), noms, prenom)) rang(x.t, x.v)
  } else y += para('Aucun planning n’a encore été accepté par les deux parents.') + 2

  // ───── d'où l'on vient ─────
  const adoptes = p.demandes.filter((d) => d.genre === 'rythme' && d.etat === 'oui' && d.id !== p.initial?.id).sort((a, b) => Date.parse(a.repondu_at!) - Date.parse(b.repondu_at!)), debut = p.du && p.avant ? p.avant : p.initial
  if (p.initial && debut) {
    titre('Planning initial et modifications')
    const etape = (t: string, d: NonNullable<Piece['actuel']>, detail: boolean) => { place(12); y += para('', { gras: t }); y += para(`${dit(d)}${detail ? ` ${direPlanningEntier(d.contenu as NonNullable<Piece['rythme']>, noms, prenom)}` : ' C’est l’organisation actuelle.'}`) + 2.4 }
    const deja = debut.id !== p.initial.id
    if (p.initial.id === p.actuel?.id) y += para(`Le planning initial, accepté le ${dateEntiere(p.initial.repondu_at!)}, est toujours l’organisation actuelle. Aucun autre planning n’a été accepté depuis.`) + 2
    else {
    etape(deja ? `Au début de la période, le ${jourEntier(`${p.du}T12:00:00Z`)}` : 'Planning initial', debut, debut.id !== p.actuel?.id)
    adoptes.filter((d) => d.id !== debut.id).forEach((d) => etape(`Nouveau planning, le ${jourEntier(d.repondu_at!)}`, d, d.id !== p.actuel?.id))
    }
  }
  const nuits = nuitsAcceptees(p, noms)
  if (nuits.length) {
    titre('Changements ponctuels acceptés', 34)
    const C = [M + 4, M + 60, M + 122], tete = () => { doc.setFillColor(LILAS); doc.rect(M, y - 5, L, 8.6, 'F'); police('Gras', 9.4, VIOLET); ['Nuit concernée', 'Séjour prévu chez', 'Demande acceptée'].forEach((t, i) => doc.text(t, C[i], y + 0.4)); y += 9.6 }
    y += 1.6; tete()
    for (const x of nuits) {
      const l = [doc.splitTextToSize(net(x.nuit), 54), doc.splitTextToSize(net(x.chez), 58), doc.splitTextToSize(net(`N° ${x.n}, le ${jourEntier(x.quand)}`), 50)] as string[][], h = Math.max(...l.map((c) => c.length)) * 4.8
      if (place(h + 4)) tete()
      police('Texte', 9.6); l.forEach((c, i) => doc.text(c, C[i], y))
      y += h - 0.6; regle(); y += 5.8
    }
  }

  // ───── ce que dit ce document, et comment le vérifier ─────
  const textes = [
    'Les demandes, les réponses, leurs motifs et leurs horaires ont été enregistrés par Nidoo au moment de chaque action. Les parents ne peuvent pas les modifier. Une demande retirée avant d’avoir été lue par l’autre parent n’y figure pas.',
    'Les prénoms et les noms complets ont été écrits par la personne qui a téléchargé ce document. Nidoo ne vérifie pas l’identité des parents.',
    `Ce document décrit le planning prévu. Il ne confirme pas où ${prenom} a effectivement passé chaque nuit, et ne remplace ni une décision de justice ni un accord signé.`,
  ]
  const lt = L - 12 - (qr ? 40 : 0), haut = textes.reduce((s, t) => s + para(t, { l: lt, t: 8.9, mesurer: true }) + 1.8, 0), boite = Math.max(haut + 12, qr ? 50 : 0)
  /** En bas de la première page s'il y a la place, sinon à la fin. */
  const ici = doc.getNumberOfPages() === 1 && y + 1 + boite <= 279
  const portee = () => {
  if (ici) y += 4.5; else if (!place(boite + 2)) y += 6
  doc.setFillColor(GRIS); doc.roundedRect(M, y - 4, L, boite, 2.5, 2.5, 'F')
  const y0 = y
  y += 3; police('Titre', 12); doc.text('Portée du document', M + 6, y); y += 6.4
  for (const t of textes) y += para(t, { x: M + 6, l: lt, t: 8.9 }) + 1.8
  if (qr) {
    const n = qr.getModuleCount(), c = 28, k = c / n, x0 = M + L - 6 - 32
    doc.setFillColor('#ffffff'); doc.roundedRect(x0, y0 + 0.5, 32, 32, 1.6, 1.6, 'F'); doc.setFillColor(ENCRE)
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (qr.isDark(i, j)) doc.rect(x0 + 2 + j * k, y0 + 2.5 + i * k, k + 0.02, k + 0.02, 'F')
    y = y0 + 37; police('Gras', 8.4); doc.text('Vérifier ce document', x0 + 16, y, { align: 'center' }); y += 4.2
    police('Gras', 8, VIOLET); doc.text(direReference(p.ref!), x0 + 16, y, { align: 'center' })
    doc.link(x0, y0, 32, 45, { url: lienVerifier(p.ref!) })
  }
    y = y0 + boite
  }
  if (ici) portee()

  // ───── chaque demande, chaque réponse ─────
  doc.addPage(); y = HAUT + 3
  police('Titre', 18); doc.text('Historique des demandes', M, y); y += 7
  const attendent = sansReponse(p)
  y += para(`${direPeriode(p)}. Toutes les heures sont celles de Paris.`, { c: BRUME })
  if (p.demandes.length) y += para(`${bilan(p)}${attendent.length ? ` Sans réponse au moment du téléchargement : demande${attendent.length > 1 ? 's' : ''} n° ${attendent.join(' et n° ')}.` : ''}${p.du || p.au ? ' Les numéros sont ceux de l’historique complet.' : ''}`, { c: BRUME })
  y += 5
  const lignes = lignesHistorique(p, noms, prenom), G = M + 24, W = L - 24
  if (!lignes.length) y += para(p.du || p.au ? 'Aucune demande pendant cette période.' : 'Aucune demande pour l’instant.')
  let jourAvant = ''
  const bandeau = (jour: string, suite = false) => { doc.setFillColor(LILAS); doc.rect(M, y - 5, L, 8.4, 'F'); police('Gras', 9.8, VIOLET); doc.text(net(`${jour}${suite ? ' (suite)' : ''}`), M + 3, y + 0.5); y += 10 }
  for (const e of lignes) {
    const [jour, heure] = dateEntiere(e.quand).split(' à '), l = W - 14, neuf = jour !== jourAvant
    const mot = (mesurer: boolean) => { if (!e.motif) return 0; const h = para('', { gras: `Motif indiqué par ${e.qui} :`, x: G + 4, l: l - 4, t: 9.2, mesurer }); y += h; const k = motif(e.motif, { x: G + 4, l: l - 4, t: 9.4, mesurer }); y -= h; return h + k + 1.2 }
    const h1 = para('', { gras: `${e.qui} · ${e.titre}`, l, mesurer: true }), h2 = para(e.quoi, { l, t: 9.5, mesurer: true }), h3 = mot(true), h4 = e.vue ? para(e.vue, { l, t: 8.6, mesurer: true }) : 0
    if (place(h1 + h2 + h3 + h4 + (neuf ? 14 : 4))) bandeau(jour, !neuf)
    else if (neuf) { if (jourAvant) y += 3; bandeau(jour) }
    jourAvant = jour
    police('Gras', 9.5, BRUME); doc.text(net(heure), M + 3, y)
    if (e.n) { police('Gras', 9.2, VIOLET); doc.text(net(`N° ${e.n}`), M + L - 2, y, { align: 'right' }) }
    y += para('', { gras: `${e.qui} · ${e.titre}`, x: G, l, cg: TONS[e.ton] })
    y += para(e.quoi, { x: G, l, t: 9.5 })
    if (e.motif) { const y1 = y; y += 1.2; mot(false); doc.setDrawColor('#C9BDEB'); doc.setLineWidth(0.7); doc.line(G + 0.6, y1 - 2, G + 0.6, y1 + h3 - 3.4); y = y1 + h3 }
    if (e.vue) y += para(e.vue, { x: G, l, t: 8.6, c: BRUME })
    y += 0.2; regle(G, W); y += 5.8
  }

  if (!ici) portee()

  const pages = doc.getNumberOfPages()
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i)
    logo(doc, M, 8.6, 20)
    police('Gras', 8, BRUME); doc.text(p.ref ? 'DOCUMENT VÉRIFIABLE' : 'PLANNING DE GARDE', M + L, 15, { align: 'right' })
    doc.setDrawColor(TRAIT); doc.setLineWidth(0.25); doc.line(M, 20.5, M + L, 20.5); doc.line(M, 281.5, M + L, 281.5)
    police('Texte', 8.2, BRUME); doc.text(net(`${prenom}${p.ref ? `  /  Référence ${direReference(p.ref)}` : ''}  /  ${jourEntier(p.quand)}`), M, 287)
    police('Gras', 8.2, BRUME); doc.text(`${i} / ${pages}`, M + L, 287, { align: 'right' })
  }
  doc.setProperties({ title: `Historique du planning de garde ${elideDe(prenom)}`, subject: p.ref ? `Référence ${direReference(p.ref)}` : '', creator: 'Nidoo', author: 'Nidoo' })
  const nom = `Nidoo - Historique du planning de garde - ${prenom}`.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N} ._-]+/gu, ' ').replace(/\s+/g, ' ').trim()
  return new File([doc.output('blob')], `${nom}.pdf`, { type: 'application/pdf' })
}
