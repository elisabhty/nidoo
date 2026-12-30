import { useEffect, useState } from 'react'
import { todayKey } from './util'

/** Actualise le jour à minuit et au retour dans l’application. */
export function useJourLocal() {
  const [jour, setJour] = useState(() => todayKey())
  useEffect(() => {
    let timer: number
    const actualiser = () => {
      window.clearTimeout(timer)
      const maintenant = new Date()
      setJour(todayKey(maintenant))
      const prochain = new Date(maintenant)
      prochain.setHours(24, 0, 0, 0)
      timer = window.setTimeout(actualiser, prochain.getTime() - maintenant.getTime())
    }
    actualiser()
    document.addEventListener('visibilitychange', actualiser)
    window.addEventListener('pageshow', actualiser)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', actualiser)
      window.removeEventListener('pageshow', actualiser)
    }
  }, [])

  return jour
}
