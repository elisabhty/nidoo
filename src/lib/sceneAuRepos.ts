import { useEffect, type RefObject } from 'react'

/** Le temps qu'une feuille s'ouvre ou qu'une page arrive : on n'ajoute rien à ce moment-là. */
const APRES = 420

/** La maison ne bouge que sous nos yeux (Elisa, 27 déc. : « les micro-interactions, c'est au ralenti ») : descendu plus bas dans
 *  la page, ou derrière une feuille ouverte, ses balancements, sa neige et ses respirations s'arrêtent là où ils en sont
 *  (index.css, [data-repos]), et tout l'iPhone est à ce qu'on touche. Elle reprend quand on la revoit. */
export function useSceneAuRepos(scene: RefObject<HTMLElement>, enPause: boolean) {
  useEffect(() => {
    const el = scene.current
    if (!el) return
    let vue = true
    let t = 0
    const poser = () => {
      window.clearTimeout(t)
      t = window.setTimeout(() => el.toggleAttribute('data-repos', enPause || !vue), APRES)
    }
    poser()
    const veille = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver((l) => {
      const v = l[l.length - 1].isIntersecting
      if (v === vue) return
      vue = v
      poser()
    })
    veille?.observe(el)
    return () => {
      window.clearTimeout(t)
      veille?.disconnect()
    }
  }, [scene, enPause])
}
