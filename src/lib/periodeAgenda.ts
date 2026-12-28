import { jourSemaine, plusJours } from './cours'
import { decalerMois, grilleDuMois, isoDe, isoJour, moisDe } from './moisGrille'

/** Le jour choisi reste le point de départ quand on passe du mois à sa semaine. */
export function casesAgenda(choisi: string, semaine: boolean, premier = 1) {
  if (semaine) {
    const jour = new Date(`${choisi}T12:00`), debut = plusJours(jour, -((jourSemaine(jour) - premier + 7) % 7))
    return Array.from({ length: 7 }, (_, i) => isoDe(plusJours(debut, i)))
  }
  const { a, m } = moisDe(choisi)
  const cases = grilleDuMois(a, m, premier)
  while (cases.length && !cases[cases.length - 1]) cases.pop()
  return cases
}

/** À la même place dans la période suivante, sans dépasser la fin d'un mois court. */
export function deplacerAgenda(choisi: string, semaine: boolean, sens: number) {
  const jour = new Date(`${choisi}T12:00`)
  if (semaine) return isoDe(plusJours(jour, 7 * sens))
  const { a, m } = decalerMois(moisDe(choisi), sens)
  return isoJour(a, m, Math.min(jour.getDate(), new Date(a, m + 1, 0).getDate()))
}
