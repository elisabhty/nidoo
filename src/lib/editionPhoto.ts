import type { FiltreKey } from './filtres'
import type { Sticker } from './types'

export type EditionPhoto = { f: FiltreKey; fr?: string; stickers: Sticker[]; shown: Blob }
export function memoriserEdition(historique: EditionPhoto[], edition: EditionPhoto): void {
  // Les blobs sont immuables ; les stickers sont copiés avec leur position et leur ordre.
  historique.push({ ...edition, stickers: edition.stickers.map((s) => ({ ...s })) })
  // borne la mémoire sur mobile, particulièrement après des changements de filtre
  if (historique.length > 30) historique.shift()
}
