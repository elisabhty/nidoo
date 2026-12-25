// L'image d'une attention, telle qu'on la voit : la photo cadrée, les traits, les stickers et le cadre en un seul fichier.
// Le widget « Notre photo » de celui qui la reçoit la montre ; un widget ne sait pas les composer (Elisa, 25 déc. : « dans
// le widget photo il y aura les photos […] qu'on veut envoyer à nos proches »).
import { peindreCadre } from './cadres'
import { pageColoriage } from './coloriages'
import { DRAW_H, DRAW_W, paint } from './drawing'
import { chargerImage } from './filtres'
import { prechargerStickers } from './stickers'
import type { DrawingData } from './types'

/** Rien par-dessus la photo : le widget montre la photo elle-même, en entier. */
export const estNue = (d: DrawingData) => !d.s.length && !d.k?.length && !d.fr && !d.col

const rien = () => undefined

export async function vignetteDe(d: DrawingData, photo: Blob | null): Promise<Blob | null> {
  const c = document.createElement('canvas')
  c.width = DRAW_W
  c.height = DRAW_H
  const ctx = c.getContext('2d')
  if (!ctx) return null
  const img = photo ? await chargerImage(photo) : null
  try {
    // on vient de les voir à l'écran : les décorations sont déjà là. Sinon on leur laisse deux secondes, pas plus.
    const pret = () => {
      const page = !d.col || !!pageColoriage(d.col, rien)
      return prechargerStickers(d.k, rien) && page && peindreCadre(ctx, d.fr, DRAW_W, DRAW_H, rien)
    }
    for (let fin = Date.now() + 2000; !pret() && Date.now() < fin; ) await new Promise((r) => setTimeout(r, 90))
    paint(ctx, d, Infinity, true, img)
    return await new Promise<Blob | null>((r) => c.toBlob(r, 'image/jpeg', 0.86))
  } finally {
    if (img) URL.revokeObjectURL(img.src)
  }
}
