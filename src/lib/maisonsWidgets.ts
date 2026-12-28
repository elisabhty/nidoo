// Plusieurs maisons, et les widgets de l'écran d'accueil (Elisa, 28 déc. : « ceux qui ont 2 maisons, les widgets, c'est comment ? ») :
// l'iPhone apprend chacune de mes maisons, et un widget peut en montrer une précise. À part : les tests le relisent.
import type { Circle } from './types'

/** `t` : le toit violet (0) ou vert (1), comme sur « Ses deux maisons » ; la première maison où l'on est entré garde le violet. */
export type FicheMaison = { id: string; n: string; m: 'maison' | 'appartement' | 'chalet'; t: 0 | 1; moi: string }

export function fichesDesMaisons(circles: readonly Circle[]): FicheMaison[] {
  return circles.map(({ family: f, me }, i) => ({
    id: f.id, n: f.name.trim(), m: f.house_type === 'appartement' || f.house_type === 'chalet' ? f.house_type : 'maison', t: (i % 2) as 0 | 1, moi: me.id,
  }))
}

/** « chez/<maison>/agenda/<id> » : le widget d'une maison précise ; l'appli l'ouvre d'abord, puis « agenda/<id> ». */
export function cheminChez(chemin: string): { maison: string; chemin: string } | null {
  const m = /^chez\/([^/]+)\/(.+)$/.exec(chemin)
  return m ? { maison: m[1], chemin: m[2] } : null
}
