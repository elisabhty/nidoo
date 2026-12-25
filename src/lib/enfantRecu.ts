// Le lien d'un enfant, reçu de son autre parent, quand on a (ou qu'on crée) sa maison Nidoo : « nidoo://ouvrir/enfant/JETON »
// ouvre l'appli iPhone, « #enfant=JETON » le site. Il attend ici, même le temps de créer sa maison, que l'accueil l'ouvre.
import { useEffect, useRef, useState } from 'react'
import { appelerPage, jetonDuLien, jetonValable, nomsDe, type FicheEnfant } from './deuxMaisons'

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
/** « deux/<enfant> » : le widget « Ses deux maisons » a été touché, sa page s'ouvre. */
export function deuxDuChemin(chemin: string): string | null {
  const [quoi, enfant] = chemin.split('/')
  return quoi === 'deux' && enfant ? enfant : null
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
/** `actif` : l'accueil se voit. Pendant les questions de départ ou la porte, l'invitation patiente (Elisa, 24 déc. : elle
 *  s'ouvrait par-dessus) ; un court instant laisse aussi la maison apparaître d'abord. */
export function useEnfantRecu(f: (r: EnfantRecu) => void, actif = true) {
  const actuelle = useRef(f)
  actuelle.current = f
  useEffect(() => {
    if (!actif) return
    const prendre = () => {
      const j = garde(), r = enAttente ?? (j ? { jeton: j } : null)
      if (!r) return
      enAttente = null
      actuelle.current(r)
    }
    const t = window.setTimeout(() => { prendre(); ecoutes.add(prendre) }, 350)
    return () => { window.clearTimeout(t); ecoutes.delete(prendre) }
  }, [actif])
}
/** Pas encore de maison : de qui vient le lien qui attend, et pour quels enfants, pour que l'arrivée le dise. Une simple
 *  lecture, avec un secret jetable : elle n'inscrit aucun appareil et ne prévient personne. */
export type InvitationEnfant = { de: string; noms: string; fiche: FicheEnfant }
export function useInvitationEnfant(): InvitationEnfant | null {
  const [x, dire] = useState<InvitationEnfant | null>(null)
  useEffect(() => {
    let la = true
    const voir = () => {
      const j = garde()
      if (!j) return
      const secret = [...crypto.getRandomValues(new Uint8Array(24))].map((b) => b.toString(16).padStart(2, '0')).join('')
      void appelerPage(j, secret).then((v) => { if (la) dire(v.etat === 'nouveau' && v.enfants[0] ? { de: v.autre, noms: nomsDe(v.enfants), fiche: v.enfants[0] } : null) }, () => undefined)
    }
    voir()
    ecoutes.add(voir)
    return () => { la = false; ecoutes.delete(voir) }
  }, [])
  return x
}
