// Le lien d'un enfant, reçu de son autre parent, quand on a (ou qu'on crée) sa maison Nidoo : « nidoo://ouvrir/enfant/JETON »
// ouvre l'appli iPhone, « #enfant=JETON » le site. Il attend ici, même le temps de créer sa maison, que l'accueil l'ouvre.
import { useEffect, useRef } from 'react'
import { jetonDuLien, jetonValable } from './deuxMaisons'

const CLE = 'nidoo.enfant-recu'
export type EnfantRecu = { jeton: string } | { enfant: string }
const garder = (j: string) => { try { localStorage.setItem(CLE, JSON.stringify({ j, t: Date.now() })) } catch { /* sans gravité */ } }
const garde = (): string | null => {
  try {
    const d = JSON.parse(localStorage.getItem(CLE) ?? 'null') as { j?: string; t?: number } | null
    return d && jetonValable(d.j) && Date.now() - (d.t ?? 0) < 7 * 864e5 ? d.j : null
  } catch { return null }
}
let enAttente: EnfantRecu | null = null
const ecoutes = new Set<() => void>()
if (typeof location !== 'undefined' && location.hash.startsWith('#enfant=')) {
  const j = jetonDuLien(location.hash)
  if (j) garder(j)
  try { history.replaceState(history.state, '', location.pathname + location.search) } catch { /* rien */ }
}
/** « enfant/JETON » : le chemin que l'appli reçoit quand le lien l'ouvre. */
export function enfantDuChemin(chemin: string): string | null {
  const [quoi, j] = chemin.split('/')
  return quoi === 'enfant' && jetonValable(j) ? j : null
}
export function recevoirEnfant(r: EnfantRecu) {
  enAttente = r
  if ('jeton' in r) garder(r.jeton)
  for (const f of ecoutes) f()
}
export function oublierEnfant() {
  enAttente = null
  try { localStorage.removeItem(CLE) } catch { /* rien */ }
}
export function useEnfantRecu(f: (r: EnfantRecu) => void) {
  const actuelle = useRef(f)
  actuelle.current = f
  useEffect(() => {
    const prendre = () => {
      const j = garde(), r = enAttente ?? (j ? { jeton: j } : null)
      if (!r) return
      enAttente = null
      actuelle.current(r)
    }
    prendre()
    ecoutes.add(prendre)
    return () => void ecoutes.delete(prendre)
  }, [])
}
