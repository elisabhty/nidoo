// Toute l'appli se réaffiche d'un coup (la langue change) : l'écran d'avant se fond dans le nouveau, sur place (Elisa, 27 déc. :
// « quand j'ai changé de langue, la transition a complètement flashé en noir »). L'iPhone garde une image de l'écran d'avant
// (iOS 18 et après) ; plus ancien, un voile de la couleur de la page passe devant, le temps du changement.
import { flushSync } from 'react-dom'
import { finirEntrees, prendreEnMain } from './mouvement'

type Vue = { finished: Promise<unknown>; ready: Promise<unknown>; updateCallbackDone: Promise<unknown> }

/** `ensuite` : une fois la nouvelle page là, avant qu'on la voie (la remettre à la même hauteur). */
export function fondreVers(faire: () => void, ensuite?: () => void): Promise<void> {
  const poser = () => {
    // Une seule transition pour tout l'écran, sans seconde copie des feuilles.
    prendreEnMain(document.getElementById('root'), 380)
    flushSync(faire)
    ensuite?.()
    // (les cartes sont là, entières : elles ne rejouent pas leur entrée par-dessus)
    finirEntrees(document.getElementById('root') ?? document.body)
  }
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return Promise.resolve(poser())
  const d = document as Document & { startViewTransition?: (f: () => void) => Vue }
  if (d.startViewTransition) {
    let fait = false
    try {
      const v = d.startViewTransition(() => { fait = true; poser() })
      v.ready.catch(() => undefined)
      return v.finished.then(() => undefined, () => { if (!fait) poser() })
    } catch {
      if (!fait) poser()
      return Promise.resolve()
    }
  }
  const voile = document.createElement('div')
  voile.style.cssText = 'position:fixed;inset:0;z-index:2147483646;background:#f8f7fc;pointer-events:none'
  if (document.querySelector('.cinema')) voile.style.background = '#2e1b7b'
  document.body.appendChild(voile)
  return voile.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 130, easing: 'ease-out', fill: 'both' }).finished.then(() => {
    poser()
    return new Promise<void>((ok) => requestAnimationFrame(() => requestAnimationFrame(() => {
      const a = voile.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, easing: 'ease-out', fill: 'both' })
      a.onfinish = a.oncancel = () => { voile.remove(); ok() }
    })))
  })
}
