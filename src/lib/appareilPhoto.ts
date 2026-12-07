// Le retardateur repose sur une échéance, pas sur le nombre de ticks du navigateur.
export type Retardateur = 0 | 3 | 10
export function prochainRetardateur(v: Retardateur): Retardateur {
  return v === 0 ? 3 : v === 3 ? 10 : 0
}
export function secondesRestantes(echeance: number, maintenant: number): number {
  return Math.max(0, Math.ceil((echeance - maintenant) / 1000))
}
