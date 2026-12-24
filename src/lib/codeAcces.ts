// « Deux maisons » : est-ce bien lui qui a ouvert le lien ? (Elisa, 24 déc.) Sans dépendance : l'appli, la page de l'autre
// parent, la démo et les tests font le même calcul que la base.
/** Trois chiffres, les mêmes sur les deux téléphones : il les lit, l'autre compare avant d'autoriser. Tirés du secret de
 *  l'appareil (jamais montré) et du jeton du lien ; la base fait le même calcul (…_deux_code.sql). */
export function codeAcces(cle: string, jeton: string): string {
  let n = 0, i = 0
  for (const c of cle + jeton) { i++; n += c.codePointAt(0)! * i * i }
  return String(100 + (n % 900))
}
/** Le secret d'un parent qui répond depuis son Nidoo : son identifiant dans sa maison. */
export const cleNidoo = (membre: string) => `nidoo-${membre}`
/** « 4 2 7 » : lu chiffre par chiffre, à voix haute aussi */
export const direCode = (code: string) => [...code].join(' ')
