// Lire un ticket de caisse (Elisa, 26 déc.). L'iPhone donne les mots et leur place (NidooPlugin.swift, ticketScanner et
// ticketLire) ; ici, on retrouve le magasin, le jour, le total et les articles. Rien ne part ailleurs. Un total n'est jamais
// deviné : sans une ligne qui le dit, il reste à écrire ; et s'il n'est confirmé par rien d'autre, on demande de le vérifier.
import type { ArticleTicket, Poste } from './budget'

/** Un morceau de texte : `x`, `y` (son milieu), `h` sa hauteur, en points ; `a` : sa pente (une photo prise de travers). */
export type Morceau = { t: string; x: number; y: number; w: number; h: number; a?: number; page?: number }
export type TicketLu = { ou: string; jour: string | null; total: number | null; /** confirmé par une deuxième ligne, ou par la somme */ sur: boolean; poste: Poste; articles: ArticleTicket[] }

const plat = (t: string) => t.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/Œ/g, 'OE')
const milieu = (l: number[]) => [...l].sort((a, b) => a - b)[Math.floor(l.length / 2)] ?? 0

/** Les morceaux remis en lignes, de haut en bas et de gauche à droite. */
export function enLignes(morceaux: readonly Morceau[]): string[] {
  const lignes: string[] = []
  let debutPage = 0
  for (const page of [...new Set(morceaux.map((m) => m.page ?? 0))].sort((a, b) => a - b)) {
    const l = morceaux.filter((m) => (m.page ?? 0) === page && m.t.trim())
    const pente = milieu(l.filter((m) => m.w > m.h * 3).map((m) => m.a ?? 0)), haut = milieu(l.map((m) => m.h)) || 1
    const droits = l.map((m) => ({ ...m, y: m.y - (m.x + m.w / 2) * pente })).sort((a, b) => a.y - b.y)
    let rang: typeof droits = []
    const finir = () => {
      if (rang.length) lignes.push(rang.sort((a, b) => a.x - b.x).map((m) => m.t.trim()).join('  '))
      rang = []
    }
    for (const m of droits) {
      if (rang.length && m.y - rang.reduce((s, r) => s + r.y, 0) / rang.length > haut * 0.55) finir()
      rang.push(m)
    }
    finir()
    // un long ticket en deux photos : ce que la deuxième reprend de la première ne compte pas deux fois
    if (debutPage) {
      const net = (x: string) => plat(x).replace(/[^A-Z0-9]/g, '')
      const avant = lignes.slice(0, debutPage).map(net), apres = lignes.slice(debutPage).map(net)
      for (let k = Math.min(14, avant.length, apres.length); k > 1; k--) if (avant.slice(-k).every((x, i) => x === apres[i])) { lignes.splice(debutPage, k); break }
    }
    debutPage = lignes.length
  }
  return lignes
}

const PRIX = /(-\s?)?(\d{1,3}(?:[ .]\d{3})+|\d{1,5})\s?[.,]\s?(\d{2})(?!\d)\s?(-)?/g
/** Tous les montants d'une ligne, en centimes. */
function montants(t: string): number[] {
  // (une date, une heure, un poids, « 1,50L » ou un taux ne sont pas des prix)
  const l = t.replace(/\d{1,2}[./-]\d{1,2}[./-]\d{2,4}/g, ' ').replace(/\d+[.,]\d+\s?%/g, ' ').replace(/\d+[.,]\d{3}\s?KG/gi, ' ').replace(/\d+[.,]\d{1,3}(?:L|CL|ML|KG|G)\b/gi, ' ')
  return [...l.matchAll(PRIX)].map((m) => (m[1] || m[4] ? -1 : 1) * (Number(m[2].replace(/[ .]/g, '')) * 100 + Number(m[3])))
}
const dernier = (t: string) => montants(t).slice(-1)[0] ?? null

// (« TOTAL » lu « T0TAL » ou « TOTAI »)
const TOTAL = /\bT[O0]TA[L1I]\b|NET A PAYER|\bA PAYER\b|MONTANT (?:DU|TTC|TOTAL|REEL|EUR)|\bM[O0]NTANT\b/
const PAS_TOTAL = /S[O0]US.?T[O0]TA|T[O0]TA[L1I]\s*(?:TVA|H\.?T\b|T\.V\.A|REMISE|ECONOM|AVANTAGE|ARTICLE|POINT|FIDEL|CAGNOT|PROMO|ELIGIBLE|TITRE)|\bH\.?T\b|TVA|ECONOM|REMISE|AVANTAGE|CAGNOT|RENDU|FIDEL|POINTS?\b|TAUX/
const PAYE = /\bC\.?B\.?\b|CARTE (?:BANC|BLEUE|EMV)|VISA|MASTERCARD|ESPECES?|CHEQUE|PAIEMENT|REGLEMENT|SANS CONTACT|TITRE.?RESTO|TICKET.?RESTAU/
const PAS_ARTICLE = /T[O0]TA|TVA|T\.V\.A|\bCB\b|CARTE|VISA|MASTERCARD|ESPECE|RENDU|MONNAIE|PAYER|MONTANT|SIRET|SIREN|\bTEL\b|CLIENT|FIDEL|CAISS|TICKET|TRANSACTION|AUTORIS|NOMBRE|ARTICLES?\s*:|MERCI|BIENVENUE|DUPLICATA|DEBIT|\bEUR\/KG|€\/KG|\bTAUX\b|POINTS?\b|CAGNOT|AVANTAGE/
const REMISE = /REMISE|REDUC|PROMO|\bBON\b|OFFERT|IMMEDIATE/
const PAS_NOM = /CARTE BANC|CARTE BLEUE|SANS CONTACT|\bEMV\b|COMMERCANT|\b\d{5}\b|\bRUE\b|AVENUE|\bAV\b|BOULEVARD|\bBD\b|\bPLACE\b|ROUTE|CHEMIN|\bZAC?\b|CENTRE COM|C\.?CIAL|TEL|SIRET|SIREN|\bTVA\b|\bAPE\b|\bNAF\b|WWW|HTTP|\.FR\b|\.COM\b|BIENVENU|MERCI|BONJOUR|TICKET|FACTURE|DUPLICATA|CAISS|HORAIRE|OUVERT|LUNDI|\bDU \d|CLIENT|VENDEUR|TABLE|COUVERT|CAPITAL|\bRCS\b|\bSAS\b|\bSARL\b|DATE|HEURE|SERVI/

const MOIS = ['JAN', 'FEV', 'MAR', 'AVR', 'MAI', 'JUIN', 'JUIL', 'AOU', 'SEP', 'OCT', 'NOV', 'DEC']
/** Le jour écrit sur le ticket : pas dans l'avenir, ni il y a plus d'un an. */
function jourLu(lignes: readonly string[], aujourdhui: string): string | null {
  const trouves: { j: string; heure: boolean }[] = []
  const poser = (a: number, m: number, j: number, l: string) => {
    if (a < 100) a += 2000
    const d = new Date(Date.UTC(a, m - 1, j, 12))
    if (d.getUTCMonth() !== m - 1 || d.getUTCDate() !== j) return
    const iso = d.toISOString().slice(0, 10), ecart = (Date.parse(`${aujourdhui}T12:00Z`) - d.getTime()) / 864e5
    if (ecart >= -1 && ecart <= 400) trouves.push({ j: iso > aujourdhui ? aujourdhui : iso, heure: /\d{1,2}\s?[:H]\s?\d{2}/.test(l) })
  }
  for (const l of lignes) {
    for (const m of l.matchAll(/\b(20\d{2})-(\d{2})-(\d{2})\b/g)) poser(+m[1], +m[2], +m[3], l)
    for (const m of l.matchAll(/(?:^|\D)([0-3]?\d)\s?[./-]\s?([01]?\d)\s?[./-]\s?(20\d{2}|\d{2})(?!\d)/g)) poser(+m[3], +m[2], +m[1], l)
    for (const m of l.matchAll(/\b([0-3]?\d)\s+(JAN|FEV|MAR|AVR|MAI|JUIN|JUIL|AOU|SEP|OCT|NOV|DEC)[A-Z]*\.?\s+(20\d{2}|\d{2})\b/g)) poser(+m[3], MOIS.indexOf(m[2]) + 1, +m[1], l)
  }
  return (trouves.find((t) => t.heure) ?? trouves[0])?.j ?? null
}

/** Les enseignes qu'on reconnaît même mal imprimées, et ce qu'on y achète. */
const ENSEIGNES: [RegExp, string, Poste][] = [
  [/CARREFOUR/, 'Carrefour', 'courses'], [/LECLERC/, 'Leclerc', 'courses'], [/AUCHAN/, 'Auchan', 'courses'], [/INTERMARCHE/, 'Intermarché', 'courses'], [/\bLIDL\b/, 'Lidl', 'courses'], [/\bALDI\b/, 'Aldi', 'courses'],
  [/MONOPRIX/, 'Monoprix', 'courses'], [/FRANPRIX/, 'Franprix', 'courses'], [/CASINO (?:SUPER|SHOP|MARCHE)|SUPER CASINO|PETIT CASINO/, 'Casino', 'courses'], [/\b(?:SUPER|HYPER|MARCHE) U\b|\bU EXPRESS\b/, 'Super U', 'courses'], [/\bPICARD\b/, 'Picard', 'courses'], [/BIOCOOP/, 'Biocoop', 'courses'], [/GRAND FRAIS/, 'Grand Frais', 'courses'], [/NATURALIA/, 'Naturalia', 'courses'],
  [/DECATHLON/, 'Decathlon', 'autres'], [/\bACTION\b/, 'Action', 'autres'], [/\bIKEA\b/, 'Ikea', 'logement'], [/LEROY.?MERLIN/, 'Leroy Merlin', 'logement'], [/CASTORAMA/, 'Castorama', 'logement'], [/TOTAL ?ENERGIES/, 'TotalEnergies', 'transports'], [/\bSNCF\b/, 'SNCF', 'transports'],
]
const GENRES: [RegExp, Poste][] = [
  [/PHARMACI|PARAPHARM|OPTI(?:C|QUE)|DENTAIRE|LABORATOIRE|MEDECIN/, 'sante'],
  [/STATION|CARBURANT|ESSENCE|GAZOLE|SP9[58]|PARKING|PEAGE|GARAGE|\bRATP\b|\bTAXI\b/, 'transports'],
  [/RESTAU|BRASSERIE|PIZZ|CAFE|\bBAR\b|SUSHI|BURGER|CREPERIE|CINEMA|THEATRE|MUSEE|PATINOIRE|PISCINE|BOWLING|\bZOO\b|\bPARC\b|TRAITEUR|COUVERTS?\b/, 'sorties'],
  [/JOUET|PUERICULT|CANTINE|CRECHE|PERISCO|LIBRAIRIE|PAPETERIE/, 'enfants'],
  [/FLEURISTE|BIJOU|PARFUMERIE/, 'cadeaux'],
  [/BRICOLAGE|MEUBLE|ELECTRICITE|QUINCAILL/, 'logement'],
  [/BOULANG|PATISS|BOUCHER|POISSONN|FROMAGER|PRIMEUR|EPICERIE|SUPERMARCHE|MARCHE|PANIER|ALIMENTATION|CAVE/, 'courses'],
]
const PETITS = new Set(['DE', 'DU', 'DES', 'LA', 'LE', 'LES', 'ET', 'AU', 'AUX', 'EN', 'A'])
const enNom = (t: string) => t.split(/\s+/).map((m, i) => (i && PETITS.has(plat(m)) ? m.toLowerCase() : m.charAt(0).toUpperCase() + m.slice(1).toLowerCase())).join(' ')
  .replace(/(^|\s)([LD])['’](\p{L})/giu, (_, a: string, l: string, x: string) => `${a}${a ? l.toLowerCase() : l.toUpperCase()}’${x.toUpperCase()}`)

function magasin(lignes: readonly string[]): { ou: string; poste: Poste | null } {
  const haut = lignes.slice(0, 9).map(plat), tout = lignes.map(plat).join('\n')
  for (const [r, nom, poste] of ENSEIGNES) if (haut.some((l) => r.test(l))) return { ou: nom, poste }
  const genre = GENRES.find(([r]) => haut.some((l) => r.test(l)))?.[1] ?? GENRES.slice(0, 3).find(([r]) => r.test(tout))?.[1] ?? null
  const i = haut.findIndex((l) => (l.match(/[A-Z]/g) ?? []).length >= 3 && !PAS_NOM.test(l) && !montants(l).length && !/\d{3}/.test(l) && (l.match(/[A-Z ]/g) ?? []).length >= l.length * 0.7)
  return { ou: i < 0 ? '' : enNom(lignes[i].replace(/[*_=#|~<>]+/g, ' ').replace(/\s+/g, ' ').trim()).slice(0, 60), poste: genre }
}

/** Ce qu'on écrit à la main : « Loyer », « Cantine de Tom », « Leclerc essence ». Rien de reconnu : null, et c'est « Autres »
 *  (surtout pas « Courses » : son total deviendrait faux). */
const DITS: [RegExp, Poste][] = [
  [/ESSENCE|GASOIL|GAZOLE|DIESEL|CARBURANT|\bPLEIN\b|\bTRAIN\b|NAVIGO|METRO|\bBUS\b|VOITURE|PNEU|VIDANGE|\bUBER\b(?!.?EAT)|BLABLACAR|\bVELO\b/, 'transports'],
  [/LOYER|\bEDF\b|ENGIE|ELECTRICITE|\bGAZ\b|\bEAU\b|INTERNET|\bBOX\b|HABITATION|CHARGES|CREDIT IMMO|TAXE FONCIERE|MENAGE/, 'logement'],
  [/CANTINE|CRECHE|NOUNOU|BABY.?SIT|PERISCO|ECOLE|COLLEGE|LYCEE|JUDO|DANSE|\bFOOT|SCOLAIRE|COUCHES|CENTRE AERE|COLONIE/, 'enfants'],
  [/CADEAU|ANNIVERSAIRE|\bNOEL\b/, 'cadeaux'],
  [/VACANCES|HOTEL|SPECTACLE|CONCERT|WEEK.?END|CINE\b|\bRESTO|MC ?DO|\bKFC\b|\bQUICK\b|KEBAB|UBER.?EAT|DELIVEROO|AIRBNB/, 'sorties'],
  [/DENTISTE|DOCTEUR|KINE|ORTHO|LUNETTES|MUTUELLE/, 'sante'],
  [/\bCOURSES\b|\bDRIVE\b/, 'courses'],
]
export function posteDit(ou: string): Poste | null {
  const l = plat(ou)
  return DITS.find(([r]) => r.test(l))?.[1] ?? ENSEIGNES.find(([r]) => r.test(l))?.[2] ?? GENRES.find(([r]) => r.test(l))?.[1] ?? null
}

// ───── Combien on en a pris (Elisa, 26 déc. : « il y a le x2, il a acheté 2 sachets de fromage râpé ») ─────
/** `pu` : le prix d'un seul ; `total` : ce que la ligne dit des deux, s'il y est ; `reste` : ce qu'elle dit d'autre */
type Fois = { q: number; pu: number; total: number | null; reste: string; /** écrit avec de l'air, « 2 x 2,00 » : ce n'est pas un format (« 6X1,50 ») */ large: boolean }
const UN_PRIX = String.raw`(\d{1,4})\s?[.,]\s?(\d{2})(?!\d)(?!\s?(?:L|CL|ML|KG|G)\b)\s*(?:€|EUR\b)?`, PIECES = String.raw`(?:PIECES?|PCES?|PCS?|UN|ST|U)?`
// (Pas de « (?<! » ici : l'iPhone d'avant iOS 16.4 ne le connaît pas, et l'appli entière restait blanche. Ce qui est juste avant est donc
// lu, puis rendu : le premier groupe.)
const Q_FOIS_PRIX = new RegExp(String.raw`(^|[^\d.,/])(\d{1,2})\s*${PIECES}(?:\s*[X*×@]|\s+A(?=\s))\s*${UN_PRIX}`, 'i')
const PRIX_FOIS_Q = new RegExp(String.raw`(^|[^\d.,])${UN_PRIX}\s*[X*×]\s*(\d{1,2})(?![\d.,])(?!\s?(?:L|CL|ML|KG|G)\b)`, 'i')
/** « 2 x 1,99 », « 1,99 x 2 », « 2 PCE x 1,99 », « 2 à 1,99 » ; un poids (« 0,842 kg x ») n'en est pas. */
function fois(ligne: string): Fois | null {
  // (sans accent, mais à la même longueur : on reprend le nom tel qu'il est écrit)
  const l = ligne.normalize('NFD').replace(/[\u0300-\u036f]/g, ''), ecrit = l.length === ligne.length ? ligne : l, a = Q_FOIS_PRIX.exec(l), b = a ? null : PRIX_FOIS_Q.exec(l), m = a ?? b
  if (!m) return null
  const [q, e, c] = a ? [m[2], m[3], m[4]] : [m[4], m[2], m[3]], apres = ecrit.slice(m.index + m[0].length), total = dernier(plat(apres))
  return Number(q) ? { q: Number(q), pu: Number(e) * 100 + Number(c), total, reste: `${ecrit.slice(0, m.index + m[1].length)}  ${sansPrixAuBout(apres)}`, large: /\s[X*×]\s/i.test(m[0].slice(m[1].length)) } : null
}
/** Sans le prix du bout (« 4,00 € A ») */
const sansPrixAuBout = (l: string) => l.replace(/\s{0,3}-?\s?\d{1,4}\s?[.,]\s?\d{2}\s?-?\s*(?:€|EUR)?\s*(?:[A-E]|T?\d{1,2})?\s*\*?$/i, '')
const enPropre = (l: string) => l.replace(/^[\s*>#+=-]+|[\s*.:=]+$/g, '').replace(/\s+/g, ' ').trim()
const aDesLettres = (l: string) => (l.match(/\p{L}/gu) ?? []).length >= 3
/** Des colonnes : « 2 FROMAGE RAPE  2,00 », « FROMAGE RAPE  2  2,00 », « FROMAGE RAPE  2,00  2 » (le prix payé est déjà ôté), quand le compte
 *  tombe juste ; « 2 x FROMAGE RAPE » et « FROMAGE RAPE   x2 » (bien à part : « OEUFS X12 » est une boîte de douze). */
function enColonnes(brut: string, p: number): { nom: string; q: number } | null {
  const c = /^\s*(?:(\d{1,2})\s+)?(\S.*?\p{L}.*?)(?:\s+(\d{1,2}))?\s+(\d{1,4})\s?[.,]\s?(\d{2})\s*(?:€|EUR)?(?:\s+(\d{1,2}))?\s*$/u.exec(brut)
  if (c) {
    const pu = Number(c[4]) * 100 + Number(c[5]), q = [c[1], c[3], c[6]].map(Number).find((x) => x && x * pu === p)
    if (q) return { q, nom: enPropre(`${c[1] && Number(c[1]) !== q ? `${c[1]} ` : ''}${c[2]}${c[3] && Number(c[3]) !== q ? ` ${c[3]}` : ''}`) }
    if (pu === p) return { q: 1, nom: enPropre([c[1], c[2], c[3]].filter(Boolean).join(' ')) }
  }
  const a = /^\s*(\d{1,2})\s?[xX*×]\s+(\p{L}.*)$/u.exec(brut) ?? /^\s*(\d{1,2})[xX×]\s?(\p{L}{3}.*)$/u.exec(brut)
  if (a) return { q: Number(a[1]), nom: enPropre(a[2]) }
  const z = /^(.*\p{L}.*?)(?:\s{2,}(?:[xX*×]\s?(\d{1,2})|(\d{1,2})\s?[xX×])|\s+QT[EÉ]\.?\s*:?\s*(\d{1,2}))\s*$/u.exec(brut)
  return z ? { q: Number(z[2] ?? z[3] ?? z[4]), nom: enPropre(z[1]) } : null
}
/** Au café, au restaurant : « 2 CAFE 4,00 », « 1 TARTE 6,50 ». Si presque tout commence par un nombre, c'est la quantité. */
function compterEnTete(l: ArticleTicket[]) {
  const vus = l.map((a) => /^(\d{1,2})\s+(?!(?:KG|G|L|CL|ML|EUROS?)\b)(\p{L}{2}.*)$/iu.exec(a.n))
  if (vus.filter(Boolean).length < 2 || vus.filter(Boolean).length < l.length * 0.7) return
  vus.forEach((m, i) => { if (m && !l[i].q) { l[i].n = m[2]; if (Number(m[1]) > 1) l[i].q = Number(m[1]) } })
}
/** Passé deux fois en caisse, au même prix : une seule ligne, « ×2 ». */
function ensemble(l: readonly ArticleTicket[]): ArticleTicket[] {
  const r: ArticleTicket[] = []
  for (const a of l) {
    const deja = r.find((x) => plat(x.n) === plat(a.n) && x.p * (a.q ?? 1) === a.p * (x.q ?? 1))
    if (deja) { deja.p += a.p; deja.q = (deja.q ?? 1) + (a.q ?? 1) } else r.push({ ...a })
  }
  return r.map((a) => (a.q && a.q > 99 ? { n: a.n, p: a.p } : a))
}

export function lireTicket(morceaux: readonly Morceau[] | readonly string[], aujourdhui: string): TicketLu {
  const lignes = typeof morceaux[0] === 'string' ? (morceaux as readonly string[]).slice() : enLignes(morceaux as readonly Morceau[])
  const L = lignes.map(plat)
  // le total : la ligne qui le dit ; son montant est parfois sur la ligne d'après
  const dits: { i: number; c: number; fort: boolean }[] = []
  L.forEach((l, i) => {
    if (!TOTAL.test(l) || PAS_TOTAL.test(l.replace(/T\.?T\.?C/g, ''))) return
    const c = dernier(l) ?? (L[i + 1] && !/[A-Z]{3}/.test(L[i + 1]) ? dernier(L[i + 1]) : null)
    if (c && c > 0) dits.push({ i, c, fort: /T[O0]TA|PAYER/.test(l) })
  })
  const payes = L.flatMap((l, i) => (PAYE.test(l) && !PAS_TOTAL.test(l) ? montants(l).slice(-1).map((c) => ({ i, c })) : []))
  // les articles : ce qui a un prix, avant le total
  const fin = dits.length ? Math.min(...dits.map((d) => d.i)) : payes[0]?.i ?? L.length
  const articles: ArticleTicket[] = []
  let remises = 0, sansPrix = '', /** la ligne du dernier article */ vue = -9
  /** « 2 x 1,25 » écrit avant l'article qu'il compte */
  let annonce: Fois | null = null
  const flous: ArticleTicket[] = []
  const noter = (i: number, n: string, p: number, q = 1) => { articles.push({ n: n.slice(0, 60), p, ...(q > 1 ? { q } : {}) }); vue = i; sansPrix = ''; annonce = null }
  for (let i = 0; i < fin; i++) {
    const l = L[i], p = dernier(l)
    if (REMISE.test(l)) { if (p) remises -= Math.abs(p); continue }
    const f = fois(lignes[i]), reste = f ? enPropre(f.reste) : ''
    // une ligne qui ne dit que la quantité, « 2 x 1,25   2,50 »
    if (f && !aDesLettres(reste)) {
      const tout = f.total ?? f.q * f.pu, haut = articles[articles.length - 1], bas = lignes[i + 1] ?? ''
      if (vue === i - 1 && !haut.q && haut.p === f.q * f.pu) { if (f.q > 1) haut.q = f.q }                       // le total est déjà sur l'article du dessus
      else if (f.total === null && i + 1 < fin && dernier(plat(bas)) === tout && aDesLettres(enPropre(sansPrixAuBout(bas)))) annonce = f // il compte celui du dessous
      else if (sansPrix) noter(i, sansPrix, tout, f.q)
      else if (vue === i - 1 && !haut.q && haut.p === f.pu && f.total === f.q * f.pu) { haut.p = tout; if (f.q > 1) haut.q = f.q } // le dessus disait le prix d'un seul
      else annonce = f
      continue
    }
    // un poids, « 0,842 kg x 1,99 €/kg   1,68 » : le prix de l'article écrit au-dessus
    if (/^\s*\d+(?:[.,]\d+)?\s*(?:KG|G)?\s*[X*×]\s*\d+\s?[.,]\s?\d{2}/.test(l)) {
      const ligne = montants(l)
      if (sansPrix && ligne.length > 1) noter(i, sansPrix, ligne[ligne.length - 1])
      sansPrix = ''
      continue
    }
    if (PAS_ARTICLE.test(l)) { sansPrix = ''; continue }
    // sur la même ligne, « FROMAGE RAPE  2 x 2,00  4,00 » : le compte doit tomber juste (« EAU 6X1,50L » n'en est pas six)
    if (f && f.total !== null && (f.total === f.q * f.pu || (f.large && f.total < f.q * f.pu && f.total > f.q * f.pu * 0.4))) { noter(i, reste, f.total, f.q); continue }
    // « FROMAGE RAPE  2x  4,00 » : 4 € l'un, ou les deux ? Le total du ticket le dira
    if (f && f.total === null) { noter(i, reste, f.pu, f.q); if (f.q > 1) flous.push(articles[articles.length - 1]); continue }
    const brut = sansPrixAuBout(lignes[i]).replace(/\s{2,}[A-E]\s*$/, ''), nom = enPropre(brut), lettres = aDesLettres(nom)
    if (p === null) { if (annonce?.total && lettres) noter(i, nom, annonce.total, annonce.q); else sansPrix = lettres && i > 1 ? nom : ''; continue }
    if (!lettres) { if (sansPrix && p > 0) noter(i, sansPrix, p); sansPrix = ''; continue }
    if (p > 0) {
      const c = enColonnes(brut, p) ?? { nom, q: annonce && annonce.q * annonce.pu === p ? annonce.q : 1 }
      noter(i, c.nom, p, c.q)
    } else { remises += p; sansPrix = '' }
  }
  compterEnTete(articles)
  if (flous.length) {
    const s = articles.reduce((x, a) => x + a.p, 0) + remises, plus = flous.reduce((x, a) => x + a.p * ((a.q ?? 1) - 1), 0), connus = [...dits, ...payes].map((d) => d.c)
    if (!connus.includes(s) && (connus.includes(s + plus) || (!connus.length && plus > 0))) for (const a of flous) a.p *= a.q ?? 1
  }
  const somme = articles.reduce((s, a) => s + a.p, 0) + remises
  // plusieurs lignes le disent (« TOTAL », « NET À PAYER ») : celui que la carte ou la somme confirme, sinon le premier
  // (payé en deux fois : des titres-restaurant, puis la carte)
  const paye = (c: number) => payes.some((p) => p.c === c) || (payes.length > 1 && payes.reduce((s, p) => s + p.c, 0) === c)
  const confirme = (c: number) => paye(c) || (articles.length > 0 && somme === c) || dits.filter((d) => d.c === c).length > 1
  const choisi = dits.find((d) => d.fort && paye(d.c)) ?? dits.find((d) => d.fort && confirme(d.c)) ?? dits.find((d) => confirme(d.c)) ?? dits.find((d) => d.fort) ?? dits[0]
  // aucune ligne « total » lisible : ce que la carte a payé le dit aussi (pas les espèces : c'est ce qu'on a donné)
  const carte = payes.filter((p) => !/ESPECE|CHEQUE/.test(L[p.i]))
  const total = choisi?.c ?? (articles.length > 0 && payes.some((p) => p.c === somme) ? somme : carte.length === 1 && carte[0].c > 0 ? carte[0].c : null)
  const { ou, poste } = magasin(lignes)
  const p: Poste = poste ?? (articles.length >= 4 ? 'courses' : 'autres')
  // en pharmacie, le montant suffit : ce qu'on y a pris ne regarde personne
  return { ou, jour: jourLu(L, aujourdhui), total, sur: total !== null && (choisi ? confirme(total) : somme === total), poste: p, articles: p === 'sante' ? [] : ensemble(articles).slice(0, 200) }
}
