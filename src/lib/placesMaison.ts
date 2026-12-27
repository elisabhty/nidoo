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
  arbre: { x: 9.3, bottom: 27, w: 24, z: 2, anim: 'balance 6s ease-in-out infinite' },
  cabane: { x: 94.4, bottom: 33, w: 11.5, z: 2, anim: 'balance 7s ease-in-out 1s infinite' },
  balancoire: { x: 80, bottom: 31.5, w: 16.5, z: 3 },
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
/** Combien se voient, au plus. */
export const PLACES = 6
const RANG = [{ x: 18.6, y: 3, k: 1 }, { x: 73.6, y: 4.5, k: 0.95 }, { x: 82.2, y: 1.5, k: 0.97 }, { x: 91, y: 4.5, k: 0.95 }]
/** Les places dehors, selon combien on est : moi d'abord, entre la fontaine et les fleurs ; les autres à droite, sous la
 *  balançoire ; le cinquième et le sixième au pied de la maison, à droite de la porte, derrière le couloir de l'animal. Personne
 *  dans la maison ni devant sa porte (Elisa, 27 déc. au soir ; déjà le 26 nov. : « on ne voit pas la maison »). */
export const JARDIN: Record<number, Place[]> = {
  1: [{ x: 18.6, y: 3, k: 1 }],
  2: [{ x: 18.6, y: 3, k: 1 }, { x: 82, y: 3, k: 1 }],
  3: [{ x: 18.6, y: 3, k: 1 }, { x: 78, y: 3, k: 1 }, { x: 89, y: 3, k: 1 }],
  4: RANG,
  5: [...RANG, { x: 57.8, y: 17, k: 0.84 }],
  6: [RANG[0], { x: 74.2, y: 4.5, k: 0.95 }, { x: 82.6, y: 1.5, k: 0.97 }, { x: 91.2, y: 4.5, k: 0.95 }, { x: 57.6, y: 17, k: 0.84 }, { x: 66.2, y: 17, k: 0.84 }],
}

/** Le couloir de l'animal, en % (là où est son milieu) : `zone`, par où il passe ; `arrets`, où il se pose sans cacher son coin,
 *  sa gamelle, les fleurs, ni personne. `large` : sa largeur. */
export function couloir({ large, coin, gamelle, fleurs, gens }: { large: number; coin: boolean; gamelle: boolean; fleurs: boolean; /** combien dehors */ gens: number }): { zone: [number, number]; arrets: [number, number] } {
  const demi = large * 0.47 + 0.6
  const voisin = (JARDIN[Math.min(PLACES, gens)] ?? []).slice(0, 4).filter((p) => p.x > 50).reduce((m, p) => Math.min(m, p.x), 80)
  const droite = Math.min(69, voisin - 4 - demi)
  const gauche = Math.min(droite, (gamelle ? 54 : coin ? 49.6 : fleurs ? 37.6 : 33) + demi)
  // on vient le caresser par la gauche aussi : il laisse la place entre sa niche et lui
  const pose = coin ? Math.min(droite, Math.max(gauche, COIN.x + 8.8 + large / 2 + 3.8)) : gauche
  // quelqu'un derrière lui, au pied de la maison : il se pose à côté ; ils sont deux, entre eux (sa bulle ne cache pas leur visage)
  if (gens === 5) return { zone: [Math.min(39, gauche), droite], arrets: [Math.min(droite, 63.2), droite] }
  if (gens >= 6) return { zone: [Math.min(39, gauche), droite], arrets: [62, 62] }
  // (jusqu'à 39 : au bord des fleurs, il vient à celui qui ne peut pas aller plus loin sans passer devant quelqu'un)
  return { zone: [Math.min(39, gauche), droite], arrets: [pose, droite] }
}
