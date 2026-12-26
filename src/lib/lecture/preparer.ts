import { useEffect } from 'react'

/** Un écran où l'on donne une photo ou un document s'ouvre : le lecteur s'échauffe (s'il est déjà dans le téléphone), et répond vite. */
export function useLecteurPret(pour: 'mots' | 'visage') {
  useEffect(() => {
    const t = window.setTimeout(() => void import('./lecteur').then((l) => l.sePreparer(pour)).catch(() => undefined), 500)
    return () => window.clearTimeout(t)
  }, [pour])
}
