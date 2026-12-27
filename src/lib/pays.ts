// Mon pays (Elisa, 17 déc. : « vous êtes en France, est-ce que c'est ça ou modifier ? ») : deviné d'après le fuseau
// horaire du téléphone (rien à autoriser), confirmé à l'accueil, gardé sur ce téléphone. Il donne l'indicatif proposé
// pour un numéro, et dit si les numéros d'urgence affichés (ceux de la France) sont les bons.
import { FRANCE, PAYS, type Pays } from './telephone'

const CLE = 'nidoo.pays'

const FUSEAUX: Record<string, string> = {
  'Europe/Paris': 'FR', 'America/Guadeloupe': 'GP', 'America/Marigot': 'GP', 'America/St_Barthelemy': 'GP', 'America/Cayenne': 'GF', 'America/Martinique': 'MQ',
  'Pacific/Noumea': 'NC', 'Pacific/Tahiti': 'PF', 'Pacific/Marquesas': 'PF', 'Pacific/Gambier': 'PF', 'Indian/Reunion': 'RE', 'Indian/Mayotte': 'RE',
  'Europe/Berlin': 'DE', 'Africa/Algiers': 'DZ', 'Europe/Vienna': 'AT', 'Europe/Brussels': 'BE', 'America/Sao_Paulo': 'BR', 'Africa/Douala': 'CM',
  'Asia/Shanghai': 'CN', 'Indian/Comoro': 'KM', 'Africa/Abidjan': 'CI', 'Europe/Copenhagen': 'DK', 'Africa/Cairo': 'EG', 'Europe/Madrid': 'ES', 'Atlantic/Canary': 'ES',
  'America/New_York': 'US', 'America/Chicago': 'US', 'America/Denver': 'US', 'America/Los_Angeles': 'US', 'America/Toronto': 'US', 'America/Montreal': 'US', 'America/Vancouver': 'US',
  'Europe/Athens': 'GR', 'America/Port-au-Prince': 'HT', 'Asia/Kolkata': 'IN', 'Asia/Calcutta': 'IN', 'Europe/Dublin': 'IE', 'Asia/Jerusalem': 'IL', 'Europe/Rome': 'IT',
  'Asia/Tokyo': 'JP', 'Asia/Beirut': 'LB', 'Europe/Luxembourg': 'LU', 'Indian/Antananarivo': 'MG', 'Africa/Bamako': 'ML', 'Africa/Casablanca': 'MA', 'Europe/Monaco': 'MC',
  'Europe/Oslo': 'NO', 'Europe/Amsterdam': 'NL', 'Europe/Warsaw': 'PL', 'Europe/Lisbon': 'PT', 'Europe/Bucharest': 'RO', 'Europe/London': 'GB', 'Europe/Moscow': 'RU',
  'Africa/Dakar': 'SN', 'Europe/Stockholm': 'SE', 'Europe/Zurich': 'CH', 'Africa/Tunis': 'TN', 'Europe/Istanbul': 'TR', 'Asia/Ho_Chi_Minh': 'VN', 'Asia/Saigon': 'VN',
}

/** « en France », « au Maroc », « aux Pays-Bas », « à Madagascar ». */
const LIEUX: Record<string, string> = {
  RE: 'à La Réunion ou à Mayotte', BR: 'au Brésil', CM: 'au Cameroun', KM: 'aux Comores', DK: 'au Danemark', US: 'aux États-Unis ou au Canada', JP: 'au Japon', LB: 'au Liban',
  LU: 'au Luxembourg', MG: 'à Madagascar', ML: 'au Mali', MA: 'au Maroc', MC: 'à Monaco', NL: 'aux Pays-Bas', PT: 'au Portugal', GB: 'au Royaume-Uni', SN: 'au Sénégal', VN: 'au Viêt Nam',
}
export const dansLePays = (p: Pays) => LIEUX[p.code] ?? `en ${p.nom}`

/** « au-dessus d'Annecy », « de Lyon », « du Havre », « des Ulis », « de La Rochelle » : le petit mot, puis la ville. */
export function deVille(nom: string): [string, string] {
  const n = nom.trim()
  if (/^le /i.test(n)) return ['du ', n.slice(3)]
  if (/^les /i.test(n)) return ['des ', n.slice(4)]
  return [/^([aeiouyàâäéèêëîïôöûüœæ]|h[eéèiîy])/i.test(n) ? 'd’' : 'de ', n]
}

const parCode = (code: string | null | undefined) => PAYS.find((p) => p.code === code) ?? null

/** Le pays que dit le téléphone : son fuseau d'abord, la région de sa langue ensuite ; null : on ne sait pas. */
export function paysReconnu(fuseau: string | undefined, langue: string | undefined): Pays | null {
  const region = /[-_]([A-Z]{2})\b/.exec(langue ?? '')?.[1]
  return parCode(FUSEAUX[fuseau ?? '']) ?? parCode(region === 'CA' ? 'US' : region === 'YT' ? 'RE' : region)
}
/** Le même, la France si on ne sait pas. */
export const devinerPays = (fuseau: string | undefined, langue: string | undefined): Pays => paysReconnu(fuseau, langue) ?? FRANCE

/** Le pays confirmé (null : jamais demandé). */
export function paysConfirme(): Pays | null {
  try {
    return parCode(localStorage.getItem(CLE))
  } catch {
    return null
  }
}
export function garderPays(p: Pays) {
  try {
    localStorage.setItem(CLE, p.code)
  } catch {
    /* tant pis : il vaut pour cette fois */
  }
}

/** Le pays confirmé, sinon la France (comme avant ; dans une autre langue, celui du téléphone) : l'indicatif proposé devant un numéro. */
export const paysParDefaut = (): Pays => paysConfirme() ?? (typeof document === 'undefined' || document.documentElement.lang === 'fr' ? FRANCE : paysDuTelephone())
export const paysDuTelephone = (): Pays => {
  try {
    return devinerPays(Intl.DateTimeFormat().resolvedOptions().timeZone, navigator.language)
  } catch {
    return FRANCE
  }
}

/** La France et l'outre-mer : le 15, le 17 et le 18 y sont les bons numéros. */
const FRANCAIS = ['FR', 'GP', 'GF', 'MQ', 'NC', 'PF', 'RE']
export const numerosFrancais = (p: Pays) => FRANCAIS.includes(p.code)
