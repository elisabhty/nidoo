// La monnaie de la maison (Elisa, 27 déc. : « la monnaie en fonction du pays détecté ») : des livres à Londres, des reais à São Paulo, des
// francs CFA à Dakar. Une seule par maison, pour que tout le monde y lise les mêmes montants : le téléphone d'un responsable donne celle de son
// pays, une seule fois (regler_devise, 20261227130000_monnaie_maison.sql) ; elle se change ensuite dans les réglages. Rien ne se convertit
// jamais : un montant est ce qu'on a payé. Dans la base, il est toujours en centièmes, même pour une monnaie qui n'a pas de centimes.
import { langueDite, virgule } from '../langues/dates'
import { DEVISES, type Fiche } from './devises'
import { paysConfirme, paysReconnu } from './pays'
import { paysDe } from './telephone'

export { DEVISES }

const fiche = (d: string): Fiche => DEVISES[d] ?? { s: d, d: 2, pas: 50 }

// ───── De quel pays ─────
const DU_PAYS: Record<string, string> = Object.fromEntries(Object.entries({
  GBP: 'GB', USD: 'US PR EC SV PA', CAD: 'CA', CHF: 'CH LI', BRL: 'BR', MAD: 'MA-EH', DZD: 'DZ', TND: 'TN', XOF: 'SN CI ML BF BJ TG NE GW', XAF: 'CM GA CG TD CF GQ', XPF: 'NC PF WF', KMF: 'KM', MGA: 'MG', HTG: 'HT',
  EGP: 'EG', LBP: 'LB', ILS: 'IL-PS', TRY: 'TR', DKK: 'DK', SEK: 'SE', NOK: 'NO', PLN: 'PL', RON: 'RO', RUB: 'RU', CNY: 'CN', JPY: 'JP', INR: 'IN', VND: 'VN', AUD: 'AU-KI-NR-TV', NZD: 'NZ', ZAR: 'ZA', SGD: 'SG', MXN: 'MX', ARS: 'AR',
  COP: 'CO', CLP: 'CL', PEN: 'PE', UYU: 'UY', AOA: 'AO', MZN: 'MZ', CVE: 'CV', CDF: 'CD', GNF: 'GN', CZK: 'CZ', HUF: 'HU', UAH: 'UA',
}).flatMap(([d, p]) => p.split(/[ -]/).map((c) => [c, d])))
/** Les fuseaux que pays.ts ne connaît pas, ou qu'il range avec un autre (le Canada avec les États-Unis). */
const DU_FUSEAU: [RegExp, string][] = [
  [/^America\/(?:Toronto|Montreal|Vancouver|Edmonton|Winnipeg|Halifax|St_Johns|Regina|Moncton|Calgary|Whitehorse|Yellowknife|Iqaluit)$|^Canada\//, 'CAD'],
  [/^America\/(?:Phoenix|Detroit|Anchorage|Boise|Juneau|Puerto_Rico|Indiana|Kentucky|Guayaquil|El_Salvador|Panama)|^Pacific\/Honolulu$|^US\//, 'USD'],
  [/^America\/(?:Fortaleza|Recife|Manaus|Bahia|Belem|Cuiaba|Campo_Grande|Maceio|Araguaina|Porto_Velho|Rio_Branco|Boa_Vista|Santarem|Noronha)$/, 'BRL'],
  [/^America\/(?:Mexico_City|Tijuana|Monterrey|Cancun|Merida|Hermosillo|Chihuahua|Mazatlan|Ciudad_Juarez|Matamoros|Ojinaga|Bahia_Banderas)$/, 'MXN'],
  [/^America\/(?:Argentina|Buenos_Aires)/, 'ARS'], [/^America\/Bogota$/, 'COP'], [/^America\/(?:Santiago|Punta_Arenas)$/, 'CLP'], [/^America\/Lima$/, 'PEN'], [/^America\/Montevideo$/, 'UYU'], [/^Australia\//, 'AUD'],
  [/^Pacific\/Auckland$/, 'NZD'], [/^Africa\/Johannesburg$/, 'ZAR'], [/^Asia\/Singapore$/, 'SGD'], [/^Africa\/(?:Ouagadougou|Porto-Novo|Lome|Niamey|Bissau)$/, 'XOF'], [/^Africa\/(?:Libreville|Brazzaville|Ndjamena|Bangui|Malabo)$/, 'XAF'],
  [/^Pacific\/Wallis$/, 'XPF'], [/^Africa\/Luanda$/, 'AOA'], [/^Africa\/Maputo$/, 'MZN'], [/^Atlantic\/Cape_Verde$/, 'CVE'], [/^Africa\/(?:Kinshasa|Lubumbashi)$/, 'CDF'], [/^Africa\/Conakry$/, 'GNF'],
  [/^Europe\/Prague$/, 'CZK'], [/^Europe\/Budapest$/, 'HUF'], [/^Europe\/(?:Kyiv|Kiev)$/, 'UAH'],
]
/** La monnaie du pays de ce téléphone : le pays qu'on a confirmé, sinon son fuseau, sinon la région de sa langue ; à défaut, l'euro. */
export function deviseDetectee(fuseau?: string, region?: string, confirme: string | null = paysConfirme()?.code ?? null): string {
  try { fuseau ??= Intl.DateTimeFormat().resolvedOptions().timeZone; region ??= navigator.language } catch { /* un vieux téléphone : l'euro */ }
  const autre = DU_FUSEAU.find(([r]) => r.test(fuseau ?? ''))?.[1], r = /[-_]([A-Z]{2})\b/.exec(region ?? '')?.[1] ?? ''
  if (confirme) {
    // (le Canada n'a pas sa ligne ; et là où Nidoo ne connaît pas le pays, il a proposé la France)
    if (confirme === 'US' && (autre === 'CAD' || r === 'CA')) return 'CAD'
    if (!(confirme === 'FR' && autre && r !== 'FR')) return DU_PAYS[confirme] ?? 'EUR'
  }
  return autre ?? DU_PAYS[paysReconnu(fuseau, undefined)?.code ?? ''] ?? (paysReconnu(fuseau, undefined) ? 'EUR' : DU_PAYS[r]) ?? 'EUR'
}
/** La même, pour la maison : en vacances à Marrakech, un numéro en +33 dit encore que c'est une maison en euros. */
export const deviseDuTelephone = (numero?: string | null) => deviseDetectee(undefined, undefined, paysConfirme()?.code ?? (numero?.trim().startsWith('+') ? paysDe(numero)?.code : null) ?? null)

// ───── Celle de la maison ouverte ─────
let courante = 'EUR'
export const devise = (): string => courante
export const mettreDevise = (d: string | null | undefined) => { courante = d && /^[A-Z]{3}$/.test(d) ? d : 'EUR' }
export const signe = (d = courante) => fiche(d).s
export const decimales = (d = courante) => fiche(d).d
/** Le budget du mois avance de 50 € en 50 €, de 25 000 F CFA en 25 000 F CFA ; en centièmes. */
export const pasDuMois = (d = courante) => fiche(d).pas * 100
/** Au-delà, c'est une faute de frappe : un million d'euros, et ce qui y ressemble ailleurs. */
export const plafond = (d = courante) => Math.min(1e11, 1e8 * Math.max(1, fiche(d).pas / 50))
/** « livre sterling », « Pfund Sterling » : son nom, dans la langue de l'appli. */
export function nomDevise(d: string): string {
  try { const n = new Intl.DisplayNames([langueDite()], { type: 'currency' }).of(d) ?? d; return n.charAt(0).toUpperCase() + n.slice(1) } catch { return d }
}

const milliers = (n: number, l: string) => String(n).replace(/\B(?=(\d{3})+$)/g, l === 'en' ? ',' : '\u202f')
/** Les chiffres seuls : « 84,20 », « 12 500 ». */
export function chiffres(c: number, rond = false, d = courante, l: string = langueDite()): string {
  const x = Math.abs(c), n = rond ? 0 : fiche(d).d, v = l === 'en' ? '.' : ','
  return n ? `${milliers(Math.trunc(Math.round(x) / 100), l)}${v}${String(Math.round(x) % 100).padStart(2, '0')}${n === 3 ? '0' : ''}` : milliers(Math.round(x / 100), l)
}
/** « 84,20 € », « £84.20 », « R$ 84,20 », « 12 500 F CFA ». `c` : en centièmes ; `rond` : sans les centimes. */
export function prix(c: number, rond = false, d = courante, l: string = langueDite()): string {
  const s = fiche(d).s, n = chiffres(c, rond, d, l), moins = c < 0 && !/^[0,.]+$/.test(n) ? '−' : ''
  return moins + (l === 'en' && !/[A-Za-zÀ-ž]$/.test(s) ? s + (s.length > 1 ? '\u00a0' : '') + n : l === 'pt' && d === 'BRL' ? `${s}\u00a0${n}` : `${n}\u00a0${s}`)
}
/** Sous une image : « 250 062 F » (« F CFA » passait sur deux lignes). */
export const prixCourt = (c: number, d = courante) => prix(c, true, d).replace('F\u00a0CFA', 'F').replace('F CFA', 'F')
/** Au-dessus d'une barre, il n'y a la place que de huit signes : « 1 442 € », « 308 012 », « 4,2 M ». */
export function prixBarre(c: number, d = courante): string {
  const p = prixCourt(c, d), u = Math.abs(c) / 100
  if (p.length < 9) return p
  return u < 1e6 ? chiffres(c, true, d) : `${(Math.round(u / 1e5) / 10).toString().replace('.', virgule())} M`
}
/** Le signe se met devant (« £ », en anglais ; « R$ ») : dans un champ, il s'écrit du même côté. */
export const signeDevant = (d = courante) => /^\D/.test(prix(100, false, d))

/** Ce qu'on a tapé, en centièmes ; null si ce n'est pas un montant. « 84,2 », « 84.20 € », « 1 240 » ; sans centimes, « 12.500 » fait douze mille. */
export function lirePrix(t: string, d = courante): number | null {
  // (« 1,240 » fait mille deux cent quarante en anglais)
  const n = fiche(d).d, net = t.replace(/[^\d.,]/g, '').replace(/^\d{1,3}(?:,\d{3})+(?=$|\.)/, (x) => (langueDite() === 'en' ? x.replace(/,/g, '') : x)), x = n ? net.replace(/[.,](?=\d{3}[.,])/g, '') : net.replace(/[.,](?=\d{3}(?:\D|$))/g, '').replace(/[.,]\d{0,2}$/, '')
  if (/^\s*[-−]/.test(t)) return null
  const m = /^(\d{1,10})(?:[.,](\d{0,3}))?$/.exec(x)
  if (!m || (n < 3 && (m[2] ?? '').length > 2)) return null
  const c = Number(m[1]) * 100 + Number((m[2] ?? '').slice(0, 2).padEnd(2, '0'))
  return c > 0 && c <= plafond(d) ? c : null
}
/** Dans le champ : « 84,20 », « 12 » ; sans centimes, « 12 500 ». */
export const ecrireChamp = (c: number, d = courante) => (!fiche(d).d ? milliers(Math.round(c / 100), langueDite()) : c % 100 ? `${Math.trunc(c / 100)}${virgule()}${String(c % 100).padStart(2, '0')}` : String(Math.round(c / 100)))
/** Pendant qu'on tape : des chiffres et une virgule ; sans centimes, « 450000 » se lit mieux « 450 000 ». */
export function taper(t: string, d = courante): string {
  if (fiche(d).d) return t.replace(/[^\d.,]/g, '').slice(0, 14)
  const n = t.replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, 10)
  return n && milliers(Number(n), langueDite())
}
