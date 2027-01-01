// Lire un ticket de caisse (Elisa, 26 déc.). L'iPhone donne les mots et leur place (NidooPlugin.swift, ticketScanner et
// ticketLire) ; ici, on retrouve le magasin, le jour, le total et les articles. Rien ne part ailleurs. Un total n'est jamais
// deviné : sans une ligne qui le dit, il reste à écrire ; et s'il n'est confirmé par rien d'autre, on demande de le vérifier.
import { codeDePaiement, paiementSansJustificatif } from './paiementCode'
import type { ArticleTicket, Poste } from './budget'
import { bouts, cleDe, enClair, papierDe, plat, pourQuoi, quiEnvoie, SUITE, type Bout, type Cle, type Papier } from './facture'
import { DEVISES } from './devises'
import { deviseDuLieu } from './ticketPays'
import { affiner } from './postes'
import { deviseDu, enMotsDeCaisse, moisDe, montantsEntiers, type LangueTicket } from './ticketLangues'

/** Un morceau de texte : `x`, `y` (son milieu), `h` sa hauteur, en points ; `a` : sa pente (une photo prise de travers). */
export type Morceau = { t: string; x: number; y: number; w: number; h: number; a?: number; page?: number; /** le vrai texte d'un PDF : pas un chiffre à confondre */ vrai?: boolean }
export type TicketLu = { ou: string; jour: string | null; total: number | null; /** confirmé par une deuxième ligne, ou par la somme */ sur: boolean; poste: Poste; articles: ArticleTicket[]; /** un avoir a un total négatif : il se retire du budget */ papier: Papier; /** la monnaie écrite dessus ; null : rien ne la dit */ devise: string | null }

const milieu = (l: number[]) => [...l].sort((a, b) => a - b)[Math.floor(l.length / 2)] ?? 0

/** Une photo prise de travers : la pente qui remet le plus de morceaux face à face, « TOTAL » et son montant (Elisa, 27 déc., « pas très
 *  bien lisibles »). L'iPhone dit rarement celle d'un mot ; et de biais, le haut et le bas de la feuille n'ont pas la même. */
function redresser(l: readonly Morceau[], haut: number): (m: Morceau) => number {
  if (l.length < 2 || l.every((m) => m.vrai)) return (m) => m.y
  // (ce qu'il en dit est parfois faux, sur un papier qui gondole : la plus petite pente a la même chance que la sienne)
  const dites = l.filter((m) => m.w > m.h * 3 && Math.abs(m.a ?? 0) > 0.003).map((m) => m.a!), dite = dites.length > 2 ? milieu(dites) : 0
  const de = Math.min(-0.07, dite - 0.024), a = Math.max(0.07, dite + 0.024), large = Math.max(-de, a)
  const ys = l.map((m) => m.y), bas = Math.min(...ys), etendue = Math.max(...ys) - bas || 1, P = l.map((m) => ({ x: m.x + m.w / 2, y: m.y, k: (m.y - bas) / etendue - 0.5, d: m.x, f: m.x + m.w }))
  const paires = P.flatMap((p, i) => P.slice(i + 1).filter((q) => (p.f <= q.d + haut || q.f <= p.d + haut) && Math.abs(p.y - q.y) < haut + Math.abs(p.x - q.x) * large).map((q) => [p, q] as const))
  if (!paires.length) return (m) => m.y - (m.x + m.w / 2) * dite
  let mieux = -1, pente = dite, tour = 0
  for (let s = de; s <= a + 1e-9; s += 0.002) for (let t = -0.024; t <= 0.0241; t += 0.006) {
    let n = 0
    for (const [p, q] of paires) { const e = Math.abs(p.y - p.x * (s + t * p.k) - q.y + q.x * (s + t * q.k)) / haut; if (e < 0.4) n += 1 - e / 0.4 }
    n *= 1 - 3 * Math.min(Math.abs(s), Math.abs(s - dite) + 0.012) - 2 * Math.abs(t)
    if (n > mieux + 1e-9) { mieux = n; pente = s; tour = t }
  }
  return (m) => m.y - (m.x + m.w / 2) * (pente + tour * ((m.y - bas) / etendue - 0.5))
}

/** Les morceaux remis en lignes, de haut en bas et de gauche à droite. */
export function enLignes(morceaux: readonly Morceau[]): string[] {
  const lignes: string[] = []
  let debutPage = 0
  for (const page of [...new Set(morceaux.map((m) => m.page ?? 0))].sort((a, b) => a - b)) {
    const l = morceaux.filter((m) => (m.page ?? 0) === page && m.t.trim())
    const haut = milieu(l.map((m) => m.h)) || 1, droit = redresser(l, haut)
    const droits = l.map((m) => ({ ...m, y: droit(m) })).sort((a, b) => a.y - b.y)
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

const PRIX = /(-\s?)?(\d{1,3}(?:[ .,']\d{3})+|\d{1,5})\s?[.,]\s?(\d{2})(?!\d)\s?(-)?/g
const MONNAIE = String.raw`(?:R\s?\$|[€£$¥￥円₫]|EUR|GBP|USD|BRL|CHF|JPY|XOF|XAF|XPF|F\.?\s{0,3}CFA|FCFA|CFA|F\.? ?CFP|CFP|VND|MGA|GNF|CLP|COP)`, MOINS_AVANT = new RegExp(String.raw`[-−–]\s?${MONNAIE}\s?(?=\d)`, 'g'), ENTRE_PARENTHESES = /\((\d+[.,]\d{2})\)/g
/** Tous les montants d'une ligne, en centimes. */
function montants(t: string): number[] {
  // (une date, une heure, un poids, « 1,50L » ou un taux ne sont pas des prix)
  const l = t.replace(/\d{1,2}[./-]\d{1,2}[./-]\d{2,4}/g, ' ').replace(/\d+[.,]\d+\s?%/g, ' ').replace(/\d+[.,]\d{3}\s?KG/gi, ' ').replace(/\d+[.,]\d{1,3}(?:L|CL|ML|KG|G)\b/gi, ' ').replace(MOINS_AVANT, '-').replace(ENTRE_PARENTHESES, '-$1')
  return [...l.matchAll(PRIX)].map((m) => (m[1] || m[4] ? -1 : 1) * (Number(m[2].replace(/[ .,']/g, '')) * 100 + Number(m[3])))
}
/** « 1 126 € » : un avis d'impôt ne compte pas les centimes. */
const rond = (t: string) => { const m = /(?:^|\s)(\d{1,3}(?: \d{3})*)\s?€\s*$/.exec(t); return m ? Number(m[1].replace(/ /g, '')) * 100 : null }
const dernier = (t: string) => montants(t).slice(-1)[0] ?? null

// (« TOTAL » lu « T0TAL » ou « TOTAI »)
/** Sur une facture seulement : « Reste dû », « Solde à payer », « Montant de votre impôt ». */
const RESTE = /\b(?:RESTE|SOLDE|NET|MONTANT|SOMME) (?:DUE?|A (?!PAYER)[A-Z]+(?: CHARGE)?|RESTANT)\b|AMOUNT DUE|\bA (?:VOTRE )?CHARGE\b|\bA REGLER\b(?! AVANT| SUR PLACE)|\bT[O0]TA[L1I] (?:DU\b|PRELEVE)/
/** « Facture d'acompte » : c'est lui qu'on paie maintenant, pas le séjour entier. */
const ACOMPTE = /\bACOMPTE (?:DE \d+ ?% ?)?(?:A (?:VERSER|PAYER|REGLER)|DEMANDE)\b|MONTANT DE L'ACOMPTE/
const TOTAL = /\bT[O0]TA[L1I]\b|NET A PAYER|\bA PAYER\b|MONTANT (?:DU|TTC|TOTAL|REEL|EUR)|\bM[O0]NTANT\b/
const PAS_TOTAL = /S[O0]US.?T[O0]TA|T[O0]TA[L1I]\s*(?:TVA|H\.?T\b|T\.V\.A|REMISE|ECONOM|AVANTAGE|ARTICLE|POINT|FIDEL|CAGNOT|PROMO|ELIGIBLE|TITRE)|\bH\.?T\b|TVA|ECONOM|REMISE|AVANTAGE|CAGNOT|RENDU|FIDEL|POINTS?\b|TAUX|SUR PLACE/
/** « Cotisation annuelle TTC 214,56 € » : taxes comprises, c'est ce qu'on paie, même si le mot total n'y est pas. */
const COMPRIS = /\bT\.?T\.?C\b/, PAS_COMPRIS = /PRIX|\bP\.? ?U\b|\bDONT\b|\bA PARTIR\b/
const PAYE = /\bC\.?B\.?\b|CARTE (?:BANC|BLEUE|EMV|CREDIT)|VISA|MASTERCARD|ESPECES?|CHEQUE|PAIEMENT|REGLEMENT|SANS CONTACT|TITRES?.?REST|TICKET.?RESTAU|^\s*CARTE\s+-?\d|REGLE (?:CE JOUR|PAR)|PAID BY/
const PAS_ARTICLE = /HTTPS?:\/\/|\bWWW\.|T[O0]TA|TVA|T\.V\.A|\bCB\b|CARTE|VISA|MASTERCARD|ESPECE|RENDU|MONNAIE|PAYER|MONTANT|SIRET|SIREN|\bTEL\b|CLIENT|FIDEL|CAISS|TICKET|TRANSACTION|AUTORIS|NOMBRE|ARTICLES?\s*:|MERCI|BIENVENUE|DUPLICATA|\bVOLUME\b|\bPOMPE\b|PRIX\/L|^PRIX\b|DEBIT|^DONT\b|ECO.?PART|\bA RENDRE\b|\bEUR\/KG|€\/KG|\bTAUX\b|POINTS?\b|CAGNOT|AVANTAGE/
const REMISE = /REMISE|REDUC|PROMO|\bBON\b|OFFERT|IMMEDIATE/
const PAS_NOM = /\bSPECIMEN\b|\bFICTI(?:F|VE)\b|CARTE BANC|CARTE BLEUE|SANS CONTACT|\bEMV\b|COMMERCANT|\b\d{5}\b|\bZAC?\b|CENTRE COM|C\.?CIAL|\bTEL|SIRET|SIREN|\bTVA\b|\bAPE\b|\bNAF\b|WWW|HTTP|\.FR\b|\.COM\b|BIENVENU|\bMERCI\b|BONJOUR|TICKET|FACTURE|DUPLICATA|CAISS|HORAIRE|OUVERT|LUNDI|\bDU \d|CLIENT|VENDEUR|\bTABLE (?:N|\d)|^TABLE$|COUVERT|CAPITAL|\bRCS\b|\bSAS\b|\bSARL\b|DATE|HEURE|SERVI(?!CES?\b)|^SERVICE\b|SERVICE CLIENT|^RECU\b|^RECEIPT\b|^JUSTIF|^VOTRE\b|RETOUR|^EXPLOIT|^(?:MME|MLLE|MR|MONSIEUR|MADAME)\b/

/** Une adresse : « 4 PLACE DU DONJON », « ROUTE DE CHARTRES » ; mais « CAFE DE LA PLACE » est un nom. */
const ADRESSE = /^\W*(?:RUE|AVENUE|AV|BOULEVARD|BD|PLACE|ROUTE|CHEMIN|IMPASSE|QUAI)\b|(?=.*\d).*\b(?:RUE|AVENUE|AV|BOULEVARD|BD|PLACE|ROUTE|CHEMIN|IMPASSE)\b/
/** Un jour écrit pour autre chose : payer avant, être prélevé, la période, une naissance. */
const AUTRE_JOUR = /ECHEANCE|AVANT LE|AU PLUS TARD|A (?:REGLER|PAYER|VERSER) (?:LE|AVANT)|PRELEV|PROCHAIN|PERIODE|\bNEE? LE\b|CONSOMMATION DU|VALABLE|\bARRIV|\bDEPART\b|ACOMPTE|SOLDE|SEANCE DU|JUSQU'AU|ORIGINE|PRET LE|RETRAIT/
const MOIS = ['JAN', 'FEV', 'MAR', 'AVR', 'MAI', 'JUIN', 'JUIL', 'AOU', 'SEP', 'OCT', 'NOV', 'DEC']
/** « 2826 » : une année où un seul chiffre s'est mal lu est celle-ci, ou la précédente. */
const annees = (t: string, auj: string): number[] => {
  if (t.length < 4 || (/^(?:19|20)\d{2}$/.test(t) && +t <= Number(auj.slice(0, 4)) + 1)) return [+t]
  const a = Number(auj.slice(0, 4))
  return [a, a - 1].filter((y) => [...String(y)].filter((c, i) => c !== t[i]).length === 1).slice(0, 1)
}
/** Le jour écrit sur le justificatif. Un texte PDF exact ne doit jamais être corrigé comme une photo floue. */
function jourLu(lignes: readonly string[], aujourdhui: string, la: LangueTicket = 'fr', etats = false, anglais = false, vrai = false, facture = false): string | null {
  const trouves: { j: string; heure: boolean; bon: boolean; autre: boolean }[] = []
  const poser = (a: number, m: number, j: number, l: string, relu = false) => {
    if (a < 100) a += 2000
    if (a < 1900 || a > Number(aujourdhui.slice(0, 4)) + 1) return
    const d = new Date(Date.UTC(a, m - 1, j, 12))
    if (d.getUTCMonth() !== m - 1 || d.getUTCDate() !== j) return
    const iso = d.toISOString().slice(0, 10), ecart = (Date.parse(`${aujourdhui}T12:00Z`) - d.getTime()) / 864e5
    // (« 22/12/25 », lu il y a un an et cinq jours : le 6 s'est lu 5)
    if (!vrai && !facture && ecart > 330 && a === Number(aujourdhui.slice(0, 4)) - 1 && !relu) { const n = trouves.length; poser(a + 1, m, j, l, true); if (trouves.length > n) return }
    if (vrai || facture ? ecart >= 0 : relu ? ecart >= 0 && ecart <= 45 : ecart >= -1) trouves.push({ j: iso > aujourdhui ? aujourdhui : iso, heure: /\d{1,2}\s?[:H]\s?\d{2}/.test(l), bon: /FACTURE|INVOICE|\bEMIS|\bDATE\b/.test(l), autre: AUTRE_JOUR.test(l) })
  }
  for (const brut of lignes) {
    // (« 84.11.2826 », « 82/12/26 » : le zéro barré d'un jour se lit 8, et aucun mois n'a 84 jours)
    const l = vrai ? brut : brut.replace(/(^|[^\d.,/-])8(\d\s?[./-]\s?[01]\d\s?[./-]\s?(?:\d{4}|\d{2})(?!\d))/g, '$10$2')
    for (const m of l.matchAll(/\b((?:19|20)\d{2})-(\d{2})-(\d{2})\b/g)) poser(+m[1], +m[2], +m[3], l)
    for (const m of l.matchAll(/(?:^|\D)([0-3]?\d)\s?[./–-]{1,2}\s?([0-3]?\d)\s?[./–-]{1,2}\s?(\d{4}|\d{2})(?!\d)/g)) for (const a of vrai ? [+m[3]] : annees(m[3], aujourdhui)) {
      // (« 12/19/2026 » à New York ; « 12/05/2026 » : le 5 décembre là-bas, le 12 mai à Londres. Sans rien qui le dise, le plus proche d'aujourd'hui)
      if (la === 'en' && +m[1] <= 12) {
        const n = trouves.length
        if (etats || +m[2] > 12) poser(a, +m[1], +m[2], l)
        else if (!anglais) { poser(a, +m[1], +m[2], l); poser(a, +m[2], +m[1], l); const deux = trouves.splice(n).sort((x, y) => y.j.localeCompare(x.j)); if (deux[0]) trouves.push(deux[0]) }
        if (trouves.length > n) continue
      }
      // (« 30/1/2026 », il y a onze mois : un des deux 1 de novembre ne s'est pas lu)
      const n = trouves.length
      if (!vrai && !facture && m[2] === '1' && a % 100 === Number(aujourdhui.slice(2, 4)) && Number(aujourdhui.slice(5, 7)) > 7) poser(a, 11, +m[1], l, true)
      if (trouves.length === n) poser(a, +m[2], +m[1], l)
    }
    // (« December 8, 2026 »)
    for (const m of l.matchAll(/\b(JANUARY|FEBRUARY|MARCH|APRIL|MAY|JUNE|JULY|AUGUST|SEPTEMBER|OCTOBER|NOVEMBER|DECEMBER|JAN|FEB|MAR|APR|JUN|JUL|AUG|SEPT?|OCT|NOV|DEC)\.? (\d{1,2}),? (20\d{2})\b/g)) poser(+m[3], 'JANFEBMARAPRMAYJUNJULAUGSEPOCTNOVDEC'.indexOf(m[1].slice(0, 3)) / 3 + 1, +m[2], l)
    // (« 22 de diciembre de 2026 », « 22. Dezember 2026 », « 1st December 2026 »)
    if (la !== 'fr') { const M = moisDe(la); for (const m of l.matchAll(/\b([0-3]?\d)(?:(?:ST|ND|RD|TH|\.|º|°|O)\s*|\s+)(?:DE\s+|DI\s+)?([A-Z]{3})[A-Z]*\.?,?\s+(?:DE\s+|DEL\s+)?(\d{4}|\d{2})\b/g)) if (M.includes(m[2])) for (const a of vrai ? [+m[3]] : annees(m[3], aujourdhui)) poser(a, M.indexOf(m[2]) + 1, +m[1], l) }
    for (const m of l.matchAll(/\b([0-3]?\d)(?:ER)?\s+(JAN|FEV|MAR|AVR|MAI|JUIN|JUIL|AOU|SEP|OCT|NOV|DEC)[A-Z]*\.?\s+(20\d{2}|\d{2})\b/g)) poser(+m[3], MOIS.indexOf(m[2]) + 1, +m[1], l)
  }
  const l = trouves.filter((t) => !t.autre)
  return (l.find((t) => t.heure) ?? l.find((t) => t.bon) ?? l[0])?.j ?? null
}

/** Les enseignes qu'on reconnaît même mal imprimées, et ce qu'on y achète. */
const ENSEIGNES: [RegExp, string, Poste][] = [
  [/CARREFOUR/, 'Carrefour', 'courses'], [/LECLERC/, 'Leclerc', 'courses'], [/AUCHAN/, 'Auchan', 'courses'], [/INTERMARCHE/, 'Intermarché', 'courses'], [/\bLIDL\b/, 'Lidl', 'courses'], [/\bALDI\b/, 'Aldi', 'courses'],
  [/MONOPRIX/, 'Monoprix', 'courses'], [/FRANPRIX/, 'Franprix', 'courses'], [/CASINO (?:SUPER|SHOP|MARCHE)|SUPER CASINO|PETIT CASINO/, 'Casino', 'courses'], [/\b(?:SUPER|HYPER|MARCHE) U\b|\bU EXPRESS\b/, 'Super U', 'courses'], [/\bPICARD\b/, 'Picard', 'courses'], [/BIOCOOP/, 'Biocoop', 'courses'], [/GRAND FRAIS/, 'Grand Frais', 'courses'], [/NATURALIA/, 'Naturalia', 'courses'],
  [/DECATHLON/, 'Decathlon', 'autres'], [/\bACTION\b/, 'Action', 'autres'], [/\bIKEA\b/, 'Ikea', 'logement'], [/LEROY.?MERLIN/, 'Leroy Merlin', 'logement'], [/CASTORAMA/, 'Castorama', 'logement'], [/TOTAL ?ENERGIES/, 'TotalEnergies', 'transports'], [/\bSNCF\b/, 'SNCF', 'transports'],
]
const GENRES: [RegExp, Poste][] = [
  [/PHARMACI|PARAPHARM|OPTI(?:C|QUE)|DENTAIRE|LABORATOIRE|MEDECIN|PSYCHOMOT|ORTHOPHON/, 'sante'],
  [/\bSTATION|CARBURANT|ESSENCE|GAZOLE|SP9[58]|PARKING|\bPEAGE|AUTOROUTE|GARAGE|\bPNEUS?\b|\bRATP\b|\bTAXI\b|\bTRANSPORTS?\b|\bTRAMWAY\b|\bMETRO\b|\bBUS\b/, 'transports'],
  [/RESTAU(?!RATION SCOL)|BRASSERIE|PIZZ|CAFE|\bBAR\b|SUSHI|BURGER|CREPERIE|CINEMA|THEATRE|MUSEE|PATINOIRE|PISCINE|BOWLING|\bZOO\b|\bPARC\b|TRAITEUR|COUVERTS?\b/, 'sorties'],
  [/JOUET|PUERICULT|\bENFANTS?\b|\bBEBES?\b|\bECOLE\b|SCOLAIRE|CANTINE|CRECHE|PERISCO|LIBRAIRIE|PAPETERIE/, 'enfants'],
  [/FLEURISTE|BIJOU|PARFUMERIE/, 'cadeaux'],
  [/BRICOL|MEUBLE|ELECTRICITE|QUINCAILL|\bDECO(?:RATION)?\b|\bLINGE\b|LITERIE|LUMINAIRE|ELECTROMENAGER|JARDINERIE|PEPINIERE|DROGUERIE/, 'logement'],
  [/BOULANG|PATISS|FOURNIL|FRUITS|LEGUMES|BOUCHER|POISSONN|FROMAGER|PRIMEUR|EPICERIE|SUPERMARCHE|MARCHE|PANIER|ALIMENTATION|CAVE/, 'courses'],
]
const PETITS = new Set(['DE', 'DU', 'DES', 'LA', 'LE', 'LES', 'ET', 'AU', 'AUX', 'EN', 'A', 'DEL', 'EL', 'LOS', 'LAS', 'Y', 'DO', 'DA', 'DOS', 'DAS', 'E', 'DI', 'DELLA', 'DEI', 'IL', 'OF', 'AND', 'THE', 'UND', 'AM', 'ZUM', 'ZUR', 'VON'])
const enNom = (t: string) => t.split(/\s+/).map((m, i) => (i && PETITS.has(plat(m)) ? m.toLowerCase() : m.charAt(0).toUpperCase() + m.slice(1).toLowerCase())).join(' ')
  .replace(/(^|\s)([LD])['’](\p{L})/giu, (_, a: string, l: string, x: string) => `${a}${a ? l.toLowerCase() : l.toUpperCase()}’${x.toUpperCase()}`)

/** Un genre de magasin, ou une ville : pas encore un nom. */
const VAGUE = /^(?:(?:BOUCHERIE|CHARCUTERIE|TRAITEUR|BOULANGERIE|PATISSERIE|EPICERIE|FROMAGERIE|PRIMEURS?|POISSONNERIE|FLEURISTE|COIFFURE|RESTAURANT|BRASSERIE|CAFE|BAR|TABAC|PRESSE|LIBRAIRIE|PAPETERIE|ET|&|-|,|\s)+|(?:VILLE|COMMUNE|MAIRIE) (?:DE |D').*)$/
/** Ce qu'on ne trouve qu'à table. */
const A_TABLE = /\bMENU\b|PLATS? DU JOUR|\bFORMULE\b|COUVERTS?\b|POURBOIRE|A EMPORTER|SUR PLACE\b/
function magasin(lignes: readonly string[], gros: (i: number) => number, cle: Cle): { ou: string; poste: Poste | null } {
  // (« Sushi Kaze · 20 déc. 2026 à 20:12 » : le nom est devant le point ; « Merci pour ta commande, » puis « Inès » n'en est pas un)
  // (et un « O » lu zéro : « LID00 », « Co0p »)
  const dites = lignes.map((l, i) => (/[,;:]$/.test(lignes[i - 1] ?? '') ? '' : l.split(/\s?[·•|]\s?(?=\S{1,3}\s|\d)/)[0].replace(/\p{L}{2}[\p{L}0]*0[\p{L}0]*/gu, (m) => m.replace(/0/g, 'O'))))
  // (l'en-tête, sans ce qu'on a acheté : du café en grains n'est pas un café, un titre-restaurant n'est pas un restaurant)
  const P = lignes.map((l) => cle(l).replace(/(?:TITRES?|TICKETS?|CARTE).{0,3}RESTAU[A-Z]*/g, ' ')), nus = P.map((l) => (montants(l).length ? '' : l))
  const haut = dites.slice(0, 9).map(plat), dit = dites.slice(0, 9).map(cle), tete = nus.slice(0, 9).filter((l) => !ADRESSE.test(l)), tout = P.join('\n')
  for (const [r, nom, poste] of ENSEIGNES) if (haut.some((l) => r.test(l))) return { ou: nom, poste }
  const genre = GENRES.find(([r]) => tete.some((l) => r.test(l)))?.[1] ?? GENRES.slice(0, 2).find(([r]) => r.test(tout))?.[1] ?? (GENRES[2][0].test(nus.join('\n')) || A_TABLE.test(tout) ? 'sorties' : null)
  const nom = (l: string) => (l.match(/[A-Z]/g) ?? []).length >= 3 && !montants(l).length && !/\d{3}/.test(l) && (l.match(/[A-Z ]/g) ?? []).length >= l.length * 0.7
  const bon = (l: string, k: number) => nom(l) && !PAS_NOM.test(dit[k]) && !ADRESSE.test(dit[k])
  let i = haut.findIndex(bon)
  // « VILLE DE SAINT-MICHEL » puis « PISCINE LES DAUPHINS », « BOUCHERIE CHARCUTERIE » puis « MARTINEAU & FILS » : le nom est en dessous, écrit
  // au moins aussi gros
  const dessous = i < 0 ? -1 : haut.findIndex((l, k) => k > i && k < i + 3 && bon(l, k) && !SUITE.test(l))
  if (dessous > 0 && VAGUE.test(dit[i]) && gros(dessous) >= gros(i) * 1.12) i = dessous
  const suite = i >= 0 && haut[i + 1] && SUITE.test(haut[i + 1]) && !PAS_NOM.test(haut[i + 1]) && !/\d/.test(haut[i + 1]) ? ` ${lignes[i + 1].trim()}` : ''
  return { ou: i < 0 ? '' : enNom((dites[i] + suite).replace(/[*_=#|~<>]+/g, ' ').replace(/\s+/g, ' ').trim()).slice(0, 60), poste: genre }
}

/** Ce qu'on écrit à la main : « Loyer », « Cantine de Tom », « Leclerc essence ». Rien de reconnu : null, et c'est « Autres »
 *  (surtout pas « Courses » : son total deviendrait faux). */
const DITS: [RegExp, Poste][] = [
  [/ESSENCE|GASOIL|GAZOLE|DIESEL|CARBURANT|\bPLEIN\b|\bTRAIN\b|NAVIGO|METRO|\bBUS\b|VOITURE|PNEU|VIDANGE|\bUBER\b(?!.?EAT)|BLABLACAR|\bVELO\b|TROTTINETTE/, 'transports'],
  [/LOYER|\bEDF\b|ENGIE|ELECTRICITE|\bGAZ\b|\bEAU\b|INTERNET|\bBOX\b|HABITATION|CHARGES|CREDIT IMMO|TAXE FONCIERE|MENAGE|PLOMB|CHAUFFAG|CHAUDIERE|SERRUR|ELECTRICIEN|RAMONAGE|TRAVAUX|JARDIN(?!.?D.ENFANT)|MEUBLES?\b|CANAPE|MATELAS|DEMENAG/, 'logement'],
  [/CANTINE|CRECHE|NOUNOU|BABY.?SIT|PERISCO|ECOLE|COLLEGE|LYCEE|JUDO|DANSE|\bFOOT|SCOLAIRE|COUCHES|CENTRE AERE|COLONIE/, 'enfants'],
  [/CADEAU|ANNIVERSAIRE|\bNOEL\b|\bFLEURS\b|BOUQUET/, 'cadeaux'],
  [/VACANCES|HOTEL|SPECTACLE|CONCERT|WEEK.?END|\bAVION\b|CINE\b|\bRESTO|MC ?DO|\bKFC\b|\bQUICK\b|KEBAB|UBER.?EAT|DELIVEROO|AIRBNB/, 'sorties'],
  [/DENTISTE|DOCTEUR|KINE|ORTHO|LUNETTES|MUTUELLE/, 'sante'],
  [/\bCOURSES\b|\bDRIVE\b/, 'courses'],
]
export function posteDit(ou: string): Poste | null {
  const l = plat(ou), dire = (x: string) => affiner(DITS.find(([r]) => r.test(x))?.[1] ?? ENSEIGNES.find(([r]) => r.test(x))?.[2] ?? GENRES.find(([r]) => r.test(x))?.[1] ?? null, x, x)
  // (« Miete », « Rent », « Alquiler » : dans sa langue, si le français ne dit rien)
  return dire(l) ?? (['en', 'es', 'pt', 'it', 'de'] as const).map((x) => dire(enMotsDeCaisse(l, x))).find(Boolean) ?? null
}

// ───── Combien on en a pris (Elisa, 26 déc. : « il y a le x2, il a acheté 2 sachets de fromage râpé ») ─────
/** `pu` : le prix d'un seul ; `total` : ce que la ligne dit des deux, s'il y est ; `reste` : ce qu'elle dit d'autre */
type Fois = { q: number; pu: number; total: number | null; reste: string; /** écrit avec de l'air, « 2 x 2,00 » : ce n'est pas un format (« 6X1,50 ») */ large: boolean }
const UN_PRIX = String.raw`(\d{1,4})\s?[.,]\s?(\d{2})(?!\d)(?!\s?(?:L|CL|ML|KG|G)\b)\s*(?:€|EUR\b)?`, PIECES = String.raw`(?:PIECES?|PCES?|PCS?|UN|ST|U|JOURNEES?|JOURS?|REPAS|HEURES?|NUITS?|SEANCES?|MOIS)?`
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
const sansPrixAuBout = (l: string) => l.replace(new RegExp(String.raw`\s{0,3}-?\s?(?:${MONNAIE})?\s?(?:\d{1,3}(?:[ .,']\d{3})+|\d{1,5})\s?[.,]\s?\d{2}\s?-?\s*(?:${MONNAIE})?(?:\s*[A-E]|\s+[A-Z]|\s*T?\d{1,2})?\s*\*?$`, 'i'), '')
const enPropre = (l: string) => l.replace(/^[\s*>#+=-]+|[\s*.:=€£$]+$/g, '').replace(/\s+/g, ' ').trim()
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

/** « Accueil régulier 126,00 2,45 € » : les colonnes d'une facture ne sont pas dans le nom ; et « Pour la garde de Zoé Martin » dit qui, pas quoi. */
const sansColonnes = (n: string) => /^(?:pour|client|enfant|[ée]l[èe]ve|famille|patient)\b/i.test(n) ? 'Prestation' : n.replace(/^objet\s*:\s*/i, '').replace(/^\d{1,2}[./]\d{1,2}[./]\d{2,4}\s+/, '').replace(/(?:\s+-?\d+(?:[.,]\d+)?\s*(?:€|EUR|%)?)+$/, '').trim() || n

/** « 20 % », « 19,0% » ; un 28 % est un 20 % dont le zéro est barré. */
const tauxDe = (l: string): number | null => { const m = /(?:^|[^\d.,])(\d{1,2})(?:[.,](\d{1,3}))?\s?%/.exec(l), r = m ? Number(`${m[1]}.${m[2] ?? 0}`) : null; return r !== null && Math.trunc(r) === 28 ? 20 : r }
const TAUX: Record<LangueTicket, number> = { fr: 20, en: 20, es: 21, pt: 23, it: 22, de: 19 }
/** Deux montants qui ne diffèrent que d'un chiffre facile à confondre. */
const PAREILS = /^(?:08|06|17|38|35|56|58|68|89|14)$/
function presque(a: number, b: number): boolean {
  const x = String(a), y = String(b), n = x.length === y.length ? [...x].flatMap((c, i) => (c !== y[i] ? [[c, y[i]].sort().join('')] : [])) : []
  return n.length === 1 && PAREILS.test(n[0])
}
/** « 36,87 » peut être 36,07 : tout ce qu'un montant peut vouloir dire si ses zéros se lisent comme des 8. */
const possibles8 = (n: number) => [...String(n)].reduce<string[]>((l, c, i) => l.flatMap((d) => (c === '8' && i ? [`${d}8`, `${d}0`] : [d + c])), ['']).map(Number)
/** Les factures dont les lignes peuvent aller dans plusieurs catégories. */
const A_REPARTIR: Poste[] = ['enfants', 'bebe', 'ecole', 'courses', 'cadeaux', 'shopping', 'deco', 'jardin', 'hightech', 'loisirs', 'livres', 'sport', 'beaute', 'animaux', 'autres']
export function lireTicket(morceaux: readonly Morceau[] | readonly string[], aujourdhui: string, appli: LangueTicket = 'fr', maison = 'EUR', /** celle qu'on a choisie pour ce ticket */ choisie: string | null = null): TicketLu {
  const brutes = typeof morceaux[0] === 'string' ? (morceaux as readonly string[]) : enLignes(morceaux as readonly Morceau[])
  if (paiementSansJustificatif(brutes)) return { ou: '', jour: null, total: null, sur: false, poste: 'autres', articles: [], papier: 'ticket', devise: null }
  // Un lien ou un QR de paiement au bas d'une vraie facture ne compte ni comme article, ni comme montant.
  const lignes = brutes.filter((l) => !codeDePaiement(l)).map(enClair)
  // (le taux de TVA, au milieu des colonnes, n'aide pas à compter)
  const cle = cleDe(lignes, appli), genre = papierDe(lignes, cle), ecrit = lignes.map(plat).join('\n'), dite = deviseDu(ecrit, maison), lieu = deviseDuLieu(lignes)
  // (« $ » à Mexico est un peso : le même signe, et le pays le précise ; à Londres, « £ » se lit souvent « € »)
  const devise = choisie ?? (dite && lieu && DEVISES[dite]?.s === DEVISES[lieu]?.s ? lieu : dite === 'EUR' && lieu === 'GBP' ? lieu : dite ?? lieu)
  // (« TOTAL  12 500 » : le franc CFA, le yen n'ont pas de centimes)
  lignes.forEach((l, i) => { lignes[i] = montantsEntiers(l, devise ?? maison) })
  if (genre !== 'ticket') lignes.forEach((l, i) => { lignes[i] = l.replace(/(\s{2,})\d{1,2}(?:[.,]\d{1,2})?\s?%(?=\s{2,}\S)/, '') })
  const L = lignes.map(cle), facture = genre !== 'ticket', vrai = typeof morceaux[0] !== 'string' && (morceaux as readonly Morceau[]).every((m) => m.vrai)
  // (« Reste a  payer » : deux mots un peu loin l'un de l'autre restent une phrase)
  const uni = (l: string) => l.replace(/\s+/g, ' ')
  const estTotal = (x: string, l = uni(x)) => (TOTAL.test(l) || (facture && (RESTE.test(l) || ACOMPTE.test(l)))) && !PAS_TOTAL.test(l.replace(/T\.?T\.?C/g, ''))
  // « RETOUR ARTICLE … TOTAL -39,90 » : la caisse rend l'argent
  const avoir = genre === 'avoir' || (!facture && L.some((l) => estTotal(l) && (dernier(l) ?? 0) < 0) && !L.some((l) => estTotal(l) && (dernier(l) ?? 0) > 0)), papier: Papier = avoir ? 'avoir' : genre
  // le total : la ligne qui le dit ; son montant est parfois sur la ligne d'après
  const dits: { i: number; c: number; fort: boolean }[] = []
  let zeroDit = false
  L.forEach((l, i) => {
    const seul = !estTotal(l)
    if (seul && (!COMPRIS.test(l) || PAS_COMPRIS.test(l) || PAS_TOTAL.test(l.replace(/T\.?T\.?C/g, '')) || dernier(l) === null)) return
    // (écrit juste en dessous, ou juste au-dessus en gros : « 39,90 € » puis « TOTAL PRÉLEVÉ »)
    const nu = (x: string | undefined) => (x && !/[A-Z]{3}/.test(x.replace(/\bEUR\b/, '')) ? dernier(x) : null)
    const c = dernier(l) ?? (facture ? rond(l) : null) ?? nu(L[i + 1]) ?? (/[A-Z]/.test(L[i - 2] ?? 'A') && (dernier(L[i - 2] ?? '') !== null || !L[i + 1]) ? nu(L[i - 1]) : null)
    if (c === 0 && !seul) zeroDit = true
    if (c && (avoir || c > 0)) dits.push({ i, c: Math.abs(c), fort: !seul && (/T[O0]TA|PAYER/.test(l) || RESTE.test(uni(l)) || (facture && ACOMPTE.test(uni(l)))) })
  })
  // des titres de colonnes, et les montants en dessous : « TOTAL HT   TVA   TOTAL TTC » puis « 252,15   50,43   302,58 »
  L.forEach((l, i) => {
    const b = bouts(l), k = b.findIndex((x) => /^(?:T[O0]TAL|MONTANT|NET)\s*(?:T\.?T\.?C|A PAYER)\b/.test(x)), sous = montants(L[i + 1] ?? '')
    if (k > 0 && b.length > 2 && !/[A-Z]{3}/.test((L[i + 1] ?? '').replace(/\bEUR\b/g, '')) && !montants(l).length && sous.length >= b.length - k) {
      const d = { i, c: Math.abs(sous[sous.length - (b.length - k)]), fort: true }
      // (sur la même ligne, deux autres font le compte : on en est sûr)
      dits.push(d, ...(sous.some((x, n) => sous.some((y, m) => m > n && x + y === d.c)) ? [d] : []))
    }
  })
  // (« SOLDE 60,26 », à la caisse ; pas celui de la cagnotte)
  if (!facture && !dits.length) L.forEach((l, i) => { const c = /^S[O0]LDE\s+-?\d/.test(l) ? dernier(l) : null; if (c && c > 0) dits.push({ i, c, fort: true }) })
  const payes = L.flatMap((l, i) => (PAYE.test(l) && !PAS_TOTAL.test(l) ? montants(l).slice(-1).filter((c) => c > 0 || avoir).map((c) => ({ i, c: Math.abs(c) })) : []))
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
    if (REMISE.test(l) || (p !== null && p < 0 && !avoir)) { if (p) remises -= Math.abs(p); continue }
    const f = fois(lignes[i]), reste = f ? enPropre(f.reste) : ''
    // une ligne qui ne dit que la quantité, « 2 x 1,25   2,50 »
    if (f && !aDesLettres(reste)) {
      const tout = f.total ?? f.q * f.pu, haut = articles[articles.length - 1], bas = lignes[i + 1] ?? ''
      if (vue === i - 1 && !haut.q && haut.p === f.q * f.pu) { if (f.q > 1) haut.q = f.q }                       // le total est déjà sur l'article du dessus
      else if (f.total === null && i + 1 < fin && dernier(cle(bas)) === tout && aDesLettres(enPropre(sansPrixAuBout(bas)))) annonce = f // il compte celui du dessous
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
  // sur une facture, le hors taxes et la TVA font le total ; et ce qui reste à payer, c'est lui moins l'acompte
  const lus = (r: RegExp, non?: RegExp) => L.flatMap((l) => (r.test(l) && !non?.test(l) ? montants(l).slice(-1).map(Math.abs) : []))
  const hors = lus(/\bH\.?T\b|HORS T|SUBTOTAL|S[O0]US.?T[O0]TA/), taxes = lus(/\bT\.?V\.?A\b|\bVAT\b/, /HORS T|\bH\.?T\b/), avance = lus(/ACOMPTE(?! A )|ARRHES|DEJA (?:REGLE|VERSE|PAYE)|\bAVOIR\b|\bPART (?:ASS|SECU|MUTU|AM[OC]|OBLIG|COMPL)|PRIS EN CHARGE|REMBOURSEMENT (?:SECU|MUTU|ASSUR)|\bAIDE\b|\bCAF\b|TIERS PAYANT|CREDIT D'IMPOT/, RESTE), avances = avance.reduce((s, a) => s + a, 0)
  // (« HT 10,00  TVA 2,00 », sur la même ligne)
  const cote = L.flatMap((l) => { const m = /\bH\.?T\b/.test(l) && /\bT\.?V\.?A\b/.test(l) ? montants(l) : []; return m.length === 2 && m[0] > 0 && m[1] > 0 ? [m[0] + m[1]] : [] })
  // (le petit tableau du bas : « A 19 %  8,57  1,63  10,20 ». Chaque ligne fait son compte, et toutes ensemble le total)
  const tableau = L.flatMap((l) => { const r = tauxDe(l), m = montants(l).filter((x) => x > 0); return r === null ? [] : m.length === 3 && m[0] + m[1] === m[2] ? [m[2]] : m.length === 3 && m[1] + m[2] === m[0] ? [m[0]] : m.length === 2 && Math.abs((m[0] * r) / 100 - m[1]) <= 1 ? [m[0] + m[1]] : [] })
  const compte = (c: number): boolean => (cote.length === 1 && cote[0] === c) || (tableau.length > 0 && tableau.reduce((x, y) => x + y, 0) === c) || [...taxes, taxes.reduce((s, t) => s + t, 0)].some((t) => t > 0 && hors.includes(c - t))
  // « DONT TVA 20 %  10,17 » : la taxe est le sixième de ce qu'on paie, au centime près ; un chiffre mal lu ne tomberait pas dessus
  // (19 % en Allemagne, 21 % en Espagne… : le taux écrit à côté, sinon celui du pays ; en dessous de 15 %, un centime d'écart ne dit plus rien)
  const incluses = L.flatMap((l) => (/\bT\.?V\.?A\b/.test(l) && !/\bH\.?T\b/.test(l) ? montants(l).slice(-1).map((x) => ({ r: tauxDe(l) ?? TAUX[cle.l], x })) : []))
  const inclue = (c: number, r: number) => (c * r) / (100 + r), taxe = (c: number) => incluses.some(({ r, x }) => r >= 15 && x > 20 && Math.abs(inclue(c, r) - x) <= 0.5)
  // « 60,00 en espèces, 8,74 rendus » ; « 4 séances à 45 € » ; « Acompte (30 %) »
  const donne = L.flatMap((l) => (/ESPECE|LIQUIDE/.test(l) ? montants(l).slice(-1) : [])), rendu = L.flatMap((l) => (/RENDUE?\b|A RENDRE|\bMONNAIE\b/.test(l) ? montants(l).slice(-1).map(Math.abs) : []))
  // (« 34,12 L x 1,789 » : à la pompe, les litres et le prix du litre font le total)
  const nombres = L.some((l) => /CARBURANT|\bSTATION\b|\bPOMPE\b|\bVOLUME\b/.test(l)) ? L.flatMap((l) => [...l.matchAll(/(?:^|[^\d.,])(\d{1,3})[.,](\d{2,3})(?![\d.,])/g)].map((m) => ({ v: Number(`${m[1]}.${m[2]}`), d: m[2].length }))) : []
  const plein = (c: number) => nombres.some((p) => p.d === 3 && p.v > 0.3 && p.v < 15 && nombres.some((v) => v !== p && v.v > 1 && Math.abs(Math.round(p.v * v.v * 100) - c) <= 1))
  const calcul = (c: number) => plein(c) || donne.some((a) => rendu.some((b) => b > 0 && a - b === c)) || L.some((l) => { const m = /\b(\d{1,3}) [A-Z]+ (?:A|X) (\d{1,4})(?:[.,](\d{2}))? ?(?:€|EUR)/.exec(l); return !!m && +m[1] > 1 && +m[1] * (+m[2] * 100 + +(m[3] ?? 0)) === c }) || dits.some((d) => d.c === c && ACOMPTE.test(uni(L[d.i])) && dits.some((t) => t.c === Math.round((c * 100) / (Number(/(\d{1,2}) ?%/.exec(L[d.i])?.[1]) || 1e9))))
  // le même montant, dit deux fois sur la facture : « 86,17 € à payer » en haut, et au bout du détail
  const redit = (c: number) => facture && L.filter((l) => montants(l).some((x) => Math.abs(x) === c)).length > 1
  // (« 2826 », « A8888888421818 », « 14:82 » : cette caisse barre ses zéros, et ils se lisent comme des 8. Le total et la carte se trompent
  // alors pareil : seul un calcul les départage)
  const zeros = L.some((l) => /\d\s?[./-]\s?\d{1,2}\s?[./-]\s?[28]8\d{2}\b/.test(l) || /8{5}/.test(l) || /\b[0-2]?\d:[68]\d\b/.test(l) || /\bT\.?V\.?A\b.*\b28(?:[.,][08]+)?\s?%/.test(l)), calcule = (c: number) => taxe(c) || compte(c) || calcul(c)
  const confirme = (c: number): boolean => calcule(c) || (zeros && /8/.test(String(c)) ? false : paye(c) || redit(c) || (articles.length > 0 && [0, ...taxes, taxes.reduce((s, t) => s + t, 0)].some((t) => Math.abs(somme) + t === c)) || dits.filter((d) => d.c === c).length > 1 || [...avance, avances].some((a) => a > 0 && dits.some((d) => d.c === c + a && (compte(d.c) || (articles.length > 0 && somme === d.c)))))
  const net = facture ? dits.find((d) => ACOMPTE.test(uni(L[d.i]))) ?? dits.find((d) => /PAYER/.test(L[d.i]) || RESTE.test(uni(L[d.i]))) : dits.find((d) => /RESTE A PAYER|A (?:VOTRE )?CHARGE/.test(uni(L[d.i])))
  // le premier chiffre s'est mal lu (« З 272,50 € ») : le total moins l'acompte le retrouve
  if (!vrai && net && !confirme(net.c)) for (const d of dits) for (const a of [...avance, avances]) if (a > 0 && compte(d.c) && d.c - a > net.c && String(d.c - a).endsWith(String(net.c))) net.c = d.c - a
  const choisi = net ?? dits.find((d) => d.fort && paye(d.c)) ?? dits.find((d) => d.fort && confirme(d.c)) ?? dits.find((d) => confirme(d.c)) ?? dits.find((d) => d.fort) ?? dits[0]
  let zerosRemis = false
  // aucune ligne « total » lisible : ce que la carte a payé le dit aussi (pas les espèces : c'est ce qu'on a donné)
  const carte = payes.filter((p) => !/ESPECE|CHEQUE/.test(L[p.i]))
  // (le total ne va pas avec la taxe, à un ou deux centimes près : même sans autre signe, c'est qu'un chiffre s'est mal lu)
  const T = incluses.filter((t) => t.r >= 15)
  const ecart = choisi && T.length === 1 && incluses.length === 1 && !tableau.length ? Math.abs(inclue(choisi.c, T[0].r) - T[0].x) : 0, louche = ecart > 0.5 && ecart < 14 && L.some((l) => /\bT\.?V\.?A\b/.test(l) && tauxDe(l) !== null) && !L.some((l) => { const r = tauxDe(l); return r !== null && r < 15 })
  if (!vrai && (zeros || louche) && choisi && !calcule(choisi.c)) {
    // un seul des montants possibles, avec des zéros à la place des 8, tombe juste avec la taxe ou la monnaie rendue
    const justes = possibles8(choisi.c).filter((c) => T.some((t) => possibles8(t.x).some((x) => x > 20 && Math.abs(inclue(c, t.r) - x) <= 0.5)))
    if (justes.length === 1) { choisi.c = justes[0]; zerosRemis = true }
  }
  // (rien ne dit « total », mais le hors taxes et la taxe font un montant écrit seul, en gros)
  const seul = !choisi && cote.length === 1 && L.some((l) => montants(l).includes(cote[0]) && !/[A-Z]{4}/.test(l)) ? cote[0] : null
  // les articles, avec un zéro à la place d'un 8 mal lu, font un autre total que celui qu'on lit : c'est le leur, et on demande de vérifier
  let refait = false
  if (!vrai && choisi && !zerosRemis && !calcule(choisi.c) && articles.length > 1 && somme !== choisi.c) {
    const lire = (n: number) => possibles8(n).slice(0, 8), sommes = articles.reduce<Set<number>>((x, a) => (x.size > 400 ? x : new Set([...x].flatMap((y) => lire(a.p).map((p) => y + p)))), new Set([remises]))
    const autres = possibles8(choisi.c).filter((c) => c !== choisi.c && sommes.has(c))
    if (!sommes.has(choisi.c) && autres.length === 1) { choisi.c = autres[0]; refait = true }
  }
  const total = choisi?.c ?? seul ?? (zeroDit ? 0 : null) ?? (articles.length > 0 && payes.some((p) => p.c === somme) ? somme : carte.length === 1 && carte[0].c > 0 ? carte[0].c : null)
  // (« 39,28 » au total et à la carte, mais 39,20 en comptant les articles : un chiffre s'est mal lu, on demande de vérifier ; et sans
  // remise, les articles ne font jamais plus que le total)
  // (« 17,73 », et des articles qui font 77,73 : même avec une remise, c'est trop loin)
  const loin = !facture && total !== null && articles.length > 1 && somme > total * 2
  // (« DEVOLUCION ARTICULO », et un total qui n'est pas en moins : le signe s'est perdu)
  const signe = !avoir && L.some((l) => /^(?:TOTAL )?RETOUR(?: ARTICLES?| MARCHANDISE)?$|^REMBOURSEMENT CB\b/.test(uni(l).trim()))
  const sur = total !== null && !signe && !(louche && !zerosRemis) && !refait && !loin && (zerosRemis || seul !== null || (total === 0 && zeroDit) || (choisi ? confirme(total) || (vrai && choisi.fort && new Set(dits.filter((d) => d.fort).map((d) => d.c)).size === 1) : somme === total)) && !(articles.length > 1 && (presque(somme, total) || (!facture && somme > total && !L.some((l) => /REMISE|REDUC|AVANTAGE|PROMO|OFFERT|FIDEL|\bPART AM|\bBON\b/.test(l) || montants(l).some((x) => x < 0)))))
  // (l'Amérique met le mois d'abord : ses dollars, ou « TX 78701 » dans l'adresse, le disent)
  const etats = devise === 'USD' || /\b[A-Z]{2},? \d{5}\b/.test(ecrit), anglais = devise === 'GBP' || devise === 'EUR' || /\bVAT\b/.test(ecrit)
  const exactes = typeof morceaux[0] !== 'string' ? enLignes((morceaux as readonly Morceau[]).filter((m) => m.vrai)).filter((l) => !codeDePaiement(l)).map(cle) : []
  const jourExact = exactes.length ? jourLu(exactes, aujourdhui, cle.l, etats, anglais, true) : null
  const jour = vrai ? jourExact : jourExact ?? jourLu(L, aujourdhui, cle.l, etats, anglais, false, facture)
  if (facture) {
    const hauteur = (t: string) => (typeof morceaux[0] === 'string' ? 0 : (morceaux as readonly Morceau[]).find((m) => m.t.trim() === t)?.h ?? 0)
    const tetes: Bout[] = lignes.slice(0, 14).flatMap((l, ligne) => (montants(cle(l)).length ? [] : bouts(l)).map((t, x) => ({ t, h: hauteur(t), ligne, x })))
    const nom = quiEnvoie(lignes, tetes, cle), connue = ENSEIGNES.find(([r]) => r.test(plat(nom)))
    const ou = connue?.[1] ?? (/\p{Ll}{2}/u.test(nom) ? nom.charAt(0).toUpperCase() + nom.slice(1) : enNom(nom)).slice(0, 60), p = affiner(connue?.[2] ?? pourQuoi(lignes, nom, cle), plat(nom), lignes.map(cle).join('\n'), cle(nom)) ?? 'autres'
    // ses lignes ne servent que si elles font vraiment le total (sinon, ce sont des prix hors taxes), et si on peut les répartir
    const utiles = !avoir && total !== null && somme === total && A_REPARTIR.includes(p)
    return { ou, jour, total: total !== null && avoir ? -total : total, sur, poste: p, papier, devise, articles: utiles ? ensemble(articles.map((a) => ({ ...a, n: sansColonnes(a.n) }))).slice(0, 200) : [] }
  }
  const place = typeof morceaux[0] === 'string' ? [] : (morceaux as readonly Morceau[])
  const { ou, poste } = magasin(lignes, (i) => place.find((m) => m.t.trim() === bouts(lignes[i])[0])?.h ?? 0, cle)
  const grand = poste ?? pourQuoi(lignes, ou, cle), p: Poste = affiner(grand, plat(ou), lignes.map(cle).join('\n'), cle(ou)) ?? (articles.length >= 4 ? 'courses' : 'autres')
  // en pharmacie, le montant suffit : ce qu'on y a pris ne regarde personne
  return { ou, jour, total: total !== null && avoir ? -total : total, sur, poste: p, papier, devise, articles: p === 'sante' || avoir ? [] : ensemble(articles).slice(0, 200) }
}
