// L’idée demandée pour un créneau de l’accueil ne devient jamais un repas prévu toute seule.
export type ChoixIdee = { repas: string; n: number }
export function ideeDemandee<T>(idees: readonly T[], choix: ChoixIdee | null, cleRepas: string): T | null {
  if (!choix || choix.repas !== cleRepas || !idees.length) return null
  return idees[((choix.n % idees.length) + idees.length) % idees.length]
}
