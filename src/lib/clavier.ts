// « Il faudrait nous pousser directement en bas pour écrire » (Elisa, 26 déc., sur son iPhone) : le champ s'ouvrait sous le
// clavier. La page se remonte toute seule, pour que le bloc où l'on écrit soit juste au-dessus. L'iPhone ne raccourcit pas la page
// quand le clavier arrive : il faut lui donner la place qui manque en dessous, sinon elle ne peut pas monter assez.
import { useEffect, useState, type RefObject } from 'react'

/** De combien remonter pour que le bas du bloc soit visible, sans jamais cacher son haut. `marge` : la barre du clavier et
 *  l'adresse de Safari flottent au-dessus de lui. */
export function remontee(bloc: { top: number; bottom: number }, vu: { haut: number; hauteur: number }, marge = 60): number {
  const bas = bloc.bottom + marge - (vu.haut + vu.hauteur), auPlus = bloc.top - vu.haut - 12
  return Math.round(Math.max(0, Math.min(bas, auPlus)))
}
/** La place à laisser sous le bloc tant qu'on écrit. */
export function useAuDessusDuClavier(boite: RefObject<HTMLElement | null>, actif: boolean): number {
  const [place, setPlace] = useState(0)
  useEffect(() => {
    if (!actif) { setPlace(0); return }
    const vv = window.visualViewport, page = () => document.documentElement.clientHeight
    const tactile = matchMedia('(pointer: coarse)').matches
    // la place est faite avant même que le clavier soit là
    setPlace(tactile ? Math.round(page() * 0.5) : 0)
    let t = 0
    const poser = () => {
      if (vv && page() - vv.height > 120) setPlace(Math.round(page() - vv.height))
      window.clearTimeout(t)
      t = window.setTimeout(() => {
        const b = boite.current?.getBoundingClientRect()
        if (!b) return
        // le clavier n'est pas encore mesuré : on suppose qu'il prend un peu moins de la moitié de l'écran
        const hauteur = vv && page() - vv.height > 120 ? vv.height : tactile ? page() * 0.56 : page()
        window.scrollBy({ top: remontee(b, { haut: vv?.offsetTop ?? 0, hauteur }), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
      }, 60)
    }
    poser()
    vv?.addEventListener('resize', poser)
    return () => { window.clearTimeout(t); vv?.removeEventListener('resize', poser) }
  }, [actif, boite])
  return place
}
