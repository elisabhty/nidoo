// Les vacances scolaires de la zone de la maison (A, B ou C), depuis le calendrier officiel de l'Éducation nationale
// (data.education.gouv.fr, données ouvertes). Gardées sur l'appareil une semaine ; sans réseau, on fait sans (les cours
// s'affichent comme d'habitude).
import { isoJour, type Vacances, type Zone } from './cours'

/** Les villes repères de chaque zone (les académies de l'Éducation nationale, dites comme les parents les connaissent). */
export const VILLES_DES_ZONES: Record<Zone, string> = {
  A: 'Lyon, Bordeaux, Grenoble, Dijon, Clermont-Ferrand, Besançon, Limoges, Poitiers',
  B: 'Lille, Marseille, Nantes, Strasbourg, Rennes, Nice, Rouen, Caen, Reims, Amiens, Orléans, Tours, Nancy, Metz',
  C: 'Paris et l’Île-de-France, Montpellier, Toulouse',
}

const CLE = (z: Zone) => `nidoo.vacances.${z}`
const SEMAINE = 7 * 86400000

type Enregistre = { at: number; liste: Vacances[] }

function lu(z: Zone): Enregistre | null {
  try {
    const v = JSON.parse(localStorage.getItem(CLE(z)) ?? 'null') as Enregistre | null
    return v && Array.isArray(v.liste) ? v : null
  } catch {
    return null
  }
}

const PARIS = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' })
const jourDeParis = (s: string) => PARIS.format(new Date(s))

/** « Vacances de Noël » ; une date ISO du jeu de données (minuit heure de Paris, écrit en UTC) devient le jour. */
export function lireVacances(records: { description?: string; start_date?: string; end_date?: string; population?: string }[]): Vacances[] {
  const res: Vacances[] = []
  for (const r of records) {
    if (!r.start_date || !r.end_date || r.population === 'Enseignants') continue
    const debut = jourDeParis(r.start_date)
    const fin = jourDeParis(r.end_date)
    // les saisons s'écrivent sans majuscule : « Vacances d'hiver »
    const nom = (r.description ?? 'Vacances').trim().replace(/Hiver|Printemps|Été|Ete|Automne/g, (m) => m.toLowerCase().replace('ete', 'été'))
    // un « pont » ou une fin d'année sans date de reprise : on garde quand même (fin = début + 1 jour au moins)
    if (fin <= debut || res.some((v) => v.debut === debut && v.nom === nom)) continue
    res.push({ nom, debut, fin })
  }
  return res.sort((a, b) => a.debut.localeCompare(b.debut))
}

export async function vacancesDeLaZone(z: Zone): Promise<Vacances[]> {
  const deja = lu(z)
  if (deja && Date.now() - deja.at < SEMAINE) return deja.liste
  try {
    const hier = isoJour(new Date(Date.now() - 86400000))
    const ou = encodeURIComponent(`zones="Zone ${z}" and end_date>="${hier}"`)
    const url = `https://data.education.gouv.fr/api/explore/v2.1/catalog/datasets/fr-en-calendrier-scolaire/records?where=${ou}&order_by=start_date&limit=30&select=description,start_date,end_date,population`
    const r = await fetch(url, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout?.(8000) })
    if (!r.ok) throw new Error(String(r.status))
    const d = (await r.json()) as { results?: { description?: string; start_date?: string; end_date?: string; population?: string }[] }
    const liste = lireVacances(d.results ?? [])
    try {
      localStorage.setItem(CLE(z), JSON.stringify({ at: Date.now(), liste }))
    } catch {
      /* la mémoire de l'appareil est pleine : tant pis */
    }
    return liste
  } catch {
    return deja?.liste ?? []
  }
}
