// Les monnaies : leur signe, leurs centimes. Rien d'autre ici, pour que le moteur des langues s'en serve aussi (src/lib/devise.ts fait le reste).
/** `s` : son signe ; `d` : combien de chiffres après la virgule ; `pas` : ce qu'un « + » ajoute au budget du mois (50 €, ou ce qui y ressemble) */
export type Fiche = { s: string; d: 0 | 2 | 3; pas: number }
export const DEVISES: Record<string, Fiche> = {
  EUR: { s: '€', d: 2, pas: 50 }, GBP: { s: '£', d: 2, pas: 50 }, USD: { s: '$', d: 2, pas: 50 }, CAD: { s: '$', d: 2, pas: 50 }, CHF: { s: 'CHF', d: 2, pas: 50 }, BRL: { s: 'R$', d: 2, pas: 200 },
  MAD: { s: 'DH', d: 2, pas: 500 }, DZD: { s: 'DA', d: 2, pas: 5000 }, TND: { s: 'DT', d: 3, pas: 100 }, XOF: { s: 'F CFA', d: 0, pas: 25000 }, XAF: { s: 'F CFA', d: 0, pas: 25000 }, XPF: { s: 'F', d: 0, pas: 5000 },
  KMF: { s: 'FC', d: 0, pas: 25000 }, MGA: { s: 'Ar', d: 0, pas: 200000 }, HTG: { s: 'G', d: 2, pas: 5000 }, EGP: { s: 'E£', d: 2, pas: 2000 }, LBP: { s: 'LL', d: 0, pas: 5000000 }, ILS: { s: '₪', d: 2, pas: 200 },
  TRY: { s: '₺', d: 2, pas: 2000 }, DKK: { s: 'kr', d: 2, pas: 500 }, SEK: { s: 'kr', d: 2, pas: 500 }, NOK: { s: 'kr', d: 2, pas: 500 }, PLN: { s: 'zł', d: 2, pas: 200 }, RON: { s: 'lei', d: 2, pas: 200 },
  RUB: { s: '₽', d: 2, pas: 5000 }, CNY: { s: '¥', d: 2, pas: 500 }, JPY: { s: '¥', d: 0, pas: 5000 }, INR: { s: '₹', d: 2, pas: 5000 }, VND: { s: '₫', d: 0, pas: 1000000 },
  // (là où l'on parle anglais, espagnol ou portugais, et des voisins)
  AUD: { s: '$', d: 2, pas: 50 }, NZD: { s: '$', d: 2, pas: 50 }, ZAR: { s: 'R', d: 2, pas: 1000 }, SGD: { s: '$', d: 2, pas: 50 }, MXN: { s: '$', d: 2, pas: 1000 }, ARS: { s: '$', d: 2, pas: 50000 }, COP: { s: '$', d: 0, pas: 200000 },
  CLP: { s: '$', d: 0, pas: 50000 }, PEN: { s: 'S/', d: 2, pas: 200 }, UYU: { s: '$', d: 2, pas: 2000 }, AOA: { s: 'Kz', d: 2, pas: 50000 }, MZN: { s: 'MT', d: 2, pas: 2000 }, CVE: { s: 'Esc', d: 0, pas: 5000 },
  CDF: { s: 'FC', d: 0, pas: 100000 }, GNF: { s: 'FG', d: 0, pas: 500000 }, CZK: { s: 'Kč', d: 2, pas: 1000 }, HUF: { s: 'Ft', d: 0, pas: 20000 }, UAH: { s: '₴', d: 2, pas: 2000 },
}
/** Un montant écrit quelque part, avec son signe : pour les phrases traduites (src/langues/moteur.ts), « 25 000 F CFA » n'est pas du français. */
export const SIGNES = [...new Set(Object.values(DEVISES).map((x) => x.s))].sort((a, b) => b.length - a.length).map((s) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')).join('|')
export const MONTANT = new RegExp(String.raw`^[−+≈]?\s?(?:(?:${SIGNES})\s?)?\d[\d\s.,\u202f\u00a0]*(?:\s?(?:${SIGNES}))?$`)
