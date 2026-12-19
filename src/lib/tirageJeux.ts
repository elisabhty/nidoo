// On ne conserve que les numéros tirés sur cet appareil, jamais les réponses ni les joueurs.
const memoire = new Map<string, number[]>()

function melanger(cartes: number[]) {
  for (let i = cartes.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[cartes[i], cartes[j]] = [cartes[j], cartes[i]]
  }
  return cartes
}

/** Épuiser le thème avant de revoir une carte, même si une partie chevauche deux tours de pioche. */
export function tirerCartes(theme: string, taille: number, nombre: number): number[] {
  const cle = `nidoo.jeux.v2.${theme}.${taille}`
  const toutes = Array.from({ length: taille }, (_, i) => i)
  const n = Math.min(taille, Math.max(0, nombre))
  let vues = memoire.get(cle) ?? []
  try {
    const brut = localStorage.getItem(cle)
    const ids: unknown = brut && JSON.parse(brut)
    if (Array.isArray(ids) && ids.length <= taille && new Set(ids).size === ids.length &&
      ids.every((i) => Number.isInteger(i) && i >= 0 && i < taille)) vues = ids
  } catch { /* Stockage privé ou illisible, la session suffit. */ }

  const tirage = melanger(toutes.filter((i) => !vues.includes(i))).slice(0, n)
  let cycle = [...vues, ...tirage]
  if (tirage.length < n) {
    // Les seules cartes éligibles au nouveau tour sont absentes du début de la partie.
    const suite = melanger([...vues])
    if (!tirage.length && suite.length > 1 && suite[0] === vues[vues.length - 1]) {
      ;[suite[0], suite[1]] = [suite[1], suite[0]]
    }
    cycle = suite.slice(0, n - tirage.length)
    tirage.push(...cycle)
  }
  memoire.set(cle, cycle)
  try { localStorage.setItem(cle, JSON.stringify(cycle)) } catch { /* La mémoire prend le relais. */ }
  return tirage
}
