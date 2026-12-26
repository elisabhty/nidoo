// Le banc des attentions : les vraies scènes de l'appli (src/lib/scenesVivantes.ts), à l'instant t, pour plusieurs familles.
import { HAUT, jouer, LARGE, preparer, SCENES, type Jeu } from '../../src/lib/scenesVivantes'
import type { Qui } from '../../src/lib/posesGestes'
import type { ThoughtKind } from '../../src/lib/types'

export { SCENES }
const jeux = new Map<string, Pick<Jeu, 'de' | 'a'> | null>()
/** Une scène (`t` négatif : son meilleur moment), en `l` pixels de large ; `nu` : comme l'image du widget. */
export async function voir(k: ThoughtKind, n: number, de: Qui, a: Qui, t: number, o: { mot?: string; prenom?: string; l?: number; nu?: boolean } = {}): Promise<string | null> {
  const cle = [k, n, de.avatar, a.avatar].join('|')
  if (!jeux.has(cle)) {
    if (jeux.size > 2) jeux.clear()
    jeux.set(cle, await preparer(k, n, de, a))
  }
  const j = jeux.get(cle)
  if (!j) return null
  const cv = document.createElement('canvas'), l = o.l ?? LARGE
  cv.width = l
  cv.height = Math.round((l * HAUT) / LARGE)
  const c = cv.getContext('2d')!
  c.imageSmoothingQuality = 'high'
  c.scale(l / LARGE, l / LARGE)
  jouer(c, k, n, { ...j, mot: o.mot ?? 'Bonne journée, à ce soir !', prenom: o.prenom ?? 'Elisa' }, t < 0 ? SCENES[k][n].fixe : t, { fond: !o.nu, texte: !o.nu })
  return cv.toDataURL('image/jpeg', 0.92)
}
/** Combien de temps prend une image (en millisecondes), en moyenne, sur toute la scène. */
export async function chrono(k: ThoughtKind, n: number, de: Qui, a: Qui): Promise<number> {
  const j = (await preparer(k, n, de, a))!, cv = document.createElement('canvas')
  cv.width = LARGE
  cv.height = HAUT
  const c = cv.getContext('2d')!, x = { ...j, mot: 'Bonne journée, à ce soir !', prenom: 'Elisa' }
  jouer(c, k, n, x, 0)
  const t0 = performance.now()
  for (let i = 0; i < 40; i++) jouer(c, k, n, x, i / 40)
  c.getImageData(0, 0, 1, 1)
  return (performance.now() - t0) / 40
}
