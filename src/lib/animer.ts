// Jouer un geste, membre par membre, avec les animations du téléphone (Web Animations) : les personnages
// (gestesPersos.ts) et les compagnons (gestesAnimaux.ts) passent par ici.

/** À l'instant t (0 à 1) : angle (degrés), décalage x et y (% de sa toile), largeur, hauteur. */
export type Cle = [t: number, a: number, x?: number, y?: number, sx?: number, sy?: number]
export type Pistes<P extends string> = Partial<Record<P, Cle[]>>

/** Les animations sont possibles, et l'iPhone n'a pas demandé de les réduire. */
export const animable = () => typeof Element !== 'undefined' && typeof Element.prototype.animate === 'function' && !(typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches)

export const transformation = ([, a, x = 0, y = 0, sx = 1, sy = 1]: Cle, sens: 1 | -1 = 1) => `translate(${x}%, ${y}%) rotate(${a * sens}deg) scale(${sx}, ${sy})`

const DOUX = 'cubic-bezier(0.42, 0, 0.58, 1)'
/** Un saut ralentit en montant et accélère en retombant ; le reste va et vient en douceur. */
const allure = (de: Cle, vers: Cle) => {
  const dy = (vers[3] ?? 0) - (de[3] ?? 0)
  return dy < -4 ? 'cubic-bezier(0.2, 0.65, 0.4, 1)' : dy > 4 ? 'cubic-bezier(0.6, 0, 0.8, 0.35)' : DOUX
}

/** Arrêter le geste en cours d'un membre ; rend la pose où il en était (`none` : au repos). */
function couper(el: HTMLElement): string {
  const avant = el.getAnimations().filter((a) => a.id === 'geste')
  const depart = avant.length ? getComputedStyle(el).transform : 'none'
  avant.forEach((a) => a.cancel())
  return depart
}
const revenir = (el: HTMLElement, depart: string) => {
  if (depart !== 'none') el.animate([{ transform: depart }, { transform: 'none' }], { duration: 220, easing: 'ease-out', fill: 'backwards', id: 'geste' })
}

/** Jouer `pistes` sur les membres. Interrompu en plein geste, le nouveau part de là où il en était. */
export function jouerPistes<P extends string>(membres: Record<P, (HTMLElement | null)[]>, pistes: Pistes<P>, duree: number, sens: (p: P) => 1 | -1, fois = 1) {
  for (const partie of Object.keys(membres) as P[]) {
    const cles = pistes[partie]
    for (const el of membres[partie]) {
      if (!el) continue
      const depart = couper(el)
      if (!cles) {
        revenir(el, depart)
        continue
      }
      const cadres: Keyframe[] = cles.map((k, i) => ({ offset: k[0], transform: transformation(k, sens(partie)), easing: i < cles.length - 1 ? allure(k, cles[i + 1]) : 'linear' }))
      if (depart !== 'none' && fois === 1) cadres[0].transform = depart
      el.animate(cadres, { duration: duree, iterations: fois, id: 'geste' })
    }
  }
}

export function arreterPistes<P extends string>(membres: Record<P, (HTMLElement | null)[]>) {
  for (const partie of Object.keys(membres) as P[]) for (const el of membres[partie]) if (el) revenir(el, couper(el))
}

/** Montrer une image de t0 à t1 (des yeux fermés) : d'un coup, sans fondu. Deux réglages à l'heure dite, pas une animation : une
 *  animation qui ne change rien pendant deux secondes tenait le téléphone éveillé soixante fois par seconde, presque tout le temps
 *  (Elisa, 27 déc. : « l'appli est lente en général »). */
const prevus = new WeakMap<HTMLElement, number[]>()
export function montrer(el: HTMLElement | null, moments: readonly (readonly [number, number])[], duree: number) {
  if (!el) return
  prevus.get(el)?.forEach((t) => window.clearTimeout(t))
  el.style.opacity = ''
  prevus.set(el, moments.flatMap(([a, b]) => [window.setTimeout(() => { el.style.opacity = '1' }, a * duree), window.setTimeout(() => { el.style.opacity = '' }, b * duree)]))
}

/** Est-ce qu'on le voit ? (appli au premier plan, dans l'écran, pas dans un onglet caché) */
export function aLEcran(el: HTMLElement | null): boolean {
  if (!el || document.visibilityState !== 'visible') return false
  const b = el.getBoundingClientRect()
  return b.width > 0 && b.bottom > 0 && b.top < window.innerHeight && b.right > 0 && b.left < window.innerWidth
}

/** Le suivant dans une liste : jamais deux fois le même de suite. `hasard` : de 0 à 1. */
export function suivant<G>(liste: G[], dernier: G | null, hasard: number): G {
  const reste = liste.filter((g) => g !== dernier)
  const l = reste.length ? reste : liste
  return l[Math.min(l.length - 1, Math.floor(Math.max(0, hasard) * l.length))]
}
