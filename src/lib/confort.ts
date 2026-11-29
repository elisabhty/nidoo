// Le confort de lecture (réunion UX du 29 novembre) : « Grand texte » agrandit toute l'appli d'un cran,
// et le mode simple, pensé pour les grands-parents, garde l'essentiel sur l'accueil, en gros.
// Les deux restent sur ce téléphone (chacun règle le sien) ; ils s'appliquent avant le premier affichage.
import { useSyncExternalStore } from 'react'

const CLE_GRAND = 'nidoo.grand-texte'
const CLE_SIMPLE = 'nidoo.mode-simple'

function lire(cle: string): boolean {
  try {
    return localStorage.getItem(cle) === '1'
  } catch {
    return false
  }
}
function ecrire(cle: string, on: boolean) {
  try {
    if (on) localStorage.setItem(cle, '1')
    else localStorage.removeItem(cle)
  } catch {
    /* tant pis : le réglage vaudra pour cette fois */
  }
}

type Confort = { grand: boolean; simple: boolean }
let etat: Confort = { grand: lire(CLE_GRAND), simple: lire(CLE_SIMPLE) }
const abonnes = new Set<() => void>()

function appliquer() {
  // le mode simple écrit aussi en gros
  document.documentElement.classList.toggle('grand-texte', etat.grand || etat.simple)
  document.documentElement.classList.toggle('mode-simple', etat.simple)
}

/** À l'ouverture de l'appli, avant d'afficher quoi que ce soit (pas de texte qui grossit sous les yeux). */
export function appliquerConfort() {
  appliquer()
}

function changer(c: Partial<Confort>) {
  etat = { ...etat, ...c }
  if (c.grand !== undefined) ecrire(CLE_GRAND, c.grand)
  if (c.simple !== undefined) ecrire(CLE_SIMPLE, c.simple)
  appliquer()
  abonnes.forEach((f) => f())
}

export const reglerGrandTexte = (on: boolean) => changer({ grand: on })
export const reglerModeSimple = (on: boolean) => changer({ simple: on })

export function useConfort(): Confort {
  return useSyncExternalStore(
    (f) => (abonnes.add(f), () => void abonnes.delete(f)),
    () => etat,
  )
}
