// « La dernière fois, c'était avec Google » (Elisa, 22 déc.). Ce que cet iPhone se rappelle du dernier compte relié ici : par
// où il est entré, et la maison où il habitait. Rien d'autre, et ça ne quitte pas l'appareil : de quoi l'accueillir par son
// nom s'il s'est déconnecté, et lui éviter de se tromper de bouton. Un compte supprimé s'oublie.
import type { Fournisseur } from './connexionRegles'
import type { HouseType } from './types'

export type Dernier = { chez: Fournisseur; prenom?: string; avatar?: string; maison?: string; type?: HouseType; responsable?: boolean }
const CLE = 'nidoo.dernier-compte'

export function lireDernier(): Dernier | null {
  try {
    const d = JSON.parse(localStorage.getItem(CLE) ?? 'null') as Dernier | null
    return d && (d.chez === 'apple' || d.chez === 'google') ? d : null
  } catch {
    return null
  }
}
export function garderDernier(d: Dernier) {
  try { localStorage.setItem(CLE, JSON.stringify(d)) } catch { /* sans gravité */ }
}
/** Chez soi : le nom de la maison a pu changer, ou mon personnage. Seulement si un compte est relié ici. */
export function majDernier(d: Omit<Dernier, 'chez'>) {
  const avant = lireDernier()
  if (avant && JSON.stringify({ ...avant, ...d }) !== JSON.stringify(avant)) garderDernier({ ...avant, ...d })
}
/** On a quitté sa maison : le compte reste, elle non. */
export function oublierMaison() {
  const avant = lireDernier()
  if (avant) garderDernier({ chez: avant.chez, prenom: avant.prenom, avatar: avant.avatar })
}
export function oublierDernier() {
  try { localStorage.removeItem(CLE) } catch { /* sans gravité */ }
}
