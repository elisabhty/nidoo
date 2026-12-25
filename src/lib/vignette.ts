// L'image d'une attention, telle qu'on la voit : la photo cadrée, les traits, les stickers et le cadre en un seul fichier.
// Le widget « Photos et dessins » de celui qui la reçoit la montre ; un widget ne sait pas les composer (Elisa, 25 déc. : « dans
// le widget photo il y aura les photos […] qu'on veut envoyer à nos proches »).
// Toujours à la forme d'un tirage du widget (1000 × 786) : il la montre d'un bord à l'autre, sans rien couper ni combler.
import { peindreCadre } from './cadres'
import { pageColoriage } from './coloriages'
import { changerDeForme, DRAW_W, hauteur, paint, PHOTO_H } from './drawing'
import { chargerImage } from './filtres'
import { prechargerStickers } from './stickers'
import type { DrawingData } from './types'

/** Rien par-dessus la photo, et on n'a pas déplacé son cadrage : le widget montre la photo elle-même (un fichier de moins). */
export const estNue = (d: DrawingData) => !d.s.length && !d.k?.length && !d.fr && !d.col && Math.abs((d.py ?? 0.5) - 0.5) < 0.02

const rien = () => undefined

/** Une carte (un cadre et des stickers, en bande) : son cadre fait le tour de toute l'image, une guirlande reste en haut. */
const enGrand = (d: DrawingData): DrawingData =>
  d.fr && !d.s.length && hauteur(d) < PHOTO_H ? { ...d, h: PHOTO_H, k: changerDeForme([], d.k ?? [], hauteur(d), PHOTO_H).k } : d

export async function vignetteDe(dessin: DrawingData, photo: Blob | null): Promise<Blob | null> {
  const d = enGrand(dessin)
  const H = hauteur(d)
  const c = document.createElement('canvas')
  c.width = DRAW_W
  c.height = H
  const ctx = c.getContext('2d')
  if (!ctx) return null
  const img = photo ? await chargerImage(photo) : null
  try {
    // on vient de les voir à l'écran : les décorations sont déjà là. Sinon on leur laisse deux secondes, pas plus.
    const pret = () => {
      const page = !d.col || !!pageColoriage(d.col, rien)
      return prechargerStickers(d.k, rien) && page && peindreCadre(ctx, d.fr, DRAW_W, H, rien)
    }
    for (let fin = Date.now() + 2000; !pret() && Date.now() < fin; ) await new Promise((r) => setTimeout(r, 90))
    paint(ctx, d, Infinity, true, img)
    return await new Promise<Blob | null>((r) => surSonPapier(c, d.bg).toBlob(r, 'image/jpeg', 0.86))
  } finally {
    if (img) URL.revokeObjectURL(img.src)
  }
}

/** Un dessin, une carte ou un coloriage, en bande : au milieu d'une feuille du même papier. */
function surSonPapier(c: HTMLCanvasElement, papier: string) {
  if (c.height >= PHOTO_H) return c
  const f = document.createElement('canvas')
  f.width = DRAW_W
  f.height = PHOTO_H
  const x = f.getContext('2d')!
  x.fillStyle = papier
  x.fillRect(0, 0, f.width, f.height)
  x.drawImage(c, 0, Math.round((PHOTO_H - c.height) / 2))
  return f
}
