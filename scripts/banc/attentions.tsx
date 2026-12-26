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
/** Un film : les scènes d'un geste, l'une sous l'autre, chacune avec sa famille. */
export async function film(k: ThoughtKind, titre: string, qui: [Qui, Qui, string, string][]) {
  const { instant } = await import('../../src/lib/scenesVivantes')
  await document.fonts.load("800 60px 'Bricolage Grotesque'").catch(() => undefined)
  const L = 1080, H = 1920, l = 840, h = (l * HAUT) / LARGE, cv = document.createElement('canvas')
  cv.width = L
  cv.height = H
  const c = cv.getContext('2d')!, js = await Promise.all(qui.map(async ([d, a], n) => preparer(k, n, d, a)))
  const haut = 150 + (H - 150 - qui.length * h - (qui.length - 1) * 26) / 2 - 20
  const rond = getComputedStyle(document.documentElement).getPropertyValue('--font-rond') || 'sans-serif'
  return (ms: number) => {
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.fillStyle = '#F4F0FD'
    c.fillRect(0, 0, L, H)
    c.fillStyle = '#2B2540'
    c.font = `800 62px ${rond}`
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(titre, L / 2, 96)
    qui.forEach(([, , mot, prenom], n) => {
      c.save()
      c.translate((L - l) / 2, haut + n * (h + 26))
      c.beginPath()
      c.roundRect(0, 0, l, h, 60)
      c.clip()
      c.scale(l / LARGE, l / LARGE)
      jouer(c, k, n, { ...js[n]!, mot, prenom }, instant(SCENES[k][n], ms))
      c.restore()
    })
    return cv.toDataURL('image/jpeg', 0.9)
  }
}
