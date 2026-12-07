// Un suivi de présentation seulement : les récompenses restent gérées par le backend.
type Ligne = { k: string; fait: boolean }
type Suivi = {
  session: string
  etats: ReadonlyMap<string, boolean>
  nouveaux: readonly string[]
}

/** Ne fête que les passages de « à faire » à « fait » vus pendant cette session.
 *  Derrière une feuille, conserve l'état affiché pour jouer le retour à Maison. */
export function suivreDefisAccueil(avant: Suivi | null, session: string, lignes: readonly Ligne[], visible = true): Suivi {
  const etats = new Map(lignes.map(l => [l.k, l.fait]))
  if (!avant || avant.session !== session) return { session, etats, nouveaux: [] }
  if (!visible) return avant.nouveaux.length ? { ...avant, nouveaux: [] } : avant
  if (etats.size === avant.etats.size && lignes.every(l => avant.etats.get(l.k) === l.fait)) return avant
  return {
    session,
    etats,
    nouveaux: lignes.filter(l => l.fait && avant.etats.get(l.k) === false).map(l => l.k),
  }
}

export function activiteAttend(etat: string | undefined, statut: string): boolean {
  return Boolean(etat) && (statut === 'a-faire' || statut === 'a-toi')
}
