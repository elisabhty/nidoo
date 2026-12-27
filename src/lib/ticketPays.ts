// De quel pays est ce papier (Elisa, 27 déc. : « Un ticket étranger sans aucun signe de monnaie est pris pour la monnaie de la maison. Corrige ») :
// le numéro d'entreprise, la taxe, l'indicatif, le code postal, la ville, l'enseigne. Un indice officiel suffit ; une ville seule aussi, sauf dans
// un nom de rue (« rue de Londres ») ou dans le nom du magasin (« Le Marrakech », à Lyon). Au moindre doute, null : c'est la monnaie de la maison.

/** Ce qui ne trompe pas (3 points) : [monnaie, ce qu'on cherche dans tout le papier] */
const OFFICIEL: [string, RegExp][] = [
  ['EUR', /\bSIRE[TN]\b|\bNAF\b|\bAPE\b.{0,3}\d{4}|\bFR ?\d{2} ?\d{3} ?\d{3} ?\d{3}\b|\bP\.? ?IVA\b|\bPARTITA IVA\b|\bUST-?ID|\bSTEUER-?NR|\bN\.?I\.?F\.? ?:? ?[A-Z]\d{7,8}\b|\bC\.?I\.?F\.? ?:? ?[A-Z]\d{7}|\bCONTRIBUINTE\b|\bNIPC\b|\bATCUD\b|\+ ?(?:33|34|39|49|32|351|352|353|43|31|262|590|594|596|377)\b|\bB\.?T\.?W\.? ?(?:NR|BE|NL)|\bBCE ?0\d{3}/g],
  ['GBP', /\bVAT (?:REG|NO|NUMBER|REGISTRATION)[^\d\n]{0,12}(?:GB ?)?\d{3} ?\d{4} ?\d{2}\b|\bGB ?\d{3} ?\d{4} ?\d{2}\b|\+ ?44\b|\bCLUBCARD\b|\bNECTAR\b/g],
  ['USD', /\b(?:SALES|STATE|COUNTY) TAX\b|\bTAX \d\.\d{2,4} ?%|[A-Z]{3,}(?:, ?| )(?:AL|AZ|CA|CT|DC|FL|GA|HI|IL|IN|MA|MD|MI|MN|MO|NC|NJ|NV|NY|OH|PA|SC|TN|TX|UT|VA|WA|WI) \d{5}(?:-\d{4})?\b|[A-Z]{3,}, ?(?:CO|LA|OR) \d{5}\b/g],
  ['CAD', /\bT\.?P\.?S\.?\b.{0,24}\d|\bT\.?V\.?Q\.?\b|\bH\.?S\.?T\.?\b.{0,16}\d|\bQST\b|\b(?:QC|ON|BC|AB|MB|SK|NS|NB) ? ?[A-Z]\d[A-Z] ?\d[A-Z]\d\b/g],
  ['CHF', /\bCHE[- ]?\d{3}[. ]\d{3}[. ]\d{3}|\+ ?41\b|\bMWST?-?NR\b.{0,4}CHE/g],
  ['BRL', /\bCNPJ\b|\bNFC-?E\b|\bCUPOM FISCAL\b|\+ ?55\b/g],
  ['MXN', /\bR\.?F\.?C\.?\b ?:? ?[A-Z&]{3,4} ?-?\d{6}|\+ ?52\b/g],
  ['MAD', /\bI\.?C\.?E\.?\b ?:? ?\d{12,15}|\bCNSS\b.{0,12}\d|\bPATENTE\b ?:? ?\d{6}|\+ ?212\b/g],
  ['DZD', /\bN\.?I\.?S\.?\b ?:? ?\d{12,}|\+ ?213\b/g],
  ['TND', /\bMATRICULE FISCALE?\b|\bM\.?F\.? ?:? ?\d{6,7} ?\/? ?[A-Z]\b|\bTIMBRE FISCAL\b|\+ ?216\b/g],
  ['XOF', /\bNINEA\b|\+ ?(?:221|225|223|226|227|228|229)\b/g], ['XAF', /\+ ?(?:237|241|242|235|236)\b/g], ['XPF', /\+ ?(?:687|689)\b|\bT\.?G\.?C\.?\b ?\d|\bRIDET\b/g],
  ['INR', /\bGSTIN\b|\b[CS]GST\b|\bFSSAI\b|\+ ?91\b/g], ['AUD', /\bA\.?B\.?N\.?\b ?:? ?\d{2} ?\d{3}|\bEFTPOS\b|\+ ?61\b/g], ['NZD', /\+ ?64\b/g], ['ZAR', /\+ ?27\b/g], ['TRY', /\bKDV\b|\bTOPKDV\b|\+ ?90\b/g],
  ['PLN', /\bPARAGON FISKALNY\b|\bNIP\b ?:? ?\d{3}|\bSUMA PLN\b|\+ ?48\b/g], ['CZK', /\bDIC\b ?:? ?CZ|\+ ?420\b/g], ['RON', /\bBON FISCAL\b|\+ ?40\b/g], ['HUF', /\bADOSZAM\b|\bNYUGTA\b|\+ ?36\b/g],
  ['SEK', /\bORG\.? ?NR\b.{0,3}\d{6}-\d{4}|\bMOMS\b.{0,20}\b(?:12|25|6)[,.]00|\+ ?46\b/g], ['DKK', /\bCVR\b|\bDANKORT\b|\+ ?45\b/g], ['NOK', /\bMVA\b|\bORGNR\b.{0,3}\d{3} ?\d{3} ?\d{3}|\+ ?47\b/g], ['JPY', /\+ ?81\b|[内外]税|合計/g], ['EGP', /\+ ?20\b/g], ['MGA', /\+ ?261\b/g], ['HTG', /\+ ?509\b/g], ['LBP', /\+ ?961\b/g],
]
/** Le code postal anglais (2 points) : « SW1A 1AA », « M1 4BT » */
const POSTE_GB = /\b(?:[A-Z]{1,2}\d[A-Z\d]?) \d[A-Z]{2}\b/

const V = (s: string) => s.split(' ').map((x) => x.replace(/_/g, ' '))
/** Les villes (2 points), celles qu'on lit sur un ticket ; sans celles qui ont une sœur en France ou qui sont aussi un mot. */
const VILLES: Record<string, string[]> = {
  EUR: V('PARIS MARSEILLE LYON TOULOUSE NICE NANTES MONTPELLIER STRASBOURG BORDEAUX LILLE RENNES REIMS GRENOBLE DIJON ANGERS NIMES BRUXELLES LIEGE NAMUR CHARLEROI MADRID BARCELONA SEVILLA MALAGA LISBOA PORTO FARO ROMA MILANO NAPOLI TORINO FIRENZE VENEZIA BOLOGNA BERLIN MUNCHEN HAMBURG KOLN FRANKFURT STUTTGART DUBLIN AMSTERDAM LUXEMBOURG WIEN ATHENS'),
  GBP: V('LONDON LONDRES MANCHESTER BIRMINGHAM LIVERPOOL EDINBURGH GLASGOW BRISTOL LEEDS SHEFFIELD CARDIFF NEWCASTLE NOTTINGHAM OXFORD CAMBRIDGE BRIGHTON HEATHROW GATWICK'),
  USD: V('NEW_YORK BROOKLYN MANHATTAN LOS_ANGELES SAN_FRANCISCO CHICAGO MIAMI ORLANDO LAS_VEGAS BOSTON SEATTLE HOUSTON WASHINGTON_DC PHILADELPHIA SAN_DIEGO'),
  CAD: V('MONTREAL QUEBEC TORONTO OTTAWA VANCOUVER GATINEAU SHERBROOKE TROIS-RIVIERES CALGARY'), CHF: V('GENEVE LAUSANNE ZURICH ZUERICH BASEL BALE BERNE BERN NEUCHATEL MONTREUX LUGANO LUZERN WINTERTHUR'),
  BRL: V('SAO_PAULO RIO_DE_JANEIRO SALVADOR FORTALEZA BRASILIA BELO_HORIZONTE RECIFE CURITIBA PORTO_ALEGRE'), MXN: V('CDMX CIUDAD_DE_MEXICO GUADALAJARA MONTERREY CANCUN PLAYA_DEL_CARMEN TULUM PUEBLA OAXACA'),
  MAD: V('CASABLANCA RABAT MARRAKECH FES TANGER AGADIR MEKNES OUJDA TETOUAN ESSAOUIRA KENITRA'), DZD: V('ALGER ORAN CONSTANTINE ANNABA TLEMCEN BEJAIA SETIF BLIDA BATNA MOSTAGANEM TIZI_OUZOU'), TND: V('TUNIS SFAX SOUSSE HAMMAMET DJERBA MONASTIR BIZERTE NABEUL LA_MARSA GAMMARTH'),
  XOF: V('DAKAR ABIDJAN BAMAKO LOME COTONOU OUAGADOUGOU NIAMEY COCODY SALY THIES YAMOUSSOUKRO SAINT-LOUIS-DU-SENEGAL'), XAF: V('DOUALA YAOUNDE LIBREVILLE BRAZZAVILLE POINTE-NOIRE NDJAMENA PORT-GENTIL'), XPF: V('NOUMEA PAPEETE FAAA PUNAAUIA'),
  JPY: V('TOKYO OSAKA KYOTO NARITA YOKOHAMA'), INR: V('MUMBAI DELHI NEW_DELHI BANGALORE BENGALURU PUNE CHENNAI KOLKATA HYDERABAD'), TRY: V('ISTANBUL ANTALYA IZMIR ANKARA BODRUM'), EGP: V('CAIRO LE_CAIRE HURGHADA SHARM_EL_SHEIKH'), MGA: V('ANTANANARIVO NOSY_BE'),
  AUD: V('SYDNEY MELBOURNE BRISBANE PERTH'), PLN: V('WARSZAWA KRAKOW GDANSK WROCLAW'), CZK: V('PRAHA BRNO'), HUF: V('BUDAPEST'), RON: V('BUCURESTI BUCHAREST CLUJ-NAPOCA'), DKK: V('KOBENHAVN COPENHAGEN AARHUS'), SEK: V('STOCKHOLM GOTEBORG MALMO'), NOK: V('OSLO BERGEN TRONDHEIM'),
  ILS: V('TEL_AVIV TEL-AVIV JERUSALEM HAIFA'), LBP: V('BEYROUTH BEIRUT'), KMF: V('MORONI'), HTG: V('PORT-AU-PRINCE'), GNF: V('CONAKRY'), CDF: V('KINSHASA LUBUMBASHI'), CVE: V('MINDELO'), ZAR: V('CAPE_TOWN JOHANNESBURG'), SGD: V('SINGAPORE SINGAPOUR'), VND: V('HANOI HO_CHI_MINH SAIGON'),
}
/** Les enseignes qui n'existent que là-bas (2 points), en haut du papier. */
const ENSEIGNES: [string, RegExp][] = [
  ['GBP', /\bTESCO\b|\bSAINSBURY|\bASDA\b|\bMORRISONS\b|\bWAITROSE\b|\bGREGGS\b|\bBOOTS UK\b|\bSUPERDRUG\b|\bWETHERSPOON/], ['USD', /\bWALMART\b|\bWALGREENS\b|\bCVS\/?\b|\bTRADER JOE|\bWHOLE FOODS\b|\bPUBLIX\b|\bKROGER\b/],
  ['CAD', /\bPROVIGO\b|\bJEAN COUTU\b|\bPHARMAPRIX\b|\bLOBLAWS\b|\bTIM HORTONS\b|\bDOLLARAMA\b|\bSAQ\b/], ['CHF', /\bMIGROS\b|\bDENNER\b|\bMANOR\b/], ['MAD', /\bMARJANE\b|\bASWAK ASSALAM\b|\bLABEL.?VIE\b/], ['TND', /\bMAGASIN GENERAL\b|\bAZIZA\b/],
  ['BRL', /\bPAO DE ACUCAR\b|\bASSAI\b|\bDROGASIL\b/], ['MXN', /\bOXXO\b|\bSORIANA\b|\bCHEDRAUI\b/], ['TRY', /\bSOK MARKET\b|\bA101\b/], ['PLN', /\bBIEDRONKA\b|\bZABKA\b/],
  ['EUR', /\bE\.? ?LECLERC\b|\bINTERMARCHE\b|\bFRANPRIX\b|\bMERCADONA\b|\bPINGO DOCE\b|\bESSELUNGA\b|\bEDEKA\b|\bREWE\b|\bDELHAIZE\b|\bCOLRUYT\b/],
]
const PAYS: Record<string, RegExp> = {
  EUR: /\bFRANCE\b|\bESPANA\b|\bITALIA\b|\bDEUTSCHLAND\b|\bPORTUGAL\b|\bBELGIQUE\b|\bBELGIE\b/, GBP: /\bUNITED KINGDOM\b|\bENGLAND\b|\bSCOTLAND\b|\bWALES\b/, CHF: /\bSUISSE\b|\bSCHWEIZ\b|\bSVIZZERA\b/, CAD: /\bCANADA\b/, MAD: /\bMAROC\b/, DZD: /\bALGERIE\b/, TND: /\bTUNISIE\b/,
  XOF: /\bSENEGAL\b|\bCOTE D.?IVOIRE\b|\bMALI\b|\bBENIN\b|\bTOGO\b|\bBURKINA\b/, XAF: /\bCAMEROUN\b|\bGABON\b/, BRL: /\bBRASIL\b/, MXN: /\bMEXICO\b/, USD: /\bU\.?S\.?A\.?\b/, XPF: /\bNOUVELLE.?CALEDONIE\b|\bPOLYNESIE\b|\bTAHITI\b/, MGA: /\bMADAGASCAR\b/, TRY: /\bTURKIYE\b/, INR: /\bINDIA\b/,
}
const RUE = /\b(?:RUE|R\.|AV\.?|AVENUE|BD\.?|BLD|BOULEVARD|PL\.?|PLACE|QUAI|COURS|ALLEES?|IMPASSE|ROUTE|RTE|CHEMIN|SQUARE|PASSAGE|PORTE|FBG|FAUBOURG|PONT|GARE|VIA|PIAZZA|CALLE|PLAZA|RUA|HOTEL|CAFE|BAR|RESTAURANT|BRASSERIE)\s+(?:DE\s+LA\s+|DE\s+L.|DE\s+|DU\s+|DES\s+|D.\s?|LE\s+|LA\s+|DI\s+)?$/

/** La monnaie du pays où ce papier a été fait ; null : rien ne le dit assez clairement. `lignes` : comme on les lit, de haut en bas. */
export function deviseDuLieu(lignes: readonly string[]): string | null {
  const net = lignes.map((l) => l.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[’`´]/g, "'").replace(/\s+/g, ' ').trim()), tout = net.join('\n'), points = new Map<string, number>()
  const plus = (d: string, n: number) => points.set(d, (points.get(d) ?? 0) + n)
  for (const [d, r] of OFFICIEL) if (r.test(tout)) plus(d, 3), (r.lastIndex = 0)
  const haut = net.slice(0, 9), bas = net.slice(-5), lieux = [...new Set([...haut, ...bas])]
  if (haut.some((l) => POSTE_GB.test(l) && !/\d[.,]\d{2}(?!\d)/.test(l))) plus('GBP', 2)
  // (« 1201 GENEVE », quatre chiffres ; « 20000 CASABLANCA » ; mais « 75010 PARIS » se voit à la ville)
  const villes = new Set<string>()
  net.forEach((l, i) => {
    // (le nom du magasin, en première ligne, ne dit pas où il est ; un article non plus)
    if (!lieux.includes(l) || /\d[.,]\d{2}(?!\d)/.test(l)) return
    for (const [d, r] of ENSEIGNES) if (i < 4 && r.test(l)) villes.add(`${d}!`)
    for (const [d, vs] of Object.entries(VILLES)) for (const v of vs) {
      const o = new RegExp(`(?:^|[^A-Z])(${v})(?![A-Z])`).exec(l)
      if (!o) continue
      const avant = l.slice(0, o.index + o[0].length - v.length)
      if (RUE.test(avant) || /\b(?:LE|LA|LES|AU|LITTLE|CHEZ|SAVEURS? D[EU]|PETIT|SAINT|ST)\s+$/.test(avant)) continue
      if (i === 0 && l !== v && !/[-,]\s*$|\d\s*$/.test(avant)) continue
      if (i === 0 && l === v) continue
      villes.add(d)
    }
    // (le pays, seul ou après une virgule : « VIN SUISSE » est un article)
    for (const [d, r] of Object.entries(PAYS)) { const m = r.exec(l); if (i > 0 && m && /(?:^|[,(-]\s*|\d\s+)$/.test(l.slice(0, m.index)) && /^\W*$/.test(l.slice(m.index + m[0].length))) villes.add(`${d}+`) }
  })
  for (const v of villes) plus(v.slice(0, 3), 2)
  const l = [...points].sort((a, b) => b[1] - a[1])
  // (deux pays à égalité : on ne choisit pas)
  return l.length && l[0][1] >= 2 && l[0][1] > (l[1]?.[1] ?? 0) ? l[0][0] : null
}
