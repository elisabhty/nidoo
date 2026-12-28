// Donne à l'iPhone la déco de « Notre maison » : lesquelles, et quand, c'est dans decos.ts.
import { decosDuWidget } from './decos'
import { enBase64 } from './documentALire'
import { pont, pontSait } from './pont'

let donnee: string | null = null

/** L'iPhone dit quelles images lui manquent : elles ne partent qu'une fois. `sud` : la maison est au sud de l'équateur. */
export async function donnerDeco(sud: boolean, deposer: (f: () => Promise<unknown>) => Promise<unknown>): Promise<void> {
  if (!pont || !pontSait('deco')) return
  const json = JSON.stringify(decosDuWidget(new Date(), sud))
  if (json === donnee) return
  let manquent: string[] = []
  await deposer(async () => { manquent = (await pont!.deco({ json })).manquent })
  if (manquent.length) {
    const images: Record<string, string> = {}
    for (const n of manquent) {
      const r = await fetch(`./art/decos/${n}.webp`)
      if (!r.ok) return
      images[n] = await enBase64(await r.blob())
    }
    await deposer(async () => { manquent = (await pont!.deco({ json, images })).manquent })
  }
  if (!manquent.length) donnee = json
}
