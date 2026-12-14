import { createPortal } from 'react-dom'
import type { ReactNode } from 'react'

/**
 * Pose une feuille sur tout l'écran de l'appli (le cadre `.app-frame`) plutôt que dans la page qui l'ouvre : à
 * l'accueil, une feuille ouverte dans une étape restait derrière le bouton « Continuer » et prenait le style de la page
 * (texte centré). Hors de l'appli (tests), elle reste où elle est.
 */
export function surEcran(feuille: ReactNode) {
  const cadre = typeof document === 'undefined' ? null : document.querySelector<HTMLElement>('.app-frame')
  return cadre ? createPortal(feuille, cadre) : feuille
}
