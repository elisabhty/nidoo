// L'ordre des tâches dans « À faire » (Elisa, 29 déc. : « comme c'est en retard, mettre en évidence en premier non ? »).
// La page les montrait de la dernière ajoutée à la plus ancienne : une tâche en retard finissait tout en bas, alors que
// l'accueil et le widget la mettaient déjà en tête. Maintenant, le même ordre partout : ce qui a une date d'abord, de la
// plus en retard à la plus lointaine, puis les dernières ajoutées.
type Tache = { echeance?: string | null; heure?: string | null; created_at: string }

/** Une date limite explicite prime ; sinon, un préparatif est en retard après le dernier jour de l’événement. */
export const enRetard = (t: Pick<Tache, 'echeance'>, ajd: string, finEvenement?: string | null) => {
  const date = t.echeance || finEvenement
  return !!date && date.slice(0, 10) < ajd
}

export function comparerTaches(a: Tache, b: Tache): number {
  const jour = (t: Tache) => t.echeance?.slice(0, 10) ?? '9999'
  return jour(a).localeCompare(jour(b)) || (a.echeance && b.echeance ? (a.heure ?? '99').localeCompare(b.heure ?? '99') : 0) || b.created_at.localeCompare(a.created_at)
}

/** La liste entière : le retard d'abord (même pour un événement), puis les tâches libres, puis celles des événements, du
 *  plus proche au plus lointain. `quand` : le moment de son événement, 0 pour une tâche libre.
 *  `fraiche` : libre et ajoutée à l'instant, elle reste devant les autres libres jusqu'à ce qu'on quitte la page. */
export function ordonnerTaches<T extends Tache & { event_id?: string | null }>(l: readonly T[], quand: (t: T) => number, ajd: string, fraiche: (t: T) => boolean = () => false, finEvenement: (t: T) => string | null = () => null): T[] {
  const dateRetard = (t: T) => t.echeance || finEvenement(t)
  const place = (t: T) => (enRetard(t, ajd, finEvenement(t)) ? -1 : quand(t))
  const comparer = (a: T, b: T) => place(a) === -1 && place(b) === -1 ? comparerTaches({ ...a, echeance: dateRetard(a) }, { ...b, echeance: dateRetard(b) }) : comparerTaches(a, b)
  const neuve = (a: T, b: T) => Number(fraiche(b)) - Number(fraiche(a)) || (fraiche(a) ? b.created_at.localeCompare(a.created_at) : 0)
  return [...l].sort((a, b) => place(a) - place(b) || (place(a) > 0 ? String(a.event_id).localeCompare(String(b.event_id)) : 0) || (place(a) === 0 ? neuve(a, b) : 0) || comparer(a, b))
}

/** Le tri place les retards en tête avant pagination. Deux tâches du même événement
 * peuvent donc être séparées dans la liste, mais doivent partager une seule carte. */
export function regrouperTaches<T extends { event_id?: string | null }, E extends { id: string }>(
  taches: readonly T[], evtDe: (id?: string | null) => E | undefined,
) {
  const libres: T[] = []
  const cartes = new Map<string, { evenement: E; taches: T[] }>()
  for (const t of taches) {
    const evenement = evtDe(t.event_id)
    if (!evenement) {
      libres.push(t)
      continue
    }
    const carte = cartes.get(evenement.id)
    if (carte) carte.taches.push(t)
    else cartes.set(evenement.id, { evenement, taches: [t] })
  }
  return { libres, groupes: [...cartes.values()] }
}
