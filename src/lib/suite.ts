// Une longue liste se montre par morceaux : les premiers éléments, puis « Voir plus » (Elisa, 2 déc. : « mettre voir
// plus quand il y en a trop ») — à la place des pages « 1 sur 4 », qu'il fallait tourner une à une pour tout lire.
// Ici, le calcul seul, sans rien de React (tests/suite.test.mjs).

/** Combien d'éléments montrer quand on en veut `voulu` : s'il n'en resterait qu'une poignée, on les montre aussi
 *  (pas de « Voir plus » pour deux lignes). */
export function combienMontrer(total: number, voulu: number, poignee = 2): number {
  const n = Math.max(0, Math.floor(voulu))
  return total - n <= poignee ? Math.max(0, total) : n
}

/** Un texte long se replie-t-il ? Il lui faut plus de `sans` lignes : on n'en cache jamais une ou deux seulement. */
export function texteLong(hauteur: number, ligne: number, sans: number): boolean {
  return ligne > 0 && hauteur > ligne * sans + 2
}
