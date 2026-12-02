// Les pastilles d'une fiche (le temps, la difficulté, puis les régimes et les objectifs d'une recette) tiennent sur
// deux lignes ; quand il y en a trop, « Voir plus » (Elisa, 2 déc. : « mettre voir plus quand il y en a trop sur une
// recette, et en premier ceux qu'on a sélectionnés »). Ici, le calcul seul, sans rien de React, pour être testé
// (tests/pastilles.test.mjs) : on lui donne les largeurs mesurées, il dit combien de pastilles montrer.

export type MesurePastilles = {
  /** la largeur de la rangée */
  largeur: number
  /** l'écart entre deux pastilles */
  ecart: number
  /** les largeurs de ce qui se montre toujours, devant (le temps, la difficulté, le four…) */
  devant: number[]
  /** les largeurs des pastilles, dans l'ordre où elles se lisent (les filtres choisis d'abord) */
  pastilles: number[]
  /** combien, en tête, se montrent toujours : les filtres choisis */
  toujours: number
  /** la largeur de « Voir plus » */
  bouton: number
}

/** Le nombre de lignes que prennent ces largeurs, rangées à la suite et renvoyées à la ligne (comme flex-wrap).
 *  Une marge d'un pixel : dans le doute (les largeurs mesurées sont arrondies), la pastille passe à la ligne. */
export function lignesPrises(largeurs: readonly number[], largeur: number, ecart: number): number {
  let lignes = 0
  let x = 0
  for (const l of largeurs) {
    if (lignes === 0 || x + ecart + l > largeur - 1) {
      lignes += 1
      x = l
    } else x += ecart + l
  }
  return lignes
}

/** Combien de pastilles montrer, la fiche repliée : toutes si elles tiennent sur `lignes` lignes ; sinon celles qui
 *  tiennent avec « Voir plus » au bout. Les filtres choisis se montrent toujours, quitte à prendre une ligne de plus
 *  (les autres complètent alors cette ligne). */
export function pastillesRepliees(m: MesurePastilles, lignes = 2): number {
  const total = m.pastilles.length
  const prises = (n: number, bouton: boolean) => lignesPrises([...m.devant, ...m.pastilles.slice(0, n), ...(bouton ? [m.bouton] : [])], m.largeur, m.ecart)
  if (m.largeur <= 0 || prises(total, false) <= lignes) return total
  const toujours = Math.max(0, Math.min(total, m.toujours))
  const max = Math.max(lignes, prises(toujours, true))
  // les filtres choisis ont pris une ligne de plus, et tout y tient : rien à replier
  if (prises(total, false) <= max) return total
  let n = toujours
  while (n < total && prises(n + 1, true) <= max) n += 1
  return n
}
