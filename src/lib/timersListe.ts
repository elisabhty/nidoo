// Les animations appartiennent à la vue ; les actions déjà choisies appartiennent aux données.
export function creerTimersListe(horloge = {
  setTimeout: (f: () => void, ms: number) => window.setTimeout(f, ms),
  clearTimeout: (id: number) => window.clearTimeout(id),
}) {
  let vivant = true
  const attentes = new Map<number, { action: () => void; engage: boolean }>()
  const annuler = (id: number) => {
    horloge.clearTimeout(id)
    attentes.delete(id)
  }
  return {
    get vivant() { return vivant },
    reprendre() { vivant = true },
    annuler,
    planifier(action: () => void, ms: number, engage = false): number {
      if (!vivant) {
        if (engage) action()
        return 0
      }
      const id = horloge.setTimeout(() => {
        const attente = attentes.get(id)
        if (!attente) return
        attentes.delete(id)
        attente.action()
      }, ms)
      attentes.set(id, { action, engage })
      return id
    },
    arreter() {
      vivant = false
      const actions = [...attentes.values()].filter(a => a.engage)
      for (const id of attentes.keys()) horloge.clearTimeout(id)
      attentes.clear()
      // Finir les écritures acceptées, une seule fois, sans rejouer les animations.
      for (const { action } of actions) action()
    },
  }
}
