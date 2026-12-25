import { useEffect, useState } from 'react'

/** L'heure qu'il est, remise à jour toutes les 30 s, et dès qu'on revient dans l'appli. */
export function useMaintenant() {
  const [d, setD] = useState(() => new Date())
  useEffect(() => {
    const lire = () => { if (!document.hidden) setD(new Date()) }
    const t = window.setInterval(lire, 30_000)
    document.addEventListener('visibilitychange', lire)
    return () => { window.clearInterval(t); document.removeEventListener('visibilitychange', lire) }
  }, [])
  return d
}
