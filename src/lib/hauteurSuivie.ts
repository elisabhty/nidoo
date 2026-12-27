// La hauteur qu'avait un bloc à l'écran, sans la demander à la page. La demander (offsetHeight) à chaque affichage forçait
// l'iPhone à refaire toute sa mise en page au milieu d'un changement d'onglet (Elisa, 27 déc. : « ça saute ») ; ici, il la
// donne lui-même, une fois la page dessinée. Un bloc caché garde la dernière qu'il avait.
const hauteurs = new WeakMap<Element, number>()
const suivis = new WeakSet<Element>()
const veille = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver((vues) => {
  for (const v of vues) {
    const h = v.borderBoxSize?.[0]?.blockSize ?? v.contentRect.height
    if (h) hauteurs.set(v.target, h)
  }
})

export function suivreHauteur(el: Element | null) {
  if (!el || !veille || suivis.has(el)) return
  suivis.add(el)
  veille.observe(el)
}
/** Sa hauteur la dernière fois que la page a été dessinée (0 : jamais vu). */
export const hauteurVue = (el: Element | null | undefined) => (el && hauteurs.get(el)) || 0
