// Un code de paiement n'est pas une preuve d'achat. Ne jamais en déduire une dépense, une envie ou un événement.
const plat = (t: string) => t.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim()

/** Seuls les URI de paiement reconnaissables et les liens de paiement explicites sont écartés.
 * Une fiche produit (même avec un prix dans l'URL) reste un lien normal. */
export function codeDePaiement(brut: string): boolean {
  const t = brut.trim()
  if (/^(?:bitcoin|lightning|lnurl|payto|upi|ethereum|monero|solana|pix):/i.test(t)) return true
  if (/^(?:lnbc|lntb|lnbcrt|lnurl)[a-z0-9]{20,}$/i.test(t)) return true
  if (/^BCD\s+\d{3}\s+\d\s+SCT(?:\s|$)/i.test(t)) return true
  if (/^000201[\s\S]*BR\.GOV\.BCB\.PIX/i.test(t)) return true
  if (!/^https?:\/\/[^\s]+$/i.test(t)) return false
  try {
    const u = new URL(t), h = u.hostname.toLowerCase(), p = u.pathname
    if (/^(?:pay\.paypal\.com|(?:www\.)?paypal\.me|checkout\.stripe\.com|buy\.stripe\.com)$/.test(h)) return true
    const action = /\/(?:checkout|payment|pay|paiement)(?:\/|$)/i.test(p)
    const paiementHote = /^(?:pay|payments?|checkout|paiement)\./i.test(h)
    const montant = [...u.searchParams.keys()].some((k) => /^(?:amount|montant|total|payment_amount)$/i.test(k))
    return action && (paiementHote || montant)
  } catch { return false }
}

/** Une facture ou un ticket explicite peut lui-même comporter un QR de paiement : le justificatif reste lisible. */
function justificatifDit(lignes: readonly string[]): boolean {
  return lignes.slice(0, 20).some((l) => l.split(/\s{2,}/).some((b) =>
    /^(?:(?:VOTRE |YOUR )?(?:FACTURE|INVOICE)|RECHNUNG|FATURA|FACTURA|FATTURA|NOTE D['’]HONORAIRES|QUITTANCE|AVIS DES SOMMES A PAYER|AVIS D['’](?:ECHEANCE|IMPOT)|AVIS DE (?:REDEVANCE|COTISATION|PAIEMENT)|APPEL DE (?:FONDS|CHARGES|COTISATION)|AVOIR|DEVIS|RECU|RECEIPT)(?:\b|\s|$)/.test(plat(b)) ||
    /\b(?:TICKET DE CAISSE|TICKET DE PAIEMENT|SCONTRINO FISCALE|KASSENBON|CUPOM FISCAL)\b/.test(plat(b))))
}

export function paiementSansJustificatif(lignes: readonly string[]): boolean {
  // Un payload brut peut contenir le mot « facture » dans sa référence, sans être une facture.
  if (codeDePaiement(lignes.join('\n'))) return true
  const requete = lignes.slice(0, 6).some((l) => /^(?:DEMANDE DE (?:PAIEMENT|VIREMENT)|LIEN DE PAIEMENT|PAYMENT REQUEST|REQUEST (?:FOR )?PAYMENT|PAYMENT LINK)(?:\b|\s|$)/.test(plat(l)))
  const justificatif = justificatifDit(lignes)
  // « Invoice #123 » dans une demande de paiement n'est qu'une référence, pas le document de facturation.
  const detail = lignes.some((l) => /\b(?:TOTAL HT|TOTAL TTC|TVA|VAT|DESIGNATION|PRIX UNITAIRE|FACTURE ACQUITTEE|TICKET DE CAISSE|QUANTITY|QTY|UNIT PRICE)\b/.test(plat(l)))
  if (requete && (!justificatif || !detail)) return true
  // Un reçu ou une facture peut citer sa demande de paiement : cette seule mention ne rend pas le document illisible.
  return !justificatif && lignes.some(codeDePaiement)
}
