// Le confort de lecture (réunion UX du 29 novembre) : « Texte agrandi » agrandit toute l'appli d'un cran.
// Il reste sur ce téléphone (chacun règle le sien) et s'applique avant le premier affichage.
// (Le mode simplifié, un accueil à quatre gros boutons, est parti : Elisa, 27 déc.)
import { useSyncExternalStore } from 'react'

const CLE_GRAND = 'nidoo.grand-texte'

/** Le mode simplifié écrivait en gros : ceux qui l'avaient gardent le texte agrandi, et l'accueil habituel. L'âge dit à
 *  l'accueil ne servait qu'à le proposer : il ne se garde plus. */
export function oublierModeSimple() {
  try {
    if (localStorage.getItem('nidoo.mode-simple') === '1') localStorage.setItem(CLE_GRAND, '1')
    localStorage.removeItem('nidoo.mode-simple')
    localStorage.removeItem('nidoo.bienvenue')
  } catch {
    /* pas de mémoire : rien à oublier */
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

oublierModeSimple()
type Confort = { grand: boolean }
let etat: Confort = { grand: lireGrand() }
const abonnes = new Set<() => void>()

function appliquer() {
  document.documentElement.classList.toggle('grand-texte', etat.grand)
}

/** À l'ouverture de l'appli, avant d'afficher quoi que ce soit (pas de texte qui grossit sous les yeux). */
export function appliquerConfort() {
  appliquer()
  // on revient des réglages de l'iPhone, où l'on vient d'agrandir le texte : l'appli suit
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') changer(lireGrand())
  })
}

function changer(grand: boolean) {
  if (grand === etat.grand) return
  etat = { grand }
  appliquer()
  abonnes.forEach((f) => f())
}

export function reglerGrandTexte(on: boolean) {
  try {
    // « non » se garde aussi : un texte remis petit dans Nidoo le reste, même si l'iPhone écrit en gros
    localStorage.setItem(CLE_GRAND, on ? '1' : '0')
  } catch {
    /* tant pis : le réglage vaudra pour cette fois */
  }
  changer(on)
}

export function useConfort(): Confort {
  return useSyncExternalStore(
    (f) => (abonnes.add(f), () => void abonnes.delete(f)),
    () => etat,
  )
}
