// « Dentiste le 5 janvier à 10 heures, heure de Paris » (Elisa, 26 déc. : « et Siri, c'est l'heure de Paris ou celle qu'on a
// choisie ? ») : l'endroit dont on dit l'heure, et la phrase sans lui. Une ville, un pays, « heure française », « heure de la
// maison », « heure d'ici ». Un mot inconnu n'est pas une heure d'ailleurs : « l'heure du conte » reste l'heure du conte.
// (Pas de « (?<= » ici : l'iPhone d'avant iOS 16.4 ne le connaît pas.)
import { decalage, villeDe } from './fuseau'
import ZONES from './fuseaux.json'
import { plat } from './orthographe'

/** Comme on les dit en français, quand ce n'est pas la ville du fuseau. */
const AUTREMENT: Record<string, string> = {
  'Europe/Paris': 'france|francais|francaise|metropole|hexagone|lyon|marseille|toulouse|bordeaux|lille|nice|nantes|strasbourg|montpellier|rennes|corse',
  'Europe/London': 'angleterre|anglaise|royaume uni|grande bretagne|britannique|ecosse|edimbourg|manchester|liverpool', 'Europe/Dublin': 'irlande|irlandaise',
  'Europe/Lisbon': 'portugal|portugaise|porto', 'Europe/Madrid': 'espagne|espagnole|barcelone|seville|malaga|ibiza|majorque|baleares', 'Atlantic/Canary': 'tenerife|gran canaria|lanzarote|fuerteventura',
  'Europe/Rome': 'italie|italienne|milan|venise|naples|sicile|sardaigne|turin', 'Europe/Athens': 'grece|grecque|crete|santorin|mykonos', 'Europe/Istanbul': 'turquie|turque|antalya', 'Asia/Nicosia': 'chypre',
  'Europe/Brussels': 'belgique|belge', 'Europe/Zurich': 'suisse|geneve|lausanne', 'Europe/Berlin': 'allemagne|allemande|munich|francfort|hambourg', 'Europe/Amsterdam': 'pays bas|hollande|neerlandaise',
  'Europe/Vienna': 'autriche|autrichienne', 'Europe/Warsaw': 'pologne|polonaise|cracovie', 'Europe/Copenhagen': 'danemark|danoise', 'Europe/Stockholm': 'suede|suedoise', 'Europe/Oslo': 'norvege|norvegienne',
  'Europe/Helsinki': 'finlande|finlandaise', 'Atlantic/Reykjavik': 'islande|islandaise', 'Europe/Prague': 'republique tcheque|tcheque', 'Europe/Budapest': 'hongrie|hongroise', 'Europe/Bucharest': 'roumanie|roumaine|bucarest',
  'Europe/Zagreb': 'croatie|croate|dubrovnik', 'Europe/Sofia': 'bulgarie|bulgare', 'Europe/Malta': 'malte|maltaise', 'Europe/Belgrade': 'serbie|serbe', 'Europe/Kyiv': 'ukraine|ukrainienne',
  'Africa/Casablanca': 'maroc|marocaine|marrakech|rabat|agadir|tanger|fes|essaouira', 'Africa/Algiers': 'algerie|algerienne|oran|constantine|kabylie', 'Africa/Tunis': 'tunisie|tunisienne|djerba|hammamet|sousse',
  'Africa/Cairo': 'egypte|egyptienne|caire|louxor|hurghada', 'Africa/Dakar': 'senegal|senegalaise', 'Africa/Abidjan': 'cote d ivoire|ivoirienne', 'Africa/Douala': 'cameroun|camerounaise|yaounde', 'Africa/Bamako': 'mali|malienne',
  'Africa/Lome': 'togo|togolaise', 'Africa/Porto-Novo': 'benin|beninoise|cotonou', 'Africa/Ouagadougou': 'burkina|burkina faso|burkinabe', 'Africa/Conakry': 'guinee|guineenne', 'Africa/Libreville': 'gabon|gabonaise',
  'Africa/Johannesburg': 'afrique du sud|cap', 'Africa/Nairobi': 'kenya|kenyane', 'Africa/Dar_es_Salaam': 'tanzanie|zanzibar', 'Atlantic/Cape_Verde': 'cap vert', 'Africa/Addis_Ababa': 'ethiopie',
  'Indian/Antananarivo': 'madagascar|malgache|tananarive', 'Indian/Mauritius': 'ile maurice|mauricienne', 'Indian/Reunion': 'ile de la reunion|reunionnaise|saint denis de la reunion', 'Indian/Mahe': 'seychelles', 'Indian/Comoro': 'comores',
  'America/Martinique': 'fort de france|martiniquaise|antilles|antillaise', 'America/Guadeloupe': 'pointe a pitre|guadeloupeenne', 'America/Cayenne': 'guyane|guyanaise', 'America/Miquelon': 'saint pierre et miquelon', 'America/Marigot': 'saint martin',
  'America/St_Barthelemy': 'saint barth|saint barthelemy', 'Pacific/Noumea': 'nouvelle caledonie|caledonie|caledonienne', 'Pacific/Tahiti': 'polynesie|polynesienne|papeete|bora bora|moorea', 'Pacific/Wallis': 'wallis et futuna',
  'America/New_York': 'boston|miami|washington|orlando|philadelphie|atlanta|floride', 'America/Chicago': 'dallas|houston|texas|nouvelle orleans', 'America/Los_Angeles': 'san francisco|las vegas|californie|californienne|seattle|san diego',
  'Pacific/Honolulu': 'hawai|hawaii', 'America/Montreal': 'quebec|quebecoise|ottawa', 'America/Mexico_City': 'mexique|mexicaine', 'America/Havana': 'cuba|cubaine|havane', 'America/Santo_Domingo': 'republique dominicaine|punta cana|saint domingue',
  'America/Port-au-Prince': 'haiti|haitienne', 'America/Jamaica': 'jamaique', 'America/Sao_Paulo': 'bresil|bresilienne|rio|rio de janeiro', 'America/Buenos_Aires': 'argentine', 'America/Santiago': 'chili|chilienne',
  'America/Lima': 'perou|peruvienne', 'America/Bogota': 'colombie|colombienne', 'America/Guayaquil': 'equateur',
  'Asia/Bangkok': 'thailande|thailandaise|thai|phuket|chiang mai|koh samui|ko samui|krabi|pattaya', 'Asia/Ho_Chi_Minh': 'vietnam|vietnamienne|viet nam|hanoi|ho chi minh', 'Asia/Phnom_Penh': 'cambodge|cambodgienne|siem reap|angkor',
  'Asia/Vientiane': 'laos|laotienne', 'Asia/Kuala_Lumpur': 'malaisie|malaisienne', 'Asia/Makassar': 'denpasar|ubud|lombok', 'Asia/Manila': 'philippines|manille', 'Asia/Yangon': 'birmanie|myanmar',
  'Asia/Tokyo': 'japon|japonaise|osaka|kyoto|okinawa', 'Asia/Seoul': 'coree|coree du sud|coreenne', 'Asia/Shanghai': 'chine|chinoise|pekin|canton', 'Asia/Taipei': 'taiwan|taiwanaise', 'Asia/Hong_Kong': 'hongkong',
  'Asia/Kolkata': 'inde|indienne|new delhi|bombay|mumbai|goa|calcutta', 'Asia/Colombo': 'sri lanka', 'Asia/Kathmandu': 'nepal|nepalaise', 'Asia/Karachi': 'pakistan|pakistanaise|islamabad|lahore', 'Asia/Dhaka': 'bangladesh',
  'Asia/Dubai': 'emirats|emirats arabes unis|abu dhabi|abou dabi|abou dhabi', 'Asia/Riyadh': 'arabie saoudite|arabie|saoudienne|mecque|medine|riyad|djeddah', 'Asia/Qatar': 'doha', 'Asia/Beirut': 'liban|libanaise',
  'Asia/Jerusalem': 'israel|israelienne', 'Asia/Amman': 'jordanie', 'Asia/Tbilisi': 'georgie|tbilissi', 'Asia/Yerevan': 'armenie|armenienne|erevan', 'Asia/Baku': 'bakou|azerbaidjan', 'Asia/Tehran': 'iran|iranienne', 'Asia/Baghdad': 'bagdad|irak',
  'Australia/Sydney': 'canberra', 'Pacific/Auckland': 'nouvelle zelande|neo zelandaise', 'Pacific/Fiji': 'fidji',
}
/** Des noms de fuseaux qui sont d'abord un mot ou un prénom : « l'heure de l'oral », « l'heure de Sofia ». */
const PAS_UNE_VILLE = new Set('oral|nome|center|central|east|west|north|south|general|act|nsw|lhi|wake|truk|currie|creston|resolute|virgin|christmas|easter|victoria|regina|sofia|samara|rosario|kirov|gambier|stanley|palau|niue|midway|samoa|jersey'.split('|'))
const REGIONS = ['Europe', 'Africa', 'America', 'Asia', 'Atlantic', 'Australia', 'Indian', 'Pacific']

let noms: Map<string, string> | null = null
/** « bangkok », « la reunion » et « reunion », « thailande » → le fuseau. */
function lesNoms(): Map<string, string> {
  if (noms) return noms
  noms = new Map()
  const met = (nom: string, zone: string) => {
    const n = plat(nom)
    if (n.length < 3 || PAS_UNE_VILLE.has(n) || noms!.has(n)) return
    noms!.set(n, zone)
    met(n.replace(/^(?:la|le|les) /, ''), zone)
  }
  for (const [zone, l] of Object.entries(AUTREMENT)) for (const n of l.split('|')) met(n, zone)
  for (const r of REGIONS) {
    for (const v of (ZONES as Record<string, string>)[r].split('|')) {
      const nom = v.split(' ')[0], zone = `${r}/${nom}`
      met(villeDe(zone), zone)
      met((nom.split('/').pop() ?? nom).replace(/_/g, ' '), zone)
    }
  }
  return noms
}

const connue = (zone: string) => decalage(zone, new Date(0)) !== null
/** Le fuseau d'un endroit dit : « Bangkok », « la Thaïlande », « métropole ». `sauf` : les prénoms de la maison. */
export function zoneDe(nom: string, sauf: readonly string[] = []): string | null {
  const n = plat(nom), zone = lesNoms().get(n)
  return zone && !sauf.some((x) => plat(x) === n) && connue(zone) ? zone : null
}

const ICI = /^(?:ici|locale?|sur place|la ou (?:je suis|on est|nous sommes))$/
const MAISON = /^(?:(?:la |notre |ma )?maison|chez (?:nous|moi)|a la maison|domicile)$/
const HEURE = /(^|[\s,(]+)((?:à|en|sur|selon)\s+l’|(?:à|en)\s+|l’)?(?:heure|fuseau(?:\s+horaire)?)\s+(?:(?:de\s+la|de\s+l’|de|du|des|à\s+la|en|à|au|aux)\s+|(?:de\s+l|d)’)?/gi
/** « 1 heure de Paris », « une heure de Paris » : le trajet. (« 10 h 30 heure de Paris » : c'est bien l'heure.) */
const TRAJET = /(?:^|[\s’])(?:une?|demie?|quart d|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|\d{1,2})$/i
const MINUTES = /(?:^|[\s\d])h(?:eures?)?\s+(?:\d{1,2}|[a-zé-]+)$/i

export type Lieux = { ici: string | null; /** où est la maison, si on le sait */ maison?: string | null; /** les prénoms : jamais une ville */ prenoms?: readonly string[] }
/** L'endroit dont on dit l'heure, et le reste de la phrase ; null : rien de dit, c'est l'heure d'ici. */
export function fuseauDit(texte: string, { ici, maison, prenoms = [] }: Lieux): { texte: string; zone: string } | null {
  const t = texte.replace(/[ʼ']/g, '’')
  HEURE.lastIndex = 0
  for (let m = HEURE.exec(t); m; m = HEURE.exec(t)) {
    const avant = t.slice(0, m.index), fin = m.index + m[0].length
    HEURE.lastIndex = m.index + m[1].length + 1
    if (!m[2] && TRAJET.test(avant) && !MINUTES.test(avant)) continue
    // ce que l'iPhone écrit lui-même (IntentHandler.swift) : « fuseau Europe/Paris »
    const iana = /^([A-Z][A-Za-z_]+\/[A-Za-z_/+-]+\d*)(?=$|[\s,)])/.exec(t.slice(fin))
    const mots = [...t.slice(fin).matchAll(/[^\s,.;:!?()]+/g)].slice(0, 6)
    for (let n = iana ? 1 : mots.length; n > 0; n--) {
      const bout = iana ? iana[0].length : mots[n - 1].index! + mots[n - 1][0].length
      const dit = t.slice(fin, fin + bout)
      if (/[,.;:!?()]/.test(dit) && !iana) continue
      const p = plat(dit)
      const zone = iana ? (connue(dit) ? dit : null) : ICI.test(p) ? ici : MAISON.test(p) && !/^\s+(?:de|des|du)\s/i.test(t.slice(fin + bout)) ? maison ?? null : zoneDe(dit, prenoms)
      if (!zone) continue
      const apres = t.slice(fin + bout).replace(/^\)/, '')
      return { texte: `${avant}${/^[\s,]/.test(apres) || !apres ? '' : ' '}${apres}`.replace(/\s+/g, ' ').replace(/^[\s,]+|[\s,]+$/g, ''), zone }
    }
  }
  return null
}

/** « Dentiste à Paris », dit de Bangkok : l'heure d'un endroit de chez nous est celle de chez nous. */
export function chezNousDit(texte: string, maison: string, le: Date, prenoms: readonly string[] = []): boolean {
  const la = decalage(maison, le)
  return [...texte.matchAll(/(?:^|\s)(?:à|en|au|aux)\s+([^\s,.;:!?()]+(?:\s+[^\s,.;:!?()]+){0,2})/gi)].some(([, x]) => {
    const mots = x.split(/\s+/)
    return mots.some((_, i) => { const z = zoneDe(mots.slice(0, i + 1).join(' '), prenoms); return !!z && decalage(z, le) === la })
  })
}
