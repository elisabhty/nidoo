// Le calendrier scolaire d'un enfant (Elisa, 28 déc. : « même au sein d'une maison, deux enfants peuvent fréquenter des établissements
// ayant des calendriers différents ») : son pays, sa région, son école, le début de son année, ses vacances et ses jours sans école. Une fiche
// par enfant dans la base (calendriers_ecole), la seule source pour l'emploi du temps, l'agenda et la garde alternée. Les dates viennent d'un
// calendrier public quand il existe (l'Éducation nationale pour la France, OpenHolidays pour une trentaine de pays), sinon d'un fichier, d'une
// photo, ou de la main du parent. Jamais celles de la France pour une école d'ailleurs.
import { anneeScolaire, ecart, ferie, jourSemaine, nuit, passages, plus, type Ecole, type Garde, type Vacance } from './garde'
import { gardeAvec, type Planning } from './gardeDates'
import REGIONS_ from './regionsEcole.json'
import { feriesFrancais, joursEcole } from './semainePays'

/** `fin` : le jour de la reprise. `de` : lue dans le calendrier public, écrite par le parent, ou importée. */
export type Periode = Vacance & { genre: 'vacances' | 'ferme'; de: 'officiel' | 'moi' | 'import' }
export type FicheEcole = {
  pays: string; region: string | null; etablissement: string | null
  /** « 09-01 » : le début de l'année scolaire */ debut: string
  /** « 12345 », « 71234 » */ jours: string
  periodes: Periode[]
  /** les premiers jours officiels que le parent a retirés ou récrits : la prochaine lecture ne les remet pas */ ecartes: string[]
  lu_at: string | null
}
export type CalendrierEcole = FicheEcole & { member_id: string; maj_at: string }

// ───── Les pays et leurs régions ─────
type Nom = string | Record<string, string>
const REGIONS = REGIONS_ as unknown as Record<string, Record<string, Nom>>
/** La France : trois zones, et l'outre-mer, chacun avec ses dates. Ces mots-là se traduisent, les noms propres non. */
export const ZONES_FRANCE = ['A', 'B', 'C'] as const
export const OUTRE_MER = ['Corse', 'Guadeloupe', 'Guyane', 'Martinique', 'Mayotte', 'Nouvelle Calédonie', 'Polynésie', 'Réunion', 'Saint-Barthélemy', 'Saint-Martin', 'Saint Pierre et Miquelon', 'Wallis et Futuna']
const ECRIT: Record<string, string> = { 'Nouvelle Calédonie': 'Nouvelle-Calédonie', Polynésie: 'Polynésie française', Réunion: 'La Réunion', 'Saint Pierre et Miquelon': 'Saint-Pierre-et-Miquelon', 'Wallis et Futuna': 'Wallis-et-Futuna' }
/** Les pays qu'on peut choisir pour une école (l'écran les range par nom). */
export const PAYS_ECOLE = 'AD AE AF AL AM AO AR AT AU AZ BA BB BD BE BF BG BH BI BJ BO BR BS BW BY CA CD CF CG CH CI CL CM CN CO CR CU CV CY CZ DE DJ DK DO DZ EC EE EG ES ET FI FR GA GB GE GH GN GR GT HK HN HR HT HU ID IE IL IN IQ IR IS IT JM JO JP KE KH KM KR KW KZ LA LB LI LK LT LU LV LY MA MC MD ME MG MK ML MM MN MO MR MT MU MX MY MZ NA NE NG NI NL NO NP NZ OM PA PE PH PK PL PR PS PT PY QA RO RS RU RW SA SC SD SE SG SI SK SM SN SO SV SY TD TG TH TN TR TT TW TZ UA UG US UY UZ VE VN YE ZA ZM ZW'.split(' ')
/** Un pays d'outre-mer de la liste des pays, c'est une école française dans sa région. */
const DOM: Record<string, string> = { GP: 'Guadeloupe', GF: 'Guyane', MQ: 'Martinique', YT: 'Mayotte', NC: 'Nouvelle Calédonie', PF: 'Polynésie', RE: 'Réunion', BL: 'Saint-Barthélemy', MF: 'Saint-Martin', PM: 'Saint Pierre et Miquelon', WF: 'Wallis et Futuna' }
export const paysDeLEcole = (code: string): { pays: string; region: string | null } => (DOM[code] ? { pays: 'FR', region: DOM[code] } : { pays: code || 'FR', region: null })

/** Les régions qu'on peut choisir ; vide : le pays n'a qu'un calendrier, ou on ne connaît pas ses régions. */
export function regionsDe(pays: string, langue = 'fr'): { code: string; nom: string }[] {
  if (pays === 'FR') return [...ZONES_FRANCE.map((z) => ({ code: z as string, nom: `Zone ${z}` })), ...OUTRE_MER.map((z) => ({ code: z, nom: ECRIT[z] ?? z }))]
  const l = Object.entries(REGIONS[pays] ?? {}).map(([code, n]) => ({ code, nom: typeof n === 'string' ? n : n[langue] ?? n.n ?? n.en ?? Object.values(n)[0] }))
  return pays === 'MA' ? l : l.sort((a, b) => a.nom.localeCompare(b.nom, langue))
}
export const nomRegion = (pays: string, region: string | null | undefined, langue = 'fr') => (region ? regionsDe(pays, langue).find((r) => r.code === region)?.nom ?? region : '')
/** Comment ce pays appelle ce qui change les dates. */
const MOTS: Record<string, string> = { FR: 'La zone', BE: 'La communauté', CA: 'La province ou le territoire', US: 'L’État', AU: 'L’État ou le territoire', CH: 'Le canton', DE: 'Le Land', AT: 'Le Land', GB: 'La nation', ES: 'La communauté autonome', MA: 'Le type d’école', CZ: 'Le district' }
export const motRegion = (pays: string) => MOTS[pays] ?? 'La région'
/** Là, deux écoles voisines n'ont pas les mêmes dates : le nom dit plus que la région. */
export const motEcole = (pays: string) => (pays === 'US' ? 'L’école ou le district' : 'L’école')

/** Le mois où commence l'année scolaire (« 09-01 » quand on ne sait pas : il se change). */
const DEBUTS: Record<string, string> = {
  JP: '04-01', IN: '04-01', PK: '04-01', KR: '03-01', AR: '03-01', CL: '03-01', PE: '03-01', UY: '03-01', PY: '02-01', BR: '02-01', BO: '02-01', CR: '02-01', PA: '03-01', CO: '01-01', AU: '01-01', NZ: '01-01', ZA: '01-01', NA: '01-01', BW: '01-01', ZW: '01-01', ZM: '01-01',
  KE: '01-01', TZ: '01-01', UG: '01-01', MZ: '02-01', SG: '01-01', MY: '01-01', BD: '01-01', TH: '05-01', PH: '06-01', ID: '07-01', US: '08-01', MX: '08-01', DK: '08-01', SE: '08-01', NO: '08-01', FI: '08-01', IS: '08-01', DE: '08-01', CH: '08-01',
}
const DEBUTS_FR: Record<string, string> = { Réunion: '08-01', Mayotte: '08-01', Polynésie: '08-01', 'Nouvelle Calédonie': '02-01', 'Wallis et Futuna': '02-01' }
export const debutDe = (pays: string, region?: string | null) => (pays === 'FR' ? DEBUTS_FR[region ?? ''] : pays === 'GB' && region === 'GB-SCT' ? '08-01' : DEBUTS[pays]) ?? '09-01'

export const ficheVide = (code: string, region: string | null = null): FicheEcole => {
  const p = paysDeLEcole(code), r = region ?? p.region
  return { pays: p.pays, region: r, etablissement: null, debut: debutDe(p.pays, r), jours: joursEcole(p.pays).join(''), periodes: [], ecartes: [], lu_at: null }
}
/** Une maison d'avant n'avait qu'une zone, pour tous ses enfants : elle compte encore, tant que l'enfant n'a pas sa fiche, et en France seulement. */
export const ficheDe = (l: readonly CalendrierEcole[] | undefined, membre: string, zone: string | null | undefined, paysMaison: string): (FicheEcole & { maj_at?: string }) | null =>
  l?.find((c) => c.member_id === membre) ?? (zone && feriesFrancais(paysMaison) ? ficheVide('FR', zone) : null)

// ───── Les périodes ─────
const parDate = (a: Vacance, b: Vacance) => a.debut.localeCompare(b.debut) || a.fin.localeCompare(b.fin)
export const trier = (l: readonly Periode[]) => [...l].sort(parDate)
const croise = (a: Vacance, b: Vacance) => a.debut < b.fin && b.debut < a.fin
/** Deux fois les mêmes vacances (un fichier importé deux fois, ou qui redit le calendrier public). */
const memes = (a: Periode, b: Periode) => (a.debut === b.debut && a.fin === b.fin) || (a.genre === b.genre && croise(a, b) && Math.abs(ecart(a.debut, b.debut)) <= 3 && Math.abs(ecart(a.fin, b.fin)) <= 3)
/** Des dates qui se marchent dessus : à montrer, jamais à corriger tout seul. Un jour férié dans des vacances n'en est pas un. */
export function chevauchements(l: readonly Periode[]): [Periode, Periode][] {
  const r: [Periode, Periode][] = [], v = trier(l.filter((p) => p.genre === 'vacances'))
  for (let i = 0; i < v.length; i++) for (let k = i + 1; k < v.length && v[k].debut < v[i].fin; k++) r.push([v[i], v[k]])
  return r
}
/** Ajouter ce qu'on vient de lire : ce qui y est déjà ne revient pas ; des dates un peu différentes remplacent les anciennes (l'école a changé
 *  d'avis, ou l'enfant d'école). */
export function ajouter(f: FicheEcole, neuves: readonly Periode[]): { fiche: FicheEcole; ajoutees: number; deja: number; remplacees: number } {
  let l = [...f.periodes], ajoutees = 0, deja = 0, remplacees = 0
  const ecartes = new Set(f.ecartes)
  for (const n of trier(neuves)) {
    if (l.some((p) => p.debut === n.debut && p.fin === n.fin)) { deja++; continue }
    const vieilles = l.filter((p) => (n.genre === 'vacances' ? p.genre === 'vacances' && croise(p, n) : memes(p, n)))
    for (const p of vieilles) if (p.de === 'officiel') ecartes.add(p.debut)
    l = [...l.filter((p) => !vieilles.includes(p)), n]
    if (vieilles.length) remplacees++; else ajoutees++
  }
  return { fiche: { ...f, periodes: trier(l), ecartes: [...ecartes] }, ajoutees, deja, remplacees }
}
/** Le calendrier public, relu : il remplace ses anciennes dates, jamais celles du parent ; ce qu'il ne donne plus parce que c'est passé reste. */
export function fusionner(f: FicheEcole, officielles: readonly Periode[], quand: string): FicheEcole {
  const siennes = f.periodes.filter((p) => p.de !== 'officiel'), premiere = trier(officielles)[0]?.debut ?? '9999'
  const passees = f.periodes.filter((p) => p.de === 'officiel' && p.fin <= premiere), o = officielles.filter((p) => !f.ecartes.includes(p.debut) && !siennes.some((s) => memes(s, p)))
  return { ...f, periodes: trier([...passees, ...o, ...siennes]), lu_at: quand }
}
/** Une période écrite ou changée à la main. `avant` : celle qu'elle remplace. */
export function ecrire(f: FicheEcole, p: Omit<Periode, 'de'> | null, avant?: Periode): FicheEcole {
  const l = avant ? f.periodes.filter((x) => x !== avant && !(x.debut === avant.debut && x.fin === avant.fin && x.nom === avant.nom)) : f.periodes
  return { ...f, periodes: trier(p ? [...l, { ...p, de: 'moi' }] : l), ecartes: avant?.de === 'officiel' ? [...new Set([...f.ecartes, avant.debut])] : f.ecartes }
}
/** Un autre pays, une autre région : les dates publiques d'avant ne valent plus rien ; celles du parent restent, il les relit. */
export function changerEcole(f: FicheEcole, pays: string, region: string | null): FicheEcole {
  if (pays === f.pays && region === f.region) return f
  const neuve = ficheVide(pays, region)
  return { ...neuve, etablissement: f.etablissement, periodes: f.periodes.filter((p) => p.de !== 'officiel') }
}
export const vacancesDe = (f: FicheEcole | null | undefined): Periode[] => f?.periodes ?? []

/** Une année scolaire : « 2026-2027 », ou « 2027 » là où elle suit l'année civile. */
export const direAnnee = (a: number, debut: string) => (debut < '02-15' ? `${a}` : `${a}-${a + 1}`)
export const anneeDuJour = (j: string, debut: string) => anneeScolaire(j, debut)
/** Le jour où l'école reprend vraiment : des vacances « du lundi au vendredi » ne finissent pas un samedi. */
export function reprise(f: Pick<FicheEcole, 'jours' | 'periodes'>, fin: string): string {
  for (let j = fin, n = 0; n < 200; n++, j = plus(j, 1)) if (f.jours.includes(String(jourSemaine(j) + 1)) && !f.periodes.some((p) => j >= p.debut && j < p.fin)) return j
  return fin
}
/** Il manque sûrement des dates : plus de quatre mois et demi d'école sans une seule pause, dans les neuf mois qui viennent. `au` null : plus
 *  rien n'est noté ensuite. */
export function trou(f: FicheEcole, aujourdhui: string): { du: string; au: string | null } | null {
  const l = trier(f.periodes.filter((p) => p.genre === 'vacances' && p.fin > aujourdhui && ecart(p.debut, p.fin) >= 5)), jusqua = plus(aujourdhui, 270)
  let j = aujourdhui
  for (const p of l) { if (ecart(j, p.debut) > 135) return { du: j, au: p.debut }; if (p.fin > j) j = p.fin; if (j > jusqua) return null }
  return ecart(j, jusqua) > 135 ? { du: j, au: null } : null
}

// ───── Les calendriers publics ─────
const OPEN = new Set('AD AL AT BE BG BY CH CZ DE EE ES HR HU IE IT LI LT LU LV MC MD MT MX NL PL PT RO RS SI SK SM ZA'.split(' '))
export const calendrierPublic = (pays: string): 'france' | 'openholidays' | null => (pays === 'FR' ? 'france' : OPEN.has(pays) ? 'openholidays' : null)
/** Sans elle, on ne sait pas quelles dates prendre. */
export const regionUtile = (pays: string) => pays === 'FR' || (OPEN.has(pays) && ['BE', 'NL', 'CH', 'DE', 'AT', 'SK', 'PL', 'CZ', 'ES', 'IT'].includes(pays))

const min = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
/** Les mêmes vacances écrites deux fois (selon la classe, ou la commune) : la plus courte, l'école y est encore ouverte. Un week-end de
 *  Pâques au milieu des vacances de printemps : les vacances le contiennent déjà. */
function sansDoubles(l: Periode[]): Periode[] {
  let r: Periode[] = []
  for (const p of trier(l)) {
    const i = r.findIndex((x) => x.genre === p.genre && croise(x, p) && min(x.nom) === min(p.nom))
    if (i < 0) r.push(p)
    else if (ecart(p.debut, p.fin) < ecart(r[i].debut, r[i].fin)) r[i] = p
  }
  r = trier(r)
  return r.filter((p, i) => !r.some((x, k) => k !== i && x.genre === p.genre && x.debut <= p.debut && x.fin >= p.fin && (k < i || x.debut < p.debut || x.fin > p.fin)))
}
const PARIS = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' })
type LigneFrance = { description?: string; start_date?: string; end_date?: string; population?: string }
/** Le jeu de données de l'Éducation nationale : minuit à Paris, écrit en temps universel, et la date de reprise. */
export function lireFrance(l: readonly LigneFrance[], region: string): Periode[] {
  const r: Periode[] = []
  for (const x of l) {
    const qui = x.population ?? '-'
    if (!x.start_date || !x.end_date || /^enseignants/i.test(qui) || /^d[ée]but/i.test(x.description ?? '')) continue
    // la Guadeloupe et ses voisines partagent un calendrier, à un jour près
    if (/Saint-|Guadeloupe/.test(qui) && !(region === 'Saint-Martin' ? /Saint-Martin/.test(qui) && !/sauf Saint-Martin/.test(qui) : region === 'Saint-Barthélemy' ? /Barth/.test(qui) : /Guadeloupe/.test(qui))) continue
    const debut = PARIS.format(new Date(x.start_date)), lue = PARIS.format(new Date(x.end_date)), fin = lue > debut ? lue : plus(debut, 1)
    // les saisons s'écrivent sans majuscule : « Vacances d'hiver »
    const nom = (x.description ?? 'Vacances').trim().replace(/Hiver|Printemps|Été|Ete|Automne/g, (m) => m.toLowerCase().replace('ete', 'été')).replace(/'/g, '’')
    r.push({ nom, debut, fin, genre: /vacances/i.test(nom) || ecart(debut, fin) >= 5 ? 'vacances' : 'ferme', de: 'officiel' })
  }
  return sansDoubles(r)
}
type LigneOuverte = { startDate: string; endDate: string; type?: string; name: { language: string; text: string }[]; nationwide?: boolean; subdivisions?: { code: string }[]; groups?: { code: string }[]; tags?: string[]; comment?: unknown }
/** OpenHolidays : le premier et le dernier jour. « CH-BE+CH-BE-VS » : un canton, et ses écoles ; « g:BE-FR » : une communauté. */
export function lireOuvert(ecole: readonly LigneOuverte[], feries: readonly LigneOuverte[], region: string | null, jours: string, langue = 'fr'): Periode[] {
  const [ou, groupe] = (region ?? '').startsWith('g:') ? [null, region!.slice(2)] : [region?.split('+')[0] ?? null, region?.split('+')[1] ?? null]
  const ici = (x: LigneOuverte) => x.nationwide || (groupe && x.groups?.length ? x.groups.some((g) => g.code === groupe) : !!ou && !!x.subdivisions?.some((s) => s.code === ou))
  const nom = (x: LigneOuverte) => (x.name.find((n) => n.language.toLowerCase() === langue) ?? x.name.find((n) => n.language === 'EN') ?? x.name[0])?.text ?? 'Vacances'
  const lire = (genre: Periode['genre']) => (x: LigneOuverte): Periode => ({ nom: nom(x).slice(0, 80), debut: x.startDate, fin: plus(x.endDate, 1), genre, de: 'officiel' })
  const v = sansDoubles(ecole.filter((x) => (x.type ?? 'School') === 'School' && ici(x) && !x.tags?.includes('Exception')).map((x) => lire(ecart(x.startDate, x.endDate) >= 3 ? 'vacances' : 'ferme')(x)))
  const f = sansDoubles(feries.filter(ici).map(lire('ferme'))).filter((p) => jours.includes(String(jourSemaine(p.debut) + 1)) && !v.some((x) => p.debut >= x.debut && p.fin <= x.fin))
  return trier([...v, ...f])
}
const JOUR = 86400000
const lireJson = async <X,>(url: string): Promise<X> => { const r = await fetch(url, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout?.(10000) }); if (!r.ok) throw new Error(String(r.status)); return (await r.json()) as X }
const gardees = new Map<string, Promise<Periode[]>>()
const cle = (pays: string, region: string | null, langue: string) => `nidoo.ecole.${pays}.${region ?? ''}.${pays === 'FR' ? 'fr' : langue}`
const lue = (k: string): { at: number; liste: Periode[] } | null => { try { const v = JSON.parse(localStorage.getItem(k) ?? 'null') as { at: number; liste: Periode[] } | null; return Array.isArray(v?.liste) ? v : null } catch { return null } }
/** Les dates publiques d'une région, de l'année en cours et de celles déjà publiées (gardées une semaine sur ce téléphone). Vide : ce pays
 *  n'en donne pas pour l'instant. Une erreur : pas de réseau, et rien de gardé. */
export function officielles(pays: string, region: string | null, langue = 'fr', maintenant = new Date()): Promise<Periode[]> {
  const source = calendrierPublic(pays)
  if (!source || (regionUtile(pays) && !region)) return Promise.resolve([])
  const k = cle(pays, region, langue), deja = lue(k)
  if (deja && maintenant.getTime() - deja.at < 7 * JOUR) return Promise.resolve(deja.liste)
  const en = gardees.get(k)
  if (en) return en
  const du = new Date(maintenant.getTime() - 200 * JOUR).toISOString().slice(0, 10), au = new Date(maintenant.getTime() + 720 * JOUR).toISOString().slice(0, 10)
  const p = (async () => {
    let liste: Periode[]
    if (source === 'france') {
      const zone = /^[ABC]$/.test(region!) ? `Zone ${region}` : region === 'Saint-Martin' || region === 'Saint-Barthélemy' ? 'Guadeloupe' : region!
      const champs = 'description,start_date,end_date,population'
      // (`group_by` : une ligne par date, pas une par académie ; sans lui, la zone B n'avait que trois vacances sur trente lignes)
      const d = await lireJson<{ results?: LigneFrance[] }>(`https://data.education.gouv.fr/api/explore/v2.1/catalog/datasets/fr-en-calendrier-scolaire/records?where=${encodeURIComponent(`zones="${zone}" and end_date>="${du}" and start_date<="${au}"`)}&select=${champs}&group_by=${champs}&order_by=start_date&limit=100`)
      liste = lireFrance(d.results ?? [], region!)
    } else {
      const u = (quoi: string) => `https://openholidaysapi.org/${quoi}?countryIsoCode=${pays}&validFrom=${du}&validTo=${au}&languageIsoCode=${langue.toUpperCase()}`
      const [e, f] = await Promise.all([lireJson<LigneOuverte[]>(u('SchoolHolidays')), lireJson<LigneOuverte[]>(u('PublicHolidays')).catch(() => [])])
      liste = e.length ? lireOuvert(e, f, region, joursEcole(pays).join(''), langue) : []
    }
    try { localStorage.setItem(k, JSON.stringify({ at: maintenant.getTime(), liste })) } catch { /* plein : tant pis */ }
    return liste
  })().catch((x) => { if (deja) return deja.liste; throw x }).finally(() => gardees.delete(k))
  gardees.set(k, p)
  return p
}

// ───── La garde alternée ─────
/** Des vacances qui commencent un lundi commencent en vrai le vendredi soir : les jours sans école autour en font partie. */
function avecLeWeekend(p: Vacance, jours: string): Vacance {
  const libre = (j: string) => !jours.includes(String(jourSemaine(j) + 1))
  let { debut, fin } = p
  for (let i = 0; i < 4 && libre(plus(debut, -1)); i++) debut = plus(debut, -1)
  for (let i = 0; i < 4 && libre(fin); i++) fin = plus(fin, 1)
  return { nom: p.nom, debut, fin }
}
/** Ce qu'un planning de garde retient du calendrier de l'enfant : une copie, que l'école ne changera plus. */
export function ecolePour(f: FicheEcole, aujourdhui: string): Ecole {
  const depuis = `${anneeScolaire(aujourdhui, f.debut)}-${f.debut}`, jusqua = plus(aujourdhui, 800)
  const l = trier(f.periodes).filter((p) => p.fin > depuis && p.debut < jusqua).flatMap((p): Vacance[] => {
    if (p.genre === 'vacances' && ecart(p.debut, p.fin) >= 4) return [avecLeWeekend(p, f.jours)]
    // un jour sans école ferme l'école ; il ne se partage pas, même s'il en dure quinze (des travaux, une grève)
    const n = ecart(p.debut, p.fin)
    return Array.from({ length: Math.ceil(n / 9) }, (_, i) => ({ nom: p.nom, debut: plus(p.debut, i * 9), fin: plus(p.debut, Math.min(n, (i + 1) * 9)) }))
  // les jours fériés de la France sont déjà dans le calcul
  }).filter((v) => !(f.pays === 'FR' && ecart(v.debut, v.fin) === 1 && ferie(v.debut)))
  return { pays: f.pays, ...(f.region ? { region: f.region } : {}), debut: f.debut, jours: f.jours, periodes: l.slice(0, 60) }
}
/** Le même planning avec le calendrier d'aujourd'hui (celui qui commence cette année ne change pas, même si l'année n'a plus le même début). */
export function avecEcole<R extends Planning>(r: R, f: FicheEcole, aujourdhui: string): R {
  const ecole = ecolePour(f, aujourdhui), annee = anneeScolaire(aujourdhui, r.ecole?.debut), { zone: _, ...reste } = r
  return { ...reste, premiere: (annee - r.annee) % 2 === 0 ? r.premiere : r.premiere === 'a' ? 'b' : 'a', annee: anneeScolaire(aujourdhui, ecole.debut), ecole } as unknown as R
}
export type EcartGarde = { contenu: Planning; /** les nuits qui changeraient de maison */ nuits: string[]; /** les relais qui changeraient d'heure ou de lieu */ relais: number; /** « Vacances de printemps », ce qui a bougé */ noms: string[] }
/** Le calendrier de l'école a changé depuis que les parents ont validé leur planning : ce que ça ferait, s'ils étaient d'accord. null : rien. */
export function changeLaGarde(x: { rythme: Planning | null; vacances: Vacance[]; echanges: Garde['echanges'] }, f: FicheEcole | null, aujourdhui: string): EcartGarde | null {
  const r = x.rythme
  if (!r || !f || !f.periodes.length) return null
  const contenu = avecEcole(r, f, aujourdhui), avant = gardeAvec(r, x.vacances, x.echanges), apres = gardeAvec(contenu, [], x.echanges), au = plus(aujourdhui, 400)
  const l = (g: Garde) => passages(g, aujourdhui, au).map((p) => `${p.jour} ${p.vers} ${p.heure} ${p.lieu}`), a = l(avant), b = new Set(l(apres))
  const relais = a.filter((p) => !b.has(p)).length + b.size - a.filter((p) => b.has(p)).length
  if (!relais) return null
  const nuits: string[] = []
  for (let j = aujourdhui; j <= au; j = plus(j, 1)) if (nuit(avant, j) !== nuit(apres, j)) nuits.push(j)
  const k = (v: Vacance) => `${v.debut} ${v.fin}`, vieux = new Set(avant.vacances.map(k)), neuf = new Set(apres.vacances.map(k))
  const noms = [...new Set([...apres.vacances.filter((v) => v.fin > aujourdhui && !vieux.has(k(v))), ...avant.vacances.filter((v) => v.fin > aujourdhui && !neuf.has(k(v)))].sort(parDate).map((v) => v.nom))]
  return { contenu, nuits, relais, noms }
}

// ───── Une fratrie, une famille recomposée ─────
type Un = { id: string; nom: string; lien: string; cote: 'a' | 'b'; g: Garde }
export type Separation = { du: string; au: string; ici: string[]; la: string[] }
/** Des frères et sœurs qui ont le même rythme et les deux mêmes parents, mais pas les mêmes vacances : les nuits où ils ne dorment pas au même
 *  endroit. Le parent les voit avant de valider. */
export function separations(l: readonly Un[], aujourdhui: string, jours = 400): Separation[] {
  const r: Separation[] = []
  for (const lien of new Set(l.map((x) => x.lien))) {
    const eux = l.filter((x) => x.lien === lien), un = eux[0]
    const ensemble = eux.filter((x) => x.g.rythme.cycle === un.g.rythme.cycle && ecart(un.g.rythme.ref, x.g.rythme.ref) % 14 === 0)
    if (ensemble.length < 2) continue
    for (let i = 0; i < jours; i++) {
      const j = plus(aujourdhui, i), ici = ensemble.filter((x) => nuit(x.g, j) === x.cote), der = r[r.length - 1]
      if (!ici.length || ici.length === ensemble.length) continue
      const a = ici.map((x) => x.nom), b = ensemble.filter((x) => !ici.includes(x)).map((x) => x.nom)
      if (der && der.au === j && der.ici.join() === a.join() && der.la.join() === b.join()) der.au = plus(j, 1)
      else r.push({ du: j, au: plus(j, 1), ici: a, la: b })
    }
  }
  return r
}
export type Croisement = { jour: string; un: { nom: string; heure: string; arrive: boolean }; deux: { nom: string; heure: string; arrive: boolean } }
/** Deux relais le même jour, à moins d'une heure et pas au même endroit : un parent ne peut pas être aux deux. */
export function croisements(l: readonly Un[], aujourdhui: string, jours = 120): Croisement[] {
  const r: Croisement[] = [], m = (h: string) => +h.slice(0, 2) * 60 + +h.slice(3)
  const ou = (x: Un, ecole: boolean) => (ecole ? `ecole ${x.id}` : `${x.g.rythme.ou ?? 'maison'} ${x.g.rythme.ou === 'autre' ? x.g.rythme.adresse ?? '' : x.g.rythme.ou === x.cote ? 'chez moi' : x.lien}`)
  const p = l.flatMap((x) => passages(x.g, aujourdhui, plus(aujourdhui, jours)).map((q) => ({ x, q })))
  for (let i = 0; i < p.length; i++) for (let k = i + 1; k < p.length; k++) {
    const a = p[i], b = p[k]
    if (a.x === b.x || a.q.jour !== b.q.jour || Math.abs(m(a.q.heure) - m(b.q.heure)) >= 60) continue
    const la = ou(a.x, a.q.lieu === 'ecole'), lb = ou(b.x, b.q.lieu === 'ecole')
    if (la === lb || (la.endsWith('chez moi') && lb.endsWith('chez moi'))) continue
    // deux frères et sœurs à la sortie de l'école : on ne sait pas s'ils sont dans la même, on ne s'alarme pas
    if (a.x.lien === b.x.lien && a.q.lieu === 'ecole' && b.q.lieu === 'ecole') continue
    r.push({ jour: a.q.jour, un: { nom: a.x.nom, heure: a.q.heure, arrive: a.q.vers === a.x.cote }, deux: { nom: b.x.nom, heure: b.q.heure, arrive: b.q.vers === b.x.cote } })
  }
  return r.sort((a, b) => a.jour.localeCompare(b.jour))
}
