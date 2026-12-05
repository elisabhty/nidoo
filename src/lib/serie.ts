import { todayKey } from './util'

/** Revenir chaque jour (Elisa, 5 déc., inspirée de Cozy Couples) : la série de jours où l'on a gagné au moins une
 *  étoile (l'étoile du jour, en passant à la maison, suffit), et la semaine en cours, du lundi au dimanche. */
export type JourDeSemaine = { lettre: string; cle: string; fait: boolean; ajd: boolean; avenir: boolean }
export type Serie = {
  /** les jours de suite, jusqu'à aujourd'hui (ou jusqu'à hier, tant qu'aujourd'hui n'a pas encore compté) */
  jours: number
  /** aujourd'hui compte déjà */
  aujourdhui: boolean
  /** la plus longue série des dernières semaines */
  record: number
  /** aujourd'hui compte, et la série repart après un trou */
  reprise: boolean
  semaine: JourDeSemaine[]
}

const LETTRES = ['Lu', 'Ma', 'Me', 'Je', 'Ve', 'Sa', 'Di']
const decale = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12)

export function serieDe(dates: string[], maintenant = new Date()): Serie {
  const faits = new Set(dates.map((x) => todayKey(new Date(x))))
  const ajd = todayKey(maintenant)
  const aujourdhui = faits.has(ajd)
  let jours = 0
  for (let d = decale(maintenant, aujourdhui ? 0 : -1); faits.has(todayKey(d)); d = decale(d, -1)) jours++
  // la plus longue série : on part de chaque jour qui n'a pas de veille
  let record = jours
  for (const k of faits) {
    const [a, m, j] = k.split('-').map(Number)
    const d0 = new Date(a, m - 1, j, 12)
    if (faits.has(todayKey(decale(d0, -1)))) continue
    let n = 0
    for (let d = d0; faits.has(todayKey(d)); d = decale(d, 1)) n++
    record = Math.max(record, n)
  }
  const lundi = decale(maintenant, -((maintenant.getDay() + 6) % 7))
  const semaine = LETTRES.map((lettre, i) => {
    const cle = todayKey(decale(lundi, i))
    return { lettre, cle, fait: faits.has(cle), ajd: cle === ajd, avenir: cle > ajd }
  })
  const reprise = aujourdhui && jours === 1 && [...faits].some((k) => k < todayKey(decale(maintenant, -1)))
  return { jours, aujourdhui, record, reprise, semaine }
}

/** l'étoile du jour : +1, +2 dès 3 jours de suite, +3 dès 7 jours (le même calcul que etoile_du_jour, côté base) */
export const gainDuJour = (serie: number) => (serie >= 7 ? 3 : serie >= 3 ? 2 : 1)

/** ce qui attend un peu plus loin, pour donner envie de revenir (null : on est au plus haut) */
export function prochainPalier(serie: number): { jours: number; gain: number } | null {
  if (serie < 3) return { jours: 3, gain: 2 }
  if (serie < 7) return { jours: 7, gain: 3 }
  return null
}

export const joursDeSuite = (n: number) => `${n} jour${n > 1 ? 's' : ''} de suite`
