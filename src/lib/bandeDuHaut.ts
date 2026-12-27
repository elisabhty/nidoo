import { Capacitor, SystemBars, SystemBarsStyle } from '@capacitor/core'

/** La bande de l'heure, tout en haut, dans Safari sur iPhone (Elisa, 4 déc. : « la barre est présente ailleurs aussi »).
 *  Depuis iOS 26, Safari ne lit plus la couleur `theme-color` : il peint lui-même cette bande, en clair par-dessus la
 *  page, sauf quand un élément fixe touche le haut de l'écran ; il prend alors sa couleur, pleine. On pose donc là une
 *  fine bande fixe (la hauteur de la zone de l'heure, rien ne se touche dessous) qui prend la couleur visible juste
 *  dessous : le fond de l'appli, ou le voile assombri quand une fenêtre est ouverte, ou le noir d'une photo en grand.
 *  La même couleur va dans `theme-color`, que les autres navigateurs lisent encore. Rien sur un grand écran (l'appli y
 *  est dans un cadre de téléphone).
 *  Dans l'appli iPhone, pas de bande : il n'y a pas de Safari autour, la page peint déjà sa zone de l'heure. Mais iOS
 *  écrit l'heure et la batterie en noir : la même couleur dit s'il faut les passer en blanc (le ciel de nuit de la
 *  Maison monte jusqu'en haut, Elisa, 15 déc. ; une photo en grand sur fond noir). */
type Couleur = [number, number, number, number]

function lire(texte: string): Couleur | null {
  // (le voile des fenêtres, « noir à 30 % », se lit « oklab(0 0 0 / 0.3) » : sans lui, la bande restait claire au-dessus)
  const o = /^oklab\(([^)]+)\)$/.exec(texte.trim())
  if (o) {
    const [L, a, b, al = 1] = o[1].split(/[\s,/]+/).filter(Boolean).map((x) => (x.endsWith('%') ? parseFloat(x) / 100 : Number(x)))
    if ([L, a, b, al].some((n) => Number.isNaN(n))) return null
    const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, k = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
    const u = (v: number) => 255 * Math.min(1, Math.max(0, v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055))
    return [u(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * k), u(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * k), u(-0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * k), al]
  }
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

/** Un fond sombre : le blanc s'y lit mieux que le noir (les contrastes du WCAG). */
export function sombre([r, g, b]: readonly number[]): boolean {
  const l = (n: number) => (n / 255 <= 0.04045 ? n / 255 / 12.92 : ((n / 255 + 0.055) / 1.055) ** 2.4)
  return 0.2126 * l(r) + 0.7152 * l(g) + 0.0722 * l(b) < 0.179
}

/** L'heure de l'iPhone, en blanc ou en noir. Le réglage est dans Capacitor lui-même (SystemBars) : toutes les applis
 *  installées l'ont, pas besoin d'un nouveau TestFlight. Couleur inconnue (un dégradé plein écran) : celle d'iOS. */
function suivreLHeure(): () => void {
  let dernier: SystemBarsStyle | null = null
  return ecouter((f) => window.setTimeout(f, 80), (n) => window.clearTimeout(n), () => {
    const c = couleurVisible(window.innerWidth / 2, 8)
    const style = !c ? SystemBarsStyle.Default : sombre(c) ? SystemBarsStyle.Dark : SystemBarsStyle.Light
    if (style === dernier) return
    dernier = style
    void SystemBars.setStyle({ style }).catch(() => undefined)
  })
}

/** Regarde de nouveau le haut de l'écran quand il a pu changer : une fenêtre qui s'ouvre, un voile qui se fond, une
 *  photo en grand, la page qui défile. Un seul regard à la fois, au moment que donne `attendre`. */
function ecouter(attendre: (f: () => void) => number, annuler: (n: number) => void, regarder: () => void): () => void {
  let prevu = 0
  const planifier = () => {
    if (!prevu)
      prevu = attendre(() => {
        prevu = 0
        regarder()
      })
  }
  // (au jardin, un bras qui passe devant, des yeux qui se ferment : cela ne change jamais le haut de l'écran, et le regarder faisait
  // recalculer toute la page, plusieurs fois par seconde. Elisa, 27 déc. : « l'appli est lente en général »)
  const auJardin = (m: MutationRecord) => m.type === 'attributes' && !!(m.target as Element).closest('.maison-scene')
  const observateur = new MutationObserver((l) => { if (!l.every(auJardin)) planifier() })
  observateur.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'style'] })
  document.addEventListener('animationend', planifier, true)
  document.addEventListener('transitionend', planifier, true)
  document.addEventListener('scroll', planifier, { capture: true, passive: true })
  window.addEventListener('resize', planifier)
  planifier()
  return () => {
    observateur.disconnect()
    annuler(prevu)
    document.removeEventListener('animationend', planifier, true)
    document.removeEventListener('transitionend', planifier, true)
    document.removeEventListener('scroll', planifier, true)
    window.removeEventListener('resize', planifier)
  }
}

export function suivreLaBandeDuHaut(): () => void {
  if (typeof document === 'undefined') return () => undefined
  if (Capacitor.isNativePlatform()) return suivreLHeure()
  const telephone = window.matchMedia('(max-width: 639px)')
  const bande = document.createElement('div')
  bande.className = 'bande-du-haut'
  bande.setAttribute('aria-hidden', 'true')
  document.body.appendChild(bande)
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
  let derniere = ''
  const arreter = ecouter(requestAnimationFrame, cancelAnimationFrame, () => {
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
  })
  return () => {
    arreter()
    bande.remove()
  }
}
