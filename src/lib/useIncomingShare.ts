import { useCallback, useEffect, useState } from 'react'
import { extrairePartage } from './lienImport'

type Partage = { url: string }
const CLE = 'nidoo.lien.partage'
const RECU = 'nidoo-lien-partage'

/** Un lien partagé vers NIDOO depuis une autre appli de l'iPhone (partageDuChemin) : le même chemin que le menu Partager
 *  d'Android. Gardé tout de suite : l'appli a pu être ouverte par lui, ou se recharger pour une mise à jour. */
export function recevoirPartage(url: string) {
  try { sessionStorage.setItem(CLE, url) } catch { /* stockage indisponible */ }
  window.dispatchEvent(new CustomEvent(RECU, { detail: url }))
}

// La session conserve seulement le lien en attente, le temps de charger la maison ou de se mettre à jour.
// Aucun accès automatique au presse-papiers ; le bouton Coller reste une action volontaire.
export function useIncomingShare() {
  const [partage, setPartage] = useState<Partage | null>(null)
  useEffect(() => {
    const recevoir = () => {
      const recu = extrairePartage(new URL(window.location.href))
      if (!recu) return
      if (recu.url) {
        try { sessionStorage.setItem(CLE, recu.url) } catch { /* stockage indisponible */ }
        setPartage({ url: recu.url })
      }
      window.history.replaceState(window.history.state, '', recu.chemin)
    }
    try {
      const url = sessionStorage.getItem(CLE)
      if (url) setPartage({ url })
    } catch { /* stockage indisponible */ }
    recevoir()
    // (le même lien annoncé deux fois, à l'ouverture et au retour, ne rouvre pas la feuille)
    const deLIphone = (e: Event) => { const url = (e as CustomEvent<string>).detail; setPartage((p) => (p?.url === url ? p : { url })) }
    window.addEventListener(RECU, deLIphone)
    window.addEventListener('popstate', recevoir)
    window.addEventListener('pageshow', recevoir)
    return () => {
      window.removeEventListener(RECU, deLIphone)
      window.removeEventListener('popstate', recevoir)
      window.removeEventListener('pageshow', recevoir)
    }
  }, [])

  const fermerPartage = useCallback((ancien: Partage) => {
    try {
      if (sessionStorage.getItem(CLE) === ancien.url) sessionStorage.removeItem(CLE)
    } catch { /* stockage indisponible */ }
    setPartage((actuel) => actuel === ancien ? null : actuel)
  }, [])
  return { partage, fermerPartage }
}
