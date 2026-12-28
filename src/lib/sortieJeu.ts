// Ne pas laisser un départ tardif retirer le joueur qui vient de rouvrir
// le même salon. Chaque salon attend uniquement son propre départ précédent.
const departs = new Map<string, Promise<void>>()
export function presenceSalon<T extends { id: string }>(
  cle: string, entrer: () => Promise<T>, quitter: (id: string) => Promise<unknown>,
) {
  const avant = departs.get(cle)
  const entree = avant ? avant.catch(() => undefined).then(entrer) : entrer()
  let depart: Promise<void> | undefined
  function partir() {
    if (depart) return depart
    const action = entree.then(async s => { await quitter(s.id) }, () => undefined)
    depart = action
    departs.set(cle, action)
    const liberer = () => { if (departs.get(cle) === action) departs.delete(cle) }
    void action.then(liberer, () => { liberer(); depart = undefined })
    return action
  }
  return { entree, partir }
}

// Les anciennes parties ne renseignent pas toutes winner de la même façon.
export function gagnantPartie(p: { kind: string; players: string[]; state: { abandon?: boolean; par?: string; perdant?: string }; winner: string | null }) {
  if (p.state.abandon) {
    if (p.kind !== 'tour' && p.kind !== 'bataille') return null
    if (p.state.par) return p.players.find(id => id !== p.state.par) ?? null
  }
  return p.winner ?? (p.kind === 'tour' && p.state.perdant ? p.players.find(id => id !== p.state.perdant) ?? null : null)
}
