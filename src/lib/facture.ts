// Une facture n'est pas un ticket (Elisa, 27 déc. : « si on met facture, ça prend en compte ? ») : le nom de celui qui l'envoie est à côté
// de celui qui la reçoit, les prix sont d'abord hors taxes, et ce qu'on paie n'est pas toujours le total (un acompte, un avoir). Ici, ce
// qui la reconnaît et ce qu'elle dit de plus ; src/lib/ticket.ts s'en sert. (Pas de « regarder en arrière » : iPhone d'avant iOS 16.4.)
import type { Poste } from './budget'

export type Papier = 'ticket' | 'facture' | 'avoir' | 'devis'
/** Un chiffre lu comme une lettre d'un autre alphabet (« З 272,50 »), et « ler décembre ». */
export const enClair = (t: string) => t.replace(/(\p{Ll}{2}\.)(?=\d{4}\b)/gu, '$1 ').replace(/[З3]\s(?=\d{3}[.,]\d{2})/g, '3 ').replace(/[Зз]/g, '3').replace(/[ОΟ]/g, 'O').replace(/(^|[\s,])[lI|](?=er\s+(?:janv|f[ée]v|mars|avr|mai|juin|juil|ao[ûu]|sept|oct|nov|d[ée]c))/gi, '$11')
export const plat = (t: string) => enClair(t).toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/Œ/g, 'OE').replace(/[’‘`´]/g, "'")
/** Les morceaux d'une ligne : ce qui est à gauche et ce qui est à droite n'est pas la même chose. */
export const bouts = (l: string) => l.split(/\s{2,}/).map((x) => x.trim()).filter(Boolean)

/** Ce que c'est. Un ticket de caisse qui dit « facture » reste un ticket : une facture a un client, des taxes ou une échéance. */
export function papierDe(lignes: readonly string[]): Papier {
  const L = lignes.map(plat), haut = L.slice(0, 14).flatMap(bouts), tout = L.join('\n')
  if (haut.some((l) => /^AVOIR\b(?! (?:UNE?|DES|LE|LA|DU|ETE)\b)|FACTURE D'AVOIR|NOTE DE CREDIT|^CREDIT NOTE/.test(l))) return 'avoir'
  const dite = haut.some((l) => /\bFACTURE\b|\bINVOICE\b|QUITTANCE|NOTE D'HONORAIRES|AVIS (?:D'ECHEANCE|DES SOMMES)|APPEL DE (?:FONDS|CHARGES|COTISATION)|AVIS D'IMPOT|TAXE (?:FONCIERE|D'HABITATION)/.test(l))
  if (haut.some((l) => /^(?:VOTRE )?DEVIS\b/.test(l)) && !dite) return 'devis'
  const indices = [/\bCLIENT\b|\bLOCATAIRE\b|\bPATIENT\b|(?:^|\n|\s{2})(?:MME|MR?\.?|MONSIEUR|MADAME|FAMILLE) [A-Z]/, /TOTAL (?:HT|HORS)|\bP\.?U\.? ?HT|MONTANT HT|HORS TAXE/, /ECHEANCE|AVANT LE|PRELEV|REFERENCE|VIREMENT/, /DESIGNATION|PRESTATION|LIBELLE|DESCRIPTION|PRIX UNITAIRE|ARTICLE\s{2,}/, /AU CAPITAL|\bRCS\b/, /QUITTANCE|HONORAIRES|IMPOT/].filter((r) => r.test(tout)).length
  return dite && (indices > 0 || !/\bCAISSE\b|TICKET|COUVERTS?\b|\bRENDU\b|FIDELITE/.test(tout)) ? 'facture' : 'ticket'
}

/** Un papier d'argent donné ailleurs que dans le budget (l'agenda, une envie, une recette) : on le reconnaît, on n'en fait pas autre chose. */
export function dArgent(lignes: readonly string[]): 'facture' | 'ticket' | null {
  if (papierDe(lignes) !== 'ticket') return 'facture'
  const L = lignes.map(plat), prix = L.filter((l) => /\d\s?[.,]\s?\d{2}(?!\d)/.test(l)).length
  return prix > 2 && L.some((l) => /\bT[O0]TAL\b|A PAYER/.test(l)) && L.some((l) => /\bC\.?B\b|\bCARTE\b|ESPECES|\bT\.?V\.?A\b|\bRENDU\b|SANS CONTACT/.test(l)) ? 'ticket' : null
}

// ───── Qui l'envoie ─────
const FORME = /\b(?:S\.?A\.?R\.?L|S\.?A\.?S\.?U?|E\.?U\.?R\.?L|S\.?A|S\.?C\.?I|S\.?N\.?C|E\.?I)\b\.?/
/** Ce qui n'est pas un nom : le titre du papier, une adresse, une date, un numéro, une formule. */
const PAS_ELLE = /FACTURE|INVOICE|QUITTANCE|HONORAIRE|\bAVOIR\b|\bDEVIS\b|\d{5}\b|\bRUE\b|\bAVENUE\b|\bAV\b|BOULEVARD|\bPLACE\b|\bROUTE\b|CHEMIN|IMPASSE|\bALLEE\b|\bQUAI\b|\bCOURS \b|\bTEL\b|TELEPHONE|SIRET|SIREN|\bTVA\b|\bAPE\b|\bNAF\b|WWW|HTTP|@|\.(?:FR|COM|EU|NET|ORG|EXAMPLE)\b|BONJOUR|^VOICI|^VOTRE|^VOS\b|MERCI|\bDATE\b|\bDU \d|\bLE \d|^(?:EVRY|PARIS|LYON|[A-Z' -]+), LE\b|PERIODE|^MOIS\b|REFERENCE|\bREF\b|^OFFRE\b|\bNO?\b ?\d|N°|^PAGE\b|SERVICE CLIENT|^SERVICE\b|ASSOCIATION LOI|LIVRAISON|VENDU PAR|EXPEDIE|ADRESSE|BAILLEUR|LOCATAIRE|\bCLIENTE?\b|PATIENT|ENFANT\b|^(?:MME|MLLE|MR|M\.|M|MONSIEUR|MADAME|FAMILLE)\b|GUEST|ROOM|CHAMBRE :|BILL TO|\bISSUE\b|\bDUE\b|^SUBTOTAL|\bQTY\b|ENTREPRENEUR INDIV|\bIMPOT 20|TAXE|^MAGASIN D|^AGENCE D|^VOTRE AGENCE|\bRECU\b|ARRIV|DEPART\b|COMMANDE|ECHEANCE|EMISE?\b|CONTRAT|DESIGNATION|DESCRIPTION|PRESTATION|LIBELLE|ARTICLE|QUANTITE|\bQTE\b|MONTANT|TOTAL|PAYER|€|\bEUR\b|CAPITAL|\bRCS\b|VEHICULE|KILOMETR|CONSOMMATION|COMPTE\b|SOLDE|\bJE\b|\bNOUS\b|\bVOUS\b|^DUPLICATA|^ORIGINAL|^COPIE/
const bonNom = (t: string) => { const p = plat(t), n = (p.match(/[A-Z]/g) ?? []).length; return n >= 3 && t.length < 48 && n >= p.replace(/\s/g, '').length * 0.7 && !PAS_ELLE.test(p) && !/[.!?;]$/.test(t) }
/** « SARL Rivoire Plomberie » → « Rivoire Plomberie » ; « La Malle aux Jouets SAS » → « La Malle aux Jouets ». */
const sansForme = (t: string) => t.replace(/^(?:s\.?a\.?r\.?l|s\.?a\.?s\.?u?|e\.?u\.?r\.?l|s\.?c\.?i|s\.?n\.?c|s\.?a|sté|société)\.?\s+(?=\p{L})/iu, '').replace(/[\s,-]+(?:SARL|S\.A\.R\.L\.?|SASU?|S\.A\.S\.?|EURL|SCI|SNC|SA|S\.A\.|EI)\.?$/, '').trim()

/** Ce qui continue un nom, et n'en commence pas un. */
export const SUITE = /^(?:DE|DES|DU|D'|ET|&|AUX?)(?:\s|\b(?='))/
/** Un morceau et la hauteur de ses lettres, là où l'appli la connaît (0 : un texte sans place). */
export type Bout = { t: string; h: number; ligne: number; x: number }
export function quiEnvoie(lignes: readonly string[], tetes: readonly Bout[]): string {
  // dit en toutes lettres : « Vendu par », « Bailleur », et en dessous, dans la même colonne
  for (const [i, l] of lignes.entries()) {
    const b = bouts(l), k = b.findIndex((x) => /^(?:VENDU (?:ET EXPEDIE )?PAR|BAILLEUR|EMETTEUR|PRESTATAIRE|VENDEUR|PROPRIETAIRE)\s*:?$/.test(plat(x)))
    if (k < 0) continue
    const sous = bouts(lignes[i + 1] ?? ''), n = sous[sous.length === b.length ? k : 0]
    if (n && !/\d{3}/.test(n)) return sansForme(n)
  }
  // (« De : Studio Danse », et un nom coupé en deux lignes : « CLINIQUE VÉTÉRINAIRE » puis « DES TROIS CHÊNES »)
  const nets = tetes.map((b) => ({ ...b, t: b.t.replace(/^(?:de|from|exp[ée]diteur)\s*:\s*/i, '') }))
  const suite = (b: Bout) => { const n = nets.find((x) => x.ligne === b.ligne + 1 && x.x === b.x); return n && SUITE.test(plat(n.t)) && bonNom(n.t) && (!b.h || Math.abs(n.h / b.h - 1) < 0.25) ? ` ${n.t}` : '' }
  const haut = nets.filter((b) => bonNom(b.t) && !SUITE.test(plat(b.t))).map((b) => ({ ...b, t: sansForme(b.t + suite(b)) })).filter((b) => b.t.length > 2)
  // la mention du bas : « Voltéo Énergie, SA au capital de… », « Fibréa SAS, 12 allée du Signal »
  let legal = ''
  for (const l of lignes) {
    const m = /^(.{3,44}?)[\s,–-]+(?:S\.?A\.?R\.?L|S\.?A\.?S\.?U?|E\.?U\.?R\.?L|S\.?N\.?C|S\.?A)\b\.?(?=.*(?:\d{5}|capital|RCS|SIRET))/.exec(l)
    if (m && !/\d{3}/.test(m[1]) && !/[.;:]/.test(m[1])) { legal = m[1].trim(); break }
  }
  const pareil = legal && haut.find((b) => plat(b.t) === plat(legal))
  if (legal) return pareil ? pareil.t : legal
  if (!haut.length) return ''
  // le plus gros, et de deux aussi gros, le premier (celui à qui on écrit est en dessous, ou à droite)
  const gros = Math.max(...haut.map((b) => b.h)), forme = haut.find((b) => FORME.test(plat(tetes.find((x) => x.ligne === b.ligne && x.x === b.x)?.t ?? '')))
  return (forme ?? haut.find((b) => b.h >= gros * 0.78) ?? haut[0]).t
}

// ───── Pour quoi ─────
const POUR: [RegExp, Poste][] = [
  [/HONORAIRES|\bPATIENTE?\b|\bDOCTEUR\b|ORTHODON|DENTAIRE|DENTISTE|KINESI|OSTEOP|PEDIATR|OPHTALM|CLINIQUE(?! VETER)|HOPITAL|LABORATOIRE|OPTI(?:C|QUE)|LUNETTES|MUTUELLE(?! .{0,24}ASSURANCE)|PHARMAC|CONSULTATION/g, 'sante'],
  [/CANTINE|PERISCOL|RESTAURATION SCOLAIRE|\bSCOLAIRE|CRECHE|GARDERIE|ASSISTANTE? MATERNELLE|CENTRE DE LOISIRS|\bECOLE\b|COLLEGE|LYCEE|JOUETS?\b|PUERICULT|COLONIE|\bENFANT :|\bELEVES?\b|\bDANSE\b|\bJUDO\b|\bPIANO\b|CONSERVATOIRE|BABY.?SIT|FOOTBALL|\bLICENCE\b|GYMNASTIQUE|NATATION|CATEGORIE U\d/g, 'enfants'],
  [/LOYER|BAILLEUR|\bKWH\b|ELECTRICITE|\bGAZ\b|ENERGIE|\bEAUX?\b|ASSAINISSEMENT|\bFIBRE\b|\bBOX\b|INTERNET|\bMOBILE\b|\bFORFAITS\b|HORS FORFAIT|\bAPPELS\b|DECODEUR|PLOMB|CHAUFFAG|CHAUDIERE|ROBINET|MITIGEUR|SERRUR|ELECTRICIEN|COPROPRIET|\bSYNDIC\b|\bCHARGES\b|HABITATION|TAXE FONCIERE|TOITURE|PEINTURE|MENUISER|RAMONAGE|FENETRE|MEUBLE|LITERIE|MATELAS|CANAPE|ELECTROMENAGER|LAVE.VAISSELLE|LAVE.LINGE|SECHE.LINGE|REFRIGERATEUR|CONGELATEUR|ASPIRATEUR|\bCUISINES\b|JARDIN|\bHAIES?\b/g, 'logement'],
  [/VEHICULE|KILOMETRAGE|\bPNEUS?\b|VIDANGE|\bGARAGE\b|CARROSS|\bFREINS?\b|CARBURANT|PEAGE|\bPARKING\b|CONTROLE TECHNIQUE|ASSURANCE AUTO|\bAUTO(?:MOBILE)?\b|\bVELO\b|\bTRAIN\b/g, 'transports'],
  [/\bHOTEL\b|\bCHAMBRE\b|TAXE DE SEJOUR|CAMPING|\bGITE\b|NUITEES?|RESTAURANT|TRAITEUR|SPECTACLE|BILLETS?\b|CROISIERE|PETIT DEJEUNER/g, 'sorties'],
  [/\bDRIVE\b|SUPERMARCHE|HYPERMARCHE|EPICERIE|ALIMENTATION|\bLAIT\b|YAOURTS?\b|\bPOULET\b|BANANES?\b|TOMATES?\b|\bPAIN\b|\bOEUFS?\b|FROMAGE|\bCOUCHES\b/g, 'courses'],
  [/FLEURISTE|BIJOU|PARFUM/g, 'cadeaux'],
  [/VETERINAIRE|\bANIMAL\b|\bCHAT\b|\bCHIEN\b|TOILETTAGE/g, 'autres'],
]
/** Ce dont elle parle le plus ; le nom de celui qui l'envoie compte triple. */
export function pourQuoi(lignes: readonly string[], ou: string): Poste | null {
  const t = lignes.map(plat).join('\n'), n = plat(ou)
  const notes = POUR.map(([r, p]) => ({ p, n: new Set(t.match(r) ?? []).size + 3 * (n.match(r) ?? []).length }))
  const mieux = notes.reduce((a, b) => (b.n > a.n ? b : a))
  return mieux.n ? mieux.p : null
}
