// Mesurer le texte seul, pas la taille intrinsèque du textarea ni son placeholder (Safari).
export function ajusterChampCommentaire(champ: HTMLTextAreaElement, minimum: number) {
  const css = getComputedStyle(champ)
  const ligne = parseFloat(css.lineHeight) || 22
  const padding = (parseFloat(css.paddingTop) || 0) + (parseFloat(css.paddingBottom) || 0)
  const bord = (parseFloat(css.borderTopWidth) || 0) + (parseFloat(css.borderBottomWidth) || 0)
  const compact = Math.max(minimum, Math.ceil(ligne + padding + bord))
  // Ne jamais agrandir un champ vide à cause d'un placeholder sur deux lignes.
  champ.style.height = `${compact}px`
  if (!champ.value) return
  const maximum = Math.max(compact, Math.ceil(5 * ligne + padding + bord))
  champ.style.height = `${Math.min(maximum, Math.max(compact, Math.ceil(champ.scrollHeight + bord)))}px`
}
