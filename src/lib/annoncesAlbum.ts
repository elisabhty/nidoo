import { useSyncExternalStore } from 'react'

// Ce qui se passe dans un album, dit à un seul endroit : la ligne sous son nom (« 3 photos · 1 note »). Pendant un envoi,
// elle dit quoi (« Nouvelle couverture… »), puis que c'est fait, puis revient (Elisa, 25 déc. : « il y a un moment de vide,
// d'attente, et on se demande ce que ça fait »).

export type Annonce = { texte: string; fait: boolean; n: number }
const annonces = new Map<string, Annonce>()
const ecoutes = new Set<() => void>()
const prevenir = () => ecoutes.forEach((f) => f())
let n = 0
const FAIT_MS = 1900

/** `fait` : c'est terminé, la ligne le dit puis reprend sa place d'elle-même. */
export function annoncer(album: string, texte: string, fait = false) {
  const moi = ++n
  annonces.set(album, { texte, fait, n: moi })
  prevenir()
  if (fait) globalThis.setTimeout(() => { if (annonces.get(album)?.n === moi) taire(album) }, FAIT_MS)
}
export function taire(album: string) {
  if (annonces.delete(album)) prevenir()
}
export const annonceDe = (album: string) => annonces.get(album) ?? null
const ecouter = (f: () => void) => { ecoutes.add(f); return () => void ecoutes.delete(f) }
export const useAnnonce = (album: string) => useSyncExternalStore(ecouter, () => annonceDe(album), () => null)

/** Une action dont le résultat se voit déjà : on ne dit « en cours » que si le réseau traîne, puis que c'est gardé. */
export async function avecAnnonce(album: string, dit: { cours: string; fait: string; /** dire « en cours » tout de suite (un envoi) */ aussitot?: boolean }, agir: () => Promise<boolean>): Promise<boolean> {
  let t: ReturnType<typeof setTimeout> | undefined
  if (dit.aussitot) annoncer(album, dit.cours)
  else t = globalThis.setTimeout(() => annoncer(album, dit.cours), 450)
  const ok = await agir()
  clearTimeout(t)
  if (ok) annoncer(album, dit.fait, true)
  else taire(album)
  return ok
}
