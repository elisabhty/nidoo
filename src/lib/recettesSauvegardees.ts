// Les recettes sauvegardées (Elisa, 30 nov. : « je veux recettes sauvegardées ») : on touche le marque-page d'une
// recette, elle se range dans « Sauvegardées ». Gardées sur ce téléphone, pour la famille en cours.
import { useCallback, useEffect, useState } from 'react'

const CLE = (famille: string) => `nidoo.recettes.sauvegardees.${famille}`
const EVT = 'nidoo-recettes-sauvegardees'

export function lireSauvegardees(famille: string): string[] {
  try {
    const l = JSON.parse(localStorage.getItem(CLE(famille)) ?? '[]')
    return Array.isArray(l) ? l.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}

/** Les recettes sauvegardées, et de quoi en ajouter ou en retirer une (la plus récente d'abord). */
export function useSauvegardees(famille: string) {
  const [ids, setIds] = useState<string[]>(() => lireSauvegardees(famille))
  useEffect(() => {
    const maj = () => setIds(lireSauvegardees(famille))
    maj()
    window.addEventListener(EVT, maj)
    return () => window.removeEventListener(EVT, maj)
  }, [famille])
  const basculer = useCallback(
    (id: string) => {
      const avant = lireSauvegardees(famille)
      const apres = avant.includes(id) ? avant.filter((x) => x !== id) : [id, ...avant]
      try {
        localStorage.setItem(CLE(famille), JSON.stringify(apres))
      } catch {
        /* sans conséquence */
      }
      window.dispatchEvent(new Event(EVT))
      return apres.includes(id)
    },
    [famille],
  )
  return { ids, basculer }
}
