/** Déplacement minimal pour rendre un volet visible, dans les limites de sa zone de défilement.
 *  Si le volet est plus haut que la zone, on montre son début (ou sa fin, pour une action principale). */
export function deltaVolet(
  haut: number, bas: number, visibleHaut: number, visibleBas: number, priorite: 'debut' | 'fin' = 'debut',
): number {
  if (visibleBas <= visibleHaut || bas <= haut) return 0
  if (bas - haut > visibleBas - visibleHaut)
    return priorite === 'fin' ? bas - visibleBas : haut - visibleHaut
  if (bas > visibleBas) return bas - visibleBas
  if (haut < visibleHaut) return haut - visibleHaut
  return 0
}
