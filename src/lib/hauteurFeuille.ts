// Une feuille qui change de hauteur (ses calendriers arrivent, une section s'ouvre) glisse de l'une à l'autre, et arrive
// toujours (Elisa, 27 déc., « Synchroniser mon agenda » : « il est bloqué en mode petit », la liste cachée sous le bouton).
// Deux choses pouvaient la retenir en route :
//  • le contenu qui grandit lui aussi en glissant : à chaque image, le mouvement repartait de zéro et n'avançait plus. Il
//    reprend maintenant où il en était ;
//  • un mouvement que l'iPhone laisse en plan (sa question « Autoriser l'accès au calendrier ? » par-dessus) : passé son
//    temps, il est retiré, et la feuille est à sa vraie hauteur.

const COURBE = 'cubic-bezier(0.32, 0.72, 0, 1)'
export const DUREE = 280
/** Son temps, et un peu de marge pour un iPhone chargé. */
export const TARD = 460
/** Des changements qui n'en finissent pas : au-delà, elle prend sa hauteur sans glisser. */
export const TROP_LONG = 900

export type Glisse = { anim: Animation; de: number; a: number; depuis: number }

/** Un mouvement laissé en plan est retiré : ce qu'il retenait reprend sa vraie taille. */
export function neResteraPas(anim: Animation, ms: number) {
  const garde = setTimeout(() => { if (anim.playState !== 'finished') anim.cancel() }, ms)
  const fini = () => clearTimeout(garde)
  anim.addEventListener('finish', fini)
  anim.addEventListener('cancel', fini)
  return anim
}

/** `avant` : le mouvement en cours, s'il y en a un (déjà retiré), et où il en était. */
export function glisserHauteur(p: HTMLElement, de: number, a: number, avant?: { glisse: Glisse; temps: number } | null): Glisse | null {
  const t = performance.now()
  if (document.visibilityState === 'hidden') return null
  if (avant && t - avant.glisse.depuis > TROP_LONG) return null
  // la même arrivée : le même mouvement, qui continue ; une autre : on repart d'où on est
  const suite = !!avant && Math.abs(avant.glisse.a - a) < 2
  const d = suite ? avant!.glisse.de : de
  const anim = p.animate([{ height: `${d}px` }, { height: `${a}px` }], { duration: DUREE, easing: COURBE, fill: 'backwards' })
  // (sans attendre l'image d'après : relancé à chaque image, il n'avancerait jamais)
  const horloge = document.timeline?.currentTime
  if (avant && typeof horloge === 'number') anim.startTime = horloge - (suite ? avant.temps : 0)
  neResteraPas(anim, TARD)
  // (l'iPhone garde parfois la dernière image d'un mouvement fini : on lui fait remesurer la feuille)
  anim.addEventListener('finish', () => {
    p.style.minHeight = '1px'
    requestAnimationFrame(() => p.style.removeProperty('min-height'))
  })
  return { anim, de: d, a, depuis: avant ? avant.glisse.depuis : t }
}
