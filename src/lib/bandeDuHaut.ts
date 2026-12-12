import { Capacitor } from '@capacitor/core'

/** La bande de l'heure, tout en haut, dans Safari sur iPhone (Elisa, 4 déc. : « la barre est présente ailleurs aussi »).
 *  Depuis iOS 26, Safari ne lit plus la couleur `theme-color` : il peint lui-même cette bande, en clair par-dessus la
 *  page, sauf quand un élément fixe touche le haut de l'écran ; il prend alors sa couleur, pleine. On pose donc là une
 *  fine bande fixe (la hauteur de la zone de l'heure, rien ne se touche dessous) qui prend la couleur visible juste
 *  dessous : le fond de l'appli, ou le voile assombri quand une fenêtre est ouverte, ou le noir d'une photo en grand.
 *  La même couleur va dans `theme-color`, que les autres navigateurs lisent encore. Rien dans l'appli iPhone : il n'y a
 *  pas de Safari autour, la page peint déjà sa zone de l'heure. Rien non plus sur un grand écran (l'appli y est dans
 *  un cadre de téléphone). */
type Couleur = [number, number, number, number]

function lire(texte: string): Couleur | null {
  const m = /^rgba?\(([^)]+)\)$/.exec(texte.trim())
  if (!m) return null
  const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number)
  if (p.length < 3 || p.some((n) => Number.isNaN(n))) return null
  return [p[0], p[1], p[2], p[3] ?? 1]
}

function opacite(el: Element): number {
  let o = 1
  for (let n: Element | null = el; n && n !== document.body; n = n.parentElement) o *= Number(getComputedStyle(n).opacity) || 0
  return o
}

/** La couleur du haut de l'écran : les fonds des couches qui couvrent tout l'écran (le fond de l'appli, un voile, une
 *  photo en grand…), du dessus vers le dessous, jusqu'à la première pleine. Ce qui défile (une carte, une puce) n'en
 *  fait pas partie : sous l'heure, la page a sa bande à elle, couleur du fond. Un dégradé ou une image avant de trouver
 *  une couche pleine : on ne sait pas, Safari garde sa bande à lui. */
export function couleurVisible(x: number, y: number, ignorer?: Element): Couleur | null {
  const couches: Couleur[] = []
  let base: Couleur | null = null
  const largeur = window.innerWidth
  const hauteur = window.innerHeight
  for (const el of document.elementsFromPoint(x, y)) {
    if (el === ignorer) continue
    const r = el.getBoundingClientRect()
    // un haut de page qui passe sous l'heure avec un dégradé (le ciel de l'accueil, Elisa, 12 déc. : « en haut il y a
    // un défaut ») donne lui-même la couleur de son bord du haut, tant qu'il est là
    const donnee = el instanceof HTMLElement ? el.dataset.bande : undefined
    if (donnee && r.top <= 1) {
      const m = /^#([0-9a-f]{6})$/i.exec(donnee)
      if (m) {
        // un voile posé dessus (une fenêtre ouverte) s'y fond comme sur un fond plein
        const n = parseInt(m[1], 16)
        base = [(n >> 16) & 255, (n >> 8) & 255, n & 255, 1]
        break
      }
    }
    if (r.left > 1 || r.right < largeur - 1 || r.top > 1 || r.bottom < hauteur * 0.75) continue
    const style = getComputedStyle(el)
    const c = lire(style.backgroundColor)
    const a = c ? c[3] * opacite(el) : 0
    if (a >= 0.99 && c) {
      base = [c[0], c[1], c[2], 1]
      break
    }
    if (style.backgroundImage !== 'none') return null
    if (c && a > 0.01) couches.push([c[0], c[1], c[2], a])
  }
  if (!base) {
    const corps = lire(getComputedStyle(document.body).backgroundColor)
    if (!corps || corps[3] < 0.99) return null
    base = corps
  }
  let [r, g, b] = base
  for (let i = couches.length - 1; i >= 0; i--) {
    const [cr, cg, cb, a] = couches[i]
    r = r * (1 - a) + cr * a
    g = g * (1 - a) + cg * a
    b = b * (1 - a) + cb * a
  }
  return [Math.round(r), Math.round(g), Math.round(b), 1]
}

const hex = ([r, g, b]: Couleur) => `#${[r, g, b].map((n) => n.toString(16).padStart(2, '0')).join('')}`

export function suivreLaBandeDuHaut(): () => void {
  if (Capacitor.isNativePlatform() || typeof document === 'undefined') return () => undefined
  const telephone = window.matchMedia('(max-width: 639px)')
  const bande = document.createElement('div')
  bande.className = 'bande-du-haut'
  bande.setAttribute('aria-hidden', 'true')
  document.body.appendChild(bande)
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
  let derniere = ''
  let prevu = 0
  const mettreAJour = () => {
    prevu = 0
    if (!telephone.matches) {
      if (derniere !== 'aucune') bande.style.display = 'none'
      derniere = 'aucune'
      return
    }
    const haut = Math.max(2, Math.min(bande.offsetHeight / 2, 8))
    const c = couleurVisible(window.innerWidth / 2, haut, bande)
    const valeur = c ? hex(c) : 'aucune'
    if (valeur === derniere) return
    derniere = valeur
    bande.style.display = c ? '' : 'none'
    if (c) {
      bande.style.backgroundColor = valeur
      meta?.setAttribute('content', valeur)
    }
  }
  const planifier = () => {
    if (!prevu) prevu = requestAnimationFrame(mettreAJour)
  }
  // une fenêtre qui s'ouvre, un voile qui se fond, une photo en grand : on regarde de nouveau, une fois par image
  const observateur = new MutationObserver(planifier)
  observateur.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'style'] })
  document.addEventListener('animationend', planifier, true)
  document.addEventListener('transitionend', planifier, true)
  // la page qui défile : le ciel de l'accueil part sous l'heure, le fond reprend
  document.addEventListener('scroll', planifier, { capture: true, passive: true })
  window.addEventListener('resize', planifier)
  telephone.addEventListener('change', planifier)
  planifier()
  return () => {
    observateur.disconnect()
    cancelAnimationFrame(prevu)
    document.removeEventListener('animationend', planifier, true)
    document.removeEventListener('transitionend', planifier, true)
    document.removeEventListener('scroll', planifier, true)
    window.removeEventListener('resize', planifier)
    telephone.removeEventListener('change', planifier)
    bande.remove()
  }
}
