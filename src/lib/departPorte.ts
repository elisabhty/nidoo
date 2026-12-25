// J'annule ma demande : elle n'existe plus, mais l'écran reste le temps de dire au revoir à Mochi et de choisir la suite
// (screens/Waiting.tsx). Sans ça, l'appli passait d'un coup à l'accueil dès qu'elle voyait que je n'attends plus rien.
import { useSyncExternalStore } from 'react'
let la = false
const ecoutes = new Set<() => void>()
export function resterDevant(oui: boolean) {
  if (la === oui) return
  la = oui
  for (const f of ecoutes) f()
}
const abonner = (f: () => void) => (ecoutes.add(f), () => void ecoutes.delete(f))
export const useResteDevant = () => useSyncExternalStore(abonner, () => la)
