// Une facture n'est pas un ticket (Elisa, 27 déc. : « si on met facture, ça prend en compte ? ») : le nom de celui qui l'envoie est à côté
// de celui qui la reçoit, les prix sont d'abord hors taxes, et ce qu'on paie n'est pas toujours le total (un acompte, un avoir). Ici, ce
// qui la reconnaît et ce qu'elle dit de plus ; src/lib/ticket.ts s'en sert. (Pas de « regarder en arrière » : iPhone d'avant iOS 16.4.)
import { paiementSansJustificatif } from './paiementCode'
import type { Poste } from './budget'
import { deviseDu, enMotsDeCaisse, langueDuPapier, montantsEntiers, type LangueTicket } from './ticketLangues'

export type Papier = 'ticket' | 'facture' | 'avoir' | 'devis'
/** Un chiffre lu comme une lettre d'un autre alphabet (« З 272,50 »), et « ler décembre ». */
export const enClair = (t: string) => t.replace(/(\p{Ll}{2}\.)(?=\d{4}\b)/gu, '$1 ').replace(/(\d[.,]?)[oOоО](?=[\d.,]|\s?€|$)/g, '$10').replace(/([.,]\d)[oOоО]\b/g, '$10').replace(/(\d) 00 [E€]$/, '$1,00 €').replace(/ G (?=co\b|fils\b|cie\b)/i, ' & ').replace(/[З3]\s(?=\d{3}[.,]\d{2})/g, '3 ').replace(/[Зз]/g, '3').replace(/[ОΟ]/g, 'O').replace(/(^|[\s,])[lI|](?=er\s+(?:janv|f[ée]v|mars|avr|mai|juin|juil|ao[ûu]|sept|oct|nov|d[ée]c))/gi, '$11')
export const plat = (t: string) => enClair(t).toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/Œ/g, 'OE').replace(/[’‘`´]/g, "'")
/** Un texte en capitales, avec les mots français d'une caisse, quelle que soit la langue du papier (src/lib/ticketLangues.ts). */
export type Cle = (t: string) => string
export const cleDe = (lignes: readonly string[], appli?: LangueTicket): Cle & { l: LangueTicket } => {
  const l = langueDuPapier(lignes.map(plat).join('\n'), appli)
  return Object.assign((t: string) => enMotsDeCaisse(plat(t), l), { l })
}
/** Les morceaux d'une ligne : ce qui est à gauche et ce qui est à droite n'est pas la même chose. */
export const bouts = (l: string) => l.split(/\s{2,}/).map((x) => x.trim()).filter(Boolean)

/** Ce que c'est. Un ticket de caisse qui dit « facture » reste un ticket : une facture a un client, des taxes ou une échéance. */
export function papierDe(lignes: readonly string[], cle: Cle = cleDe(lignes)): Papier {
  const L = lignes.map(cle), haut = L.slice(0, 14).flatMap(bouts), tout = L.join('\n')
  // (« Avoir n° 5512  -10,00 », sous des articles : un bon qu'on a utilisé, pas un remboursement)
  const prix = L.findIndex((l) => /\d\s?[.,]\s?\d{2}(?!\d)(?!\s?%)/.test(l.replace(/\d{1,2}[./-]\d{1,2}[./-]\d{2,4}/g, ' '))), titres = L.slice(0, prix < 0 ? 14 : Math.min(14, prix)).flatMap(bouts)
  if (titres.some((l) => /^AVOIR\b(?! (?:UNE?|DES|LE|LA|DU|ETE|UTILISE|DEDUIT)\b)|FACTURE D'AVOIR|NOTE DE CREDIT|^CREDIT NOTE/.test(l))) return 'avoir'
  const dite = haut.some((l) => /\bFACTURE\b|\bINVOICE\b|^RECEIPT$|QUITTANCE|NOTE D'HONORAIRES|AVIS (?:D'ECHEANCE|DES SOMMES)|APPEL DE (?:FONDS|CHARGES|COTISATION)|AVIS D'IMPOT|AVIS DE (?:REDEVANCE|COTISATION|PAIEMENT)|COTISATION (?:ANNUELLE|MENSUELLE|TRIMESTRIELLE)|TAXE (?:FONCIERE|D'HABITATION)/.test(l))
  if (haut.some((l) => /^(?:VOTRE )?DEVIS\b/.test(l)) && !dite) return 'devis'
  const indices = [/\bCLIENT\b|\bLOCATAIRE\b|\bPATIENT\b|(?:^|\n|\s{2})(?:MME|MR?\.?|MONSIEUR|MADAME|FAMILLE) [A-Z]/, /TOTAL (?:HT|HORS)|\bP\.?U\.? ?HT|MONTANT HT|HORS TAXE/, /ECHEANCE|AVANT LE|PRELEV|REFERENCE|VIREMENT/, /DESIGNATION|PRESTATION|LIBELLE|DESCRIPTION|PRIX UNITAIRE|ARTICLE\s{2,}/, /AU CAPITAL|\bRCS\b/, /QUITTANCE|HONORAIRES|IMPOT/].filter((r) => r.test(tout)).length
  return dite && (indices > 0 || !/\bCAISSE\b|TICKET|COUVERTS?\b|\bRENDU\b|FIDELITE/.test(tout)) ? 'facture' : 'ticket'
}

/** Un papier d'argent donné ailleurs que dans le budget (l'agenda, une envie, une recette) : on le reconnaît, on n'en fait pas autre chose. */
export function dArgent(lignes: readonly string[]): 'facture' | 'ticket' | null {
  if (paiementSansJustificatif(lignes)) return null
  const cle = cleDe(lignes)
  if (papierDe(lignes, cle) !== 'ticket') return 'facture'
  const devise = deviseDu(lignes.map(plat).join('\n')) ?? 'EUR'
  const L = lignes.map((l) => cle(montantsEntiers(l, devise))), prix = L.filter((l) => /\d\s?[.,]\s?\d{2}(?!\d)/.test(l)).length
  const total = L.some((l) => /\bT[O0]TAL\b|A PAYER/.test(l))
  // Un ticket explicitement identifié ne devient pas un rendez-vous ni un cadeau, même s'il n'y a qu'un article.
  const recu = L.slice(0, 14).some((l) => /\bTICKET\s+(?:DE CAISSE|DE PAIEMENT|DE CARTE)|^(?:RECU(?: D'ACHAT| DE PAIEMENT)?|TICKET|RECEIPT)(?:\s+(?:N[°O]|#)?\s*\d+)?\s*$/.test(l)) || lignes.slice(0, 14).some((l) => /\b(?:KASSENBON|SCONTRINO FISCALE|CUPOM FISCAL|FACTURA SIMPLIFICADA)\b/i.test(l))
  const recuCaisse = L.slice(0, 14).some((l) => /\bTICKET\s+(?:DE CAISSE|DE PAIEMENT|DE CARTE)\b/.test(l)) || lignes.slice(0, 14).some((l) => /\b(?:KASSENBON|SCONTRINO FISCALE|CUPOM FISCAL|FACTURA SIMPLIFICADA)\b/i.test(l))
  return recuCaisse || (recu && prix > 0) || (total && prix > 2 && L.some((l) => /\bC\.?B\b|\bCARTE\b|ESPECES|\bT\.?V\.?A\b|\bRENDU\b|SANS CONTACT/.test(l))) ? 'ticket' : null
}

/** Évite de transformer une facture acquittée ou un reste à payer nul en rappel de paiement. */
export function paiementTermine(lignes: readonly string[]): boolean {
  const cle = cleDe(lignes), L = lignes.map(cle)
  return lignes.map(plat).some((l) => /\b(?:FACTURE\s+ACQUITTEE|QUITTANCE DE LOYER|PAYE[ES]? INTEGRALEMENT|INTEGRALEMENT (?:PAYE|REGLE|ACQUITTE)|PAID IN FULL|INVOICE PAID)\b/.test(l)) ||
    L.some((l) => /\b(?:RESTE|SOLDE|NET|MONTANT|SOMME)\s+(?:A PAYER|A REGLER|DU|DUE?|RESTANT)|AMOUNT DUE|\bA (?:VOTRE )?CHARGE\b/.test(l) && /(?:^|\s|[€£$])0(?:[.,]00)?(?:\s*(?:€|EUR|GBP|USD|CHF|FCFA|JPY|[£$¥]))?\s*$/.test(l))
}

// ───── Qui l'envoie ─────
const FORME = /\b(?:S\.?A\.?R\.?L|S\.?A\.?S\.?U?|E\.?U\.?R\.?L|S\.?A|S\.?C\.?I|S\.?N\.?C|E\.?I)\b\.?/
/** Ce qui n'est pas un nom : le titre du papier, une adresse, une date, un numéro, une formule. */
const PAS_ELLE = /FACTURE|INVOICE|QUITTANCE|HONORAIRE|\bAVOIR\b|\bDEVIS\b|\d{5}\b|\bRUE\b|\bAVENUE\b|\bAV\b|BOULEVARD|\bPLACE\b|\bROUTE\b|\bSTREET\b|\bROAD\b|\bUNIT PRICE\b|^PRICE\b|^AMOUNT\b|CHEMIN|IMPASSE|\bALLEE\b|\bQUAI\b|\bCOURS \b|\bTEL\b|TELEPHONE|SIRET|SIREN|\bTVA\b|\bAPE\b|\bNAF\b|WWW|HTTP|@|\.(?:FR|COM|EU|NET|ORG|EXAMPLE)\b|BONJOUR|^AVIS\b|^JUSTIF|^RECEIPT\b|^APPEL DE\b|^RELEVE\b|^VOICI|^VOTRE|^VOS\b|MERCI|\bDATE\b|\bDU \d|\bLE \d|^(?:EVRY|PARIS|LYON|[A-Z' -]+), LE\b|PERIODE|^MOIS\b|REFERENCE|\bREF\b|^OFFRE\b|\bNO?\b ?\d|N°|^PAGE\b|SERVICE CLIENT|^SERVICE\b|ASSOCIATION LOI|LIVRAISON|VENDU PAR|EXPEDIE|ADRESSE|BAILLEUR|LOCATAIRE|\bCLIENTE?\b|PATIENT|ENFANT\b|^(?:MME|MLLE|MR|M\.|M|MONSIEUR|MADAME|FAMILLE)\b|GUEST|ROOM|CHAMBRE :|BILL TO|\bISSUE\b|\bDUE\b|^SUBTOTAL|\bQTY\b|ENTREPRENEUR INDIV|\bIMPOT 20|TAXE|^MAGASIN D|^AGENCE D|^VOTRE AGENCE|\bRECU\b|ARRIV|DEPART\b|COMMANDE|ECHEANCE|EMISE?\b|CONTRAT|DESIGNATION|DESCRIPTION|PRESTATION|LIBELLE|ARTICLE|QUANTITE|\bQTE\b|MONTANT|^PRIX\b|TOTAL|PAYER|€|\bEUR\b|CAPITAL|\bRCS\b|VEHICULE|KILOMETR|CONSOMMATION|COMPTE\b|SOLDE|\bJE\b|\bNOUS\b|\bVOUS\b|^DUPLICATA|^ORIGINAL|^COPIE/
const bonNom = (t: string, cle: Cle) => { const p = plat(t), n = (p.match(/[A-Z]/g) ?? []).length; return n >= 3 && t.length < 48 && n >= p.replace(/\s/g, '').length * 0.7 && !PAS_ELLE.test(p) && !PAS_ELLE.test(cle(t)) && (!/[.!?;]$/.test(sansForme(t)) || /\s(?:Inc|Ltd|Cie|Co|e\.V|S\.L|S\.A|S\.r\.l|S\.p\.A)\.$/i.test(t)) }
/** « SARL Rivoire Plomberie » → « Rivoire Plomberie » ; « La Malle aux Jouets SAS » → « La Malle aux Jouets ». */
const sansForme = (t: string) => t.replace(/^(?:s\.?a\.?r\.?l|s\.?a\.?s\.?u?|e\.?u\.?r\.?l|s\.?c\.?i|s\.?n\.?c|s\.?a|sté|société)\.?\s+(?=\p{L})/iu, '').replace(/[\s,-]+(?:SARL|S\.A\.R\.L\.?|SASU?|S\.A\.S\.?|EURL|SCI|SNC|SA|S\.A\.|EI|GmbH|mbH|AG|KG|OHG|UG|S\.?L\.?U?|S\.?R\.?L\.?|S\.?r\.?l\.?|S\.?p\.?A\.?|Lda\.?|LTDA\.?|Ltda\.?|Ltd\.?|LTD\.?|LLC|PLC|EIRELI)\.*$/, '').trim()

/** Ce qui continue un nom, et n'en commence pas un. */
export const SUITE = /^(?:DE|DES|DU|D'|ET|&|AUX?|DEL|DELLA|DELLE|DEI|DO|DOS|DAS|OF|AND|UND|ZUM|ZUR|VON)(?:\s|\b(?='))/
/** Un morceau et la hauteur de ses lettres, là où l'appli la connaît (0 : un texte sans place). */
export type Bout = { t: string; h: number; ligne: number; x: number }
export function quiEnvoie(lignes: readonly string[], tetes: readonly Bout[], cle: Cle = cleDe(lignes)): string {
  // dit en toutes lettres : « Vendu par », « Bailleur », et en dessous, dans la même colonne
  for (const [i, l] of lignes.entries()) {
    const b = bouts(l), k = b.findIndex((x) => /^(?:VENDU (?:ET EXPEDIE )?PAR|BAILLEUR|EMETTEUR|PRESTATAIRE|VENDEUR|PROPRIETAIRE)\s*:?$/.test(cle(x)))
    if (k < 0) continue
    const sous = bouts(lignes[i + 1] ?? ''), n = sous[sous.length === b.length ? k : 0]
    if (n && !/\d{3}/.test(n)) return sansForme(n)
  }
  // (« De : Studio Danse », et un nom coupé en deux lignes : « CLINIQUE VÉTÉRINAIRE » puis « DES TROIS CHÊNES »)
  // (« Studio Lumen – photographe scolaire » : ce qu'il fait ; « Camping des Pins ★★★ »)
  const nets = tetes.map((b) => ({ ...b, t: b.t.replace(/^(?:de|from|exp[ée]diteur)\s*:\s*/i, '').replace(/^(.{4,34}?)\s[–—-]\s\p{Ll}.*$/u, '$1').replace(/\s*[★☆*]+(?:\s*[★☆*]+)*$/, '') }))
  const suite = (b: Bout) => { const n = nets.find((x) => x.ligne === b.ligne + 1 && x.x === b.x); return n && SUITE.test(plat(n.t)) && bonNom(n.t, cle) && (!b.h || Math.abs(n.h / b.h - 1) < 0.25) ? ` ${n.t}` : '' }
  // (« AVIS DE REDEVANCE » puis « Ordures ménagères 2026 », aussi gros : c'est la suite du titre, pas quelqu'un)
  const titre = (b: Bout) => nets.some((x) => x.ligne === b.ligne - 1 && x.x === 0 && b.x === 0 && x.h > 0 && Math.abs(b.h / x.h - 1) < 0.1 && /^(?:AVIS|APPEL|RELEVE|VOTRE FACTURE|FACTURE D)/.test(cle(x.t)))
  const haut = nets.filter((b) => bonNom(b.t, cle) && !SUITE.test(plat(b.t)) && !titre(b)).map((b) => ({ ...b, t: sansForme(b.t + suite(b)) })).filter((b) => b.t.length > 2)
  // la mention du bas : « Voltéo Énergie, SA au capital de… », « Fibréa SAS, 12 allée du Signal »
  let legal = ''
  for (const l of lignes) {
    const m = /^(.{3,44}?)[\s,–-]+(?:S\.?A\.?R\.?L|S\.?A\.?S\.?U?|E\.?U\.?R\.?L|S\.?N\.?C|S\.?A)\b\.?(?=.*(?:\d{5}|capital|RCS|SIRET))/.exec(l)
    if (m && !/\d{3}/.test(m[1]) && !/[.;:]/.test(m[1])) { legal = m[1].trim(); break }
  }
  const pareil = legal && haut.find((b) => plat(b.t) === plat(legal))
  if (legal) return pareil ? pareil.t : legal
  if (!haut.length) return sansForme(nets.find((b) => b.ligne < 5 && /^AGENCE\b/.test(plat(b.t)) && !/\d/.test(b.t))?.t ?? '')
  // le plus gros, et de deux aussi gros, le premier (celui à qui on écrit est en dessous, ou à droite)
  const gros = Math.max(...haut.map((b) => b.h)), forme = haut.find((b) => FORME.test(plat(tetes.find((x) => x.ligne === b.ligne && x.x === b.x)?.t ?? '')))
  // (une mairie, un cabinet se présentent en haut, en petit ; le gros titre dit pour quoi)
  const public_ = haut.find((b) => b.ligne < 3 && /^(?:VILLE|COMMUNE|MAIRIE|METROPOLE|COMMUNAUTE|CABINET|DR|DOCTEUR)\b/.test(cle(b.t)))
  return (forme ?? public_ ?? haut.find((b) => b.h >= gros * 0.78) ?? haut[0]).t
}

// ───── Pour quoi ─────
const POUR: [RegExp, Poste][] = [
  [/HONORAIRES|\bPATIENTE?\b|\bDOCTEUR\b|ORTHODON|DENTAIRE|DENTISTE|KINESI|OSTEOP|PEDIATR|OPHTALM|CLINIQUE(?! VETER)|HOPITAL|LABORATOIRE|OPTI(?:C|QUE)|LUNETTES|MUTUELLE(?! .{0,24}ASSURANCE)|PHARMAC|CONSULTATION/g, 'sante'],
  [/CANTINE|PERISCOL|RESTAURATION SCOLAIRE|\bSCOLAIRE|CRECHE|GARDERIE|ASSISTANTE? MATERNELLE|CENTRE DE LOISIRS|ACCUEIL DE LOISIRS|\bENFANCE\b|\bCOLOS?\b|\bECOLE\b|COLLEGE|LYCEE|JOUETS?\b|PUERICULT|COLONIE|\bENFANT :|\bELEVES?\b|\bDANSE\b|\bJUDO\b|\bPIANO\b|CONSERVATOIRE|BABY.?SIT|FOOTBALL|\bLICENCE\b|GYMNASTIQUE|NATATION|CATEGORIE U\d/g, 'enfants'],
  [/LOYER|BAILLEUR|\bKWH\b|ELECTRICITE|\bGAZ\b|ENERGIE|\bEAUX?\b|ASSAINISSEMENT|\bFIBRE\b|\bBOX\b|INTERNET|\bMOBILE\b|\bFORFAITS\b|HORS FORFAIT|\bAPPELS\b|DECODEUR|PLOMB|CHAUFFAG|CHAUDIERE|ROBINET|MITIGEUR|SERRUR|ELECTRICIEN|COPROPRIET|\bSYNDIC\b|\bCHARGES\b|HABITATION|TAXE FONCIERE|TOITURE|PEINTURE|MENUISER|RAMONAGE|FENETRE|MEUBLE|LITERIE|MATELAS|CANAPE|ELECTROMENAGER|LAVE.VAISSELLE|LAVE.LINGE|SECHE.LINGE|REFRIGERATEUR|CONGELATEUR|ASPIRATEUR|\bCUISINES\b|JARDIN|\bHAIES?\b|ORDURES MENAGERES|\bMENAGE\b|REPASSAGE|\bWI-?FI\b|DEMENAGEMENT/g, 'logement'],
  [/VEHICULE|KILOMETRAGE|KILOMETRES|\bCITADINE\b|\bVOITURES?\b|\bPNEUS?\b|VIDANGE|\bGARAGE\b|CARROSS|\bFREINS?\b|CARBURANT|PEAGE|\bPARKING\b|CONTROLE TECHNIQUE|ASSURANCE AUTO|\bAUTO(?:MOBILE)?\b|\bVELO\b|\bTRAIN\b/g, 'transports'],
  [/\bHOTEL\b|\bCHAMBRE\b|TAXE DE SEJOUR|CAMPING|\bGITE\b|NUITEES?|RESTAURANT|TRAITEUR|SPECTACLE|BILLETS?\b|CROISIERE|PETIT DEJEUNER/g, 'sorties'],
  [/\bDRIVE\b|SUPERMARCHE|HYPERMARCHE|EPICERIE|ALIMENTATION|\bLAIT\b|YAOURTS?\b|\bPOULET\b|BANANES?\b|TOMATES?\b|\bPAIN\b|\bOEUFS?\b|FROMAGE|\bCOUCHES\b/g, 'courses'],
  [/FLEURISTE|BIJOU|PARFUM/g, 'cadeaux'],
  [/VETERINAIRE|\bANIMAL\b|\bCHAT\b|\bCHIEN\b|TOILETTAGE/g, 'autres'],
]
/** Ce dont elle parle le plus ; le nom de celui qui l'envoie compte triple. */
export function pourQuoi(lignes: readonly string[], ou: string, cle: Cle = cleDe(lignes)): Poste | null {
  const t = lignes.map(cle).join('\n'), n = cle(ou)
  // (une « mutuelle » assure aussi la maison ou la voiture)
  const assure = /ASSURANCE (HABITATION|AUTO|MOTO|SCOLAIRE)/.exec(t)?.[1]
  if (assure) return assure === 'HABITATION' ? 'logement' : assure === 'SCOLAIRE' ? 'enfants' : 'transports'
  const notes = POUR.map(([r, p]) => ({ p, n: new Set(t.match(r) ?? []).size + 3 * (n.match(r) ?? []).length }))
  const mieux = notes.reduce((a, b) => (b.n > a.n ? b : a))
  return mieux.n ? mieux.p : null
}
