// Les étoiles et les cœurs gagnés s'envolent jusqu'à leur compteur (src/lib/envol.ts) : la maison dit ce qui a été
// gagné, chaque compteur attend l'arrivée de ses étoiles pour monter.
import { useEffect, useRef, useState } from 'react'
import { attendre, gagne, type Sorte } from '../lib/envol'

/** À l'écoute de la maison : chaque hausse des étoiles ou de l'amour du compagnon part en envolée. Pas au chargement,
 *  ni quand on change de maison ou de compagnon. */
export function useEnvols(famille: string | undefined, etoiles: number | undefined, compagnon: string | undefined, amour: number | undefined) {
  const avant = useRef({ famille, etoiles, compagnon, amour })
  useEffect(() => {
    const a = avant.current
    avant.current = { famille, etoiles, compagnon, amour }
    if (famille == null || famille !== a.famille) return
    if (etoiles != null && a.etoiles != null && etoiles > a.etoiles) gagne('etoiles', etoiles - a.etoiles)
    if (compagnon != null && compagnon === a.compagnon && amour != null && a.amour != null && amour > a.amour) gagne('amour', amour - a.amour)
  }, [famille, etoiles, compagnon, amour])
}

/** Le nombre qu'un compteur affiche : quand il monte parce qu'on a gagné, il attend que les étoiles (ou les cœurs)
 *  arrivent, puis il monte pendant leurs arrivées ; sinon, il compte tout de suite. `saut` change à chaque hausse
 *  (pour faire sautiller l'image). */
export function useCompteur(n: number, sorte: Sorte): { vu: number; saut: number } {
  const [vu, setVu] = useState(n)
  const [saut, setSaut] = useState(0)
  const affiche = useRef(n)
  useEffect(() => {
    const a = affiche.current
    if (a === n) return
    let f = 0, t = 0, fini = false
    const compter = (duree: number) => {
      if (fini) return
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        affiche.current = n
        return setVu(n)
      }
      setSaut((s) => s + 1)
      const t0 = performance.now()
      const pas = (now: number) => {
        const k = Math.min(1, (now - t0) / duree)
        const v = Math.round(a + (n - a) * (1 - (1 - k) ** 3))
        affiche.current = v
        setVu(v)
        if (k < 1) f = requestAnimationFrame(pas)
      }
      f = requestAnimationFrame(pas)
    }
    const duree = Math.min(900, 280 + Math.abs(n - a) * 70)
    if (n < a) compter(duree)
    else
      void attendre(sorte).then(({ dans, pendant }) => {
        if (!dans) return compter(duree)
        t = window.setTimeout(() => compter(Math.max(pendant, 300)), dans)
      })
    return () => {
      fini = true
      cancelAnimationFrame(f)
      window.clearTimeout(t)
    }
  }, [n, sorte])
  return { vu, saut }
}
