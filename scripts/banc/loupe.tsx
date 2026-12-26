import { crayon, toile, type Qui } from '../../src/lib/posesGestes'
import { preparer } from '../../src/lib/scenesVivantes'
/** Ses morceaux, un par un, sur du violet (pour voir les bords). */
export async function morceauxDe(q: Qui, e = 2) {
  const j = (await preparer('calin', 0, q, q))!, a = j.de, L: [string, { im: HTMLCanvasElement; x: number; y: number } | null | undefined][] = [
    ['corps', a.corps], ['g.entier', a.g?.entier], ['g.haut', a.g?.haut], ['g.avant', a.g?.avant], ['g.avantMiroir', a.g?.avantMiroir], ['g.creux', a.g?.creux], ['d.creux', a.d?.creux], ['tete joie', a.tete('joie')], ['tete doux', a.tete('doux')], ['tete bisou', a.tete('bisou')], ['tete rire', a.tete('rire')]]
  const o: Record<string, string> = {}
  for (const [n, m] of L) {
    if (!m) continue
    const t = toile(m.im.width * e, m.im.height * e), c = crayon(t)
    c.fillStyle = '#E9B7D8'
    c.fillRect(0, 0, t.width, t.height)
    c.imageSmoothingQuality = 'high'
    c.scale(e, e)
    c.drawImage(m.im, 0, 0)
    o[n] = t.toDataURL('image/png')
  }
  return o
}
