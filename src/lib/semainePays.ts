// La semaine et l'école selon le pays (l'audit international du 28 déc. : un calendrier qui commence le lundi aux États-Unis, le dimanche
// rangé après deux jours vides là où l'école va du dimanche au jeudi, et le 14 juillet férié partout). Les pays sont ceux d'Unicode
// (CLDR, « weekInfo »), écrits ici pour ne pas dépendre de la version de l'iPhone.
import { paysConfirme, paysReconnu } from './pays'

const codes = (l: string) => new Set(l.toUpperCase().split('-'))
/** Le calendrier s'y ouvre le dimanche. */
const DIMANCHE = codes('ag-as-bd-br-bs-bt-bw-bz-ca-co-dm-do-et-gt-hk-hn-id-il-in-is-jm-jp-ke-kh-kr-la-mm-mo-mt-mx-mz-ni-np-pa-pe-ph-pk-pr-pt-py-sa-sg-sv-th-tt-tw-us-ve-ye-za-zw')
/** … ou le samedi. */
const SAMEDI = codes('af-bh-dj-dz-eg-iq-ir-jo-kw-ly-om-qa-sd-sy')
/** Le week-end y est le vendredi et le samedi : l'école va du dimanche au jeudi. */
const DIMANCHE_JEUDI = codes('bh-dz-eg-il-iq-jo-kw-ly-om-qa-sa-sd-sy-ye')
/** La France et l'outre-mer : leurs jours fériés sont ceux de src/lib/joursSpeciaux.ts. */
const FRANCAIS = new Set(['FR', 'GP', 'GF', 'MQ', 'NC', 'PF', 'RE', 'YT', 'PM', 'BL', 'MF', 'WF'])

/** Les fuseaux des pays que la liste de l'accueil (src/lib/telephone.ts) ne propose pas, et où la semaine n'est pas celle de la France. */
const ZONES: Record<string, string> = {
  MX: 'America/Mexico_City America/Monterrey America/Tijuana America/Cancun', CO: 'America/Bogota', PE: 'America/Lima', VE: 'America/Caracas', PA: 'America/Panama', GT: 'America/Guatemala',
  DO: 'America/Santo_Domingo', SV: 'America/El_Salvador', HN: 'America/Tegucigalpa', NI: 'America/Managua', PY: 'America/Asuncion', JM: 'America/Jamaica', PR: 'America/Puerto_Rico',
  CA: 'America/Halifax America/Winnipeg America/Edmonton America/Regina America/St_Johns', US: 'America/Phoenix America/Anchorage America/Detroit Pacific/Honolulu',
  BR: 'America/Fortaleza America/Bahia America/Recife America/Manaus America/Belem America/Cuiaba', KR: 'Asia/Seoul', HK: 'Asia/Hong_Kong', MO: 'Asia/Macau', TW: 'Asia/Taipei',
  PH: 'Asia/Manila', SG: 'Asia/Singapore', ID: 'Asia/Jakarta Asia/Makassar Asia/Jayapura', TH: 'Asia/Bangkok', KH: 'Asia/Phnom_Penh', LA: 'Asia/Vientiane', MM: 'Asia/Yangon Asia/Rangoon',
  PK: 'Asia/Karachi', BD: 'Asia/Dhaka', NP: 'Asia/Kathmandu Asia/Katmandu', AE: 'Asia/Dubai', SA: 'Asia/Riyadh', YE: 'Asia/Aden', QA: 'Asia/Qatar', BH: 'Asia/Bahrain', KW: 'Asia/Kuwait',
  IQ: 'Asia/Baghdad', JO: 'Asia/Amman', SY: 'Asia/Damascus', OM: 'Asia/Muscat', IR: 'Asia/Tehran', AF: 'Asia/Kabul', LY: 'Africa/Tripoli', SD: 'Africa/Khartoum', DJ: 'Africa/Djibouti',
  ET: 'Africa/Addis_Ababa', KE: 'Africa/Nairobi', ZA: 'Africa/Johannesburg', MZ: 'Africa/Maputo', ZW: 'Africa/Harare', BW: 'Africa/Gaborone', PT: 'Atlantic/Madeira Atlantic/Azores',
  IS: 'Atlantic/Reykjavik', MT: 'Europe/Malta',
}
const FUSEAUX: Record<string, string> = Object.fromEntries(Object.entries(ZONES).flatMap(([pays, l]) => l.split(' ').map((z) => [z, pays])))

/** Le pays d'après le téléphone : le pays choisi, sinon le fuseau de la maison (pas celui du voyage), sinon la région de sa langue. Un
 *  pays que la liste ne propose pas : elle répond « France » faute de mieux ; hors du français, le fuseau en sait plus. */
export function codePays(choisi: string | null, fuseau: string | undefined, langueTel: string | undefined, langueAppli = 'fr'): string {
  const autre = FUSEAUX[fuseau ?? '']
  if (choisi && !(choisi === 'FR' && autre && langueAppli !== 'fr')) return choisi
  return autre ?? paysReconnu(fuseau, undefined)?.code ?? /[-_]([A-Z]{2})\b/.exec(langueTel ?? '')?.[1] ?? 'FR'
}
/** Celui de cette maison, d'après ce téléphone. */
export function paysMaison(): string {
  if (typeof window === 'undefined' && typeof document === 'undefined') return 'FR'
  let maison: string | null = null
  try { maison = localStorage.getItem('nidoo.fuseau.maison') } catch { /* celui d'ici */ }
  return codePays(paysConfirme()?.code ?? null, maison ?? Intl.DateTimeFormat().resolvedOptions().timeZone, navigator.language, document.documentElement.lang || 'fr')
}

/** Le premier jour d'une semaine de calendrier : 1 le lundi, 6 le samedi, 7 le dimanche. */
export const premierJour = (pays = paysMaison()): 1 | 6 | 7 => (DIMANCHE.has(pays) ? 7 : SAMEDI.has(pays) ? 6 : 1)
/** Les jours d'école habituels, dans l'ordre (1 lundi … 7 dimanche). */
export const joursEcole = (pays = paysMaison()): number[] => (DIMANCHE_JEUDI.has(pays) ? [7, 1, 2, 3, 4] : [1, 2, 3, 4, 5])
/** Les jours fériés que Nidoo connaît sont ceux de la France. */
export const feriesFrancais = (pays = paysMaison()): boolean => FRANCAIS.has(pays)

/** Sept choses rangées du lundi au dimanche, à partir du premier jour de la semaine. */
export const depuisLe = <T,>(l: readonly T[], premier: number): T[] => [...l.slice(premier - 1), ...l.slice(0, premier - 1)]
/** Les sept jours (1 lundi … 7 dimanche), à partir du premier. */
export const septJours = (premier: number): number[] => depuisLe([1, 2, 3, 4, 5, 6, 7], premier)

/** Les jours à montrer dans un emploi du temps, dans l'ordre : ceux de l'école, et les autres seulement si quelque chose y tombe. En France,
 *  le dimanche reste au bout ; là où la semaine s'ouvre le dimanche, il passe devant. */
export function joursAffiches(occupes: Iterable<number>, pays = paysMaison()): number[] {
  const o = new Set(occupes), ecole = joursEcole(pays), premier = premierJour(pays)
  const depart = premier === 6 && o.has(6) ? 6 : ecole[0] === 7 || (premier !== 1 && o.has(7)) ? 7 : 1
  const ordre = septJours(depart)
  const dernier = Math.max(...[...ecole, ...o].map((j) => ordre.indexOf(j)))
  return ordre.slice(0, dernier + 1)
}
