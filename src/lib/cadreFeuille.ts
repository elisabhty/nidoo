/** Ce qu'on regarde d'un bloc pour savoir si une feuille posée dedans s'y trouverait enfermée. */
export type Style = Pick<CSSStyleDeclaration, 'position' | 'overflowY'> & Partial<Pick<CSSStyleDeclaration, 'transform' | 'translate' | 'scale' | 'rotate' | 'filter' | 'backdropFilter' | 'perspective' | 'willChange' | 'contain'>>
export type Bloc<T> = { parentElement: T | null; classList: { contains(c: string): boolean } }

const pose = (v?: string) => !!v && v !== 'none'
/** Un bloc sur lequel se cale ce qu'on pose dedans : en `relative`, ou seulement en train de bouger (une animation). */
const retient = (s: Style) =>
  s.position !== 'static' ||
  [s.transform, s.translate, s.scale, s.rotate, s.filter, s.backdropFilter, s.perspective].some(pose) ||
  /transform|translate|scale|rotate|filter|perspective/.test(s.willChange ?? '') ||
  /paint|layout|strict|content/.test(s.contain ?? '')

/** Où poser une feuille qui serait sinon dans une zone qui défile (la liste d'un écran) : posée dedans, elle défile
 *  avec elle et s'ouvre en partie hors de l'écran dès qu'on est descendu (« Commencer ma wishlist », 11 déc.), et la
 *  liste reste libre de défiler dessous. Un bloc de la liste peut aussi la retenir, s'il est en `relative` ou s'il bouge :
 *  elle s'ouvrait alors dans la liste, coupée au milieu de l'écran (« Modifier le cadeau », 15 déc.). Dans les deux cas,
 *  on la pose sur le premier cadre au-dessus de la zone qui ne défile pas (l'écran). Ailleurs (une page ouverte
 *  par-dessus l'écran, une fenêtre), elle reste où elle est : null. */
export function cadreHorsDefilement<T extends Bloc<T>>(ancre: T | null, style: (el: T) => Style, fin: T | null): T | null {
  const defile = (el: T) => /(auto|scroll)/.test(style(el).overflowY) || el.classList.contains('nidoo-scroll-verrouille')
  // retenue : un bloc la garde pour lui ; sortie : le cadre trouvé en remontant (undefined : elle est bien où elle est)
  let retenue = false
  let sortie: T | null | undefined
  for (let el = ancre?.parentElement ?? null; el && el !== fin; el = el.parentElement) {
    const s = style(el)
    if (defile(el)) {
      // (une rangée qui défile dans une liste qui défile : on sort des deux)
      if (retenue || retient(s)) sortie = null
      continue
    }
    // une page ou une fenêtre posée par-dessus l'écran : la feuille est chez elle
    if (s.position === 'absolute' || s.position === 'fixed') return sortie === undefined ? null : sortie ?? el
    if (!retient(s)) continue
    retenue = true
    if (sortie === null && s.position !== 'static') sortie = el
  }
  return sortie ?? null
}
