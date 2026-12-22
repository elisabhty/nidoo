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

/** Le rythme d'un bloc qui se déplie (lib/apparitions.ts : 340 ms, cubic-bezier(0.32, 0.72, 0, 1)) : où en est-on, de 0 à 1 ? */
export const DUREE_DEPLI = 340
export function rythmeDepli(t: number): number {
  if (t <= 0) return 0
  if (t >= 1) return 1
  const en = (u: number, a: number, b: number) => 3 * u * (1 - u) ** 2 * a + 3 * u * u * (1 - u) * b + u ** 3
  let bas = 0
  let haut = 1
  for (let i = 0; i < 24; i++) {
    const u = (bas + haut) / 2
    if (en(u, 0.32, 0) < t) bas = u
    else haut = u
  }
  return en((bas + haut) / 2, 0.72, 1)
}
