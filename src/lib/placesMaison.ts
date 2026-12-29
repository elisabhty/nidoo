// Qui se tient où, sur l'accueil (Elisa, 27 déc. 2026 : « il faut pas qu'ils soient cachés… qu'ils se cachent pas entre eux, la
// déco elle se cache pas, l'animal il soit bien visible aussi »). Avant, chacun avait une place fixe, posée avant les
// décorations : la fontaine était cachée par moi, la lanterne et la balançoire par les autres. Maintenant la scène a trois
// rangs : au fond, ce qui est grand (l'arbre, la balançoire, la cabane), plus haut que les têtes ; devant, ce qui est bas (la
// fontaine, les fleurs, le coin de l'animal) ; et des couloirs libres entre les deux pour les gens et pour l'animal.
// tests/placesMaison.test.mjs mesure, image par image, ce qu'on voit de chacun avec toutes les décorations.

/** x : le milieu, en % de la largeur ; w : sa largeur (dans un cadre 16/11) ; z : son rang. */
export type Spot = { x: number; bottom?: number; top?: number; w: number; z: number; anim?: string; roam?: string }
export const SPOTS: Record<string, Spot> = {
  montgolfiere: { x: 5.6, top: 6, w: 13, z: 1, roam: 'traverse 80s linear -14s infinite' },
  // au fond
  arbre: { x: 9.3, bottom: 29.5, w: 24, z: 2, anim: 'balance 6s ease-in-out infinite' },
  cabane: { x: 94.4, bottom: 36.5, w: 11.5, z: 2, anim: 'balance 7s ease-in-out 1s infinite' },
  balancoire: { x: 80, bottom: 34.5, w: 16.5, z: 3 },
  // sous l'arbre, derrière la fontaine
  lanterne: { x: 3, bottom: 21.5, w: 8, z: 5, anim: 'lueur 3.2s ease-in-out infinite' },
  // contre la maison, à côté de l'arrosoir qui appelle au-dessus des fleurs
  boite: { x: 37.2, bottom: 18.5, w: 8, z: 6 },
  // devant
  fleurs: { x: 30.8, bottom: 0.5, w: 14.5, z: 9, anim: 'balance 4.5s ease-in-out 0.6s infinite' },
  fontaine: { x: 7.3, bottom: 0, w: 16.5, z: 9, anim: 'respire 2.2s ease-in-out infinite' },
  // le compagnon passe devant tout le monde : on doit pouvoir le voir, le nourrir et le caresser
  compagnon: { x: 63, bottom: 1.5, w: 12, z: 10, anim: 'respire 3.4s ease-in-out infinite' },
}
/** Son coin (panier, coussin, niche, arbre à chat) et sa gamelle dorée. */
export const COIN = { x: 43.9, bottom: 3, z: 9 }
export const GAMELLE = { x: 51.8, bottom: 1.5, w: 5.5, z: 9 }

type Place = { x: number; y: number; k: number }
/** La largeur d'une grande personne au premier rang, en % du décor. (Elisa, 29 déc. : « agrandir les personnages sur l'accueil » :
 *  un cinquième de plus ; au-delà, à cinq ou six, ils se cachent.) */
export const TAILLE = 18.6
/** Combien se voient, au plus. */
export const PLACES = 6
/** Les places dehors, selon combien on est (Elisa, 29 déc. : « ils sont tous sur le même endroit… il en faut un peu à droite, un peu à
 *  gauche »). Avant : moi à gauche, trois à droite, puis le cinquième et le sixième serrés près de l'animal. Maintenant, autant que
 *  possible d'un côté que de l'autre : au premier rang, et au fond à gauche (sous l'arbre). `fleurs` : elles prennent une place à
 *  gauche. Moi d'abord, le plus près de l'animal ; les suivants une fois à droite, une fois à gauche. Personne dans la maison ni
 *  devant sa porte (27 déc.). */
const FOND = { x: 8.6, y: 18, k: 0.84 }, D = (x: number, y = 3.2): Place => ({ x, y, k: y < 2 ? 0.97 : 0.95 })
const MOI = { x: 19.2, y: 1.8, k: 1 }
/** sans fleurs, moi un peu plus près de la maison : la place d'à côté se libère */
const PRES = { x: 29, y: 1.8, k: 1 }, GAUCHE = { x: 18.5, y: 1, k: 0.97 }
export function jardin(n: number, fleurs: boolean): Place[] {
  if (n <= 1) return [MOI]
  if (n === 2) return [MOI, { x: 82, y: 1.8, k: 1 }]
  if (n === 3) return fleurs ? [MOI, { x: 81, y: 1.8, k: 1 }, FOND] : [PRES, { x: 81, y: 1.8, k: 1 }, GAUCHE]
  if (fleurs) {
    if (n === 4) return [MOI, D(77), D(89.5, 1.4), FOND]
    return [MOI, D(72.6), D(82.2, 0.6), D(91.8), FOND, ...(n > 5 ? [{ x: 57.8, y: 17, k: 0.84 }] : [])].slice(0, n)
  }
  if (n === 4) return [PRES, D(77), GAUCHE, D(89.5, 1.4)]
  if (n === 5) return [PRES, D(77), GAUCHE, D(89.5, 1.4), FOND]
  return [PRES, D(72.6), GAUCHE, D(82.2, 0.6), D(91.8), FOND]
}
/** Au fond, ou au pied de la maison : derrière ceux du premier rang. */
export const auFond = (p: { y: number }) => p.y > 10

/** Le couloir de l'animal, en % (là où est son milieu) : `zone`, par où il passe ; `arrets`, où il se pose sans cacher son coin,
 *  sa gamelle, les fleurs, ni personne. `large` : sa largeur. */
export function couloir({ large, coin, gamelle, fleurs, gens }: { large: number; coin: boolean; gamelle: boolean; fleurs: boolean; /** combien dehors */ gens: number }): { zone: [number, number]; arrets: [number, number] } {
  const demi = large * 0.47 + 0.6
  const la = jardin(Math.min(PLACES, gens), fleurs), voisin = la.filter((p) => p.x > 50 && !auFond(p)).reduce((m, p) => Math.min(m, p.x), 80)
  const droite = Math.min(69, voisin - 4.8 - demi)
  const gauche = Math.min(droite, (gamelle ? 54 : coin ? 49.6 : fleurs ? 37.6 : 33) + demi)
  // on vient le caresser par la gauche aussi : il laisse la place entre sa niche et lui
  const pose = coin ? Math.min(droite, Math.max(gauche, COIN.x + 8.8 + large / 2 + 3.8)) : gauche
  // quelqu'un derrière lui, au pied de la maison : il se pose à côté
  if (la.some((p) => auFond(p) && p.x > 50)) return { zone: [Math.min(39, gauche), droite], arrets: [Math.min(droite, 63.2), droite] }
  // (jusqu'à 39 : au bord des fleurs, il vient à celui qui ne peut pas aller plus loin sans passer devant quelqu'un)
  return { zone: [Math.min(39, gauche), droite], arrets: [pose, droite] }
}
