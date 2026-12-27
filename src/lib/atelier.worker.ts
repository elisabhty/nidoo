// L'atelier, à côté de l'écran : il habille les figurines (habille.ts) et les découpe en membres (marionnettes.ts), puis garde
// le résultat sur l'appareil. Ce sont les mêmes calculs que dans la page ; l’écran, lui, reste libre.
import { coudre, reserve } from './habille'
import type { Look } from './look'
import { decouper, type Marionnette } from './marionnettes'

export type Commande = { n: number; look: Look; /** pas d'échelle : sa tenue ; sinon ses membres, à cette échelle */ echelle?: number; /** personne ne l'a encore demandée : elle ne se garde pas sur l'appareil */ avance?: boolean }
/** Une image demandée à la page, et sa réponse. */
export type Demande = { image: string }
export type Reponse = { image: string; donnees: Blob | null }
export type Livraison = { n: number; tenue?: Blob; planche?: ImageBitmap; pieces?: Marionnette['pieces']; rate?: true }

const rendre = (l: Livraison, avec: Transferable[] = []) => (self as unknown as Worker).postMessage(l, avec)

const voulues = new Map<string, (b: Blob | null) => void>()
reserve.chercher = (image) => new Promise((ok, ko) => {
  voulues.set(image, (b) => (b ? ok(b) : ko(new Error(image))))
  ;(self as unknown as Worker).postMessage({ image } satisfies Demande)
})

self.onmessage = async (e: MessageEvent<Commande | Reponse>) => {
  if ('image' in e.data) {
    voulues.get(e.data.image)?.(e.data.donnees)
    voulues.delete(e.data.image)
    return
  }
  const { n, look, echelle, avance } = e.data
  try {
    if (echelle === undefined) {
      const tenue = await coudre(look, !avance)
      return rendre(tenue ? { n, tenue } : { n, rate: true })
    }
    const { cv, pieces, rangee } = await decouper(look, echelle)
    // (rangée d'abord : la donner à la page vide la toile)
    await rangee
    const planche = (cv as unknown as OffscreenCanvas).transferToImageBitmap()
    rendre({ n, planche, pieces }, [planche])
  } catch {
    rendre({ n, rate: true })
  }
}
