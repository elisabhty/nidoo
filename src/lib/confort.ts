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
    // « non » se garde aussi : un texte remis petit dans Nidoo le reste, même si l'iPhone écrit en gros
    localStorage.setItem(cle, on ? '1' : '0')
  } catch {
    /* tant pis : le réglage vaudra pour cette fois */
  }
}

/** La taille de texte choisie dans les réglages de l'iPhone (17 par défaut, 21 et plus quand on l'a nettement agrandie) ;
 *  0 ailleurs. */
function tailleDuTelephone(): number {
  if (typeof document === 'undefined' || typeof CSS === 'undefined' || !CSS.supports?.('font', '-apple-system-body')) return 0
  const s = document.createElement('span')
  s.style.cssText = 'font:-apple-system-body;position:absolute;visibility:hidden'
  document.documentElement.appendChild(s)
  const t = parseFloat(getComputedStyle(s).fontSize) || 0
  s.remove()
  return t
}
/** Grand texte : ce qu'on a choisi dans Nidoo ; sinon, comme l'iPhone (Claire l'agrandit partout : elle ne doit pas le
 *  redemander ici ; les 20 familles, 22 déc.). */
export const grandParDefaut = (choix: string | null, taille: number) => (choix === null ? taille >= 21 : choix === '1')
const lireGrand = () => {
  let choix: string | null = null
  try {
    choix = localStorage.getItem(CLE_GRAND)
  } catch {
    /* pas de mémoire : on suit l'iPhone */
  }
  return grandParDefaut(choix, tailleDuTelephone())
}

type Confort = { grand: boolean; simple: boolean }
let etat: Confort = { grand: lireGrand(), simple: lire(CLE_SIMPLE) }
const abonnes = new Set<() => void>()

function appliquer() {
  // le mode simple écrit aussi en gros
  document.documentElement.classList.toggle('grand-texte', etat.grand || etat.simple)
  document.documentElement.classList.toggle('mode-simple', etat.simple)
}

/** À l'ouverture de l'appli, avant d'afficher quoi que ce soit (pas de texte qui grossit sous les yeux). */
export function appliquerConfort() {
  appliquer()
  // on revient des réglages de l'iPhone, où l'on vient d'agrandir le texte : l'appli suit
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return
    const grand = lireGrand()
    if (grand === etat.grand) return
    etat = { ...etat, grand }
    appliquer()
    abonnes.forEach((f) => f())
  })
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
