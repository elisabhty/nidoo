// Les iPhone d'avant iOS 16 (l'appli s'installe dès iOS 15). Essayé le 27 déc. sur un vrai iOS 15.5 : ils ne savent pas mesurer une
// boîte (« container-type », « 12cqw »). Les écrans dessinés à la taille de leur boîte partaient en morceaux : le téléphone de
// l'accueil, le cadre de l'appareil photo, le jeu des cartes. On la mesure pour eux : --cqw, --cqh… valent un centième de la boîte.
// Le style de rechange est écrit tout seul à la construction (scripts/boites.mjs) ; un iPhone à jour ne lit rien de tout ça.

/** Ce téléphone ne sait pas mesurer ses boîtes. */
export const SANS_BOITES = typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && !CSS.supports('container-type', 'inline-size')

/** Une taille écrite dans le code (« min(27cqw, 40cqh) »), lisible par tous. */
export const cq = (v: string, ancien = SANS_BOITES) => (ancien ? v.replace(/(-?\d*\.?\d+)(cq[wihb])\b/g, 'calc($1 * var(--$2))') : v)

/** Les boîtes qui se mesurent en largeur, puis celles qui se mesurent aussi en hauteur (un test les compare aux feuilles de style). */
export const LARGES = ['.env', '.dpay', '.defi-photo-outils', '.arrivee-art', '.pm-widget-demo', '[data-boite="large"]']
export const HAUTES = ['.qdn-zone', '.demo-scene', '.dh-scene', '.entree', '.pc-scene', '[data-boite="haute"]']

function mesurerLesBoites() {
  const suivies = new WeakSet<Element>()
  const taille = new ResizeObserver((vues) => {
    for (const { target, contentRect: r } of vues) {
      if (!r.width) continue
      const s = (target as HTMLElement).style, w = `${(r.width / 100).toFixed(4)}px`
      s.setProperty('--cqw', w)
      s.setProperty('--cqi', w)
      if (!r.height || !target.matches(HAUTES.join())) continue
      s.setProperty('--cqh', `${(r.height / 100).toFixed(4)}px`)
      s.setProperty('--cqb', `${(r.height / 100).toFixed(4)}px`)
    }
  })
  const toutes = [...LARGES, ...HAUTES].join()
  const chercher = (ou: Element) => {
    for (const b of [...(ou.matches(toutes) ? [ou] : []), ...ou.querySelectorAll(toutes)]) {
      if (suivies.has(b)) continue
      suivies.add(b)
      taille.observe(b)
    }
  }
  chercher(document.documentElement)
  new MutationObserver((l) => l.forEach((m) => m.addedNodes.forEach((n) => n instanceof Element && chercher(n)))).observe(document.documentElement, { childList: true, subtree: true })
}

/** Au tout début de chaque page. */
export function aiderLesVieuxIphone() {
  // un rectangle aux coins ronds : iOS 16 (le jeu de la tour s'arrêtait net)
  if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function (x: number, y: number, w: number, h: number, rayon?: unknown) {
      const r = Math.max(0, Math.min(Number(Array.isArray(rayon) ? rayon[0] : rayon) || 0, Math.abs(w) / 2, Math.abs(h) / 2))
      this.moveTo(x + r, y)
      this.arcTo(x + w, y, x + w, y + h, r)
      this.arcTo(x + w, y + h, x, y + h, r)
      this.arcTo(x, y + h, x, y, r)
      this.arcTo(x, y, x + w, y, r)
      this.closePath()
    }
  }
  if (SANS_BOITES && typeof ResizeObserver !== 'undefined') mesurerLesBoites()
}
