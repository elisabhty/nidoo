import { useEffect, useState } from 'react'
import { useHome } from './store'
import type { Backend, LienListe } from './types'

// Les wishlists reliées à un événement, lues une fois pour la maison (les règles : liensEvenements.ts).

const EVT = 'nidoo-liens-evenements'
/** Un lien vient de changer : l'agenda le relit, et la page Wishlist aussi (la date de la liste en dépend). */
export const signalerLiens = () => {
  window.dispatchEvent(new Event(EVT))
  window.dispatchEvent(new Event('nidoo-envies'))
}

// ce que la base a répondu la dernière fois, pour la maison : la fiche d'un événement s'ouvre avec ses lignes en place
let vus: { maison: string; listes: LienListe[] } | null = null

const lireLiens = (api: Backend, fid: string) => api.liensEvenements(fid).then((l) => { vus = l && { maison: fid, listes: l }; return l })
/** Lues d'avance (voir ficheEvenement.ts). */
export const sonderLiens = async (api: Backend, fid: string) => { if (vus?.maison !== fid) await lireLiens(api, fid).catch(() => undefined) }

/** Les wishlists reliées à un événement ; `connu` : la base sait relier (sinon on n'en parle pas). */
export function useLiensEvenements(actif = true): { connu: boolean; listes: LienListe[] } {
  const { api, state } = useHome()
  const fid = state.family.id
  const [listes, setListes] = useState<LienListe[] | null>(() => (vus?.maison === fid ? vus.listes : null))
  useEffect(() => {
    if (!actif) return
    let vivant = true
    const lire = () => void lireLiens(api, fid).then((l) => { if (vivant) setListes(l) }, () => undefined)
    const retour = () => { if (!document.hidden) lire() }
    lire()
    window.addEventListener(EVT, lire)
    document.addEventListener('visibilitychange', retour)
    return () => { vivant = false; window.removeEventListener(EVT, lire); document.removeEventListener('visibilitychange', retour) }
  }, [api, fid, actif])
  return { connu: !!listes, listes: listes ?? [] }
}
