// Les petites fêtes de l'accueil (Elisa, 21 novembre : « beaucoup plus d'animation, de micro-interactions…
// que ça soit cosy, que ça soit waouh : des feux d'artifice, des confettis »).
// Un seul calque par-dessus tout l'écran, qui ne prend jamais le toucher. Rien quand l'iPhone demande moins d'animations.
import confetti from 'canvas-confetti'

const COULEURS = ['#FFC94D', '#FF8FB1', '#A98BFF', '#7A5AE0', '#6FD3A8', '#FFFFFF']
const calme = () => typeof window === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Net du début à la fin (Elisa, 14 déc. : « au début c'est clair, mais après c'est flou, les émojis et tout »).
// Deux causes, deux réglages :
//  · la toile était dessinée en points de l'écran, pas en pixels : sur un iPhone (3 pixels par point), tout était
//    agrandi trois fois, donc flou. Elle est maintenant à la finesse de l'écran, et les tailles, les vitesses et la
//    gravité sont multipliées d'autant pour que rien ne change à l'œil.
//  · la bibliothèque efface chaque confetti peu à peu dès son départ : à mi-course, un émoji était déjà à moitié
//    transparent. Il reste maintenant plein pendant 60 % de son vol, puis s'efface.
// (La toile est donc dessinée ici, pas dans un « worker » : c'est ce qui permet de régler sa taille et son fondu.)
const finesse = () => (typeof window === 'undefined' ? 1 : Math.min(3, Math.max(1, window.devicePixelRatio || 1)))
/** L'opacité voulue par la bibliothèque (1 → 0, en ligne droite) → pleine, puis un fondu sur la fin. */
const tenue = (a: number) => (a >= 1 ? 1 : Math.max(0, Math.min(1, a / 0.4)))

let tir: confetti.CreateTypes | null = null
let toile: HTMLCanvasElement | null = null
type Tir = (o: confetti.Options) => void
function canon(): Tir {
  if (!tir || !toile) {
    const c = document.createElement('canvas')
    c.setAttribute('aria-hidden', 'true')
    c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:2147483000'
    document.body.appendChild(c)
    // le fondu sur la fin : on corrige l'opacité que la bibliothèque pose sur le pinceau (émojis : globalAlpha ;
    // ronds, carrés, étoiles : la couleur « rgba(…) »)
    const pinceau = c.getContext('2d')
    const alpha = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, 'globalAlpha')
    const couleur = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, 'fillStyle')
    if (pinceau && alpha?.set && alpha.get && couleur?.set && couleur.get) {
      Object.defineProperty(pinceau, 'globalAlpha', {
        configurable: true,
        get() { return alpha.get!.call(this) },
        set(v: number) { alpha.set!.call(this, tenue(v)) },
      })
      Object.defineProperty(pinceau, 'fillStyle', {
        configurable: true,
        get() { return couleur.get!.call(this) },
        set(v: unknown) {
          couleur.set!.call(this, typeof v === 'string'
            ? v.replace(/^rgba\((\d+), (\d+), (\d+), ([-+.\deE]+)\)$/, (_, r, g, b, a) => `rgba(${r}, ${g}, ${b}, ${tenue(Number(a))})`)
            : v)
        },
      })
    }
    toile = c
    tir = confetti.create(c, { resize: false, useWorker: false })
  }
  // la toile suit l'écran, pixel pour pixel (elle se recale au tir suivant si l'écran a tourné ou changé de taille)
  const e = finesse()
  const largeur = Math.round(window.innerWidth * e), hauteur = Math.round(window.innerHeight * e)
  if (toile.width !== largeur || toile.height !== hauteur) {
    tir.reset()
    toile.width = largeur
    toile.height = hauteur
  }
  const feu = tir
  return (o) => void feu({ ...o, scalar: (o.scalar ?? 1) * e, startVelocity: (o.startVelocity ?? 45) * e, gravity: (o.gravity ?? 1) * e, drift: (o.drift ?? 0) * e })
}

/** Le centre d'un élément, en fractions de l'écran (là d'où partent les confettis). */
/** Le point d'où ça part : le centre d'un élément, ou d'un rectangle de l'écran (la partie visible d'une carte). */
type Source = Element | { left: number; top: number; width: number; height: number }
function depuis(el?: Source | null, x = 0.5, y = 0.45) {
  if (!el) return { x, y }
  const r = el instanceof Element ? el.getBoundingClientRect() : el
  return { x: (r.left + r.width / 2) / window.innerWidth, y: (r.top + r.height / 2) / window.innerHeight }
}

/** Un émoji en confetti, dessiné une fois à la taille exacte où il sera montré (`taille` = le « scalar » du tir) et à
 *  la finesse de l'écran : posé pixel pour pixel, il reste net. null sur un vieux navigateur (alors : des ronds). */
const emojis = new Map<string, confetti.Shape | null>()
function emoji(texte: string, taille: number): confetti.Shape | null {
  const cle = `${texte}|${taille}|${finesse()}`
  if (!emojis.has(cle)) {
    try {
      emojis.set(cle, confetti.shapeFromText({ text: texte, scalar: taille * finesse() }))
    } catch {
      emojis.set(cle, null)
    }
  }
  return emojis.get(cle) ?? null
}

/** Un petit pétillement là où on vient de toucher (un choix fait). */
export function petille(el?: Source | null) {
  if (calme()) return
  canon()({ particleCount: 16, spread: 75, startVelocity: 17, ticks: 70, gravity: 0.85, scalar: 0.7, decay: 0.9, origin: depuis(el), colors: COULEURS, shapes: ['circle', 'star'] })
}

/** Des confettis qui jaillissent d'un élément (une chose faite, un article dans le panier). */
export function bravo(el?: Source | null) {
  if (calme()) return
  canon()({ particleCount: 34, spread: 88, startVelocity: 23, ticks: 95, gravity: 0.9, scalar: 0.82, decay: 0.9, origin: depuis(el), colors: COULEURS, shapes: ['circle', 'square'] })
}

/** Les petits émojis de chaque humeur (Elisa, 21 novembre : « des émojis en micro au lieu des cœurs, selon
 *  l'humeur ») et leur façon de bouger : la joie jaillit, le zen flotte, la fatigue monte en « zzz », le coup de mou
 *  tombe en pluie… */
const HUMEURS: Record<string, { emojis: string[]; tir: confetti.Options }> = {
  heureux: { emojis: ['☀️', '✨', '😄'], tir: { spread: 75, startVelocity: 22, gravity: 0.7, ticks: 110 } },
  serein: { emojis: ['🍃', '🌿', '🫧'], tir: { spread: 100, startVelocity: 9, gravity: 0.22, drift: 0.4, ticks: 170 } },
  motive: { emojis: ['⚡', '🔥', '💪'], tir: { spread: 55, startVelocity: 28, gravity: 0.9, ticks: 100 } },
  fete: { emojis: ['🎉', '🎊', '🥳'], tir: { spread: 90, startVelocity: 25, gravity: 0.75, ticks: 120 } },
  fatigue: { emojis: ['💤', '😴', '🌙'], tir: { spread: 40, startVelocity: 7, gravity: -0.18, drift: 0.25, ticks: 160, angle: 90 } },
  stresse: { emojis: ['💦', '😬', '🌀'], tir: { spread: 140, startVelocity: 16, gravity: 0.8, ticks: 90 } },
  nostalgique: { emojis: ['🍂', '💭', '📷'], tir: { spread: 80, startVelocity: 10, gravity: 0.35, drift: -0.4, ticks: 170 } },
  triste: { emojis: ['🌧️', '💧', '☁️'], tir: { spread: 50, startVelocity: 5, gravity: 0.9, ticks: 120, angle: 270 } },
}
/** Les émojis d'une humeur qui partent d'un élément (une humeur choisie, puis partagée : n plus grand). */
export function humeurEnVol(el: Element | null | undefined, humeur: string, n = 7) {
  if (calme()) return
  const h = HUMEURS[humeur]
  if (!h) return coeurs(el, n)
  const shapes = h.emojis.map((e) => emoji(e, 1.7)).filter((x): x is confetti.Shape => !!x)
  canon()({ particleCount: n, decay: 0.92, scalar: 1.7, flat: true, origin: depuis(el), ...h.tir, shapes: shapes.length ? shapes : ['circle'] })
}

/** Des cœurs qui s'envolent d'un élément (un proche choisi, le panda caressé, un bisou) ; `elan` plus petit : ils
 *  restent près du doigt (un coup de cœur posé sur un cadeau). */
export function coeurs(el?: Source | null, n = 9, elan = 20) {
  if (calme()) return
  const coeur = emoji('💗', 1.5)
  canon()({ particleCount: n, spread: 60, startVelocity: elan, ticks: 90, gravity: 0.55, scalar: 1.5, decay: 0.92, flat: true, origin: depuis(el), shapes: coeur ? [coeur] : ['circle'], colors: ['#FF6F9C'] })
}

/** Un coup de cœur posé sur un cadeau (Elisa, 14 déc. : « dans le cœur, des petits ronds, des confettis en même
 *  temps ? Des petits ») : quelques cœurs qui restent près du doigt, et tout autour une poignée de petits ronds. */
export function coupDeCoeur(el?: Source | null) {
  if (calme()) return
  const origin = depuis(el)
  const t = canon()
  // (« flat » : ils restent ronds au lieu de tournoyer comme du papier ; pas de blanc, invisible sur une carte blanche)
  t({ particleCount: 14, spread: 360, startVelocity: 8, ticks: 58, gravity: 0.3, decay: 0.89, scalar: 0.62, flat: true, origin, shapes: ['circle'], colors: ['#FF6F9C', '#FFA3BE', '#A98BFF', '#FFC94D', '#7A5AE0'] })
  const coeur = emoji('💗', 1.5)
  t({ particleCount: 5, spread: 60, startVelocity: 12, ticks: 90, gravity: 0.55, scalar: 1.5, decay: 0.92, flat: true, origin, shapes: coeur ? [coeur] : ['circle'], colors: ['#FF6F9C'] })
}

/** Une pluie de confettis des deux côtés de l'écran (un personnage trouvé, les notifications activées). */
export function confettis() {
  if (calme()) return
  const t = canon()
  const base = { particleCount: 55, spread: 62, startVelocity: 52, ticks: 220, gravity: 1, scalar: 0.95, colors: COULEURS }
  t({ ...base, angle: 60, origin: { x: 0, y: 0.8 } })
  t({ ...base, angle: 120, origin: { x: 1, y: 0.8 } })
  const etoile = emoji('✨', 1.6)
  if (etoile) window.setTimeout(() => t({ particleCount: 12, spread: 100, startVelocity: 30, ticks: 140, scalar: 1.6, flat: true, shapes: [etoile], origin: { x: 0.5, y: 0.4 } }), 180)
}

/** On change de page pendant qu'ils tombent encore : ils s'effacent, ils ne pleuvent pas sur la suivante. */
export function balayerConfettis() {
  const c = toile, t = tir
  if (!c?.animate || !t) return
  const a = c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' })
  a.onfinish = () => (t.reset(), a.cancel())
}

/** Des confettis discrets, en deux petites gerbes (l'arrivée d'un proche, Elisa, 21 déc.). */
export function confettisDoux() {
  if (calme()) return
  const t = canon()
  const base = { particleCount: 22, spread: 55, startVelocity: 36, ticks: 170, gravity: 0.9, scalar: 0.8, colors: COULEURS }
  t({ ...base, angle: 62, origin: { x: 0, y: 0.72 } })
  t({ ...base, angle: 118, origin: { x: 1, y: 0.72 } })
}

/** Une poignée de confettis lancée par quelqu'un (Mochi, à la porte : Elisa, 25 déc.) : elle part de ses pattes. */
export function confettisDe(el: Element | null | undefined) {
  if (calme() || !el) return
  const r = el.getBoundingClientRect()
  const origin = { x: (r.left + r.width / 2) / window.innerWidth, y: (r.top + r.height * 0.12) / window.innerHeight }
  const base = { ticks: 170, gravity: 0.85, scalar: 0.78, colors: COULEURS, origin }
  const t = canon()
  t({ ...base, particleCount: 26, spread: 62, startVelocity: 27, angle: 68 })
  t({ ...base, particleCount: 26, spread: 62, startVelocity: 27, angle: 112 })
}

/** Des feux d'artifice pendant quelques secondes (la maison est prête !). */
export function feuxDArtifice(duree = 2800) {
  if (calme()) return
  const t = canon()
  const fin = Date.now() + duree
  const bouquet = () => {
    const reste = fin - Date.now()
    if (reste <= 0) return
    const x = 0.15 + Math.random() * 0.7, y = 0.12 + Math.random() * 0.3
    t({ particleCount: 46, spread: 360, startVelocity: 24, ticks: 75, gravity: 0.7, decay: 0.92, scalar: 0.85, origin: { x, y }, colors: [COULEURS[Math.floor(Math.random() * COULEURS.length)], '#FFFFFF', '#FFC94D'] })
    window.setTimeout(bouquet, 260 + Math.random() * 260)
  }
  bouquet()
}

/**
 * La photo qui part sur les widgets de la famille (Elisa, 12 déc. : « comme si la photo partait vers le haut, une
 * animation rigolote ») : elle prend son élan (elle se tasse), file vers le haut de l'écran en tournoyant et en
 * rapetissant, des étincelles derrière elle (Elisa, 12 déc. : pas de bulle écrite, l'envol suffit). L'image qui s'envole est la photo
 * finale (filtre, cadre, stickers), posée exactement sur l'apercu, qu'on cache le temps du vol puis qui revient en
 * fondu. Rien de tout ça quand l'iPhone demande moins d'animations.
 */
export function photoEnVol(apercu: HTMLElement | null | undefined, image: Blob) {
  if (calme() || !apercu || !apercu.animate) return
  const r = apercu.getBoundingClientRect()
  if (!r.width || !r.height) return
  const url = URL.createObjectURL(image)
  const vol = document.createElement('div')
  vol.setAttribute('aria-hidden', 'true')
  const rayon = getComputedStyle(apercu).borderRadius || '22px'
  vol.style.cssText = `position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;z-index:2147482990;pointer-events:none;border-radius:${rayon};overflow:hidden;background:#fff center/cover no-repeat;box-shadow:0 0 0 6px #fff,0 18px 36px -14px rgba(36,16,110,.5);will-change:transform`
  vol.style.backgroundImage = `url("${url}")`
  document.body.appendChild(vol)
  apercu.style.visibility = 'hidden'

  // jusqu'en haut de l'écran, et un peu au-delà
  const haut = -(r.top + r.height + 80)
  const animation = vol.animate(
    [
      { transform: 'translateY(0) scale(1) rotate(0deg)', offset: 0 },
      // l'élan : elle se tasse
      { transform: 'translateY(12px) scale(1.06, .86) rotate(0deg)', offset: 0.16, easing: 'cubic-bezier(.3,0,.2,1.4)' },
      // le départ : elle s'étire vers le haut
      { transform: 'translateY(-22px) scale(.94, 1.1) rotate(-4deg)', offset: 0.3, easing: 'cubic-bezier(.5,0,.9,.5)' },
      { transform: `translateY(${haut * 0.45}px) scale(.74) rotate(5deg)`, offset: 0.62, easing: 'cubic-bezier(.4,0,1,1)' },
      { transform: `translateY(${haut}px) scale(.4) rotate(-8deg)`, offset: 1 },
    ],
    { duration: 1150, fill: 'forwards' },
  )

  // les étincelles derrière elle, pendant qu'elle monte
  const etoile = emoji('✨', 1.15)
  const traine = (quand: number, n: number) =>
    window.setTimeout(() => {
      const b = vol.getBoundingClientRect()
      canon()({
        particleCount: n, angle: 270, spread: 55, startVelocity: 14, ticks: 70, gravity: 0.45, decay: 0.9, scalar: 1.15, flat: true,
        origin: { x: (b.left + b.width / 2) / window.innerWidth, y: Math.min(1, b.bottom / window.innerHeight) },
        shapes: etoile ? [etoile, 'circle'] : ['circle'], colors: ['#FFC94D', '#A98BFF', '#FFFFFF'],
      })
    }, quand)
  traine(330, 10)
  traine(520, 8)
  traine(700, 6)

  const fin = () => {
    vol.remove()
    URL.revokeObjectURL(url)
    // l'apercu revient (le défi relevé reste affiché avec sa photo)
    if (apercu.isConnected) {
      apercu.style.visibility = ''
      apercu.animate?.([{ opacity: 0, transform: 'scale(.94)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 320, easing: 'cubic-bezier(.3,1.3,.5,1)' })
    }
  }
  animation.onfinish = fin
  animation.oncancel = fin
}

/** Le dernier endroit touché (pour faire pétiller une réussite là où le doigt vient de se poser). */
let dernierToucher: { x: number; y: number; t: number } | null = null
if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', (e) => { dernierToucher = { x: e.clientX, y: e.clientY, t: performance.now() } }, { capture: true, passive: true })
}

/** Demande-t-on moins d'animations ? (alors une réussite se dit encore par écrit) */
export const animationsCalmes = calme

/**
 * Une réussite, sans un mot (Elisa, 12 déc. : « je préfère les micro-interactions avec des petites étoiles, un effet
 * wow, que les petites notifications écrites ») : un halo doré s'ouvre là où on vient de toucher, une gerbe d'étoiles
 * en jaillit et quelques ✨ remontent en scintillant. Sans toucher récent, ça part du haut de l'écran.
 */
export function etincelles() {
  if (calme()) return
  const recent = dernierToucher && performance.now() - dernierToucher.t < 8000
  const x = recent ? dernierToucher!.x : window.innerWidth / 2
  const y = recent ? dernierToucher!.y : Math.min(window.innerHeight * 0.3, 220)
  const origin = { x: x / window.innerWidth, y: y / window.innerHeight }

  // le halo : deux anneaux qui s'ouvrent
  for (const [i, couleur] of [['0', '#FFC94D'], ['1', '#A98BFF']] as const) {
    const halo = document.createElement('div')
    halo.setAttribute('aria-hidden', 'true')
    halo.style.cssText = `position:fixed;left:${x - 30}px;top:${y - 30}px;width:60px;height:60px;border-radius:50%;border:3px solid ${couleur};pointer-events:none;z-index:2147482999;box-shadow:0 0 18px ${couleur}`
    document.body.appendChild(halo)
    halo.animate(
      [
        { transform: 'scale(.2)', opacity: 0.95 },
        { transform: `scale(${i === '0' ? 1.9 : 2.6})`, opacity: 0 },
      ],
      { duration: i === '0' ? 520 : 700, delay: i === '0' ? 0 : 90, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'both' },
    ).onfinish = () => halo.remove()
  }

  const t = canon()
  // la gerbe d'étoiles, tout autour
  t({ particleCount: 30, spread: 360, startVelocity: 23, ticks: 95, gravity: 0.5, decay: 0.89, scalar: 1.15, origin, colors: ['#FFC94D', '#FFE08A', '#FF8FB1', '#A98BFF', '#FFFFFF'], shapes: ['star'] })
  // puis quelques ✨ qui montent en scintillant
  const etoile = emoji('✨', 1.6)
  if (etoile) {
    window.setTimeout(() => t({ particleCount: 8, angle: 90, spread: 90, startVelocity: 15, ticks: 120, gravity: -0.12, decay: 0.93, scalar: 1.6, flat: true, origin, shapes: [etoile] }), 110)
  }
}
